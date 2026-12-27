import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { findMusicPolicyViolation, validateMusicBrief } from "@/lib/music/brief";
import { getMusicProvider } from "@/lib/music/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.emailVerified) {
      return NextResponse.json({ error: "UNAUTHORIZED", message: "Connectez-vous avec une adresse e-mail vérifiée pour consulter votre bibliothèque musicale." }, { status: 401 });
    }

    const rate = await consumeRateLimit("music-history:user:" + user.id, 60, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "RATE_LIMITED", message: "Trop de consultations. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds), "Cache-Control": "no-store" } },
      );
    }

    const url = new URL(request.url);
    const rawLimit = url.searchParams.get("limit");
    const rawOffset = url.searchParams.get("offset");
    const limit = rawLimit === null ? 20 : Number(rawLimit);
    const offset = rawOffset === null ? 0 : Number(rawOffset);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50 ||
        !Number.isInteger(offset) || offset < 0 || offset > 5000) {
      return NextResponse.json({ error: "INVALID_PAGINATION", message: "Pagination invalide (limit: 1–50, offset: 0–5000)." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    const rows = await prisma.musicGeneration.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: offset,
      take: limit + 1,
      select: {
        id: true,
        status: true,
        brief: true,
        estimatedAmount: true,
        currency: true,
        failureCode: true,
        queuedAt: true,
        startedAt: true,
        completedAt: true,
        createdAt: true,
      },
    });
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((row) => ({
      ...row,
      estimatedAmount: row.estimatedAmount?.toString() ?? null,
    }));

    return NextResponse.json({
      items,
      pagination: { limit, offset, hasMore, nextOffset: hasMore ? offset + limit : null },
    }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  } catch {
    return NextResponse.json({ error: "SERVICE_UNAVAILABLE", message: "Bibliothèque musicale temporairement indisponible." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "ORIGIN_NOT_ALLOWED", message: "Requête non autorisée." }, { status: 403 });
  }

  try {
    const user = await getCurrentUser();
    if (!user || !user.emailVerified) {
      return NextResponse.json({ error: "UNAUTHORIZED", message: "Connectez-vous avec une adresse e-mail vérifiée pour utiliser UNIVORA Music." }, { status: 401 });
    }

    const rate = await consumeRateLimit("music-generation:user:" + user.id, 6, 60 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "RATE_LIMITED", message: "La limite de demandes de préparation est atteinte. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      );
    }

    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "UNSUPPORTED_MEDIA_TYPE", message: "Envoyez un corps application/json." }, { status: 415 });
    }
    const parsed = await readJsonBody(request, 16 * 1024);
    if (!parsed.ok) {
      return NextResponse.json(
        { error: "INVALID_REQUEST", message: parsed.reason === "too_large" ? "Corps de requête trop volumineux." : "Corps JSON invalide." },
        { status: parsed.reason === "too_large" ? 413 : 400 },
      );
    }

    const validation = validateMusicBrief(parsed.value);
    if (!validation.ok) {
      return NextResponse.json({ error: "INVALID_MUSIC_BRIEF", message: validation.message }, { status: 422 });
    }
    const violation = findMusicPolicyViolation(validation.value);
    if (violation) {
      return NextResponse.json({
        error: "EDITORIAL_POLICY_BLOCK",
        message: "Cette demande ne respecte pas la charte éditoriale UNIVORA Studio.",
        reason: violation,
      }, { status: 422 });
    }

    const provider = getMusicProvider();
    // Fail closed until provider execution, private storage, quotas and explicit
    // per-generation cost approval are all implemented and verified.
    if (!provider) return NextResponse.json({
      error: "MUSIC_PROVIDER_NOT_CONFIGURED",
      message: "Le moteur de génération musicale n'est pas encore activé. Aucune tâche ni dépense n'a été créée.",
      generationEnabled: false,
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({
      error: "GENERATION_PIPELINE_NOT_READY",
      message: "Le fournisseur est enregistré, mais la file de production, le stockage privé et le consentement tarifaire ne sont pas encore prêts. Aucune tâche ni dépense n'a été créée.",
      generationEnabled: false,
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "SERVICE_UNAVAILABLE", message: "Service temporairement indisponible." }, { status: 503 });
  }
}
