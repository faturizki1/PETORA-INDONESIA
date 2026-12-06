import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  boardingLogs,
  boardingReservations,
  groomingRecords,
  medications,
  vaccinations,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { MedicalDomainError } from "../domain/errors";
import { requireVeterinarianPetContext } from "../server/authorization";
import {
  boardingLogSchema,
  boardingSchema,
  groomingSchema,
  medicationSchema,
  vaccinationSchema,
} from "../validations/care";
import { requireSharedPet } from "../server/pet-share";

type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];

async function appendCareAudit(
  transaction: DatabaseTransaction,
  input: {
    actorUserId: string;
    organizationId: string;
    branchId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata: Record<string, string | number | boolean | null>;
  },
) {
  await appendAuditEvent(transaction, input);
}

async function requireCarePetContext(
  carePermission: "grooming:manage" | "boarding:manage",
  organizationId: string,
  branchId: string,
  petId: string,
) {
  await requirePermission(carePermission, {
    kind: "branch",
    branchId,
    organizationId,
  });
  const actor = await requirePermission("pets:update", {
    kind: "branch",
    branchId,
    organizationId,
  });
  const database = getDb();
  await requireSharedPet(database, petId, branchId);
  return { actor, database };
}

export async function createVaccination(input: unknown): Promise<string> {
  const parsed = vaccinationSchema.parse(input);
  const { actor, database } = await requireVeterinarianPetContext(
    "vaccinations:manage",
    parsed.organizationId,
    parsed.branchId,
    parsed.petId,
  );

  return database.transaction(async (tx) => {
    const [record] = await tx
      .insert(vaccinations)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        petId: parsed.petId,
        vaccineName: parsed.vaccineName,
        scheduledAt: new Date(parsed.scheduledAt),
        batchNumber: parsed.batchNumber ?? null,
        notes: parsed.notes ?? null,
        veterinarianId: actor.userId,
      })
      .returning({ id: vaccinations.id });
    await appendCareAudit(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "vaccination.scheduled",
      entityType: "vaccination",
      entityId: record.id,
      metadata: { petId: parsed.petId, vaccineName: parsed.vaccineName },
    });
    return record.id;
  });
}

export async function createMedication(input: unknown): Promise<string> {
  const parsed = medicationSchema.parse(input);
  const { actor, database } = await requireVeterinarianPetContext(
    "medications:manage",
    parsed.organizationId,
    parsed.branchId,
    parsed.petId,
  );

  return database.transaction(async (tx) => {
    const [record] = await tx
      .insert(medications)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        petId: parsed.petId,
        medicalRecordId: parsed.medicalRecordId ?? null,
        name: parsed.name,
        dosage: parsed.dosage,
        route: parsed.route ?? null,
        frequency: parsed.frequency,
        startAt: new Date(parsed.startAt),
        endAt: parsed.endAt ? new Date(parsed.endAt) : null,
        veterinarianId: actor.userId,
        instructions: parsed.instructions ?? null,
      })
      .returning({ id: medications.id });
    await appendCareAudit(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "medication.prescribed",
      entityType: "medication",
      entityId: record.id,
      metadata: { petId: parsed.petId, name: parsed.name, dosage: parsed.dosage },
    });
    return record.id;
  });
}

export async function createGroomingRecord(input: unknown): Promise<string> {
  const parsed = groomingSchema.parse(input);
  const { actor, database } = await requireCarePetContext(
    "grooming:manage",
    parsed.organizationId,
    parsed.branchId,
    parsed.petId,
  );

  return database.transaction(async (tx) => {
    const [record] = await tx
      .insert(groomingRecords)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        petId: parsed.petId,
        scheduledAt: new Date(parsed.scheduledAt),
        coatCondition: parsed.coatCondition ?? null,
        skinCondition: parsed.skinCondition ?? null,
        behaviorNotes: parsed.behaviorNotes ?? null,
        healthNotes: parsed.healthNotes ?? null,
        checklist: parsed.checklist ?? null,
        groomerUserId: actor.userId,
      })
      .returning({ id: groomingRecords.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "grooming.recorded",
      entityType: "grooming_record",
      entityId: record.id,
      metadata: { petId: parsed.petId },
    });
    return record.id;
  });
}

export async function createBoardingReservation(input: unknown): Promise<string> {
  const parsed = boardingSchema.parse(input);
  const { actor, database } = await requireCarePetContext(
    "boarding:manage",
    parsed.organizationId,
    parsed.branchId,
    parsed.petId,
  );

  if (new Date(parsed.checkOutAt) <= new Date(parsed.checkInAt)) {
    throw new MedicalDomainError(
      "Waktu checkout harus setelah waktu check-in.",
    );
  }

  return database.transaction(async (tx) => {
    const [reservation] = await tx
      .insert(boardingReservations)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        petId: parsed.petId,
        roomCode: parsed.roomCode,
        checkInAt: new Date(parsed.checkInAt),
        checkOutAt: new Date(parsed.checkOutAt),
        emergencyContact: parsed.emergencyContact ?? null,
        healthNotes: parsed.healthNotes ?? null,
      })
      .returning({ id: boardingReservations.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "boarding.reserved",
      entityType: "boarding_reservation",
      entityId: reservation.id,
      metadata: { petId: parsed.petId, roomCode: parsed.roomCode },
    });
    return reservation.id;
  });
}

export async function createBoardingLog(input: unknown): Promise<string> {
  const parsed = boardingLogSchema.parse(input);
  const database = getDb();
  const [reservation] = await database
    .select({
      id: boardingReservations.id,
      organizationId: boardingReservations.organizationId,
      branchId: boardingReservations.branchId,
      petId: boardingReservations.petId,
    })
    .from(boardingReservations)
    .where(eq(boardingReservations.id, parsed.reservationId))
    .limit(1);
  if (!reservation) {
    throw new MedicalDomainError("Reservasi boarding tidak ditemukan.", 404);
  }
  const careContext = await requireCarePetContext(
    "boarding:manage",
    reservation.organizationId,
    reservation.branchId,
    reservation.petId,
  );
  const actor = careContext.actor;

  return database.transaction(async (tx) => {
    const [log] = await tx
      .insert(boardingLogs)
      .values({
        reservationId: reservation.id,
        loggedByUserId: actor.userId,
        activity: parsed.activity,
        feedingNotes: parsed.feedingNotes ?? null,
        medicationNotes: parsed.medicationNotes ?? null,
        behaviorNotes: parsed.behaviorNotes ?? null,
        loggedAt: new Date(parsed.loggedAt),
      })
      .returning({ id: boardingLogs.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: reservation.organizationId,
      branchId: reservation.branchId,
      action: "boarding.log_created",
      entityType: "boarding_log",
      entityId: log.id,
      metadata: { reservationId: reservation.id, activity: parsed.activity },
    });
    return log.id;
  });
}
