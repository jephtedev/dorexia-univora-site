import test from "node:test";
import assert from "node:assert/strict";
import { canViewSecurityAudit } from "../../lib/security/audit-access";

test("allows only organization owners and administrators to inspect security audit logs", () => {
  assert.equal(canViewSecurityAudit("OWNER"), true);
  assert.equal(canViewSecurityAudit("ADMIN"), true);
  assert.equal(canViewSecurityAudit("ACCOUNTANT"), false);
  assert.equal(canViewSecurityAudit("SALES"), false);
  assert.equal(canViewSecurityAudit("INVENTORY"), false);
  assert.equal(canViewSecurityAudit("VIEWER"), false);
  assert.equal(canViewSecurityAudit(undefined), false);
});
