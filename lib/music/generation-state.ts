export const MUSIC_GENERATION_STATUSES = [
  "QUEUED",
  "PROCESSING",
  "SUCCEEDED",
  "FAILED",
  "CANCELLED",
] as const;

export type MusicGenerationStatus = (typeof MUSIC_GENERATION_STATUSES)[number];

const ALLOWED_TRANSITIONS: Record<MusicGenerationStatus, readonly MusicGenerationStatus[]> = {
  QUEUED: ["PROCESSING", "FAILED", "CANCELLED"],
  PROCESSING: ["SUCCEEDED", "FAILED", "CANCELLED"],
  SUCCEEDED: [],
  FAILED: [],
  CANCELLED: [],
};

/**
 * Returns true only for a forward lifecycle transition.
 * Terminal states cannot be reopened, and duplicate callbacks are not transitions.
 */
export function canTransitionMusicGeneration(
  current: MusicGenerationStatus,
  next: MusicGenerationStatus,
): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

/** Runtime guard for untrusted provider callbacks and persisted values. */
export function isMusicGenerationStatus(value: unknown): value is MusicGenerationStatus {
  return typeof value === "string" &&
    (MUSIC_GENERATION_STATUSES as readonly string[]).includes(value);
}
