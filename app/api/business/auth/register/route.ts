import { randomBytes } from "node:crypto";
import { AuthTokenType, MembershipRole } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { hashOpaqueToken } from "@/lib/auth/tokens";
import { createOrganizationSlug, validateRegistrationInput } from "@/lib/auth/validation";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

const GENERIC_RESPONSE = {
  message: "Si cette adresse peut être utilisée, les prochaines instructions seront communiquées après activation de la vérification e-mail.",
};

function clientAddress(request: Request): string {
  // Hosting proxies should overwrite these headers; never use this value for authorization.
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 128);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded ? forwarded.slice(0, 128) : "unknown";
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "Requête non autorisée." }, { status: 403 });
  }

  const address = clientAddress(request);
  try {
    const ipLimit = await consumeRateLimit(`register:ip:${address}`, 10, 60 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      });
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) return NextResponse.json({ message: parsed.reason === "too_large" ? "Corps de requête trop volumineux." : "Corps JSON invalide." }, { status: parsed.reason === "too_large" ? 413 : 400 });
    const raw = parsed.value;
    const validation = validateRegistrationInput(raw);
    if (!validation.ok) {
      return NextResponse.json({ message: validation.message }, { status: 400 });
    }

    const { name, email, organizationName, password } = validation.value;
    const emailLimit = await consumeRateLimit(`register:email:${email}`, 3, 60 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
    }

    const passwordHash = await hashPassword(password);
    const verificationToken = randomBytes(32).toString("base64url");
    const tokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    const slug = `${createOrganizationSlug(organizationName)}-${randomBytes(3).toString("hex")}`;

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name, email, passwordHash },
        select: { id: true },
      });
      const organization = await tx.organization.create({
        data: { name: organizationName, slug },
        select: { id: true },
      });
      await tx.membership.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          role: MembershipRole.OWNER,
        },
      });
      await tx.authToken.create({
        data: {
          userId: user.id,
          type: AuthTokenType.EMAIL_VERIFICATION,
          tokenHash: hashOpaqueToken(verificationToken),
          expiresAt: tokenExpiresAt,
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          action: "auth.register",
          entityType: "user",
          entityId: user.id,
          metadata: { method: "password", outcome: "verification_pending" },
        },
      });
    });

    // No e-mail provider is connected yet. Expose the one-time token only in local development.
    return NextResponse.json(
      process.env.NODE_ENV === "development"
        ? { ...GENERIC_RESPONSE, developmentVerificationToken: verificationToken }
        : GENERIC_RESPONSE,
      { status: 202 },
    );
  } catch (error) {
    // Unique email conflicts deliberately receive the same public response as successful requests.
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
    }
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
