import { createHash, randomBytes } from "node:crypto";
import {
  and,
  eq,
  gt,
  inArray,
  isNull,
  sql,
} from "drizzle-orm";
import { getDb } from "@/db";
import {
  branchMembers,
  branches,
  invitations,
  organizationMembers,
  organizations,
  permissions,
  platformOwnerBootstrap,
  rolePermissions,
  roles,
  userRoles,
} from "@/db/schema";
import {
  acceptInvitationSchema,
  branchIdSchema,
  createBranchSchema,
  createInvitationSchema,
  createOrganizationSchema,
  createRoleSchema,
  removeOrganizationMemberSchema,
  removeBranchMemberSchema,
  revokeInvitationSchema,
  setOrganizationStatusSchema,
  setRolePermissionsSchema,
} from "../validations/access-control";
import { AuthDomainError } from "../domain/errors";
import { appendAuditEvent } from "../server/audit";
import { getAuthenticatedActor, requirePermission } from "../server/authorization";
import { sendAuthEmail } from "../server/email";

const staffInvitationLifetimeMs = 24 * 60 * 60 * 1000;

function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function createInvitationToken(): string {
  return randomBytes(32).toString("base64url");
}

async function deliverInvitation(
  invitationId: string,
  email: string,
  token: string,
  subject: string,
  body: string,
): Promise<void> {
  try {
    const appUrl = process.env.APP_URL;
    if (!appUrl) {
      throw new AuthDomainError("APP_URL harus diatur untuk mengirim undangan.");
    }
    const inviteUrl = new URL("/auth/invite", appUrl);
    inviteUrl.searchParams.set("token", token);

    await sendAuthEmail({
      to: email,
      subject,
      actionUrl: inviteUrl.toString(),
      body,
    });
  } catch (error) {
    const database = getDb();
    await database.transaction(async (tx) => {
      await tx
        .update(invitations)
        .set({ status: "revoked", revokedAt: new Date() })
        .where(
          and(
            eq(invitations.id, invitationId),
            eq(invitations.status, "pending"),
          ),
        );
      await appendAuditEvent(tx, {
        actorUserId: null,
        action: "invitation.email_failed",
        entityType: "invitation",
        entityId: invitationId,
        metadata: { email },
      });
    });
    throw new AuthDomainError(
      "Undangan tersimpan tetapi email gagal dikirim. Periksa konfigurasi email, lalu kirim undangan baru.",
      { cause: error },
    );
  }
}

export async function createOrganization(
  input: unknown,
): Promise<{ id: string; name: string; slug: string }> {
  const parsed = createOrganizationSchema.parse(input);
  const actor = await requirePermission("platform:organizations:manage", {
    kind: "platform",
  });
  const database = getDb();
  const [ownerRole] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.key, "business_owner"))
    .limit(1);

  if (!ownerRole) {
    throw new AuthDomainError("System role Business Owner belum tersedia.");
  }

  const token = createInvitationToken();
  const [created] = await database.transaction(async (tx) => {
    const [organization] = await tx
      .insert(organizations)
      .values({
        name: parsed.name,
        slug: parsed.slug,
        createdBy: actor.userId,
      })
      .returning({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
      });

    if (!organization) {
      throw new AuthDomainError("Organisasi tidak berhasil dibuat.");
    }

    const [invitation] = await tx
      .insert(invitations)
      .values({
        email: parsed.ownerEmail,
        organizationId: organization.id,
        roleId: ownerRole.id,
        tokenHash: hashInvitationToken(token),
        expiresAt: new Date(Date.now() + staffInvitationLifetimeMs),
        createdBy: actor.userId,
      })
      .returning({ id: invitations.id });

    if (!invitation) {
      throw new AuthDomainError("Undangan Business Owner tidak berhasil dibuat.");
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: organization.id,
      action: "organization.created",
      entityType: "organization",
      entityId: organization.id,
      metadata: { slug: organization.slug },
    });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: organization.id,
      action: "organization.business_owner_invited",
      entityType: "invitation",
      entityId: invitation.id,
      metadata: { email: parsed.ownerEmail },
    });

    return [{ organization, invitation }] as const;
  });

  await deliverInvitation(
    created.invitation.id,
    parsed.ownerEmail,
    token,
    "Undangan Business Owner PETORA",
    `Anda diundang mengelola organisasi ${created.organization.name}.`,
  );
  return created.organization;
}

