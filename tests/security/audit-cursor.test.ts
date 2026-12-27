import test from "node:test";
import assert from "node:assert/strict";
import { parseAuditCursor } from "../../lib/security/audit-cursor";

test("accepts the first audit page without a cursor", () => {
  assert.deepEqual(parseAuditCursor(null, null), { valid: true });
});

test("accepts a complete timestamp and id cursor", () => {
  const result = parseAuditCursor("2026-12-28T10:00:00.000Z", "audit_123");
  assert.equal(result.valid, true);
  if (result.valid) {
    assert.equal(result.before?.toISOString(), "2026-12-28T10:00:00.000Z");
    assert.equal(result.beforeId, "audit_123");
  }
});

test("rejects incomplete, invalid and oversized cursors", () => {
  assert.deepEqual(parseAuditCursor("2026-12-28T10:00:00.000Z", null), { valid: false });
  assert.deepEqual(parseAuditCursor(null, "audit_123"), { valid: false });
  assert.deepEqual(parseAuditCursor("not-a-date", "audit_123"), { valid: false });
  assert.deepEqual(parseAuditCursor("2026-12-28T10:00:00.000Z", "x".repeat(65)), { valid: false });
});
