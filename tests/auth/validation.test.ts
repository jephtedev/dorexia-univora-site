import test from "node:test";
import assert from "node:assert/strict";
import {
  createOrganizationSlug,
  normalizeEmail,
  validateRegistrationInput,
} from "../../lib/auth/validation";
import { validatePassword } from "../../lib/auth/password-policy";

test("normalizeEmail trims whitespace and lowercases addresses", () => {
  assert.equal(normalizeEmail("  Jephté.Example@MAIL.COM "), "jephté.example@mail.com");
});

test("normalizeEmail rejects malformed and oversized values", () => {
  assert.equal(normalizeEmail("not-an-email"), null);
  assert.equal(normalizeEmail("a".repeat(250) + "@b.co"), null);
  assert.equal(normalizeEmail(null), null);
});

test("password policy accepts a sufficiently strong password", () => {
  assert.equal(validatePassword("KinshasaSecure2026"), null);
});

test("password policy rejects short, weak and oversized passwords", () => {
  assert.match(validatePassword("short"), /12 caractères/);
  assert.match(validatePassword("alllowercase2026"), /minuscule/);
  assert.match(validatePassword("ALLUPPERCASE2026"), /minuscule/);
  assert.match(validatePassword("Aa1".repeat(43)), /trop long/);
});

test("registration validation normalizes valid input", () => {
  const result = validateRegistrationInput({
    name: "  Jephté   Manwana ",
    email: "JEPHTE@EXAMPLE.COM",
    organizationName: " Mon Alimentation ",
    password: "KinshasaSecure2026",
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.value, {
      name: "Jephté Manwana",
      email: "jephté@example.com",
      organizationName: "Mon Alimentation",
      password: "KinshasaSecure2026",
    });
  }
});

test("registration validation rejects malformed payloads and missing fields", () => {
  assert.equal(validateRegistrationInput(null).ok, false);
  assert.equal(validateRegistrationInput([]).ok, false);
  assert.equal(validateRegistrationInput({ name: "A" }).ok, false);
});

test("organization slug is readable, normalized and never empty", () => {
  assert.equal(createOrganizationSlug("Épicerie de la Gombe"), "epicerie-de-la-gombe");
  assert.equal(createOrganizationSlug("!!!"), "entreprise");
});
