import { headers } from "next/headers";
import {
  and,
  eq,
  or,
} from "drizzle-orm";
import { getDb } from "@/db";
import {
  branchMembers,
  branches,
  organizationMembers,
  organizations,
  permissions,
  rolePermissions,
  roles,
  userRoles,
} from "@/db/schema";
import { isPermissionGranted } from "../domain/access-control";
import type { AccessScope } from "../domain/types";
import { getAuth } from "./auth";

export class AccessDeniedError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 403 = 403,
  ) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export type AuthenticatedActor = {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
};

function scopeKey(scope: AccessScope): string {
  if (scope.kind === "platform") return "platform";
  if (scope.kind === "organization") {
    return `organization:${scope.organizationId}`;
  }
  return `branch:${scope.branchId}`;
}

async function hasOrganizationMembership(
  database: ReturnType<typeof getDb>,
  organizationId: string,
  userId: string,
): Promise<boolean> {
  const [membership] = await database
    .select({ id: organizationMembers.id })
    .from(organizationMembers)
    .where(
      and(
        eq(organizationMembers.organizationId, organizationId),
        eq(organizationMembers.userId, userId),
      ),
    )
    .limit(1);
  return Boolean(membership);
}

export async function hasRoleAssignment(
  database: ReturnType<typeof getDb>,
  userId: string,
  scopeKey: string,
  roleKey: string,
): Promise<boolean> {
  const [assignment] = await database
    .select({ id: userRoles.id })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(
      and(
        eq(userRoles.userId, userId),
        eq(userRoles.scopeKey, scopeKey),
        eq(roles.key, roleKey),
      ),
    )
    .limit(1);
  return Boolean(assignment);
}

export async function getAuthenticatedActor(): Promise<AuthenticatedActor> {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) {
    throw new AccessDeniedError("Autentikasi diperlukan.", 401);
  }

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    emailVerified: session.user.emailVerified,
  };
}

export async function requirePermission(
  permissionKey: string,
  scope: AccessScope,
): Promise<AuthenticatedActor & AccessScope> {
  const actor = await getAuthenticatedActor();
  const database = getDb();
  const requestedScopeKey = scopeKey(scope);

  const assignments = await database
    .select({
      roleKey: roles.key,
      scopeKey: userRoles.scopeKey,
      permissionKey: permissions.key,
    })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .leftJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
    .leftJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(
      and(
        eq(userRoles.userId, actor.userId),
        or(
          eq(userRoles.scopeKey, requestedScopeKey),
          and(
            eq(userRoles.scopeKey, "platform"),
            eq(roles.key, "platform_owner"),
          ),
        ),
      ),
    );

  const roleAssignments = assignments.map(({ roleKey, scopeKey: key }) => ({
    roleKey,
    scopeKey: key,
  }));
  const permissionGrants = assignments.flatMap((assignment) =>
    assignment.permissionKey
      ? [
          {
            roleKey: assignment.roleKey,
            scopeKey: assignment.scopeKey,
            permissionKey: assignment.permissionKey,
          },
        ]
      : [],
  );
  const isPlatformOwner = roleAssignments.some(
    (assignment) =>
      assignment.roleKey === "platform_owner" &&
      assignment.scopeKey === "platform",
  );

  if (scope.kind === "organization") {
    const [organization] = await database
      .select({ id: organizations.id })
      .from(organizations)
      .where(
        and(
          eq(organizations.id, scope.organizationId),
          eq(organizations.status, "active"),
        ),
      )
      .limit(1);
    if (!organization) {
      throw new AccessDeniedError("Organisasi tidak tersedia.", 403);
    }

    if (
      !isPlatformOwner &&
      !(await hasOrganizationMembership(
        database,
        scope.organizationId,
        actor.userId,
      ))
    ) {
      throw new AccessDeniedError("Membership organisasi tidak ditemukan.");
    }
  }

  if (scope.kind === "branch") {
    const [branch] = await database
      .select({ id: branches.id })
      .from(branches)
      .innerJoin(
        organizations,
        eq(branches.organizationId, organizations.id),
      )
      .where(
        and(
          eq(branches.id, scope.branchId),
          eq(branches.organizationId, scope.organizationId),
          eq(branches.status, "active"),
          eq(organizations.status, "active"),
        ),
      )
      .limit(1);
    if (!branch) {
      throw new AccessDeniedError("Cabang tidak tersedia.", 403);
    }

    if (!isPlatformOwner) {
      if (
        !(await hasOrganizationMembership(
          database,
          scope.organizationId,
          actor.userId,
        ))
      ) {
        throw new AccessDeniedError("Membership organisasi tidak ditemukan.");
      }

      const [membership] = await database
        .select({ id: branchMembers.id })
        .from(branchMembers)
        .where(
          and(
            eq(branchMembers.branchId, scope.branchId),
            eq(branchMembers.userId, actor.userId),
          ),
        )
        .limit(1);
      if (!membership) {
        throw new AccessDeniedError("Membership cabang tidak ditemukan.");
      }
    }
  }

  if (
    !isPermissionGranted(
      roleAssignments,
      permissionGrants,
      permissionKey,
      requestedScopeKey,
    )
  ) {
    throw new AccessDeniedError("Permission tidak mencukupi.");
  }

  return { ...actor, ...scope };
}
