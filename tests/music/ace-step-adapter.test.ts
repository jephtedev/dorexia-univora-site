import test from "node:test";
import assert from "node:assert/strict";
import { buildAceStepReleasePayload, parseAceStepReleaseResponse } from "../../lib/music/providers/ace-step";
import type { MusicBrief } from "../../lib/music/brief";

const song: MusicBrief = {
  product: "UNIVORA Music",
  mode: "song",
  prompt: "Une chanson lumineuse sur l'amitié",
  genre: "afropop",
  mood: "hopeful",
  language: "fr",
  durationSeconds: 120,
  tempoBpm: 108,
  vocalStyle: "warm",
  lyrics: "[Couplet]\nNous avançons ensemble",
};

test("maps a sung French brief to the ACE-Step text2music request", () => {
  const payload = buildAceStepReleasePayload(song);
  assert.equal(payload.task_type, "text2music");
  assert.equal(payload.vocal_language, "fr");
  assert.equal(payload.audio_duration, 120);
  assert.equal(payload.bpm, 108);
  assert.equal(payload.audio_format, "mp3");
  assert.match(payload.prompt, /afropop.*hopeful.*warm lead vocals/);
  assert.equal(payload.lyrics, song.lyrics);
});

test("instrumental briefs never forward lyrics or vocal language", () => {
  const payload = buildAceStepReleasePayload({
    ...song,
    mode: "instrumental",
    language: "instrumental",
    vocalStyle: null,
    lyrics: "",
  });
  assert.equal(payload.lyrics, "");
  assert.equal("vocal_language" in payload, false);
  assert.match(payload.prompt, /instrumental, no vocals/);
});

test("parses only valid queued or processing task responses", () => {
  assert.deepEqual(
    parseAceStepReleaseResponse({ code: 200, error: null, data: { task_id: "task_12345678", status: "queued" } }),
    { taskId: "task_12345678", status: "queued" },
  );
  assert.deepEqual(
    parseAceStepReleaseResponse({ code: 200, error: null, data: { task_id: "task_12345678", status: "running" } }),
    { taskId: "task_12345678", status: "processing" },
  );
});

test("rejects provider errors, malformed IDs and unexpected statuses", () => {
  assert.throws(() => parseAceStepReleaseResponse({ code: 500, error: "failure", data: null }), /ACE_STEP_REQUEST_REJECTED/);
  assert.throws(() => parseAceStepReleaseResponse({ code: 200, error: null, data: { task_id: "../private", status: "queued" } }), /ACE_STEP_INVALID_TASK_ID/);
  assert.throws(() => parseAceStepReleaseResponse({ code: 200, error: null, data: { task_id: "task_12345678", status: 2 } }), /ACE_STEP_INVALID_TASK_STATUS/);
});
