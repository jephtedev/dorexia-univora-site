import test from "node:test";
import assert from "node:assert/strict";
import {
  canTransitionMusicGeneration,
  isMusicGenerationStatus,
} from "../../lib/music/generation-state";

test("allows only forward music generation lifecycle transitions", () => {
  assert.equal(canTransitionMusicGeneration("QUEUED", "PROCESSING"), true);
  assert.equal(canTransitionMusicGeneration("QUEUED", "CANCELLED"), true);
  assert.equal(canTransitionMusicGeneration("PROCESSING", "SUCCEEDED"), true);
  assert.equal(canTransitionMusicGeneration("PROCESSING", "FAILED"), true);
});

test("prevents skipping processing and reopening terminal states", () => {
  assert.equal(canTransitionMusicGeneration("QUEUED", "SUCCEEDED"), false);
  assert.equal(canTransitionMusicGeneration("SUCCEEDED", "PROCESSING"), false);
  assert.equal(canTransitionMusicGeneration("FAILED", "QUEUED"), false);
  assert.equal(canTransitionMusicGeneration("CANCELLED", "SUCCEEDED"), false);
});

test("rejects duplicate state callbacks", () => {
  assert.equal(canTransitionMusicGeneration("QUEUED", "QUEUED"), false);
  assert.equal(canTransitionMusicGeneration("PROCESSING", "PROCESSING"), false);
});

test("validates untrusted status values", () => {
  assert.equal(isMusicGenerationStatus("PROCESSING"), true);
  assert.equal(isMusicGenerationStatus("SUCCEEDED"), true);
  assert.equal(isMusicGenerationStatus("RUNNING"), false);
  assert.equal(isMusicGenerationStatus(null), false);
  assert.equal(isMusicGenerationStatus({ status: "FAILED" }), false);
});
