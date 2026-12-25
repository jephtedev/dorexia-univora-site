import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { AuthTokenType } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

const DEFAULT_TOKEN_TTL_MS = 30 * 60 * 1000;

export function hashOpaqueToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export async function createAuthToken(
  userId: string,
  type: AuthTokenType,
  ttlMs = DEFAULT_TOKEN_TTL_MS,
): Promise<{ token: string; expiresAt: Date }> {
  if (!Number.isSafeInteger(ttlMs) || ttlMs < 60_000 || ttlMs > 24 * 60 * 60 * 1000) {
    throw new Error("Durée de validité du jeton invalide.");
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + ttlMs);
  await prisma.$transaction([
    prisma.authToken.updateMany({
      where: { userId, type, consumedAt: null },
      data: { consumedAt: new Date() },
    }),
    prisma.authToken.create({
      data: { userId, type, tokenHash: hashOpaqueToken(token), expiresAt },
    }),
  ]);

  return { token, expiresAt };
}

export async function consumeAuthToken(token: string, type: AuthTokenType): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return null;
  const tokenHash = hashOpaqueToken(token);
  return prisma.$transaction(async (tx) => {
    const record = await tx.authToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, type: true, expiresAt: true, consumedAt: true },
    });
    if (!record || record.type !== type || record.consumedAt || record.expiresAt <= new Date()) return null;

    const consumed = await tx.authToken.updateMany({
      where: { id: record.id, consumedAt: null, expiresAt: { gt: new Date() } },
      data: { consumedAt: new Date() },
    });
    return consumed.count === 1 ? record.userId : null;
  });
}
