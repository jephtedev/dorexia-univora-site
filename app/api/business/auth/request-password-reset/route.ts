import { AuthTokenType } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { createAuthToken } from "@/lib/auth/tokens";
import { normalizeEmail } from "@/lib/auth/validation";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

const GENERIC_RESPONSE = {
  message: "Si un compte vérifié correspond à cette adresse, les instructions de réinitialisation seront communiquées.",
};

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

  try {
    const ipLimit = await consumeRateLimit(`password-reset:ip:${clientAddress(request)}`, 10, 60 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      });
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) return NextResponse.json({ message: parsed.reason === "too_large" ? "Corps de requête trop volumineux." : "Corps JSON invalide." }, { status: parsed.reason === "too_large" ? 413 : 400 });
    const raw = parsed.value;
    const data = raw && typeof raw === "object" && !Array.isArray(raw)
      ? raw as Record<string, unknown>
      : {};
    const email = normalizeEmail(data.email);
    if (!email) return NextResponse.json(GENERIC_RESPONSE, { status: 202 });

    const emailLimit = await consumeRateLimit(`password-reset:email:${email}`, 3, 60 * 60 * 1000);
    if (!emailLimit.allowed) return NextResponse.json(GENERIC_RESPONSE, { status: 202 });

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, emailVerified: true },
    });

    if (!user?.emailVerified) return NextResponse.json(GENERIC_RESPONSE, { status: 202 });

    const token = await createAuthToken(user.id, AuthTokenType.PASSWORD_RESET);
    return NextResponse.json(
      process.env.NODE_ENV === "development"
        ? { ...GENERIC_RESPONSE, developmentResetToken: token.token }
        : GENERIC_RESPONSE,
      { status: 202 },
    );
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
