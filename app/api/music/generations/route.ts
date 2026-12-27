import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/auth/request-body";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { findMusicPolicyViolation, validateMusicBrief } from "@/lib/music/brief";
import { getMusicProvider } from "@/lib/music/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    // Fail closed until a concrete provider, persistent queue, private media storage,
    // quotas and explicit per-generation cost approval are implemented.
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
