import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  branches,
  branchMembers,
  invitations,
  organizationMembers,
  organizations,
  permissions,
  rolePermissions,
  roles,
  userRoles,
  user,
} from "@/db/schema";
import {
  getAuthenticatedActor,
  requirePermission,
} from "../server/authorization";

function selectPendingInvitations(
  database: ReturnType<typeof getDb>,
  organizationId: string,
  branchId?: string,
) {
  return database
    .select({
      id: invitations.id,
      email: invitations.email,
      expiresAt: invitations.expiresAt,
      roleName: roles.name,
    })
    .from(invitations)
    .innerJoin(roles, eq(invitations.roleId, roles.id))
    .where(
      and(
        eq(invitations.organizationId, organizationId),
        eq(invitations.status, "pending"),
        branchId
          ? eq(invitations.branchId, branchId)
          : isNull(invitations.branchId),
      ),
    )
    .orderBy(asc(invitations.createdAt));
}

export async function listOrganizations() {
  await requirePermission("platform:organizations:manage", {
    kind: "platform",
  });
  return getDb()
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      status: organizations.status,
    })
    .from(organizations)
    .orderBy(asc(organizations.name));
}

export async function hasPlatformRole(
  database: ReturnType<typeof getDb>,
  userId: string,
  roleKey: string,
): Promise<boolean> {
  const [assignment] = await database
    .select({ id: userRoles.id })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(
      and(
        eq(userRoles.userId, userId),
        eq(userRoles.scopeKey, "platform"),
        eq(roles.key, roleKey),
      ),
    )
    .limit(1);
  return Boolean(assignment);
}

export async function getDashboardAccess() {
  const actor = await getAuthenticatedActor();
  const database = getDb();
  const [isPlatformOwner, isCustomer] = await Promise.all([
    hasPlatformRole(database, actor.userId, "platform_owner"),
    hasPlatformRole(database, actor.userId, "customer"),
  ]);
  const organizationSelection = {
    id: organizations.id,
    name: organizations.name,
    slug: organizations.slug,
  };
  const organizationQuery = database
    .select(organizationSelection)
    .from(organizations)
    .orderBy(asc(organizations.name));
  const availableOrganizations = isPlatformOwner
    ? await organizationQuery
    : await database
        .select(organizationSelection)
        .from(organizationMembers)
        .innerJoin(
          organizations,
          eq(organizationMembers.organizationId, organizations.id),
        )
        .where(
          and(
            eq(organizationMembers.userId, actor.userId),
            eq(organizations.status, "active"),
          ),
        )
        .orderBy(asc(organizations.name));

  return {
    name: actor.name,
    isPlatformOwner,
    isCustomer,
    organizations: availableOrganizations,
  };
}

export async function getOrganizationBranches(organizationId: string) {
  await requirePermission("platform:branches:manage", { kind: "platform" });
  const database = getDb();
  const [organization] = await database
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      status: organizations.status,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);

  if (!organization) return null;

  const organizationBranches = await database
    .select({
      id: branches.id,
      name: branches.name,
      slug: branches.slug,
      status: branches.status,
    })
    .from(branches)
    .where(eq(branches.organizationId, organizationId))
    .orderBy(asc(branches.name));

  return { organization, branches: organizationBranches };
}

export async function getBranchAccess(
  organizationId: string,
  branchId: string,
) {
  await requirePermission("platform:branches:manage", { kind: "platform" });
  const database = getDb();
  const [branch] = await database
    .select({
      id: branches.id,
      organizationId: branches.organizationId,
      name: branches.name,
      slug: branches.slug,
      status: branches.status,
      organizationName: organizations.name,
    })
    .from(branches)
    .innerJoin(organizations, eq(branches.organizationId, organizations.id))
    .where(
      and(
        eq(branches.id, branchId),
        eq(branches.organizationId, organizationId),
      ),
    )
    .limit(1);

  if (!branch) return null;

  const availableRoles = await database
    .select({
      id: roles.id,
      name: roles.name,
      scope: roles.scope,
    })
    .from(roles)
    .where(
      and(
        eq(roles.scope, "branch"),
        or(eq(roles.organizationId, organizationId), isNull(roles.organizationId)),
      ),
    )
    .orderBy(asc(roles.name));
  const memberRows = await database
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      roleName: roles.name,
    })
    .from(branchMembers)
    .innerJoin(user, eq(branchMembers.userId, user.id))
    .leftJoin(
      userRoles,
      and(
        eq(userRoles.userId, user.id),
        eq(userRoles.branchId, branchId),
      ),
    )
    .leftJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(branchMembers.branchId, branchId))
    .orderBy(asc(user.name));
  const pendingInvitations = await selectPendingInvitations(
    database,
    organizationId,
    branchId,
  );
  const groupedMembers = new Map<
    string,
    { userId: string; name: string; email: string; roleNames: string[] }
  >();

  for (const row of memberRows) {
    const member = groupedMembers.get(row.userId) ?? {
      userId: row.userId,
      name: row.name,
      email: row.email,
      roleNames: [],
    };
    if (row.roleName) member.roleNames.push(row.roleName);
    groupedMembers.set(row.userId, member);
  }

  return {
    branch,
    roles: availableRoles,
    members: [...groupedMembers.values()],
    invitations: pendingInvitations,
  };
}

export async function getOrganizationAccess(organizationId: string) {
  await requirePermission("organizations:roles:manage", {
    kind: "organization",
    organizationId,
  });
  await requirePermission("organizations:members:manage", {
    kind: "organization",
    organizationId,
  });

  const database = getDb();
  const [organization] = await database
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
    })
    .from(organizations)
    .where(
      and(
        eq(organizations.id, organizationId),
        eq(organizations.status, "active"),
      ),
    )
    .limit(1);

  if (!organization) return null;

  const availableRoles = await database
    .select({
      id: roles.id,
      key: roles.key,
      name: roles.name,
      scope: roles.scope,
      isSystem: roles.isSystem,
    })
    .from(roles)
    .where(
      and(
        or(eq(roles.organizationId, organizationId), isNull(roles.organizationId)),
        or(eq(roles.scope, "organization"), eq(roles.scope, "branch")),
      ),
    )
    .orderBy(asc(roles.name));

  const roleIds = availableRoles.map((role) => role.id);
  const rolePermissionRows = roleIds.length
    ? await database
        .select({
          roleId: rolePermissions.roleId,
          key: permissions.key,
        })
        .from(rolePermissions)
        .innerJoin(
          permissions,
          eq(rolePermissions.permissionId, permissions.id),
        )
        .where(inArray(rolePermissions.roleId, roleIds))
    : [];
  const permissionRows = await database
    .select({
      key: permissions.key,
      description: permissions.description,
    })
    .from(permissions)
    .orderBy(asc(permissions.key));
  const members = await database
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      joinedAt: organizationMembers.createdAt,
    })
    .from(organizationMembers)
    .innerJoin(user, eq(organizationMembers.userId, user.id))
    .where(eq(organizationMembers.organizationId, organizationId))
    .orderBy(asc(user.name));
  const pendingInvitations = await selectPendingInvitations(
    database,
    organizationId,
  );

  return {
    organization,
    roles: availableRoles.map((role) => ({
      ...role,
      permissions: rolePermissionRows
        .filter((permission) => permission.roleId === role.id)
        .map((permission) => permission.key),
    })),
    permissions: permissionRows.filter(
      (permission) => !permission.key.startsWith("platform:"),
    ),
    members,
    invitations: pendingInvitations,
  };
}