export async function setOrganizationStatus(input: unknown): Promise<void> {
  const parsed = setOrganizationStatusSchema.parse(input);
  const actor = await requirePermission("platform:organizations:manage", {
    kind: "platform",
  });
  const database = getDb();

  await database.transaction(async (tx) => {
    const [organization] = await tx
      .select({
        id: organizations.id,
        status: organizations.status,
      })
      .from(organizations)
      .where(eq(organizations.id, parsed.organizationId))
      .for("update");

    if (!organization) {
      throw new AuthDomainError("Organisasi tidak ditemukan.");
    }
    if (organization.status === parsed.status) return;

    await tx
      .update(organizations)
      .set({ status: parsed.status, updatedAt: new Date() })
      .where(eq(organizations.id, parsed.organizationId));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: organization.id,
      action:
        parsed.status === "active"
          ? "organization.activated"
          : "organization.suspended",
      entityType: "organization",
      entityId: organization.id,
    });
  });
}

export async function createBranch(input: unknown): Promise<{ id: string }> {
  const parsed = createBranchSchema.parse(input);
  const actor = await requirePermission("platform:branches:manage", {
    kind: "platform",
  });
  const database = getDb();
  const [organization] = await database
    .select({ id: organizations.id })
    .from(organizations)
    .where(
      and(
        eq(organizations.id, parsed.organizationId),
        eq(organizations.status, "active"),
      ),
    )
    .limit(1);

  if (!organization) {
    throw new AuthDomainError("Organisasi aktif tidak ditemukan.");
  }

  const [branch] = await database.transaction(async (tx) => {
    const [createdBranch] = await tx
      .insert(branches)
      .values({
        organizationId: parsed.organizationId,
        name: parsed.name,
        slug: parsed.slug,
        createdBy: actor.userId,
      })
      .returning({ id: branches.id });

    if (!createdBranch) {
      throw new AuthDomainError("Cabang tidak berhasil dibuat.");
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: createdBranch.id,
      action: "branch.created",
      entityType: "branch",
      entityId: createdBranch.id,
      metadata: { slug: parsed.slug },
    });
    return [createdBranch] as const;
  });

  return branch;
}

export async function setBranchStatus(
  branchId: string,
  status: "active" | "inactive",
): Promise<void> {
  const branchIdResult = branchIdSchema.safeParse(branchId);
  if (!branchIdResult.success) {
    throw new AuthDomainError("ID cabang tidak valid.");
  }

  const actor = await requirePermission("platform:branches:manage", {
    kind: "platform",
  });
  const database = getDb();

  await database.transaction(async (tx) => {
    const [branch] = await tx
      .select({
        id: branches.id,
        organizationId: branches.organizationId,
        status: branches.status,
      })
      .from(branches)
      .where(eq(branches.id, branchId))
      .limit(1);

    if (!branch) {
      throw new AuthDomainError("Cabang tidak ditemukan.");
    }

    if (branch.status === status) return;

    await tx
      .update(branches)
      .set({ status, updatedAt: new Date() })
      .where(eq(branches.id, branchId));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: branch.organizationId,
      branchId,
      action: `branch.${status === "active" ? "activated" : "deactivated"}`,
      entityType: "branch",
      entityId: branchId,
    });
  });
}

export async function createOrganizationRole(
  input: unknown,
): Promise<{ id: string }> {
  const parsed = createRoleSchema.parse(input);
  const actor = await requirePermission("organizations:roles:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  const [role] = await database.transaction(async (tx) => {
    const [createdRole] = await tx
      .insert(roles)
      .values({
        key: parsed.key,
        name: parsed.name,
        scope: parsed.scope,
        organizationId: parsed.organizationId,
        isSystem: false,
        createdBy: actor.userId,
      })
      .returning({ id: roles.id });

    if (!createdRole) {
      throw new AuthDomainError("Role tidak berhasil dibuat.");
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "organization.role_created",
      entityType: "role",
      entityId: createdRole.id,
      metadata: { key: parsed.key, scope: parsed.scope },
    });
    return [createdRole] as const;
  });

  return role;
}

