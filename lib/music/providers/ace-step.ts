import type { MusicBrief } from "@/lib/music/brief";

/**
 * Request shape documented by ACE-Step 1.5's self-hosted REST API.
 * This module only translates/validates data; it does not activate a provider,
 * perform network requests, or expose an API key.
 */
export interface AceStepReleasePayload {
  prompt: string;
  lyrics: string;
  vocal_language?: string;
  audio_format: "mp3";
  thinking: true;
  audio_duration: number;
  bpm: number;
  task_type: "text2music";
}

export interface AceStepReleaseTask {
  taskId: string;
  status: "queued" | "processing";
}

function languageCode(language: MusicBrief["language"]): string | undefined {
  switch (language) {
    case "fr": return "fr";
    case "ln": return "ln";
    case "en": return "en";
    case "multi": return "multi";
    default: return undefined;
  }
}

/** Converts a validated UNIVORA brief into ACE-Step's documented JSON request. */
export function buildAceStepReleasePayload(brief: MusicBrief): AceStepReleasePayload {
  const vocalDirection = brief.mode === "instrumental"
    ? "instrumental, no vocals"
    : `${brief.vocalStyle ?? "warm"} lead vocals`;
  const prompt = [
    brief.genre,
    brief.mood,
    vocalDirection,
    brief.prompt,
  ].filter(Boolean).join(", ");

  return {
    prompt,
    lyrics: brief.mode === "instrumental" ? "" : brief.lyrics,
    ...(brief.mode === "song" && languageCode(brief.language)
      ? { vocal_language: languageCode(brief.language) }
      : {}),
    audio_format: "mp3",
    thinking: true,
    audio_duration: brief.durationSeconds,
    bpm: brief.tempoBpm,
    task_type: "text2music",
  };
}

/** Parses ACE-Step's standard response wrapper without trusting provider data. */
export function parseAceStepReleaseResponse(input: unknown): AceStepReleaseTask {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("ACE_STEP_INVALID_RESPONSE");
  }

  const envelope = input as {
    code?: unknown;
    error?: unknown;
    data?: unknown;
  };

  if (envelope.code !== 200 || envelope.error != null) {
    throw new Error("ACE_STEP_REQUEST_REJECTED");
  }
  if (!envelope.data || typeof envelope.data !== "object" || Array.isArray(envelope.data)) {
    throw new Error("ACE_STEP_INVALID_RESPONSE");
  }

  const data = envelope.data as Record<string, unknown>;
  if (typeof data.task_id !== "string" ||
      data.task_id.length < 8 ||
      data.task_id.length > 255 ||
      !/^[a-zA-Z0-9_-]+$/.test(data.task_id)) {
    throw new Error("ACE_STEP_INVALID_TASK_ID");
  }

  const status = data.status;
  if (status !== "queued" && status !== "processing" && status !== "running") {
    throw new Error("ACE_STEP_INVALID_TASK_STATUS");
  }

  return {
    taskId: data.task_id,
    status: status === "queued" ? "queued" : "processing",
  };
}
