import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { findEditorialViolation, normalizeText, validateMusicBrief, verifyAccessToken } from "../src/core.mjs";
import { createMusicApiServer } from "../src/server.mjs";

const valid = {
  mode: "song", prompt: "Une chanson positive sur l'amitié",
  genre: "afropop", mood: "joyful", language: "fr",
  durationSeconds: 120, tempoBpm: 100, vocalStyle: "warm",
  lyrics: "[Couplet] Nous avançons ensemble"
};

test("normalizes accented French text", () => {
  assert.equal(normalizeText("éducation"), "education");
});

test("accepts a complete song brief", () => {
  const result = validateMusicBrief(valid);
  assert.equal(result.ok, true);
  assert.equal(result.value.mode, "song");
});

test("accepts instrumental and strips vocal fields", () => {
  const result = validateMusicBrief({ ...valid, mode: "instrumental", language: "instrumental", lyrics: "ignored" });
  assert.equal(result.ok, true);
  assert.equal(result.value.vocalStyle, null);
  assert.equal(result.value.lyrics, "");
  assert.equal(validateMusicBrief({ ...valid, mode: "instrumental", language: "instrumental", vocalStyle: null }).ok, true);
});

test("rejects duration and invalid mode", () => {
  assert.equal(validateMusicBrief({ ...valid, durationSeconds: 900 }).ok, false);
  assert.equal(validateMusicBrief({ ...valid, mode: "podcast" }).ok, false);
});

test("blocks horror, sexual content and war-focused prompts", () => {
  assert.match(findEditorialViolation({ prompt: "une histoire d'horreur" }), /horreur/);
  assert.match(findEditorialViolation({ prompt: "contenu sexuel explicite" }), /sexuel/);
  assert.match(findEditorialViolation({ prompt: "chanson centrée sur la guerre" }), /guerre/);
  assert.equal(findEditorialViolation({ prompt: "une chanson sur l'amitié et la solidarité" }), null);
});

test("verifies a valid HS256 access token and rejects expired token", () => {
  const secret = "test-secret-that-is-longer-than-thirty-two-characters";
  const makeToken = (exp) => {
    const head = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify({ sub: "user_123", exp, iss: "univora-auth", aud: "univora-music" })).toString("base64url");
    const signature = createHmac("sha256", secret).update(head + "." + body).digest("base64url");
    return head + "." + body + "." + signature;
  };
  const env = { UNIVORA_AUTH_JWT_SECRET: secret, UNIVORA_AUTH_JWT_ISSUER: "univora-auth", UNIVORA_AUTH_JWT_AUDIENCE: "univora-music" };
  assert.equal(verifyAccessToken(makeToken(2000), env, 1000)?.userId, "user_123");
  assert.equal(verifyAccessToken(makeToken(900), env, 1000), null);
});

test("HTTP API advertises generation as disabled until provider setup", async (context) => {
  const server = createMusicApiServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/v1/music/capabilities");
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(data.modes, ["song", "instrumental"]);
  assert.equal(data.provider.generationEnabled, false);
  assert.equal(data.billing.automaticCharges, false);
});

test("HTTP generation endpoint requires an authenticated user", async (context) => {
  const server = createMusicApiServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/v1/music/generations", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(valid)
  });
  assert.equal(response.status, 401);
});

test("authenticated generation fails closed without a provider or any charge", async (context) => {
  const server = createMusicApiServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const secret = "test-secret-that-is-longer-than-thirty-two-characters";
  process.env.UNIVORA_AUTH_JWT_SECRET = secret;
  process.env.UNIVORA_AUTH_JWT_ISSUER = "univora-auth";
  process.env.UNIVORA_AUTH_JWT_AUDIENCE = "univora-music";
  const head = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ sub: "test-user-provider-off", exp: Math.floor(Date.now() / 1000) + 300, iss: "univora-auth", aud: "univora-music" })).toString("base64url");
  const signature = createHmac("sha256", secret).update(head + "." + body).digest("base64url");
  const token = head + "." + body + "." + signature;
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/v1/music/generations", {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + token }, body: JSON.stringify(valid)
  });
  const data = await response.json();
  assert.equal(response.status, 503);
  assert.equal(data.error, "MUSIC_PROVIDER_NOT_CONFIGURED");
  assert.equal(data.generationEnabled, false);
  assert.match(data.message, /Aucune tâche ni dépense/);
});
