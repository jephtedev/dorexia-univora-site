import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { canViewSecurityAudit } from "@/lib/security/audit-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PAGE_SIZE = 50;

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.emailVerified) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const rate = await consumeRateLimit("security-audit:user:" + user.id, 120, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "RATE_LIMITED" }, {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      });
    }

    const url = new URL(request.url);
    const organizationId = url.searchParams.get("organizationId")?.trim() ?? "";
    if (!organizationId || organizationId.length > 64) {
      return NextResponse.json({ error: "INVALID_ORGANIZATION" }, { status: 400 });
    }

    const membership = user.memberships.find(
      (item) => item.organization.id === organizationId,
    );
    if (!membership || !canViewSecurityAudit(membership.role)) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const rawLimit = url.searchParams.get("limit");
    const parsedLimit = rawLimit === null ? 20 : Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_PAGE_SIZE) {
      return NextResponse.json({ error: "INVALID_LIMIT", max: MAX_PAGE_SIZE }, { status: 400 });
    }

    const rawBefore = url.searchParams.get("before");
    const beforeId = url.searchParams.get("beforeId");
    let before: Date | undefined;
    if ((rawBefore === null) !== (beforeId === null)) {
      return NextResponse.json({ error: "INVALID_CURSOR" }, { status: 400 });
    }
    if (rawBefore !== null) {
      before = new Date(rawBefore);
      if (!Number.isFinite(before.getTime()) || !beforeId || beforeId.length > 64) {
        return NextResponse.json({ error: "INVALID_CURSOR" }, { status: 400 });
      }
    }

    const events = await prisma.auditLog.findMany({
      where: {
        organizationId,
        ...(before && beforeId ? {
          OR: [
            { createdAt: { lt: before } },
            { createdAt: before, id: { lt: beforeId } },
          ],
        } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: parsedLimit + 1,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        metadata: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
    });

    const hasMore = events.length > parsedLimit;
    const page = events.slice(0, parsedLimit);
    const items = page.map((event) => {
      const metadata = event.metadata && typeof event.metadata === "object" && !Array.isArray(event.metadata)
        ? event.metadata as Record<string, unknown>
        : {};
      // Return only explicitly safe audit attributes; never expose arbitrary metadata.
      const safeMetadata: Record<string, string> = {};
      for (const key of ["method", "outcome", "reason"] as const) {
        if (typeof metadata[key] === "string" && metadata[key].length <= 80) {
          safeMetadata[key] = metadata[key] as string;
        }
      }
      return {
        id: event.id,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        metadata: safeMetadata,
        createdAt: event.createdAt,
        actor: event.user ? { id: event.user.id, name: event.user.name } : null,
      };
    });

    return NextResponse.json({
      organizationId,
      items,
      nextBefore: hasMore && page.length > 0 ? page[page.length - 1].createdAt.toISOString() : null,
      nextBeforeId: hasMore && page.length > 0 ? page[page.length - 1].id : null,
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch {
    return NextResponse.json({ error: "SERVICE_UNAVAILABLE" }, { status: 503 });
  }
}
