import { validatePassword } from "@/lib/auth/password";

export type RegistrationInput = {
  name: string;
  email: string;
  organizationName: string;
  password: string;
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function cleanHumanName(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (cleaned.length < 2 || cleaned.length > maxLength) return null;
  if (/[\u0000-\u001f\u007f]/.test(cleaned)) return null;
  return cleaned;
}

export function validateRegistrationInput(input: unknown): ValidationResult<RegistrationInput> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, message: "Données d’inscription invalides." };
  }

  const data = input as Record<string, unknown>;
  const name = cleanHumanName(data.name, 100);
  const email = normalizeEmail(data.email);
  const organizationName = cleanHumanName(data.organizationName, 120);
  const password = typeof data.password === "string" ? data.password : "";

  if (!name) return { ok: false, message: "Le nom doit contenir entre 2 et 100 caractères." };
  if (!email) return { ok: false, message: "Adresse e-mail invalide." };
  if (!organizationName) {
    return { ok: false, message: "Le nom de l’entreprise doit contenir entre 2 et 120 caractères." };
  }
  if (!validatePassword(password)) {
    return {
      ok: false,
      message: "Le mot de passe doit contenir 12 à 128 caractères, avec une minuscule, une majuscule et un chiffre.",
    };
  }

  return { ok: true, value: { name, email, organizationName, password } };
}

/** Produces a readable base slug; uniqueness must still be enforced by the database. */
export function createOrganizationSlug(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");

  return slug || "entreprise";
}
