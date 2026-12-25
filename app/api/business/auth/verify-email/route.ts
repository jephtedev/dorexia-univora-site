import { AuthTokenType } from "@prisma/client";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { consumeAuthToken, hashOpaqueToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "Requête non autorisée." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const token = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>).token
    : null;

  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) {
    return NextResponse.json({ message: "Lien de vérification invalide ou expiré." }, { status: 400 });
  }

  try {
    const limit = await consumeRateLimit(`verify-email:${hashOpaqueToken(token)}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      });
    }

    const userId = await consumeAuthToken(token, AuthTokenType.EMAIL_VERIFICATION);
    if (!userId) {
      return NextResponse.json({ message: "Lien de vérification invalide ou expiré." }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { emailVerified: new Date() },
      select: { id: true },
    });

    return NextResponse.json({ message: "Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter." });
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
