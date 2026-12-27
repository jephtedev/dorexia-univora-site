import type { SecurityPermission } from "./access";

export const SERVICE_ID_PATTERN = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
export const EVENT_TYPE_PATTERN = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;

export type ServiceStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "REVOKED";
export type SecurityEventSeverity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ServiceRegistration {
  serviceId: string;
  displayName: string;
  description?: string;
  requestedPermissions: readonly SecurityPermission[];
}

export interface SecurityEventInput {
  eventType: string;
  severity: SecurityEventSeverity;
  occurredAt: string;
  actorType: "USER" | "SERVICE" | "SYSTEM";
  actorId?: string;
  serviceId?: string;
  correlationId?: string;
  metadata?: Readonly<Record<string, string | number | boolean | null>>;
}

/** Validate public identifiers before persistence; never accept secrets here. */
export function isValidServiceId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 80 && SERVICE_ID_PATTERN.test(value);
}

export function isValidEventType(value: unknown): value is string {
  return typeof value === "string" && value.length <= 100 && EVENT_TYPE_PATTERN.test(value);
}

export function isValidServiceRegistration(value: unknown): value is ServiceRegistration {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;

  if (!isValidServiceId(candidate.serviceId)) return false;
  if (typeof candidate.displayName !== "string") return false;
  const displayName = candidate.displayName.trim();
  if (displayName.length < 2 || displayName.length > 100) return false;
  if (candidate.description !== undefined &&
      (typeof candidate.description !== "string" || candidate.description.length > 500)) return false;
  if (!Array.isArray(candidate.requestedPermissions) || candidate.requestedPermissions.length === 0) return false;

  const allowed = new Set<string>([
    "services:read", "services:register", "services:manage",
    "policies:read", "policies:manage", "events:read", "events:append",
    "alerts:read", "alerts:manage", "incidents:read", "incidents:manage",
    "principals:read", "principals:manage", "sessions:revoke",
  ]);
  return candidate.requestedPermissions.every(
    (permission) => typeof permission === "string" && allowed.has(permission),
  );
}
