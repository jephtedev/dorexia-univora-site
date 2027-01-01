export type OAuthClient = {
  clientId: string;
  redirectUris: readonly string[];
  scopes: readonly string[];
};

type OAuthClientConfig = {
  clientId: unknown;
  redirectUris: unknown;
  scopes: unknown;
};

const CLIENT_ID_PATTERN = /^[A-Za-z0-9._~-]{1,128}$/;
const SCOPE_PATTERN = /^[A-Za-z0-9:._-]{1,64}$/;

/**
 * Parse the server-side OAuth client registry.
 *
 * The registry is deliberately configuration-backed until each DORÉXIA
 * application has a verified client ID and exact callback URL. An empty
 * registry denies every authorization request by default.
 */
export function parseOAuthClientRegistry(raw: string | undefined): readonly OAuthClient[] {
  if (!raw?.trim()) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("DOREXIA_OAUTH_CLIENTS_JSON doit contenir un JSON valide.");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Le registre OAuth doit être un tableau de clients.");
  }

  const seenClientIds = new Set<string>();
  return parsed.map((entry: unknown) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error("Entrée de client OAuth invalide.");
    }
    const candidate = entry as OAuthClientConfig;
    if (typeof candidate.clientId !== "string" || !CLIENT_ID_PATTERN.test(candidate.clientId)) {
      throw new Error("Identifiant de client OAuth invalide.");
    }
    if (seenClientIds.has(candidate.clientId)) {
      throw new Error("Identifiant de client OAuth dupliqué.");
    }
    seenClientIds.add(candidate.clientId);

    if (!Array.isArray(candidate.redirectUris) || candidate.redirectUris.length === 0 ||
        candidate.redirectUris.length > 20 ||
        !candidate.redirectUris.every((value) => typeof value === "string" && isAllowedRedirectUri(value))) {
      throw new Error("Chaque client OAuth doit définir entre 1 et 20 URI HTTPS exactes.");
    }
    if (new Set(candidate.redirectUris).size !== candidate.redirectUris.length) {
      throw new Error("URI de redirection OAuth dupliquée.");
    }

    if (!Array.isArray(candidate.scopes) || candidate.scopes.length === 0 ||
        candidate.scopes.length > 30 ||
        !candidate.scopes.every((value) => typeof value === "string" && SCOPE_PATTERN.test(value))) {
      throw new Error("Liste de portées OAuth invalide.");
    }
    if (new Set(candidate.scopes).size !== candidate.scopes.length) {
      throw new Error("Portée OAuth dupliquée.");
    }

    return Object.freeze({
      clientId: candidate.clientId,
      redirectUris: Object.freeze([...candidate.redirectUris]) as readonly string[],
      scopes: Object.freeze([...candidate.scopes]) as readonly string[],
    });
  });
}

function isAllowedRedirectUri(value: string): boolean {
  if (value.length > 2048 || value.includes("*")) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      url.username === "" &&
      url.password === "" &&
      url.hash === "" &&
      url.origin !== "null";
  } catch {
    return false;
  }
}

export function getOAuthClient(clientId: string): OAuthClient | null {
  if (!CLIENT_ID_PATTERN.test(clientId)) return null;
  const clients = parseOAuthClientRegistry(process.env.DOREXIA_OAUTH_CLIENTS_JSON);
  return clients.find((client) => client.clientId === clientId) ?? null;
}

export function isOAuthRedirectUriAllowed(client: OAuthClient, redirectUri: string): boolean {
  return client.redirectUris.includes(redirectUri);
}

export function areOAuthScopesAllowed(client: OAuthClient, requestedScopes: readonly string[]): boolean {
  return requestedScopes.length > 0 &&
    requestedScopes.every((scope) => client.scopes.includes(scope));
}
