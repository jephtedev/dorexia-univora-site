export type OrganizationRole = "OWNER" | "ADMIN" | "ACCOUNTANT" | "SALES" | "INVENTORY" | "VIEWER";

/** Only owners and administrators may inspect organization-wide security events. */
export function canViewSecurityAudit(role: string | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN";
}
