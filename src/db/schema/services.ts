import {
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { branches, organizations } from "./access";
import { user } from "./auth";
import { pets } from "./customers";
import { createdAtColumn, updatedAtColumn } from "./columns";

export const serviceStatus = pgEnum("service_status", [
  "active",
  "inactive",
]);

export const appointmentStatus = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "checked_in",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
]);

export const serviceCategories = pgTable("service_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("service_categories_org_slug_unique").on(
    table.organizationId,
    table.slug,
  ),
]);

function organizationBranchReferenceColumns(
  branchDeleteAction: "cascade" | "restrict",
) {
  return {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: branchDeleteAction }),
  };
}

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchReferenceColumns("cascade"),
  categoryId: uuid("category_id").references(
    () => serviceCategories.id,
    { onDelete: "set null" },
  ),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 14, scale: 2 }).notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  capacity: integer("capacity").notNull().default(1),
  supportedSpecies: jsonb("supported_species")
    .$type<string[]>()
    .notNull()
    .default([]),
  requirements: text("requirements"),
  status: serviceStatus("status").notNull().default("active"),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  uniqueIndex("services_branch_slug_unique").on(table.branchId, table.slug),
  index("services_branch_status_idx").on(table.branchId, table.status),
]);

function servicePricingColumns(durationDefault: number | undefined = undefined) {
  return {
    name: text("name").notNull(),
    price: numeric("price", { precision: 14, scale: 2 }).notNull(),
    durationMinutes:
      durationDefault === undefined
        ? integer("duration_minutes").notNull()
        : integer("duration_minutes").notNull().default(durationDefault),
    status: serviceStatus("status").notNull().default("active"),
    createdAt: createdAtColumn(),
    updatedAt: updatedAtColumn(),
  };
}

export const servicePackages = pgTable("service_packages", {
  id: uuid("id").defaultRandom().primaryKey(),
  serviceId: uuid("service_id")
    .notNull()
    .references(() => services.id, { onDelete: "cascade" }),
  ...servicePricingColumns(),
});

export const serviceAddons = pgTable("service_addons", {
  id: uuid("id").defaultRandom().primaryKey(),
  serviceId: uuid("service_id")
    .notNull()
    .references(() => services.id, { onDelete: "cascade" }),
  ...servicePricingColumns(0),
});

export const appointments = pgTable("appointments", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchReferenceColumns("restrict"),
  customerUserId: text("customer_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  petId: uuid("pet_id")
    .notNull()
    .references(() => pets.id, { onDelete: "restrict" }),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  status: appointmentStatus("status").notNull().default("pending"),
  notes: text("notes"),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  index("appointments_branch_start_idx").on(table.branchId, table.startAt),
  index("appointments_pet_start_idx").on(table.petId, table.startAt),
  index("appointments_customer_start_idx").on(
    table.customerUserId,
    table.startAt,
  ),
]);

export const appointmentServices = pgTable("appointment_services", {
  id: uuid("id").defaultRandom().primaryKey(),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id")
    .notNull()
    .references(() => services.id, { onDelete: "restrict" }),
  priceSnapshot: numeric("price_snapshot", {
    precision: 14,
    scale: 2,
  }).notNull(),
  durationSnapshotMinutes: integer("duration_snapshot_minutes").notNull(),
}, (table) => [
  uniqueIndex("appointment_services_unique").on(
    table.appointmentId,
    table.serviceId,
  ),
]);

export const appointmentStaff = pgTable("appointment_staff", {
  id: uuid("id").defaultRandom().primaryKey(),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  staffUserId: text("staff_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
}, (table) => [
  uniqueIndex("appointment_staff_unique").on(
    table.appointmentId,
    table.staffUserId,
  ),
]);

export const appointmentStatusHistory = pgTable(
  "appointment_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    appointmentId: uuid("appointment_id")
      .notNull()
      .references(() => appointments.id, { onDelete: "cascade" }),
    fromStatus: appointmentStatus("from_status"),
    toStatus: appointmentStatus("to_status").notNull(),
    reason: text("reason"),
    changedBy: text("changed_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: createdAtColumn(),
  },
);

export const serviceRecords = pgTable("service_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  performedByUserId: text("performed_by_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  summary: text("summary").notNull(),
  outcome: text("outcome"),
  createdAt: createdAtColumn(),
});

export const serviceFeedback = pgTable("service_feedback", {
  id: uuid("id").defaultRandom().primaryKey(),
  appointmentId: uuid("appointment_id")
    .notNull()
    .unique()
    .references(() => appointments.id, { onDelete: "cascade" }),
  customerUserId: text("customer_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: createdAtColumn(),
});
