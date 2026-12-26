import { AuthTokenType } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { hashOpaqueToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

function clientAddress(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 128);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded ? forwarded.slice(0, 128) : "unknown";
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "Requête non autorisée." }, { status: 403 });
  }

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return NextResponse.json({ message: parsed.reason === "too_large" ? "Corps de requête trop volumineux." : "Corps JSON invalide." }, { status: parsed.reason === "too_large" ? 413 : 400 });
  const raw = parsed.value;
  const token = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>).token
    : null;

  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) {
    return NextResponse.json({ message: "Lien de vérification invalide ou expiré." }, { status: 400 });
  }

  try {
    const ipLimit = await consumeRateLimit(`verify-email:ip:${clientAddress(request)}`, 20, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      });
    }
    const limit = await consumeRateLimit(`verify-email:token:${hashOpaqueToken(token)}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      });
    }

    const verifiedAt = new Date();
    const verified = await prisma.$transaction(async (tx) => {
      const record = await tx.authToken.findUnique({
        where: { tokenHash: hashOpaqueToken(token) },
        select: { id: true, userId: true, type: true, expiresAt: true, consumedAt: true },
      });
      if (
        !record ||
        record.type !== AuthTokenType.EMAIL_VERIFICATION ||
        record.consumedAt ||
        record.expiresAt <= verifiedAt
      ) return false;

      const claim = await tx.authToken.updateMany({
        where: {
          id: record.id,
          type: AuthTokenType.EMAIL_VERIFICATION,
          consumedAt: null,
          expiresAt: { gt: verifiedAt },
        },
        data: { consumedAt: verifiedAt },
      });
      if (claim.count !== 1) return false;

      await tx.user.update({
        where: { id: record.userId },
        data: { emailVerified: verifiedAt },
        select: { id: true },
      });
      return true;
    });
    if (!verified) {
      return NextResponse.json({ message: "Lien de vérification invalide ou expiré." }, { status: 400 });
    }

    return NextResponse.json({ message: "Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter." });
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
