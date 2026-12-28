import test from "node:test";
import assert from "node:assert/strict";
import { AceStepClient } from "../../lib/music/providers/ace-step-client";

const brief = {
  product: "UNIVORA Music" as const,
  mode: "song" as const,
  prompt: "Une chanson afropop positive sur l'amitié",
  genre: "afropop",
  mood: "hopeful",
  language: "fr",
  durationSeconds: 90,
  tempoBpm: 105,
  vocalStyle: "warm",
  lyrics: "[Couplet] Nous avançons ensemble",
};

test("ACE-Step client refuses missing or unsafe configuration", () => {
  assert.throws(() => new AceStepClient(null), /ACE_STEP_NOT_CONFIGURED/);
});

test("ACE-Step query validates task identifiers before making requests", async () => {
  const client = new AceStepClient({ baseUrl: "https://music.example", apiKey: null });
  await assert.rejects(client.query("../secret"), /ACE_STEP_INVALID_TASK_ID/);
});

test("ACE-Step query maps the documented successful response to a safe audio path", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response(JSON.stringify({
    code: 200,
    error: null,
    data: [{
      task_id: "task_12345678",
      status: 1,
      result: JSON.stringify([{ file: "/v1/audio?path=%2Ftmp%2Foutput.mp3", metas: { bpm: 105 } }]),
    }],
  }), { status: 200, headers: { "Content-Type": "application/json" } });
  const client = new AceStepClient({ baseUrl: "https://music.example", apiKey: "secret" });
  assert.deepEqual(await client.query("task_12345678"), {
    status: "succeeded",
    audioPath: "/v1/audio?path=%2Ftmp%2Foutput.mp3",
    metadata: { bpm: 105 },
  });
});

test("ACE-Step query rejects provider-controlled external audio URLs", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response(JSON.stringify({
    code: 200,
    error: null,
    data: [{
      task_id: "task_12345678",
      status: 1,
      result: JSON.stringify([{ file: "https://attacker.example/audio.mp3" }]),
    }],
  }), { status: 200, headers: { "Content-Type": "application/json" } });
  const client = new AceStepClient({ baseUrl: "https://music.example", apiKey: null });
  await assert.rejects(client.query("task_12345678"), /ACE_STEP_INVALID_AUDIO_PATH/);
});

test("ACE-Step submit uses the native release_task endpoint and authenticated server request", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let seenUrl = "";
  let seenHeaders: Headers | null = null;
  let seenBody: Record<string, unknown> | null = null;
  globalThis.fetch = async (input, init) => {
    seenUrl = String(input);
    seenHeaders = new Headers(init?.headers);
    seenBody = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({
      code: 200,
      error: null,
      data: { task_id: "task_12345678", status: "queued" },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const client = new AceStepClient({ baseUrl: "https://music.example", apiKey: "private-key" });
  assert.deepEqual(await client.submit(brief), { taskId: "task_12345678", status: "queued" });
  assert.equal(seenUrl, "https://music.example/release_task");
  assert.equal(seenHeaders?.get("authorization"), "Bearer private-key");
  assert.equal(seenBody?.audio_format, "mp3");
  assert.equal(seenBody?.task_type, "text2music");
});
