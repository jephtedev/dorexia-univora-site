export type MusicMode = "song" | "instrumental";

export interface MusicBrief {
  product: "UNIVORA Music";
  mode: MusicMode;
  prompt: string;
  genre: string;
  mood: string;
  language: string;
  durationSeconds: number;
  tempoBpm: number;
  vocalStyle: string | null;
  lyrics: string;
}

const MODES = new Set(["song", "instrumental"]);
const GENRES = new Set(["afropop", "gospel", "pop", "rnb", "acoustic", "cinematic", "electronic", "jazz", "classical", "ambient", "custom"]);
const MOODS = new Set(["joyful", "hopeful", "emotional", "peaceful", "energetic", "epic", "reflective"]);
const LANGUAGES = new Set(["fr", "ln", "en", "multi", "instrumental", "other"]);
const VOCAL_STYLES = new Set(["warm", "soft", "powerful", "choir", "duet", "youthful"]);

const POLICY: Array<[string, RegExp]> = [
  ["contenu d’horreur", /\b(horreur|horrifique|epouvante|terreur|gore|slasher|horror|torture|zombie)\b/i],
  ["nudité ou contenu pornographique / sexuel", /\b(porn(?:o|ographie|ographique)?|pornographic|nudite|naked|nudity|topless|sexe|sexuel(le|s)?|sexual|erotique|erotic|strip[- ]?tease|prostitution|adult content|contenu sexuel)\b/i],
  ["contenu centré sur la guerre", /\b(guerre(s)?|war(fare)?|bataille rangee|champ de bataille|soldat(s)?|armee(s)?|militaire(s)?|bombardement(s)?|invasion(s)?|massacre(s)?|war movie|war series|film de guerre|serie de guerre)\b/i],
];

export function normalizeMusicText(value: unknown): string {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function findMusicPolicyViolation(brief: Partial<MusicBrief>): string | null {
  const text = normalizeMusicText([brief.prompt, brief.lyrics].filter(Boolean).join(" "));
  return POLICY.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

export function validateMusicBrief(input: unknown):
  | { ok: true; value: MusicBrief }
  | { ok: false; message: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, message: "Le brief doit être un objet JSON." };
  }
  const data = input as Record<string, unknown>;
  const prompt = typeof data.prompt === "string" ? data.prompt.trim() : "";
  if (!prompt || prompt.length > 1800) return { ok: false, message: "La description est obligatoire (1 à 1800 caractères)." };
  const mode = data.mode;
  const genre = data.genre;
  const mood = data.mood;
  const language = data.language;
  const vocalStyle = data.vocalStyle;
  if (typeof mode !== "string" || !MODES.has(mode)) return { ok: false, message: "Mode musical invalide." };
  if (typeof genre !== "string" || !GENRES.has(genre) ||
      typeof mood !== "string" || !MOODS.has(mood) ||
      typeof language !== "string" || !LANGUAGES.has(language) ||
      (mode === "song" && (typeof vocalStyle !== "string" || !VOCAL_STYLES.has(vocalStyle)))) {
    return { ok: false, message: "Un ou plusieurs paramètres musicaux sont invalides." };
  }
  const durationSeconds = Number(data.durationSeconds);
  const tempoBpm = Number(data.tempoBpm);
  if (!Number.isInteger(durationSeconds) || durationSeconds < 30 || durationSeconds > 300) {
    return { ok: false, message: "La durée doit être comprise entre 30 et 300 secondes." };
  }
  if (!Number.isInteger(tempoBpm) || tempoBpm < 50 || tempoBpm > 200) {
    return { ok: false, message: "Le tempo doit être compris entre 50 et 200 BPM." };
  }
  const lyrics = typeof data.lyrics === "string" ? data.lyrics.trim() : "";
  if (lyrics.length > 4500) return { ok: false, message: "Les paroles ne peuvent pas dépasser 4500 caractères." };
  if (mode === "song" && language === "instrumental") {
    return { ok: false, message: "Une chanson chantée doit avoir une langue de chant." };
  }
  return {
    ok: true,
    value: {
      product: "UNIVORA Music",
      mode: mode as MusicMode,
      prompt,
      genre,
      mood,
      language: mode === "instrumental" ? "instrumental" : language,
      durationSeconds,
      tempoBpm,
      vocalStyle: mode === "instrumental" ? null : vocalStyle as string,
      lyrics: mode === "instrumental" ? "" : lyrics,
    },
  };
}
