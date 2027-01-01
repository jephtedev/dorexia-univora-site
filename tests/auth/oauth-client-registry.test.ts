import test from "node:test";
import assert from "node:assert/strict";
import {
  areOAuthScopesAllowed,
  getOAuthClient,
  isOAuthRedirectUriAllowed,
  parseOAuthClientRegistry,
} from "../../lib/auth/oauth-client-registry";

test("an empty OAuth registry denies all clients by default", () => {
  assert.deepEqual(parseOAuthClientRegistry(undefined), []);
  assert.deepEqual(parseOAuthClientRegistry("  "), []);
});

test("registry accepts exact HTTPS callbacks and declared scopes", () => {
  const registry = parseOAuthClientRegistry(JSON.stringify([{
    clientId: "dorexia-web",
    redirectUris: ["https://app.example.com/auth/callback"],
    scopes: ["profile", "email"],
  }]));
  const client = registry[0];
  assert.ok(client);
  assert.equal(isOAuthRedirectUriAllowed(client, "https://app.example.com/auth/callback"), true);
  assert.equal(isOAuthRedirectUriAllowed(client, "https://evil.example/auth/callback"), false);
  assert.equal(areOAuthScopesAllowed(client, ["profile", "email"]), true);
  assert.equal(areOAuthScopesAllowed(client, ["admin"]), false);
});

test("registry rejects wildcard, HTTP, fragment and duplicate callbacks", () => {
  for (const redirectUri of [
    "http://app.example.com/callback",
    "https://*.example.com/callback",
    "https://app.example.com/callback#fragment",
  ]) {
    assert.throws(() => parseOAuthClientRegistry(JSON.stringify([{
      clientId: "client",
      redirectUris: [redirectUri],
      scopes: ["profile"],
    }])));
  }
  assert.throws(() => parseOAuthClientRegistry(JSON.stringify([{
    clientId: "client",
    redirectUris: ["https://app.example.com/callback", "https://app.example.com/callback"],
    scopes: ["profile"],
  }])));
});

test("registry rejects malformed JSON, duplicate clients and undeclared shapes", () => {
  assert.throws(() => parseOAuthClientRegistry("{"));
  const entry = { clientId: "same", redirectUris: ["https://app.example.com/cb"], scopes: ["profile"] };
  assert.throws(() => parseOAuthClientRegistry(JSON.stringify([entry, entry])));
  assert.throws(() => parseOAuthClientRegistry(JSON.stringify({ clientId: "client" })));
});

test("lookup uses the server-side environment registry only", () => {
  const previous = process.env.DOREXIA_OAUTH_CLIENTS_JSON;
  process.env.DOREXIA_OAUTH_CLIENTS_JSON = JSON.stringify([{
    clientId: "web",
    redirectUris: ["https://app.example.com/callback"],
    scopes: ["profile"],
  }]);
  try {
    assert.equal(getOAuthClient("web")?.clientId, "web");
    assert.equal(getOAuthClient("unknown"), null);
  } finally {
    if (previous === undefined) delete process.env.DOREXIA_OAUTH_CLIENTS_JSON;
    else process.env.DOREXIA_OAUTH_CLIENTS_JSON = previous;
  }
});
