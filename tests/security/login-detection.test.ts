import test from "node:test";
import assert from "node:assert/strict";
import { shouldRaiseLoginAlert } from "../../lib/security/login-detection";

test("raises an alert after five failed attempts in the observation window", () => {
  assert.equal(shouldRaiseLoginAlert(4, false), false);
  assert.equal(shouldRaiseLoginAlert(5, false), true);
  assert.equal(shouldRaiseLoginAlert(8, false), true);
});

test("does not duplicate an alert or accept invalid counts", () => {
  assert.equal(shouldRaiseLoginAlert(5, true), false);
  assert.equal(shouldRaiseLoginAlert(-1, false), false);
  assert.equal(shouldRaiseLoginAlert(4.5, false), false);
});
