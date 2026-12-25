import { AuthTokenType } from "@prisma/client";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { hashPassword, validatePassword } from "@/lib/auth/password";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { consumeAuthToken, hashOpaqueToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "Requête non autorisée." }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const data = raw && typeof raw === "object" && !Array.isArray(raw)
    ? raw as Record<string, unknown>
    : {};
  const token = data.token;
  const password = data.password;

  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) {
    return NextResponse.json({ message: "Lien invalide ou expiré." }, { status: 400 });
  }
  if (typeof password !== "string" || validatePassword(password)) {
    return NextResponse.json({ message: "Le nouveau mot de passe ne respecte pas les exigences de sécurité." }, { status: 400 });
  }

  try {
    const limit = await consumeRateLimit(`reset-password:${hashOpaqueToken(token)}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      });
    }

    const userId = await consumeAuthToken(token, AuthTokenType.PASSWORD_RESET);
    if (!userId) return NextResponse.json({ message: "Lien invalide ou expiré." }, { status: 400 });

    const passwordHash = await hashPassword(password);
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      prisma.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ message: "Mot de passe modifié. Reconnectez-vous." });
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
