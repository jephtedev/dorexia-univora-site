CREATE TYPE "MusicGenerationStatus" AS ENUM ('QUEUED', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

CREATE TABLE "MusicGeneration" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "provider" VARCHAR(64) NOT NULL,
  "providerTaskId" VARCHAR(255),
  "status" "MusicGenerationStatus" NOT NULL DEFAULT 'QUEUED',
  "brief" JSONB NOT NULL,
  "estimatedAmount" DECIMAL(12,6),
  "approvedMaxAmount" DECIMAL(12,6),
  "currency" VARCHAR(3),
  "costApprovedAt" TIMESTAMP(3),
  "privateStorageKey" VARCHAR(512),
  "failureCode" VARCHAR(80),
  "queuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MusicGeneration_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MusicGeneration_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "MusicGeneration_providerTaskId_key" ON "MusicGeneration"("providerTaskId");
CREATE INDEX "MusicGeneration_userId_createdAt_idx" ON "MusicGeneration"("userId", "createdAt");
CREATE INDEX "MusicGeneration_status_queuedAt_idx" ON "MusicGeneration"("status", "queuedAt");
