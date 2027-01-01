CREATE TYPE "WixMemberIdentityStatus" AS ENUM ('PENDING', 'ACTIVE', 'REVOKED');

CREATE TABLE "WixMemberIdentity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "wixSiteId" VARCHAR(64) NOT NULL,
    "wixMemberId" VARCHAR(128) NOT NULL,
    "status" "WixMemberIdentityStatus" NOT NULL DEFAULT 'PENDING',
    "accessTokenCiphertext" TEXT,
    "refreshTokenCiphertext" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "scopes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "linkedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WixMemberIdentity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WixMemberIdentity_userId_wixSiteId_key"
    ON "WixMemberIdentity"("userId", "wixSiteId");
CREATE UNIQUE INDEX "WixMemberIdentity_wixSiteId_wixMemberId_key"
    ON "WixMemberIdentity"("wixSiteId", "wixMemberId");
CREATE INDEX "WixMemberIdentity_userId_status_idx"
    ON "WixMemberIdentity"("userId", "status");
CREATE INDEX "WixMemberIdentity_status_accessTokenExpiresAt_idx"
    ON "WixMemberIdentity"("status", "accessTokenExpiresAt");

ALTER TABLE "WixMemberIdentity"
    ADD CONSTRAINT "WixMemberIdentity_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
