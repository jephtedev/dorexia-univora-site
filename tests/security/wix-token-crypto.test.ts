import { strict as assert } from "node:assert";
import { after, before, test } from "node:test";

const originalKey = process.env.WIX_TOKEN_ENCRYPTION_KEY;
before(() => {
  process.env.WIX_TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
});
after(() => {
  if (originalKey === undefined) delete process.env.WIX_TOKEN_ENCRYPTION_KEY;
  else process.env.WIX_TOKEN_ENCRYPTION_KEY = originalKey;
});

test("Wix token encryption round-trips without storing plaintext", async () => {
  const { encryptWixToken, decryptWixToken } = await import("../../lib/auth/wix-token-crypto");
  const token = "wix-secret-access-token-value";
  const encrypted = encryptWixToken(token);
  assert.notEqual(encrypted, token);
  assert.equal(decryptWixToken(encrypted), token);
});

test("Wix token envelope rejects tampering", async () => {
  const { encryptWixToken, decryptWixToken } = await import("../../lib/auth/wix-token-crypto");
  const encrypted = encryptWixToken("sensitive-refresh-token");
  const parts = encrypted.split(".");
  parts[3] = Buffer.from("tampered-value").toString("base64url");
  assert.throws(() => decryptWixToken(parts.join(".")));
});

test("Wix token crypto rejects missing or malformed keys", async () => {
  const { encryptWixToken } = await import("../../lib/auth/wix-token-crypto");
  process.env.WIX_TOKEN_ENCRYPTION_KEY = "not-a-valid-key";
  assert.throws(() => encryptWixToken("token"));
  process.env.WIX_TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
});
