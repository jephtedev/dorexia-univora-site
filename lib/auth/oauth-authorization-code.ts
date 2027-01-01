import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db/prisma";

const AUTHORIZATION_CODE_TTL_MS = 5 * 60 * 1000;

function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier, "ascii").digest("base64url");
}

function constantTimeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export type CreateAuthorizationCodeInput = {
  userId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
};

/**
 * Create a short-lived, one-time OAuth authorization code.
 * The caller MUST validate the client ID and exact redirect URI against a
 * server-side client registry before calling this function.
 */
export async function createOAuthAuthorizationCode(input: CreateAuthorizationCodeInput) {
  if (!input.userId || !/^[A-Za-z0-9._~-]{1,128}$/.test(input.clientId)) {
    throw new Error("Client OAuth ou utilisateur invalide.");
  }
  if (input.redirectUri.length > 2048 || !input.redirectUri.startsWith("https://")) {
    throw new Error("URI de redirection OAuth invalide.");
  }
  if (!/^[A-Za-z0-9_-]{43}$/.test(input.codeChallenge)) {
    throw new Error("Code challenge PKCE S256 invalide.");
  }
  if (!/^[A-Za-z0-9 .:_-]{1,512}$/.test(input.scope)) {
    throw new Error("Portée OAuth invalide.");
  }

  const code = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + AUTHORIZATION_CODE_TTL_MS);
  await prisma.oAuthAuthorizationCode.create({
    data: {
      userId: input.userId,
      clientId: input.clientId,
      redirectUri: input.redirectUri,
      codeHash: sha256Hex(code),
      codeChallenge: input.codeChallenge,
      scope: input.scope,
      expiresAt,
    },
  });

  return { code, expiresAt };
}

/**
 * Atomically consume a code after validating its client, redirect URI and
 * PKCE verifier. The raw code is never stored in the database.
 */
export async function consumeOAuthAuthorizationCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
}) {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(input.code) ||
      !/^[A-Za-z0-9._~-]{1,128}$/.test(input.clientId) ||
      input.redirectUri.length > 2048 ||
      !/^[A-Za-z0-9._~-]{43,128}$/.test(input.codeVerifier)) {
    return null;
  }

  const record = await prisma.oAuthAuthorizationCode.findUnique({
    where: { codeHash: sha256Hex(input.code) },
    select: {
      id: true,
      userId: true,
      clientId: true,
      redirectUri: true,
      codeChallenge: true,
      scope: true,
      expiresAt: true,
      consumedAt: true,
    },
  });

  if (
    !record ||
    record.consumedAt ||
    record.expiresAt <= new Date() ||
    record.clientId !== input.clientId ||
    record.redirectUri !== input.redirectUri ||
    !constantTimeEqual(record.codeChallenge, pkceChallenge(input.codeVerifier))
  ) return null;

  const now = new Date();
  const consumed = await prisma.oAuthAuthorizationCode.updateMany({
    where: {
      id: record.id,
      consumedAt: null,
      expiresAt: { gt: now },
    },
    data: { consumedAt: now },
  });

  if (consumed.count !== 1) return null;
  return { userId: record.userId, scope: record.scope };
}
