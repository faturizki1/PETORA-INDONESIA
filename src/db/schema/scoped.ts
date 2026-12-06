import { text, uuid } from "drizzle-orm/pg-core";
import { branches, organizations } from "./access";
import { user } from "./auth";
import { createdAtColumn, updatedAtColumn } from "./columns";

export function timestampColumns() {
  return {
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  };
}

export function organizationScopeColumns() {
  return {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
  };
}

export function organizationBranchScopeColumns(
  branchDeleteAction: "cascade" | "restrict",
) {
  return {
    ...organizationScopeColumns(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: branchDeleteAction }),
  };
}

export function auditActorColumns() {
  return {
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  };
}
