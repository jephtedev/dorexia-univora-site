import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { AuthTokenType } from "../../generated/prisma/client";
import { prisma } from "../../lib/db/prisma";
import {
  consumeAuthToken,
  createAuthToken,
  hashOpaqueToken,
} from "../../lib/auth/tokens";
import { consumeRateLimit } from "../../lib/auth/rate-limit";
import { revokeAllUserSessions } from "../../lib/auth/session";
import { isSameOriginRequest } from "../../lib/auth/origin";

const enabled = process.env.CI === "true" && Boolean(process.env.DATABASE_URL);
const suffix = randomUUID();
const email = `auth-integration-${suffix}@example.invalid`;
const rateLimitIdentifier = `integration:${suffix}`;
let userId = "";

before(async () => {
  if (!enabled) return;
  const user = await prisma.user.create({
    data: { email, name: "Disposable auth integration test" },
    select: { id: true },
  });
  userId = user.id;
});

after(async () => {
  if (!enabled) return;
  if (userId) await prisma.user.delete({ where: { id: userId } });
  const key = createHash("sha256")
    .update(`univora-business:rate-limit:v1:${rateLimitIdentifier}`, "utf8")
    .digest("hex");
  await prisma.rateLimitBucket.deleteMany({ where: { key } });
  await prisma.$disconnect();
});

test("an authentication token can be consumed only once under concurrent requests", {
  skip: !enabled,
}, async () => {
  const created = await createAuthToken(userId, AuthTokenType.EMAIL_VERIFICATION);
  const results = await Promise.all([
    consumeAuthToken(created.token, AuthTokenType.EMAIL_VERIFICATION),
    consumeAuthToken(created.token, AuthTokenType.EMAIL_VERIFICATION),
    consumeAuthToken(created.token, AuthTokenType.EMAIL_VERIFICATION),
  ]);

  assert.equal(results.filter((value) => value === userId).length, 1);
  assert.equal(results.filter((value) => value === null).length, 2);
});

test("expired and wrong-purpose authentication tokens are rejected", {
  skip: !enabled,
}, async () => {
  const created = await createAuthToken(userId, AuthTokenType.PASSWORD_RESET);
  assert.equal(await consumeAuthToken(created.token, AuthTokenType.EMAIL_VERIFICATION), null);

  const expiredToken = randomBytes(32).toString("base64url");
  await prisma.authToken.create({
    data: {
      userId,
      type: AuthTokenType.PASSWORD_RESET,
      tokenHash: hashOpaqueToken(expiredToken),
      expiresAt: new Date(Date.now() - 60_000),
    },
  });
  assert.equal(await consumeAuthToken(expiredToken, AuthTokenType.PASSWORD_RESET), null);
});

test("PostgreSQL rate limiting remains atomic under concurrent requests", {
  skip: !enabled,
}, async () => {
  const attempts = await Promise.all(
    Array.from({ length: 8 }, () => consumeRateLimit(rateLimitIdentifier, 3, 60_000)),
  );

  assert.equal(attempts.filter((attempt) => attempt.allowed).length, 3);
  assert.equal(attempts.filter((attempt) => !attempt.allowed).length, 5);
  assert.equal(Math.min(...attempts.map((attempt) => attempt.remaining)), 0);
});

test("session revocation invalidates every active session for a user", {
  skip: !enabled,
}, async () => {
  const tokenHashes = [randomUUID(), randomUUID()].map((value) =>
    createHash("sha256").update(value).digest("hex"),
  );
  await prisma.authSession.createMany({
    data: tokenHashes.map((tokenHash) => ({
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    })),
  });

  await revokeAllUserSessions(userId);

  const sessions = await prisma.authSession.findMany({
    where: { userId, tokenHash: { in: tokenHashes } },
    select: { revokedAt: true },
  });
  assert.equal(sessions.length, 2);
  assert.ok(sessions.every((session) => session.revokedAt instanceof Date));
});


test("state-changing auth requests require an exact same origin", async () => {
  const allowed = new Request("https://business.example/api/auth", {
    method: "POST",
    headers: { origin: "https://business.example" },
  });
  const crossOrigin = new Request("https://business.example/api/auth", {
    method: "POST",
    headers: { origin: "https://attacker.example" },
  });
  const missingOrigin = new Request("https://business.example/api/auth", {
    method: "POST",
  });
  const opaqueOrigin = new Request("https://business.example/api/auth", {
    method: "POST",
    headers: { origin: "null" },
  });
  const malformedOrigin = new Request("https://business.example/api/auth", {
    method: "POST",
    headers: { origin: "not-a-valid-origin" },
  });

  assert.equal(isSameOriginRequest(allowed), true);
  assert.equal(isSameOriginRequest(crossOrigin), false);
  assert.equal(isSameOriginRequest(missingOrigin), false);
  assert.equal(isSameOriginRequest(opaqueOrigin), false);
  assert.equal(isSameOriginRequest(malformedOrigin), false);
});
