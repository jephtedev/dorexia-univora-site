import test from "node:test";
import assert from "node:assert/strict";
import { readJsonBody } from "../../lib/auth/request-body";

test("readJsonBody parses valid JSON", async () => {
  const request = new Request("https://business.example/api/auth", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "test@example.invalid" }),
  });
  const result = await readJsonBody(request);
  assert.deepEqual(result, { ok: true, value: { email: "test@example.invalid" } });
});

test("readJsonBody rejects an oversized declared content length", async () => {
  const request = new Request("https://business.example/api/auth", {
    method: "POST",
    headers: { "content-length": "100" },
    body: "{}",
  });
  assert.deepEqual(await readJsonBody(request, 16), { ok: false, reason: "too_large" });
});

test("readJsonBody rejects oversized streamed bodies without content length", async () => {
  const request = new Request("https://business.example/api/auth", {
    method: "POST",
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("x".repeat(32)));
        controller.close();
      },
    }),
    duplex: "half",
    // Deliberately omit Content-Length to exercise the streaming bound.
  });
  assert.deepEqual(await readJsonBody(request, 16), { ok: false, reason: "too_large" });
});

test("readJsonBody rejects malformed JSON and invalid UTF-8", async () => {
  const malformed = new Request("https://business.example/api/auth", {
    method: "POST",
    body: "{",
  });
  const invalidUtf8 = new Request("https://business.example/api/auth", {
    method: "POST",
    body: new Uint8Array([0xff, 0xfe]),
  });
  assert.deepEqual(await readJsonBody(malformed), { ok: false, reason: "invalid_json" });
  assert.deepEqual(await readJsonBody(invalidUtf8), { ok: false, reason: "invalid_json" });
});
