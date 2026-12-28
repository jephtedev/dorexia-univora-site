import test from "node:test";
import assert from "node:assert/strict";
import { hashMusicWorkerLeaseToken } from "../../lib/music/worker-queue";

test("worker lease tokens are stored as deterministic SHA-256 digests", () => {
  const token = "a".repeat(48);
  const digest = hashMusicWorkerLeaseToken(token);
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.equal(digest, hashMusicWorkerLeaseToken(token));
  assert.notEqual(digest, token);
});

test("different lease tokens produce different digests", () => {
  assert.notEqual(
    hashMusicWorkerLeaseToken("a".repeat(48)),
    hashMusicWorkerLeaseToken("b".repeat(48)),
  );
});
