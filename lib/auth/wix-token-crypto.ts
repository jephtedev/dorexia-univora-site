import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VERSION = "v1";
const AAD = Buffer.from("dorexia:wix-member-token:v1", "utf8");

function encryptionKey(): Buffer {
  const encoded = process.env.WIX_TOKEN_ENCRYPTION_KEY;
  if (!encoded || !/^[A-Za-z0-9+/]{43}=$/.test(encoded)) {
    throw new Error("WIX_TOKEN_ENCRYPTION_KEY doit être une clé Base64 de 32 octets.");
  }
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) {
    throw new Error("WIX_TOKEN_ENCRYPTION_KEY doit décoder exactement 32 octets.");
  }
  return key;
}

/** Encrypts a Wix OAuth token for server-side database storage. */
export function encryptWixToken(token: string): string {
  if (!token || token.length > 16_384) throw new Error("Jeton Wix invalide.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(AAD);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

/** Decrypts only the versioned token envelope created by encryptWixToken. */
export function decryptWixToken(envelope: string): string {
  if (typeof envelope !== "string" || envelope.length > 32_768) {
    throw new Error("Enveloppe de jeton Wix invalide.");
  }
  const [version, ivPart, tagPart, ciphertextPart, extra] = envelope.split(".");
  if (version !== VERSION || !ivPart || !tagPart || ciphertextPart === undefined || extra !== undefined) {
    throw new Error("Format de jeton Wix non pris en charge.");
  }
  const iv = Buffer.from(ivPart, "base64url");
  const tag = Buffer.from(tagPart, "base64url");
  const ciphertext = Buffer.from(ciphertextPart, "base64url");
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
    throw new Error("Enveloppe de jeton Wix invalide.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAAD(AAD);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
