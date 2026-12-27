import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { findEditorialViolation, validateMusicBrief, verifyAccessToken } from "./core.mjs";

const PORT = Number(process.env.PORT || 8787);
const MAX_BODY_BYTES = 16 * 1024;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const buckets = new Map();

function send(res, status, payload, origin = "") {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
    ...(origin ? { "access-control-allow-origin": origin, "vary": "Origin" } : {})
  });
  res.end(JSON.stringify(payload));
}

function allowedOrigin(origin) {
  const allowed = (process.env.UNIVORA_ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return origin && allowed.includes(origin) ? origin : "";
}

function rateAllowed(key, now = Date.now()) {
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  current.count += 1;
  return current.count <= MAX_REQUESTS_PER_WINDOW;
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("Corps de requête trop volumineux."), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Object.assign(new Error("JSON invalide."), { status: 400 }); }
}

function bearer(req) {
  const value = req.headers.authorization || "";
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(value);
  return match?.[1] || "";
}

export function createMusicApiServer() {
  return createServer(async (req, res) => {
    const requestId = randomUUID();
    const origin = req.headers.origin || "";
    const corsOrigin = allowedOrigin(origin);
    if (origin && !corsOrigin) return send(res, 403, { error: "ORIGIN_NOT_ALLOWED", requestId });
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": corsOrigin,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "Authorization, Content-Type",
        "access-control-max-age": "600",
        "vary": "Origin"
      });
      return res.end();
    }
    const url = new URL(req.url || "/", "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { service: "UNIVORA Music API", status: "ready", generationEnabled: false, requestId }, corsOrigin);
    }
    if (req.method === "GET" && url.pathname === "/v1/music/capabilities") {
      return send(res, 200, {
        product: "UNIVORA Music",
        modes: ["song", "instrumental"],
        limits: { minDurationSeconds: 30, maxDurationSeconds: 300, minTempoBpm: 50, maxTempoBpm: 200 },
        provider: { configured: false, generationEnabled: false },
        billing: { enabled: false, automaticCharges: false },
        requestId
      }, corsOrigin);
    }
    if (req.method !== "POST" || url.pathname !== "/v1/music/generations") {
      return send(res, 404, { error: "NOT_FOUND", requestId }, corsOrigin);
    }
    const identity = verifyAccessToken(bearer(req));
    if (!identity) return send(res, 401, { error: "UNAUTHORIZED", message: "Une session utilisateur valide est nécessaire.", requestId }, corsOrigin);
    if (!rateAllowed(identity.userId)) return send(res, 429, { error: "RATE_LIMITED", message: "Trop de demandes. Réessayez dans une minute.", requestId }, corsOrigin);
    if (!String(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
      return send(res, 415, { error: "UNSUPPORTED_MEDIA_TYPE", message: "Envoyez un corps application/json.", requestId }, corsOrigin);
    }
    let body;
    try { body = await readJson(req); }
    catch (error) { return send(res, error.status || 400, { error: "INVALID_REQUEST", message: error.message, requestId }, corsOrigin); }
    const validated = validateMusicBrief(body);
    if (!validated.ok) return send(res, 422, { error: "INVALID_MUSIC_BRIEF", message: validated.error, requestId }, corsOrigin);
    const violation = findEditorialViolation(validated.value);
    if (violation) return send(res, 422, { error: "EDITORIAL_POLICY_BLOCK", message: "Cette demande ne respecte pas la charte éditoriale UNIVORA Studio.", reason: violation, requestId }, corsOrigin);
    // Deliberately fail closed until a provider adapter, queue, storage and billing consent flow are installed.
    return send(res, 503, {
      error: "MUSIC_PROVIDER_NOT_CONFIGURED",
      message: "Le moteur de génération musicale n'est pas encore activé. Aucune tâche ni dépense n'a été créée.",
      generationEnabled: false,
      requestId
    }, corsOrigin);
  });
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  createMusicApiServer().listen(PORT, "0.0.0.0", () => {
    process.stdout.write("UNIVORA Music API listening on port " + PORT + "\n");
  });
}
