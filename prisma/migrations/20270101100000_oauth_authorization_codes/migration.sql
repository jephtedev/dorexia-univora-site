CREATE TABLE "OAuthAuthorizationCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "clientId" VARCHAR(128) NOT NULL,
    "redirectUri" VARCHAR(2048) NOT NULL,
    "codeHash" VARCHAR(64) NOT NULL,
    "codeChallenge" VARCHAR(128) NOT NULL,
    "scope" VARCHAR(512) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OAuthAuthorizationCode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OAuthAuthorizationCode_codeHash_key"
    ON "OAuthAuthorizationCode"("codeHash");
CREATE INDEX "OAuthAuthorizationCode_userId_expiresAt_idx"
    ON "OAuthAuthorizationCode"("userId", "expiresAt");
CREATE INDEX "OAuthAuthorizationCode_clientId_expiresAt_idx"
    ON "OAuthAuthorizationCode"("clientId", "expiresAt");

ALTER TABLE "OAuthAuthorizationCode"
    ADD CONSTRAINT "OAuthAuthorizationCode_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
