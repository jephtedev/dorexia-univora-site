import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/prisma";

const DEFAULT_LEASE_MS = 2 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function hashMusicWorkerLeaseToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export interface MusicWorkerClaim {
  id: string;
  provider: string;
  providerTaskId: string | null;
  brief: unknown;
  attempts: number;
  leaseToken: string;
  leaseExpiresAt: Date;
  recovery: boolean;
}

/**
 * Atomically reserves one eligible job. Only the hash of the random lease token
 * is persisted. This function does not call a provider or start generation.
 */
export async function claimNextMusicGeneration(
  options: { now?: Date; leaseMs?: number } = {},
): Promise<MusicWorkerClaim | null> {
  const now = options.now ?? new Date();
  const leaseMs = options.leaseMs ?? DEFAULT_LEASE_MS;
  if (!Number.isInteger(leaseMs) || leaseMs < 30_000 || leaseMs > 10 * 60_000) {
    throw new Error("INVALID_MUSIC_WORKER_LEASE");
  }

  return prisma.$transaction(async (tx) => {
    const candidate = await tx.musicGeneration.findFirst({
      where: {
        attempts: { lt: MAX_ATTEMPTS },
        OR: [
          { status: "QUEUED", nextAttemptAt: { lte: now } },
          { status: "PROCESSING", leaseExpiresAt: { lte: now } },
        ],
      },
      orderBy: [{ queuedAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        status: true,
        provider: true,
        providerTaskId: true,
        brief: true,
        attempts: true,
      },
    });
    if (!candidate) return null;

    const recovery = candidate.status === "PROCESSING";
    const guard = recovery
      ? { id: candidate.id, status: "PROCESSING" as const, leaseExpiresAt: { lte: now } }
      : { id: candidate.id, status: "QUEUED" as const, nextAttemptAt: { lte: now } };

    const leaseToken = randomBytes(32).toString("base64url");
    const leaseTokenHash = hashMusicWorkerLeaseToken(leaseToken);
    const leaseExpiresAt = new Date(now.getTime() + leaseMs);

    const claimed = await tx.musicGeneration.updateMany({
      where: guard,
      data: {
        status: "PROCESSING",
        leaseTokenHash,
        leaseExpiresAt,
        lastAttemptAt: now,
        attempts: { increment: 1 },
        startedAt: candidate.status === "QUEUED" ? now : undefined,
      },
    });
    if (claimed.count !== 1) return null;

    return {
      id: candidate.id,
      provider: candidate.provider,
      providerTaskId: candidate.providerTaskId,
      brief: candidate.brief,
      attempts: candidate.attempts + 1,
      leaseToken,
      leaseExpiresAt,
      recovery,
    };
  }, { isolationLevel: "Serializable" });
}

/** Checks that a worker still owns a non-expired processing lease. */
export async function ownsMusicGenerationLease(
  generationId: string,
  leaseToken: string,
  now = new Date(),
): Promise<boolean> {
  if (!generationId || generationId.length > 128 ||
      typeof leaseToken !== "string" || leaseToken.length < 32 || leaseToken.length > 128) {
    return false;
  }
  const row = await prisma.musicGeneration.findFirst({
    where: {
      id: generationId,
      status: "PROCESSING",
      leaseTokenHash: hashMusicWorkerLeaseToken(leaseToken),
      leaseExpiresAt: { gt: now },
    },
    select: { id: true },
  });
  return row !== null;
}
