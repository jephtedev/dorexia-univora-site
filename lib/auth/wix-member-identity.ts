import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { decryptWixToken, encryptWixToken } from "@/lib/auth/wix-token-crypto";

export class WixIdentityConflictError extends Error {
  constructor(message = "Ce compte DORÉXIA est déjà associé à une autre identité Wix.") {
    super(message);
    this.name = "WixIdentityConflictError";
  }
}

export type VerifiedWixMemberTokens = {
  userId: string;
  wixSiteId: string;
  wixMemberId: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  scopes?: string[];
};

/**
 * Persist tokens only after the Wix external-login flow has returned a verified
 * Wix member identity and member tokens. This function does not authenticate
 * the DORÉXIA user and must only be called from a trusted server callback.
 */
export async function storeVerifiedWixMemberIdentity(input: VerifiedWixMemberTokens) {
  if (!input.userId || !/^[0-9a-f-]{36}$/i.test(input.wixSiteId)) {
    throw new Error("Identifiants DORÉXIA/Wix invalides.");
  }
  if (!input.wixMemberId || input.wixMemberId.length > 128) {
    throw new Error("Identifiant de membre Wix invalide.");
  }
  if (!input.accessToken || !input.refreshToken || input.accessTokenExpiresAt <= new Date()) {
    throw new Error("Jetons Wix ou expiration invalides.");
  }
  if (input.scopes && (input.scopes.length > 50 || input.scopes.some((scope) => typeof scope !== "string" || scope.length > 128))) {
    throw new Error("Liste de permissions Wix invalide.");
  }

  const accessTokenCiphertext = encryptWixToken(input.accessToken);
  const refreshTokenCiphertext = encryptWixToken(input.refreshToken);
  const key = { userId_wixSiteId: { userId: input.userId, wixSiteId: input.wixSiteId } };

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.wixMemberIdentity.findUnique({
        where: key,
        select: { id: true, wixMemberId: true, status: true },
      });
      if (existing && existing.wixMemberId !== input.wixMemberId) {
        throw new WixIdentityConflictError();
      }

      const data = {
        wixMemberId: input.wixMemberId,
        status: "ACTIVE" as const,
        accessTokenCiphertext,
        refreshTokenCiphertext,
        accessTokenExpiresAt: input.accessTokenExpiresAt,
        scopes: input.scopes ?? [],
        linkedAt: existing?.status === "ACTIVE" ? undefined : new Date(),
        lastSyncedAt: new Date(),
      };

      return tx.wixMemberIdentity.upsert({
        where: key,
        create: {
          userId: input.userId,
          wixSiteId: input.wixSiteId,
          ...data,
          linkedAt: new Date(),
        },
        update: data,
        select: {
          id: true,
          userId: true,
          wixSiteId: true,
          wixMemberId: true,
          status: true,
          accessTokenExpiresAt: true,
          scopes: true,
          linkedAt: true,
          lastSyncedAt: true,
        },
      });
    });
  } catch (error) {
    if (error instanceof WixIdentityConflictError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new WixIdentityConflictError("Cette identité Wix est déjà liée à un autre compte DORÉXIA.");
    }
    throw error;
  }
}

export async function getActiveWixMemberTokens(userId: string, wixSiteId: string) {
  const identity = await prisma.wixMemberIdentity.findUnique({
    where: { userId_wixSiteId: { userId, wixSiteId } },
    select: {
      wixMemberId: true,
      status: true,
      accessTokenCiphertext: true,
      refreshTokenCiphertext: true,
      accessTokenExpiresAt: true,
      scopes: true,
    },
  });

  if (
    !identity ||
    identity.status !== "ACTIVE" ||
    !identity.accessTokenCiphertext ||
    !identity.refreshTokenCiphertext ||
    !identity.accessTokenExpiresAt ||
    identity.accessTokenExpiresAt <= new Date()
  ) return null;

  return {
    wixMemberId: identity.wixMemberId,
    accessToken: decryptWixToken(identity.accessTokenCiphertext),
    refreshToken: decryptWixToken(identity.refreshTokenCiphertext),
    accessTokenExpiresAt: identity.accessTokenExpiresAt,
    scopes: identity.scopes,
  };
}

export async function revokeWixMemberIdentity(userId: string, wixSiteId: string) {
  return prisma.wixMemberIdentity.updateMany({
    where: { userId, wixSiteId, status: "ACTIVE" },
    data: {
      status: "REVOKED",
      accessTokenCiphertext: null,
      refreshTokenCiphertext: null,
      accessTokenExpiresAt: null,
      scopes: [],
    },
  });
}
