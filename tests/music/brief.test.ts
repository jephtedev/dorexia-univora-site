import test from "node:test";
import assert from "node:assert/strict";
import { findMusicPolicyViolation, normalizeMusicText, validateMusicBrief } from "../../lib/music/brief";

const valid = {
  mode: "song", prompt: "Une chanson positive sur l'amitié",
  genre: "afropop", mood: "joyful", language: "fr",
  durationSeconds: 120, tempoBpm: 100, vocalStyle: "warm",
  lyrics: "[Couplet] Nous avançons ensemble",
};

test("normalizes accented French text", () => assert.equal(normalizeMusicText("éducation"), "education"));
test("accepts complete sung-song brief", () => assert.equal(validateMusicBrief(valid).ok, true));
test("accepts instrumental without vocal settings", () => {
  const result = validateMusicBrief({ ...valid, mode: "instrumental", language: "instrumental", vocalStyle: null });
  assert.equal(result.ok, true);
  if (result.ok) { assert.equal(result.value.vocalStyle, null); assert.equal(result.value.lyrics, ""); }
});
test("rejects invalid duration and unsupported mode", () => {
  assert.equal(validateMusicBrief({ ...valid, durationSeconds: 900 }).ok, false);
  assert.equal(validateMusicBrief({ ...valid, mode: "podcast" }).ok, false);
});
test("blocks horror, sexual content and war-focused music prompts", () => {
  assert.match(findMusicPolicyViolation({ prompt: "une histoire d'horreur" }) || "", /horreur/);
  assert.match(findMusicPolicyViolation({ prompt: "contenu sexuel explicite" }) || "", /sexuel/);
  assert.match(findMusicPolicyViolation({ prompt: "chanson centrée sur la guerre" }) || "", /guerre/);
  assert.equal(findMusicPolicyViolation({ prompt: "une chanson sur l'amitié et la solidarité" }), null);
});
