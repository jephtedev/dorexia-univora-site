import "server-only";
import { MembershipRole, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export class BusinessAccessError extends Error {
  constructor(message = "Accès refusé à cet espace entreprise.") {
    super(message);
    this.name = "BusinessAccessError";
  }
}

export type BusinessPermission =
  | "organization:read"
  | "organization:manage"
  | "customers:read"
  | "customers:write"
  | "sales:read"
  | "sales:write"
  | "finance:read"
  | "finance:write"
  | "inventory:read"
  | "inventory:write";

const rolePermissions: Record<MembershipRole, readonly BusinessPermission[]> = {
  OWNER: ["organization:read", "organization:manage", "customers:read", "customers:write", "sales:read", "sales:write", "finance:read", "finance:write", "inventory:read", "inventory:write"],
  ADMIN: ["organization:read", "organization:manage", "customers:read", "customers:write", "sales:read", "sales:write", "finance:read", "finance:write", "inventory:read", "inventory:write"],
  ACCOUNTANT: ["organization:read", "customers:read", "sales:read", "finance:read", "finance:write", "inventory:read"],
  SALES: ["organization:read", "customers:read", "customers:write", "sales:read", "sales:write"],
  INVENTORY: ["organization:read", "customers:read", "inventory:read", "inventory:write"],
  VIEWER: ["organization:read", "customers:read", "sales:read", "finance:read", "inventory:read"],
};

export async function requireBusinessPermission(input: {
  userId: string;
  organizationId: string;
  permission: BusinessPermission;
}) {
  const membership = await prisma.membership.findUnique({
    where: {
      userId_organizationId: {
        userId: input.userId,
        organizationId: input.organizationId,
      },
    },
    select: { id: true, role: true, organizationId: true, userId: true },
  });

  if (!membership) throw new BusinessAccessError();

  const allowed = rolePermissions[membership.role].includes(input.permission);
  if (!allowed) throw new BusinessAccessError("Votre rôle ne permet pas cette opération.");

  return membership;
}

export async function findAccessibleOrganization(input: {
  userId: string;
  organizationId: string;
}) {
  return prisma.organization.findFirst({
    where: {
      id: input.organizationId,
      memberships: { some: { userId: input.userId } },
    },
    select: {
      id: true,
      name: true,
      slug: true,
      defaultCurrency: true,
      timezone: true,
      countryCode: true,
    },
  });
}

export function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