export async function setOrganizationRolePermissions(
  input: unknown,
): Promise<void> {
  const parsed = setRolePermissionsSchema.parse(input);
  const actor = await requirePermission("organizations:permissions:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  const [role] = await database
    .select({
      id: roles.id,
      key: roles.key,
      isSystem: roles.isSystem,
    })
    .from(roles)
    .where(
      and(
        eq(roles.id, parsed.roleId),
        eq(roles.organizationId, parsed.organizationId),
      ),
    )
    .limit(1);

  if (!role || role.isSystem) {
    throw new AuthDomainError(
      "Hanya role khusus organisasi yang dapat dikonfigurasi.",
    );
  }

  if (parsed.permissionKeys.some((key) => key.startsWith("platform:"))) {
    throw new AuthDomainError(
      "Permission platform tidak dapat diberikan ke role bisnis.",
    );
  }

  const existingPermissions =
    parsed.permissionKeys.length > 0
      ? await database
          .select({ id: permissions.id, key: permissions.key })
          .from(permissions)
          .where(inArray(permissions.key, parsed.permissionKeys))
      : [];

  const permissionMap = new Map(
    existingPermissions.map((permission) => [permission.key, permission.id]),
  );
  if (permissionMap.size !== new Set(parsed.permissionKeys).size) {
    throw new AuthDomainError("Satu atau lebih permission tidak terdaftar.");
  }

  await database.transaction(async (tx) => {
    await tx
      .delete(rolePermissions)
      .where(eq(rolePermissions.roleId, parsed.roleId));

    for (const permissionKey of new Set(parsed.permissionKeys)) {
      const permissionId = permissionMap.get(permissionKey);
      if (!permissionId) {
        throw new AuthDomainError(
          `Permission ${permissionKey} tidak tersedia.`,
        );
      }
      await tx.insert(rolePermissions).values({
        roleId: parsed.roleId,
        permissionId,
        grantedBy: actor.userId,
      });
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "organization.role_permissions_replaced",
      entityType: "role",
      entityId: parsed.roleId,
      metadata: { permissionCount: permissionMap.size },
    });
  });
}

export async function createStaffInvitation(
  input: unknown,
): Promise<{ id: string }> {
  const parsed = createInvitationSchema.parse(input);
  const actor = await requirePermission("organizations:members:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  const [role] = await database
    .select({
      id: roles.id,
      key: roles.key,
      scope: roles.scope,
      organizationId: roles.organizationId,
    })
    .from(roles)
    .where(eq(roles.id, parsed.roleId))
    .limit(1);

  if (
    !role ||
    role.scope === "platform" ||
    role.key === "customer" ||
    (role.organizationId !== null &&
      role.organizationId !== parsed.organizationId)
  ) {
    throw new AuthDomainError("Role undangan tidak tersedia untuk organisasi ini.");
  }

  if (parsed.branchId && role.scope !== "branch") {
    throw new AuthDomainError("Role cabang hanya dapat diundang ke scope cabang.");
  }
  if (!parsed.branchId && role.scope !== "organization") {
    throw new AuthDomainError("Role organisasi diperlukan untuk undangan organisasi.");
  }

  if (parsed.branchId) {
    await requirePermission("platform:branches:manage", { kind: "platform" });
    const [branch] = await database
      .select({ id: branches.id })
      .from(branches)
      .where(
        and(
          eq(branches.id, parsed.branchId),
          eq(branches.organizationId, parsed.organizationId),
          eq(branches.status, "active"),
        ),
      )
      .limit(1);
    if (!branch) {
      throw new AuthDomainError(
        "Cabang aktif tidak ditemukan di organisasi tersebut.",
      );
    }
  }

  const token = createInvitationToken();
  const [invitation] = await database.transaction(async (tx) => {
    const [createdInvitation] = await tx
      .insert(invitations)
      .values({
        email: parsed.email,
        organizationId: parsed.organizationId,
        branchId: parsed.branchId ?? null,
        roleId: role.id,
        tokenHash: hashInvitationToken(token),
        expiresAt: new Date(Date.now() + staffInvitationLifetimeMs),
        createdBy: actor.userId,
      })
      .returning({ id: invitations.id });

    if (!createdInvitation) {
      throw new AuthDomainError("Undangan staf tidak berhasil dibuat.");
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "staff.invited",
      entityType: "invitation",
      entityId: createdInvitation.id,
      metadata: { email: parsed.email, roleKey: role.key },
    });
    return [createdInvitation] as const;
  });

  await deliverInvitation(
    invitation.id,
    parsed.email,
    token,
    "Undangan staf PETORA",
    "Gunakan tautan berikut untuk membuat atau membuka akun PETORA dan menerima undangan staf.",
  );
  return invitation;
}

