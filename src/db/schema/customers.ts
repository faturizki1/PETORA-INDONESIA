import {
  boolean,
  date,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { branches } from "./access";
import { user } from "./auth";
import { createdAtColumn, updatedAtColumn } from "./columns";

export const customerProfiles = pgTable("customer_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  phone: text("phone"),
  primaryAddress: text("primary_address"),
  additionalAddresses: text("additional_addresses"),
  profilePhotoKey: text("profile_photo_key"),
  emergencyContactName: text("emergency_contact_name"),
  emergencyContactPhone: text("emergency_contact_phone"),
  communicationPreferences: jsonb("communication_preferences")
    .$type<{ email: boolean; sms: boolean; whatsapp: boolean }>()
    .notNull()
    .default({ email: true, sms: false, whatsapp: false }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
});

export const pets = pgTable("pets", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerUserId: text("owner_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  photoKey: text("photo_key"),
  species: text("species").notNull(),
  breed: text("breed"),
  sex: text("sex", { enum: ["female", "male", "unknown"] })
    .notNull()
    .default("unknown"),
  birthDate: date("birth_date"),
  color: text("color"),
  weightKg: numeric("weight_kg", { precision: 6, scale: 2 }),
  sterilized: boolean("sterilized"),
  microchipNumber: text("microchip_number"),
  allergies: text("allergies"),
  specialConditions: text("special_conditions"),
  diet: text("diet"),
  temperament: text("temperament"),
  behavior: text("behavior"),
  ownerNotes: text("owner_notes"),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  index("pets_owner_user_id_idx").on(table.ownerUserId),
  index("pets_archived_at_idx").on(table.archivedAt),
]);

export const petBranchShares = pgTable("pet_branch_shares", {
  id: uuid("id").defaultRandom().primaryKey(),
  petId: uuid("pet_id")
    .notNull()
    .references(() => pets.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id, { onDelete: "restrict" }),
  grantedByUserId: text("granted_by_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: createdAtColumn(),
}, (table) => [
  uniqueIndex("pet_branch_shares_pet_branch_unique").on(
    table.petId,
    table.branchId,
  ),
  index("pet_branch_shares_branch_id_idx").on(table.branchId),
]);

export const petDocuments = pgTable("pet_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  petId: uuid("pet_id")
    .notNull()
    .references(() => pets.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["photo", "supporting_document"] })
    .notNull(),
  name: text("name").notNull(),
  objectKey: text("object_key").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: numeric("size_bytes", { precision: 10, scale: 0 }).notNull(),
  uploadedByUserId: text("uploaded_by_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: createdAtColumn(),
  updatedAt: updatedAtColumn(),
}, (table) => [
  index("pet_documents_pet_id_idx").on(table.petId),
  index("pet_documents_deleted_at_idx").on(table.deletedAt),
]);
