import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { createdAtColumn, updatedAtColumn } from "./columns";

export const organizationStatus = pgEnum("organization_status", [
  "active",
  "suspended",
]);
export const branchStatus = pgEnum("branch_status", ["active", "inactive"]);
export const roleScope = pgEnum("role_scope", [
  "platform",
  "organization",
  "branch",
]);
export const invitationStatus = pgEnum("invitation_status", [
  "pending",
  "accepted",
  "revoked",
]);
export const invitationKind = pgEnum("invitation_kind", [
  "staff",
  "platform_owner",
]);

function organizationEntityColumns<TStatus>(status: TStatus) {
  return {
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    status,
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  };
}

function userMembershipColumns() {
  return {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAtColumn(),
  };
}

function organizationBranchReferenceColumns() {
  return {
    organizationId: uuid("organization_id").references(
      () => organizations.id,
      { onDelete: "cascade" },
    ),
    branchId: uuid("branch_id").references(() => branches.id, {
      onDelete: "cascade",
    }),
  };
}

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationEntityColumns(
    organizationStatus("status").notNull().default("active"),
  ),
}, (table) => [
  uniqueIndex("organizations_slug_unique").on(table.slug),
  index("organizations_status_idx").on(table.status),
]);

export const branches = pgTable("branches", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict" }),
  ...organizationEntityColumns(
    branchStatus("status").notNull().default("active"),
  ),
}, (table) => [
  uniqueIndex("branches_organization_slug_unique").on(
    table.organizationId,
    table.slug,
  ),
  index("branches_organization_id_idx").on(table.organizationId),
]);

export const organizationMembers = pgTable("organization_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  ...userMembershipColumns(),
}, (table) => [
  uniqueIndex("organization_members_org_user_unique").on(
    table.organizationId,
    table.userId,
  ),
  index("organization_members_user_id_idx").on(table.userId),
]);

export const branchMembers = pgTable("branch_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "cascade" }),
  ...userMembershipColumns(),
}, (table) => [
  uniqueIndex("branch_members_branch_user_unique").on(
    table.branchId,
    table.userId,
  ),
  index("branch_members_user_id_idx").on(table.userId),
]);

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull(),
  name: text("name").notNull(),
  scope: roleScope("scope").notNull(),
  organizationId: uuid("organization_id").references(
    () => organizations.id,
    { onDelete: "cascade" },
  ),
  isSystem: boolean("is_system").notNull().default(false),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("roles_system_key_unique")
    .on(table.key)
    .where(sql`${table.organizationId} IS NULL`),
  uniqueIndex("roles_org_key_unique")
    .on(table.organizationId, table.key)
    .where(sql`${table.organizationId} IS NOT NULL`),
  index("roles_organization_id_idx").on(table.organizationId),
]);

export const permissions = pgTable("permissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull(),
  description: text("description").notNull(),
  createdAt: createdAtColumn(),
}, (table) => [
  uniqueIndex("permissions_key_unique").on(table.key),
]);

export const rolePermissions = pgTable("role_permissions", {
  roleId: uuid("role_id")
    .notNull()
    .references(() => roles.id, { onDelete: "cascade" }),
  permissionId: uuid("permission_id")
    .notNull()
    .references(() => permissions.id, { onDelete: "cascade" }),
  grantedBy: text("granted_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
}, (table) => [
  uniqueIndex("role_permissions_role_permission_unique").on(
    table.roleId,
    table.permissionId,
  ),
]);

export const userRoles = pgTable("user_roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  roleId: uuid("role_id")
    .notNull()
    .references(() => roles.id, { onDelete: "restrict" }),
  ...organizationBranchReferenceColumns(),
  scopeKey: text("scope_key").notNull(),
  assignedBy: text("assigned_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: createdAtColumn(),
}, (table) => [
  uniqueIndex("user_roles_user_role_scope_unique").on(
    table.userId,
    table.roleId,
    table.scopeKey,
  ),
  index("user_roles_user_scope_idx").on(
    table.userId,
    table.organizationId,
    table.branchId,
  ),
]);

export const invitations = pgTable("invitations", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull(),
  kind: invitationKind("kind").notNull().default("staff"),
  status: invitationStatus("status").notNull().default("pending"),
  ...organizationBranchReferenceColumns(),
  roleId: uuid("role_id")
    .notNull()
    .references(() => roles.id, { onDelete: "restrict" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: createdAtColumn(),
}, (table) => [
  uniqueIndex("invitations_token_hash_unique").on(table.tokenHash),
  index("invitations_email_status_idx").on(table.email, table.status),
]);

export const platformOwnerBootstrap = pgTable("platform_owner_bootstrap", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  invitationId: uuid("invitation_id").references(() => invitations.id, {
    onDelete: "set null",
  }),
  issuedAt: timestamp("issued_at", { withTimezone: true }),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  updatedAt: updatedAtColumn(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: text("actor_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  organizationId: uuid("organization_id").references(
    () => organizations.id,
    { onDelete: "set null" },
  ),
  branchId: uuid("branch_id").references(() => branches.id, {
    onDelete: "set null",
  }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: createdAtColumn(),
}, (table) => [
  index("audit_logs_actor_user_id_idx").on(table.actorUserId),
  index("audit_logs_org_created_idx").on(table.organizationId, table.createdAt),
]);

export const accessSchema = {
  organizations,
  branches,
  organizationMembers,
  branchMembers,
  roles,
  permissions,
  rolePermissions,
  userRoles,
  invitations,
  platformOwnerBootstrap,
  auditLogs,
};
