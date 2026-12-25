import "server-only";
import { createHash } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: Date;
}

/**
 * Atomically consumes one attempt from a PostgreSQL-backed fixed window.
 * Pass a normalized, purpose-scoped identifier (for example, "login:<email>:<ip>").
 * The raw identifier is never stored; only its SHA-256 digest is persisted.
 */
export async function consumeRateLimit(
  identifier: string,
  limit = 5,
  windowMs = 15 * 60 * 1000,
): Promise<RateLimitResult> {
  if (!identifier.trim() || identifier.length > 1024) {
    throw new Error("Identifiant de limitation invalide.");
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
    throw new Error("Limite de tentatives invalide.");
  }
  if (!Number.isSafeInteger(windowMs) || windowMs < 1000 || windowMs > 24 * 60 * 60 * 1000) {
    throw new Error("Fenêtre de limitation invalide.");
  }

  const key = createHash("sha256")
    .update(`univora-business:rate-limit:v1:${identifier}`, "utf8")
    .digest("hex");
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  const rows = await prisma.$queryRaw<Array<{ count: number; expiresAt: Date }>>(Prisma.sql`
    INSERT INTO "RateLimitBucket"
      ("key", "count", "windowStartedAt", "expiresAt", "createdAt", "updatedAt")
    VALUES
      (${key}, 1, ${now}, ${nextReset}, ${now}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${now}
        ELSE "RateLimitBucket"."windowStartedAt"
      END,
      "expiresAt" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${nextReset}
        ELSE "RateLimitBucket"."expiresAt"
      END,
      "updatedAt" = ${now}
    RETURNING "count", "expiresAt"
  `);

  const bucket = rows[0];
  if (!bucket) throw new Error("Impossible de vérifier la limite de tentatives.");

  return {
    allowed: bucket.count <= limit,
    limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: Math.max(0, Math.ceil((bucket.expiresAt.getTime() - now.getTime()) / 1000)),
    resetAt: bucket.expiresAt,
  };
}
