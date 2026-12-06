import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { createdAtColumn, updatedAtColumn } from "./columns";
import { organizationBranchPetScopeColumns } from "./scoped";

export const medicalRecordStatus = pgEnum("medical_record_status", [
  "draft",
  "finalized",
  "corrected",
]);

export const vaccinationStatus = pgEnum("vaccination_status", [
  "scheduled",
  "administered",
  "missed",
  "cancelled",
]);

export const medicationStatus = pgEnum("medication_status", [
  "prescribed",
  "dispensed",
  "completed",
  "cancelled",
]);

export const groomingStatus = pgEnum("grooming_status", [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
]);

export const boardingStatus = pgEnum("boarding_status", [
  "reserved",
  "checked_in",
  "checked_out",
  "cancelled",
]);

export const medicalRecords = pgTable("medical_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchPetScopeColumns("cascade"),
  appointmentId: uuid("appointment_id"),
  status: medicalRecordStatus("status").notNull().default("draft"),
  visitType: text("visit_type").notNull(),
  subjective: text("subjective"),
  objective: text("objective"),
  assessment: text("assessment"),
  plan: text("plan"),
  attendingVeterinarianId: text("attending_veterinarian_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  finalizedAt: timestamp("finalized_at", { withTimezone: true }),
  correctedRecordId: uuid("corrected_record_id"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  index("medical_records_pet_idx").on(table.petId, table.createdAt),
  index("medical_records_branch_idx").on(table.branchId, table.createdAt),
]);

export const healthFollowups = pgTable("health_followups", {
  id: uuid("id").defaultRandom().primaryKey(),
  medicalRecordId: uuid("medical_record_id")
    .notNull()
    .references(() => medicalRecords.id, { onDelete: "cascade" }),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  instructions: text("instructions"),
  createdAt: createdAtColumn(),
});

export const vaccinations = pgTable("vaccinations", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchPetScopeColumns("cascade"),
  vaccineName: text("vaccine_name").notNull(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  administeredAt: timestamp("administered_at", { withTimezone: true }),
  status: vaccinationStatus("status").notNull().default("scheduled"),
  veterinarianId: text("veterinarian_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  batchNumber: text("batch_number"),
  notes: text("notes"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  index("vaccinations_pet_idx").on(table.petId, table.scheduledAt),
]);

export const medications = pgTable("medications", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchPetScopeColumns("cascade"),
  medicalRecordId: uuid("medical_record_id").references(
    () => medicalRecords.id,
    { onDelete: "set null" },
  ),
  name: text("name").notNull(),
  dosage: text("dosage").notNull(),
  route: text("route"),
  frequency: text("frequency").notNull(),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }),
  status: medicationStatus("status").notNull().default("prescribed"),
  veterinarianId: text("veterinarian_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  instructions: text("instructions"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
});

export const groomingRecords = pgTable("grooming_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchPetScopeColumns("cascade"),
  status: groomingStatus("status").notNull().default("scheduled"),
  coatCondition: text("coat_condition"),
  skinCondition: text("skin_condition"),
  behaviorNotes: text("behavior_notes"),
  healthNotes: text("health_notes"),
  checklist: text("checklist"),
  groomerUserId: text("groomer_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
});

export const boardingReservations = pgTable("boarding_reservations", {
  id: uuid("id").defaultRandom().primaryKey(),
  ...organizationBranchPetScopeColumns("cascade"),
  status: boardingStatus("status").notNull().default("reserved"),
  roomCode: text("room_code").notNull(),
  checkInAt: timestamp("check_in_at", { withTimezone: true }).notNull(),
  checkOutAt: timestamp("check_out_at", { withTimezone: true }).notNull(),
  emergencyContact: text("emergency_contact"),
  healthNotes: text("health_notes"),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  index("boarding_reservation_dates_idx").on(
    table.branchId,
    table.checkInAt,
    table.checkOutAt,
  ),
]);

export const boardingLogs = pgTable("boarding_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  reservationId: uuid("reservation_id")
    .notNull()
    .references(() => boardingReservations.id, { onDelete: "cascade" }),
  loggedByUserId: text("logged_by_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  activity: text("activity").notNull(),
  feedingNotes: text("feeding_notes"),
  medicationNotes: text("medication_notes"),
  behaviorNotes: text("behavior_notes"),
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull(),
  createdAt: createdAtColumn(),
});
