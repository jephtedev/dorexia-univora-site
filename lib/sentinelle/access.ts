/**
 * Sentinelle mondiale™ — central access vocabulary.
 *
 * This module is deliberately side-effect free: it does not authenticate users,
 * read a database, or grant access based on UNIVORA BUSINESS memberships.
 */
export const SECURITY_ROLES = [
  "OWNER",
  "SECURITY_ADMIN",
  "OPERATOR",
  "AUDITOR",
  "SERVICE",
] as const;

export type SecurityRole = (typeof SECURITY_ROLES)[number];

export const SECURITY_PERMISSIONS = [
  "services:read",
  "services:register",
  "services:manage",
  "policies:read",
  "policies:manage",
  "events:read",
  "events:append",
  "alerts:read",
  "alerts:manage",
  "incidents:read",
  "incidents:manage",
  "principals:read",
  "principals:manage",
  "sessions:revoke",
] as const;

export type SecurityPermission = (typeof SECURITY_PERMISSIONS)[number];

const ROLE_PERMISSIONS: Readonly<Record<Exclude<SecurityRole, "SERVICE">, readonly SecurityPermission[]>> = {
  OWNER: SECURITY_PERMISSIONS,
  SECURITY_ADMIN: [
    "services:read", "services:register", "services:manage",
    "policies:read", "policies:manage", "events:read", "events:append",
    "alerts:read", "alerts:manage", "incidents:read", "incidents:manage",
    "principals:read", "principals:manage", "sessions:revoke",
  ],
  OPERATOR: [
    "events:read", "events:append", "alerts:read", "alerts:manage",
    "incidents:read", "incidents:manage",
  ],
  AUDITOR: [
    "services:read", "policies:read", "events:read",
    "alerts:read", "incidents:read", "principals:read",
  ],
};

export function isSecurityRole(value: unknown): value is SecurityRole {
  return typeof value === "string" && (SECURITY_ROLES as readonly string[]).includes(value);
}

export function isSecurityPermission(value: unknown): value is SecurityPermission {
  return typeof value === "string" && (SECURITY_PERMISSIONS as readonly string[]).includes(value);
}

/**
 * Evaluate only explicitly known human roles. SERVICE grants are intentionally
 * supplied separately by a future persisted service-client policy.
 */
export function hasSecurityPermission(
  roles: readonly SecurityRole[],
  permission: string,
): boolean {
  if (!isSecurityPermission(permission)) return false;

  return roles.some((role) => {
    if (!isSecurityRole(role) || role === "SERVICE") return false;
    return ROLE_PERMISSIONS[role].includes(permission);
  });
}
