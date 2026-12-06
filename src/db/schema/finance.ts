import {
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { createdAtColumn, updatedAtColumn } from "./columns";
import {
  auditActorColumns,
  organizationBranchScopeColumns,
  organizationScopeColumns,
  optionalOrganizationBranchScopeColumns,
} from "./scoped";

export const accountCategory = pgEnum("account_category", [
  "asset",
  "liability",
  "equity",
  "revenue",
  "expense",
]);

export const journalStatus = pgEnum("journal_status", ["draft", "posted", "reversed"]);
export const periodStatus = pgEnum("period_status", ["open", "closed"]);
export const supplierStatus = pgEnum("supplier_status", ["active", "inactive"]);
export const purchaseOrderStatus = pgEnum("purchase_order_status", [
  "draft",
  "submitted",
  "approved",
  "received",
  "cancelled",
]);
export const staffStatus = pgEnum("staff_status", [
  "active",
  "inactive",
  "terminated",
]);

export const accountingPeriods = pgTable("accounting_periods", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...optionalOrganizationBranchScopeColumns("cascade"),
  periodMonth: text("period_month").notNull(),
  status: periodStatus("status").notNull().default("open"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closedBy: text("closed_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("accounting_periods_org_branch_month_unique").on(
    table.organizationId,
    table.branchId,
    table.periodMonth,
  ),
]);

export const chartOfAccounts = pgTable("chart_of_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  category: accountCategory("category").notNull(),
  active: integer("active").notNull().default(1),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("chart_of_accounts_org_code_unique").on(
    table.organizationId,
    table.code,
  ),
]);

export const journalEntries = pgTable("journal_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...optionalOrganizationBranchScopeColumns("restrict"),
  periodId: uuid("period_id")
    .notNull()
    .references(() => accountingPeriods.id, { onDelete: "restrict" }),
  entryNumber: text("entry_number").notNull(),
  description: text("description").notNull(),
  status: journalStatus("status").notNull().default("draft"),
  postedAt: timestamp("posted_at", { withTimezone: true }),
  postedBy: text("posted_by").references(() => user.id, {
    onDelete: "set null",
  }),
  reversedEntryId: uuid("reversed_entry_id"),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("journal_entries_org_number_unique").on(
    table.organizationId,
    table.entryNumber,
  ),
  index("journal_entries_period_idx").on(table.periodId, table.status),
]);

export const journalLines = pgTable("journal_lines", {
  id: uuid("id").defaultRandom().primaryKey(),
  journalEntryId: uuid("journal_entry_id")
    .notNull()
    .references(() => journalEntries.id, { onDelete: "cascade" }),
  accountId: uuid("account_id")
    .notNull()
    .references(() => chartOfAccounts.id, { onDelete: "restrict" }),
  debit: numeric("debit", { precision: 14, scale: 2 }).notNull().default("0"),
  credit: numeric("credit", { precision: 14, scale: 2 }).notNull().default("0"),
  memo: text("memo"),
});

export const suppliers = pgTable("suppliers", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  status: supplierStatus("status").notNull().default("active"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("suppliers_org_code_unique").on(table.organizationId, table.code),
]);

export const purchaseRequests = pgTable("purchase_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchScopeColumns("cascade"),
  requestedBy: text("requested_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  description: text("description").notNull(),
  status: purchaseOrderStatus("status").notNull().default("draft"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
});

export const purchaseOrders = pgTable("purchase_orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchScopeColumns("restrict"),
  supplierId: uuid("supplier_id")
    .notNull()
    .references(() => suppliers.id, { onDelete: "restrict" }),
  requestId: uuid("request_id").references(() => purchaseRequests.id, {
    onDelete: "set null",
  }),
  number: text("number").notNull(),
  status: purchaseOrderStatus("status").notNull().default("draft"),
  totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull(),
  ...auditActorColumns(),
}, (table) => [
  uniqueIndex("purchase_orders_org_number_unique").on(
    table.organizationId,
    table.number,
  ),
]);

export const purchaseReceipts = pgTable("purchase_receipts", {
  id: uuid("id").defaultRandom().primaryKey(),
  purchaseOrderId: uuid("purchase_order_id")
    .notNull()
    .references(() => purchaseOrders.id, { onDelete: "restrict" }),
  receivedBy: text("received_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
  notes: text("notes"),
  createdAt: createdAtColumn(),
});

export const supplierInvoices = pgTable("supplier_invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationScopeColumns(),
  supplierId: uuid("supplier_id")
    .notNull()
    .references(() => suppliers.id, { onDelete: "restrict" }),
  purchaseOrderId: uuid("purchase_order_id").references(
    () => purchaseOrders.id,
    { onDelete: "set null" },
  ),
  invoiceNumber: text("invoice_number").notNull(),
  invoiceDate: timestamp("invoice_date", { withTimezone: false }).notNull(),
  dueDate: timestamp("due_date", { withTimezone: false }),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  status: supplierStatus("status").notNull().default("active"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
});

export const staffProfiles = pgTable("staff_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  ...organizationScopeColumns(),
  employeeNumber: text("employee_number").notNull(),
  position: text("position"),
  department: text("department"),
  status: staffStatus("status").notNull().default("active"),
  employmentStart: timestamp("employment_start", { withTimezone: false }),
  employmentEnd: timestamp("employment_end", { withTimezone: false }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("staff_profiles_org_employee_unique").on(
    table.organizationId,
    table.employeeNumber,
  ),
]);

export const payrollRecords = pgTable("payroll_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...optionalOrganizationBranchScopeColumns("cascade"),
  periodMonth: text("period_month").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  grossAmount: numeric("gross_amount", { precision: 14, scale: 2 }).notNull(),
  deductionAmount: numeric("deduction_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  netAmount: numeric("net_amount", { precision: 14, scale: 2 }).notNull(),
  status: text("status").notNull().default("draft"),
  ...auditActorColumns(),
});
