import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getCurrentUser, revokeCurrentSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "Requête non autorisée." }, { status: 403 });
  }

  try {
    // Capture only the authenticated identity and organization IDs before revocation.
    // The session token, IP address and browser fingerprint are never written to the audit log.
    const user = await getCurrentUser();
    await revokeCurrentSession();

    if (user?.memberships.length) {
      try {
        await prisma.auditLog.createMany({
          data: user.memberships.map(({ organization }) => ({
            organizationId: organization.id,
            userId: user.id,
            action: "auth.logout",
            entityType: "user",
            entityId: user.id,
            metadata: { method: "session", outcome: "success" },
          })),
        });
      } catch {
        // A failed audit write must never prevent the user from being logged out.
      }
    }

    return NextResponse.json({ message: "Déconnexion réussie." });
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
