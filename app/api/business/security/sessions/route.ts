import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { canViewSecurityAudit } from "@/lib/security/audit-access";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_SESSIONS = 50;

async function authorizedOrganization(organizationId: string) {
  const user = await getCurrentUser();
  if (!user || !user.emailVerified) return { response: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }) };
  const membership = user.memberships.find((item) => item.organization.id === organizationId);
  if (!membership || !canViewSecurityAudit(membership.role)) {
    return { response: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }) };
  }
  return { user };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const organizationId = url.searchParams.get("organizationId")?.trim() ?? "";
    if (!organizationId || organizationId.length > 64) {
      return NextResponse.json({ error: "INVALID_ORGANIZATION" }, { status: 400 });
    }
    const auth = await authorizedOrganization(organizationId);
    if ("response" in auth) return auth.response;
    const rate = await consumeRateLimit("security-sessions:user:" + auth.user.id, 60, 15 * 60 * 1000);
    if (!rate.allowed) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });

    const sessions = await prisma.authSession.findMany({
      where: { user: { memberships: { some: { organizationId } } } },
      orderBy: { createdAt: "desc" },
      take: MAX_SESSIONS,
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
        user: { select: { id: true, name: true } },
      },
    });
    const now = Date.now();
    return NextResponse.json({
      sessions: sessions.map((session) => ({
        id: session.id,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        revokedAt: session.revokedAt,
        status: session.revokedAt ? "revoked" : session.expiresAt.getTime() <= now ? "expired" : "active",
        user: session.user,
      })),
      truncated: sessions.length === MAX_SESSIONS,
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "FORBIDDEN_ORIGIN" }, { status: 403 });
  }
  try {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return NextResponse.json({ error: "INVALID_BODY" }, { status: parsed.reason === "too_large" ? 413 : 400 });
    const body = parsed.value && typeof parsed.value === "object" && !Array.isArray(parsed.value)
      ? parsed.value as Record<string, unknown>
      : {};
    const organizationId = typeof body.organizationId === "string" ? body.organizationId.trim() : "";
    const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
    if (!organizationId || organizationId.length > 64 || !sessionId || sessionId.length > 64) {
      return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    }
    const auth = await authorizedOrganization(organizationId);
    if ("response" in auth) return auth.response;
    const rate = await consumeRateLimit("security-session-revoke:user:" + auth.user.id, 20, 15 * 60 * 1000);
    if (!rate.allowed) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });

    const target = await prisma.authSession.findFirst({
      where: { id: sessionId, user: { memberships: { some: { organizationId } } } },
      select: { id: true, userId: true, revokedAt: true },
    });
    if (!target) return NextResponse.json({ error: "SESSION_NOT_FOUND" }, { status: 404 });
    if (target.revokedAt) return NextResponse.json({ error: "SESSION_ALREADY_REVOKED" }, { status: 409 });

    const revokedAt = new Date();
    const result = await prisma.authSession.updateMany({
      where: { id: target.id, userId: target.userId, revokedAt: null },
      data: { revokedAt },
    });
    if (result.count !== 1) return NextResponse.json({ error: "SESSION_ALREADY_REVOKED" }, { status: 409 });

    await prisma.auditLog.create({
      data: {
        organizationId,
        userId: auth.user.id,
        action: "auth.session_revoked",
        entityType: "session",
        entityId: target.id,
        metadata: { method: "administrator", outcome: "success" },
      },
    });
    return NextResponse.json({ success: true, revokedAt });
  } catch {
    return NextResponse.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
  }
}
