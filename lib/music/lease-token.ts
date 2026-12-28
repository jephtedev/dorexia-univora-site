import { createHash } from "node:crypto";

/** Returns a SHA-256 digest suitable for persisting a worker lease token. */
export function hashMusicWorkerLeaseToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