export async function acceptInvitation(
  input: unknown,
): Promise<{ roleKey: string; organizationId: string | null }> {
  const { token } = acceptInvitationSchema.parse(input);
  const actor = await getAuthenticatedActor();
  if (!actor.emailVerified) {
    throw new AuthDomainError("Verifikasi email sebelum menerima undangan.");
  }

  const database = getDb();
  const tokenHash = hashInvitationToken(token);

  return database.transaction(async (tx) => {
    const [invitation] = await tx
      .select()
      .from(invitations)
      .where(eq(invitations.tokenHash, tokenHash))
      .for("update");

    if (
      !invitation ||
      invitation.status !== "pending" ||
      invitation.expiresAt <= new Date()
    ) {
      throw new AuthDomainError(
        "Undangan tidak valid, kedaluwarsa, atau sudah digunakan.",
      );
    }
    if (invitation.email !== actor.email.trim().toLowerCase()) {
      throw new AuthDomainError("Undangan ini ditujukan untuk alamat email lain.");
    }

    const [role] = await tx
      .select({
        id: roles.id,
        key: roles.key,
        scope: roles.scope,
        organizationId: roles.organizationId,
      })
      .from(roles)
      .where(eq(roles.id, invitation.roleId))
      .limit(1);

    if (!role) {
      throw new AuthDomainError("Role undangan tidak lagi tersedia.");
    }

    if (invitation.kind === "platform_owner") {
      if (
        role.key !== "platform_owner" ||
        invitation.organizationId ||
        invitation.branchId
      ) {
        throw new AuthDomainError(
          "Undangan Platform Owner memiliki scope tidak valid.",
        );
      }

      const [bootstrap] = await tx
        .select({ id: platformOwnerBootstrap.id })
        .from(platformOwnerBootstrap)
        .where(
          and(
            eq(platformOwnerBootstrap.id, "platform-owner"),
            eq(platformOwnerBootstrap.invitationId, invitation.id),
            isNull(platformOwnerBootstrap.consumedAt),
          ),
        )
        .for("update");
      if (!bootstrap) {
        throw new AuthDomainError("Bootstrap Platform Owner tidak aktif.");
      }

      await tx
        .insert(userRoles)
        .values({
          userId: actor.userId,
          roleId: role.id,
          scopeKey: "platform",
          assignedBy: null,
        })
        .onConflictDoNothing();
      await tx
        .update(platformOwnerBootstrap)
        .set({ consumedAt: new Date(), updatedAt: new Date() })
        .where(eq(platformOwnerBootstrap.id, bootstrap.id));
    } else {
      if (!invitation.organizationId || role.scope === "platform") {
        throw new AuthDomainError("Undangan staf memiliki scope tidak valid.");
      }
      const [organization] = await tx
        .select({ id: organizations.id })
        .from(organizations)
        .where(
          and(
            eq(organizations.id, invitation.organizationId),
            eq(organizations.status, "active"),
          ),
        )
        .limit(1);
      if (!organization) {
        throw new AuthDomainError("Organisasi undangan tidak lagi aktif.");
      }
      if (
        role.organizationId !== null &&
        role.organizationId !== invitation.organizationId
      ) {
        throw new AuthDomainError("Role tidak termasuk dalam organisasi undangan.");
      }

      await tx
        .insert(organizationMembers)
        .values({
          organizationId: invitation.organizationId,
          userId: actor.userId,
        })
        .onConflictDoNothing();

      let scopeKey = `organization:${invitation.organizationId}`;
      if (invitation.branchId) {
        if (role.scope !== "branch") {
          throw new AuthDomainError("Undangan cabang memerlukan role cabang.");
        }
        const [branch] = await tx
          .select({ id: branches.id })
          .from(branches)
          .where(
            and(
              eq(branches.id, invitation.branchId),
              eq(branches.organizationId, invitation.organizationId),
              eq(branches.status, "active"),
            ),
          )
          .limit(1);
        if (!branch) {
          throw new AuthDomainError("Cabang undangan tidak lagi aktif.");
        }
        await tx
          .insert(branchMembers)
          .values({
            branchId: invitation.branchId,
            userId: actor.userId,
          })
          .onConflictDoNothing();
        scopeKey = `branch:${invitation.branchId}`;
      } else if (role.scope !== "organization") {
        throw new AuthDomainError("Undangan organisasi memerlukan role organisasi.");
      }

      await tx
        .insert(userRoles)
        .values({
          userId: actor.userId,
          roleId: role.id,
          organizationId: invitation.organizationId,
          branchId: invitation.branchId,
          scopeKey,
          assignedBy: invitation.createdBy,
        })
        .onConflictDoNothing();
    }

    await tx
      .update(invitations)
      .set({ status: "accepted", acceptedAt: new Date() })
      .where(
        and(
          eq(invitations.id, invitation.id),
          eq(invitations.status, "pending"),
          gt(invitations.expiresAt, new Date()),
        ),
      );
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: invitation.organizationId,
      branchId: invitation.branchId,
      action:
        invitation.kind === "platform_owner"
          ? "platform_owner.bootstrap_accepted"
          : "staff.invitation_accepted",
      entityType: "invitation",
      entityId: invitation.id,
      metadata: { roleKey: role.key },
    });

    return {
      roleKey: role.key,
      organizationId: invitation.organizationId,
    };
  });
}

