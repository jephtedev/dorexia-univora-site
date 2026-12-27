import { createHmac, timingSafeEqual } from "node:crypto";

const ALLOWED = {
  mode: new Set(["song", "instrumental"]),
  genre: new Set(["afropop", "gospel", "pop", "rnb", "acoustic", "cinematic", "electronic", "jazz", "classical", "ambient", "custom"]),
  mood: new Set(["joyful", "hopeful", "emotional", "peaceful", "energetic", "epic", "reflective"]),
  language: new Set(["fr", "ln", "en", "multi", "instrumental", "other"]),
  vocalStyle: new Set(["warm", "soft", "powerful", "choir", "duet", "youthful"])
};

const POLICY = [
  ["contenu d’horreur", /\b(horreur|horrifique|epouvante|terreur|gore|slasher|horror|torture|zombie)\b/i],
  ["nudité ou contenu pornographique / sexuel", /\b(porn(?:o|ographie|ographique)?|pornographic|nudite|naked|nudity|topless|sexe|sexuel(le|s)?|sexual|erotique|erotic|strip[- ]?tease|prostitution|adult content|contenu sexuel)\b/i],
  ["contenu centré sur la guerre", /\b(guerre(s)?|war(fare)?|bataille rangee|champ de bataille|soldat(s)?|armee(s)?|militaire(s)?|bombardement(s)?|invasion(s)?|massacre(s)?|war movie|war series|film de guerre|serie de guerre)\b/i]
];

export function normalizeText(value) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function findEditorialViolation(brief) {
  const text = normalizeText([brief?.prompt, brief?.lyrics].filter(Boolean).join(" "));
  return POLICY.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

export function validateMusicBrief(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Le brief doit être un objet JSON." };
  }
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  if (!prompt || prompt.length > 1800) return { ok: false, error: "La description est obligatoire (1 à 1800 caractères)." };
  const mode = input.mode;
  if (!ALLOWED.mode.has(mode)) return { ok: false, error: "Mode musical invalide." };
  const genre = input.genre;
  const mood = input.mood;
  const language = input.language;
  const vocalStyle = input.vocalStyle;
  if (!ALLOWED.genre.has(genre) || !ALLOWED.mood.has(mood) || !ALLOWED.language.has(language) || (mode === "song" && !ALLOWED.vocalStyle.has(vocalStyle))) {
    return { ok: false, error: "Un ou plusieurs paramètres musicaux sont invalides." };
  }
  const durationSeconds = Number(input.durationSeconds);
  const tempoBpm = Number(input.tempoBpm);
  if (!Number.isInteger(durationSeconds) || durationSeconds < 30 || durationSeconds > 300) {
    return { ok: false, error: "La durée doit être comprise entre 30 et 300 secondes." };
  }
  if (!Number.isInteger(tempoBpm) || tempoBpm < 50 || tempoBpm > 200) {
    return { ok: false, error: "Le tempo doit être compris entre 50 et 200 BPM." };
  }
  const lyrics = typeof input.lyrics === "string" ? input.lyrics.trim() : "";
  if (lyrics.length > 4500) return { ok: false, error: "Les paroles ne peuvent pas dépasser 4500 caractères." };
  if (mode === "song" && language === "instrumental") return { ok: false, error: "Une chanson chantée doit avoir une langue de chant." };
  return {
    ok: true,
    value: {
      product: "UNIVORA Music",
      mode,
      prompt,
      genre,
      mood,
      language: mode === "instrumental" ? "instrumental" : language,
      durationSeconds,
      tempoBpm,
      vocalStyle: mode === "instrumental" ? null : vocalStyle,
      lyrics: mode === "instrumental" ? "" : lyrics
    }
  };
}

export function verifyAccessToken(token, env = process.env, nowSeconds = Math.floor(Date.now() / 1000)) {
  const secret = env.UNIVORA_AUTH_JWT_SECRET;
  if (!secret || secret.length < 32 || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  let header, payload;
  try {
    header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
  } catch { return null; }
  if (!header || typeof header !== "object" || Array.isArray(header) || !payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  if (header.alg !== "HS256" || header.typ !== "JWT") return null;
  const expected = createHmac("sha256", secret).update(headerPart + "." + payloadPart).digest();
  let actual;
  try { actual = Buffer.from(signaturePart, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  if (!Number.isFinite(payload.exp) || payload.exp <= nowSeconds) return null;
  if (payload.nbf != null && (!Number.isFinite(payload.nbf) || payload.nbf > nowSeconds)) return null;
  if (env.UNIVORA_AUTH_JWT_ISSUER && payload.iss !== env.UNIVORA_AUTH_JWT_ISSUER) return null;
  if (env.UNIVORA_AUTH_JWT_AUDIENCE && payload.aud !== env.UNIVORA_AUTH_JWT_AUDIENCE && !(Array.isArray(payload.aud) && payload.aud.includes(env.UNIVORA_AUTH_JWT_AUDIENCE))) return null;
  if (typeof payload.sub !== "string" || !payload.sub.trim()) return null;
  return { userId: payload.sub, claims: payload };
}
