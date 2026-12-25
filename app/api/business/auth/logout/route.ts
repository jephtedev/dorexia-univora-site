import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { revokeCurrentSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ message: "Requête non autorisée." }, { status: 403 });
  }

  try {
    await revokeCurrentSession();
    return NextResponse.json({ message: "Déconnexion réussie." });
  } catch {
    return NextResponse.json({ message: "Service temporairement indisponible." }, { status: 503 });
  }
}
