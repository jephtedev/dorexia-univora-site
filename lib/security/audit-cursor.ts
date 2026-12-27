export type AuditCursorResult =
  | { valid: true; before?: Date; beforeId?: string }
  | { valid: false };

export function parseAuditCursor(
  rawBefore: string | null,
  beforeId: string | null,
): AuditCursorResult {
  if ((rawBefore === null) !== (beforeId === null)) return { valid: false };
  if (rawBefore === null) return { valid: true };

  const before = new Date(rawBefore);
  if (!Number.isFinite(before.getTime()) || !beforeId || beforeId.length > 64) {
    return { valid: false };
  }

  return { valid: true, before, beforeId };
}
