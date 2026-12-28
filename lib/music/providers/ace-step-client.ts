import "server-only";
import { buildAceStepReleasePayload, type AceStepReleasePayload, type AceStepReleaseTask, parseAceStepReleaseResponse } from "@/lib/music/providers/ace-step";
import type { MusicBrief } from "@/lib/music/brief";

export type AceStepTaskResult =
  | { status: "queued" | "processing" }
  | { status: "succeeded"; audioPath: string; metadata: Record<string, unknown> }
  | { status: "failed"; error: string };

type AceStepConfig = { baseUrl: string; apiKey: string | null };

function getConfig(): AceStepConfig | null {
  const rawUrl = process.env.ACESTEP_API_URL?.trim();
  if (!rawUrl) return null;
  let url: URL;
  try { url = new URL(rawUrl); } catch { return null; }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && local)) return null;
  if (url.username || url.password || url.search || url.hash) return null;
  return {
    baseUrl: url.toString().replace(/\/$/, ""),
    apiKey: process.env.ACESTEP_API_KEY?.trim() || null,
  };
}

function safeAudioPath(value: unknown): string {
  if (typeof value !== "string" || value.length > 4096 || !value.startsWith("/v1/audio?")) {
    throw new Error("ACE_STEP_INVALID_AUDIO_PATH");
  }
  const parsed = new URL(value, "https://ace-step.invalid");
  if (parsed.origin !== "https://ace-step.invalid" || parsed.pathname !== "/v1/audio" || !parsed.searchParams.has("path")) {
    throw new Error("ACE_STEP_INVALID_AUDIO_PATH");
  }
  return value;
}

async function requestJson<T>(config: AceStepConfig, path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (config.apiKey) headers.set("Authorization", `Bearer ${config.apiKey}`);
  const response = await fetch(`${config.baseUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error(`ACE_STEP_HTTP_${response.status}`);
  return response.json() as Promise<T>;
}

export function isAceStepConfigured(): boolean {
  return getConfig() !== null;
}

/** Server-side HTTP client for the official ACE-Step 1.5 REST API. */
export class AceStepClient {
  private readonly config: AceStepConfig;

  constructor(config = getConfig()) {
    if (!config) throw new Error("ACE_STEP_NOT_CONFIGURED");
    this.config = config;
  }

  async health(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/health`, {
        headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {},
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8_000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async submit(brief: MusicBrief): Promise<AceStepReleaseTask> {
    const payload: AceStepReleasePayload = buildAceStepReleasePayload(brief);
    const result = await requestJson<unknown>(this.config, "/release_task", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return parseAceStepReleaseResponse(result);
  }

  async query(taskId: string): Promise<AceStepTaskResult> {
    if (!/^[a-zA-Z0-9_-]{8,255}$/.test(taskId)) throw new Error("ACE_STEP_INVALID_TASK_ID");
    const result = await requestJson<unknown>(this.config, "/query_result", {
      method: "POST",
      body: JSON.stringify({ task_id_list: [taskId] }),
    });
    if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("ACE_STEP_INVALID_RESPONSE");
    const envelope = result as { code?: unknown; error?: unknown; data?: unknown };
    if (envelope.code !== 200 || envelope.error != null || !Array.isArray(envelope.data)) {
      throw new Error("ACE_STEP_QUERY_REJECTED");
    }
    const row = envelope.data.find((item) => item && typeof item === "object" && (item as Record<string, unknown>).task_id === taskId) as Record<string, unknown> | undefined;
    if (!row) throw new Error("ACE_STEP_TASK_NOT_FOUND");
    if (row.status === 0 || row.status === "queued" || row.status === "running") return { status: row.status === "queued" ? "queued" : "processing" };
    if (row.status === 2 || row.status === "failed") {
      return { status: "failed", error: typeof row.error === "string" ? row.error.slice(0, 500) : "ACE_STEP_GENERATION_FAILED" };
    }
    if (row.status !== 1 && row.status !== "succeeded") throw new Error("ACE_STEP_INVALID_TASK_STATUS");
    let resultItems: unknown;
    try {
      resultItems = typeof row.result === "string" ? JSON.parse(row.result) : row.result;
    } catch {
      throw new Error("ACE_STEP_INVALID_RESULT_JSON");
    }
    if (!Array.isArray(resultItems) || !resultItems.length || !resultItems[0] || typeof resultItems[0] !== "object") {
      throw new Error("ACE_STEP_INVALID_RESULT");
    }
    const first = resultItems[0] as Record<string, unknown>;
    return {
      status: "succeeded",
      audioPath: safeAudioPath(first.file),
      metadata: first.metas && typeof first.metas === "object" && !Array.isArray(first.metas)
        ? first.metas as Record<string, unknown>
        : {},
    };
  }

  async download(audioPath: string): Promise<Response> {
    const safePath = safeAudioPath(audioPath);
    const response = await fetch(`${this.config.baseUrl}${safePath}`, {
      headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {},
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok || !response.body) throw new Error(`ACE_STEP_AUDIO_HTTP_${response.status}`);
    const contentType = response.headers.get("content-type") || "audio/mpeg";
    if (!contentType.startsWith("audio/") && contentType !== "application/octet-stream") {
      throw new Error("ACE_STEP_INVALID_AUDIO_CONTENT_TYPE");
    }
    return response;
  }
}
