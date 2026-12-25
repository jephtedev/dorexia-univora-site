import "server-only";

/**
 * Require an exact same-origin browser request for state-changing auth endpoints.
 * Missing, malformed, opaque, and cross-origin Origin headers are rejected.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;

  try {
    const requestOrigin = new URL(request.url).origin;
    return new URL(origin).origin === requestOrigin;
  } catch {
    return false;
  }
}
