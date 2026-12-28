ALTER TABLE "MusicGeneration"
  ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "leaseTokenHash" VARCHAR(64),
  ADD COLUMN "leaseExpiresAt" TIMESTAMP(3),
  ADD COLUMN "lastAttemptAt" TIMESTAMP(3),
  ADD COLUMN "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "MusicGeneration_status_nextAttemptAt_idx"
  ON "MusicGeneration"("status", "nextAttemptAt");

CREATE INDEX "MusicGeneration_leaseExpiresAt_idx"
  ON "MusicGeneration"("leaseExpiresAt");