export async function revokeOrganizationInvitation(
  input: unknown,
): Promise<void> {
  const parsed = revokeInvitationSchema.parse(input);
  const actor = await requirePermission("organizations:members:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();

  await database.transaction(async (tx) => {
    const [invitation] = await tx
      .select({
        id: invitations.id,
        status: invitations.status,
        branchId: invitations.branchId,
      })
      .from(invitations)
      .where(
        and(
          eq(invitations.id, parsed.invitationId),
          eq(invitations.organizationId, parsed.organizationId),
        ),
      )
      .for("update");

    if (!invitation || invitation.status !== "pending") {
      throw new AuthDomainError("Undangan aktif tidak ditemukan.");
    }
    if (invitation.branchId) {
      await requirePermission("platform:branches:manage", {
        kind: "platform",
      });
    }

    await tx
      .update(invitations)
      .set({ status: "revoked", revokedAt: new Date() })
      .where(eq(invitations.id, invitation.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: invitation.branchId,
      action: "staff.invitation_revoked",
      entityType: "invitation",
      entityId: invitation.id,
    });
  });
}

export async function removeOrganizationMember(input: unknown): Promise<void> {
  const parsed = removeOrganizationMemberSchema.parse(input);
  const actor = await requirePermission("organizations:members:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  const scopeKey = `organization:${parsed.organizationId}`;

  await database.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${parsed.organizationId}))`,
    );

    const [membership] = await tx
      .select({ id: organizationMembers.id })
      .from(organizationMembers)
      .where(
        and(
          eq(organizationMembers.organizationId, parsed.organizationId),
          eq(organizationMembers.userId, parsed.userId),
        ),
      )
      .for("update");

    if (!membership) {
      throw new AuthDomainError("Anggota organisasi tidak ditemukan.");
    }

    const [businessOwner] = await tx
      .select({ id: userRoles.id })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(
        and(
          eq(userRoles.userId, parsed.userId),
          eq(userRoles.organizationId, parsed.organizationId),
          eq(userRoles.scopeKey, scopeKey),
          eq(roles.key, "business_owner"),
        ),
      )
      .limit(1);

    if (businessOwner) {
      const owners = await tx
        .select({ userId: userRoles.userId })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(
          and(
            eq(userRoles.organizationId, parsed.organizationId),
            eq(userRoles.scopeKey, scopeKey),
            eq(roles.key, "business_owner"),
          ),
        )
        .for("update");
      if (new Set(owners.map((owner) => owner.userId)).size <= 1) {
        throw new AuthDomainError(
          "Organisasi harus memiliki setidaknya satu Business Owner.",
        );
      }
    }

    await tx
      .delete(userRoles)
      .where(
        and(
          eq(userRoles.userId, parsed.userId),
          eq(userRoles.organizationId, parsed.organizationId),
        ),
      );
    await tx
      .delete(organizationMembers)
      .where(eq(organizationMembers.id, membership.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "organization.member_removed",
      entityType: "organization_member",
      entityId: membership.id,
      metadata: { removedUserId: parsed.userId },
    });
  });
}

export async function removeBranchMember(input: unknown): Promise<void> {
  const parsed = removeBranchMemberSchema.parse(input);
  const actor = await requirePermission("platform:branches:manage", {
    kind: "platform",
  });
  const database = getDb();

  await database.transaction(async (tx) => {
    const [membership] = await tx
      .select({
        id: branchMembers.id,
        organizationId: branches.organizationId,
      })
      .from(branchMembers)
      .innerJoin(branches, eq(branchMembers.branchId, branches.id))
      .where(
        and(
          eq(branchMembers.branchId, parsed.branchId),
          eq(branchMembers.userId, parsed.userId),
        ),
      )
      .for("update");

    if (!membership) {
      throw new AuthDomainError("Anggota cabang tidak ditemukan.");
    }

    await tx
      .delete(userRoles)
      .where(
        and(
          eq(userRoles.userId, parsed.userId),
          eq(userRoles.branchId, parsed.branchId),
        ),
      );
    await tx
      .delete(branchMembers)
      .where(eq(branchMembers.id, membership.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: membership.organizationId,
      branchId: parsed.branchId,
      action: "branch.member_removed",
      entityType: "branch_member",
      entityId: membership.id,
      metadata: { removedUserId: parsed.userId },
    });
  });
}
