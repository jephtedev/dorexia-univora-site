import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { verifyPassword } from "@/lib/auth/password";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { createSession } from "@/lib/auth/session";
import { normalizeEmail } from "@/lib/auth/validation";
import { prisma } from "@/lib/db/prisma";
import { LOGIN_FAILURE_ALERT_THRESHOLD, LOGIN_FAILURE_WINDOW_MS, shouldRaiseLoginAlert } from "@/lib/security/login-detection";

export const runtime = "nodejs";

const INVALID_CREDENTIALS = { message: "Adresse e-mail ou mot de passe incorrect." };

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
    const address = clientAddress(request);
    const ipLimit = await consumeRateLimit(`login:ip:${address}`, 20, 15 * 60 * 1000);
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
    const password = typeof data.password === "string" && data.password.length <= 128
      ? data.password
      : "";

    if (!email || !password) {
      return NextResponse.json(INVALID_CREDENTIALS, { status: 401 });
    }

    const emailLimit = await consumeRateLimit(`login:email:${email}`, 8, 15 * 60 * 1000);
    if (!emailLimit.allowed) {
      return NextResponse.json({ message: "Trop de tentatives. Réessayez plus tard." }, {
        status: 429,
        headers: { "Retry-After": String(emailLimit.retryAfterSeconds) },
      });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        passwordHash: true,
        emailVerified: true,
        memberships: { select: { organizationId: true } },
      },
    });

    const passwordMatches = user?.passwordHash
      ? await verifyPassword(password, user.passwordHash)
      : false;

    if (!user || !passwordMatches || !user.emailVerified) {
      // Log failed attempts only against organizations already associated with this account.
      // Never store the attempted email, IP address, password or session material.
      if (user && user.memberships.length > 0) {
        const now = new Date();
        const windowStart = new Date(now.getTime() - LOGIN_FAILURE_WINDOW_MS);
        for (const { organizationId } of user.memberships) {
          await prisma.auditLog.create({
            data: {
              organizationId,
              action: "auth.login_failed",
              entityType: "auth",
              metadata: { method: "password", outcome: "failure", reason: "invalid_credentials" },
            },
          });

          const recentFailures = await prisma.auditLog.count({
            where: {
              organizationId,
              action: "auth.login_failed",
              createdAt: { gte: windowStart },
            },
          });
          if (shouldRaiseLoginAlert(recentFailures, false)) {
            const alertLimit = await consumeRateLimit(
              `security-login-alert:${organizationId}`,
              1,
              LOGIN_FAILURE_WINDOW_MS,
            );
            if (alertLimit.allowed) {
              await prisma.auditLog.create({
                data: {
                  organizationId,
                  action: "auth.login_suspicious",
                  entityType: "security",
                  metadata: {
                    method: "password",
                    outcome: "alert",
                    reason: "repeated_failed_logins",
                  },
                },
              });
            }
          }
        }
      }
      return NextResponse.json(INVALID_CREDENTIALS, { status: 401 });
    }

    // Record the successful authentication without storing the email, IP, password or session token.
    // If audit persistence fails, do not create a session that cannot be accounted for.
    if (user.memberships.length > 0) {
      await prisma.auditLog.createMany({
        data: user.memberships.map(({ organizationId }) => ({
          organizationId,
          userId: user.id,
          action: "auth.login",
          entityType: "user",
          entityId: user.id,
          metadata: { method: "password", outcome: "success" },
        })),
      });
    }

    await createSession(user.id);
    return NextResponse.json({ message: "Connexion réussie." });
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
