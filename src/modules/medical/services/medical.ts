import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  medicalRecords,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import {
  requireVeterinarian,
  requireVeterinarianPetContext,
} from "../server/authorization";
import { MedicalDomainError } from "../domain/errors";
import {
  createMedicalRecordSchema,
  correctMedicalRecordSchema,
  finalizeMedicalRecordSchema,
  updateMedicalRecordSchema,
} from "../validations/medical";

type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];

async function appendRecordAudit(
  transaction: DatabaseTransaction,
  input: {
    actorUserId: string;
    organizationId: string;
    branchId: string;
    action: string;
    entityId: string;
    metadata: Record<string, string | number | boolean | null>;
  },
) {
  await appendAuditEvent(transaction, {
    ...input,
    entityType: "medical_record",
  });
}

async function updateRecordAndAudit(
  transaction: DatabaseTransaction,
  input: {
    recordId: string;
    values: Partial<typeof medicalRecords.$inferInsert>;
    actorUserId: string;
    organizationId: string;
    branchId: string;
    action: string;
    metadata: Record<string, string | number | boolean | null>;
    expectedStatus: "draft" | "finalized" | "corrected";
  },
) {
  const result = await transaction
    .update(medicalRecords)
    .set(input.values)
    .where(and(eq(medicalRecords.id, input.recordId), eq(medicalRecords.status, input.expectedStatus)));
  if (result.rowCount === 0) {
    throw new MedicalDomainError("Rekam medis sudah berubah status, operasi dibatalkan.", 409);
  }
  await appendRecordAudit(transaction, {
    actorUserId: input.actorUserId,
    organizationId: input.organizationId,
    branchId: input.branchId,
    action: input.action,
    entityId: input.recordId,
    metadata: input.metadata,
  });
}

async function getRecordForMutation(recordId: string, tx: DatabaseTransaction) {
  const [record] = await tx
    .select({
      id: medicalRecords.id,
      organizationId: medicalRecords.organizationId,
      branchId: medicalRecords.branchId,
      petId: medicalRecords.petId,
      appointmentId: medicalRecords.appointmentId,
      status: medicalRecords.status,
      attendingVeterinarianId: medicalRecords.attendingVeterinarianId,
    })
    .from(medicalRecords)
    .where(eq(medicalRecords.id, recordId))
    .for("update")
    .limit(1);
  if (!record) {
    throw new MedicalDomainError("Rekam medis tidak ditemukan.", 404);
  }
  return record;
}

async function requireRecordOwner(
  record: {
    organizationId: string;
    branchId: string;
    attendingVeterinarianId: string;
  },
  permissionKey: "medical-records:write" | "medical-records:finalize",
) {
  const actor = await requireVeterinarian(permissionKey, {
    kind: "branch",
    branchId: record.branchId,
    organizationId: record.organizationId,
  });
  if (record.attendingVeterinarianId !== actor.userId) {
    throw new MedicalDomainError(
      "Veterinarian hanya dapat mengubah atau mengoreksi rekam medis miliknya.",
      403,
    );
  }
  return actor;
}

async function mutateDraftRecord(
  recordId: string,
  permissionKey: "medical-records:write" | "medical-records:finalize",
  buildValues: (record: { id: string; organizationId: string; branchId: string; attendingVeterinarianId: string }) => Partial<typeof medicalRecords.$inferInsert>,
  action: string,
  metadata: Record<string, string | number | boolean | null>,
) {
  const database = getDb();

  await database.transaction(async (tx) => {
    const record = await getRecordForMutation(recordId, tx);
    if (record.status !== "draft") {
      throw new MedicalDomainError("Rekam medis yang sudah finalized tidak dapat diedit.");
    }
    const actor = await requireRecordOwner(record, permissionKey);

    await updateRecordAndAudit(tx, {
      recordId: record.id,
      values: buildValues(record),
      actorUserId: actor.userId,
      organizationId: record.organizationId,
      branchId: record.branchId,
      action,
      metadata,
      expectedStatus: "draft",
    });
  });
}

export async function createMedicalRecord(input: unknown): Promise<string> {
  const parsed = createMedicalRecordSchema.parse(input);
  const { actor, database } = await requireVeterinarianPetContext(
    "medical-records:write",
    parsed.organizationId,
    parsed.branchId,
    parsed.petId,
  );

  return database.transaction(async (tx) => {
    const [record] = await tx
      .insert(medicalRecords)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        petId: parsed.petId,
        appointmentId: parsed.appointmentId ?? null,
        visitType: parsed.visitType,
        subjective: parsed.subjective ?? null,
        objective: parsed.objective ?? null,
        assessment: parsed.assessment ?? null,
        plan: parsed.plan ?? null,
        attendingVeterinarianId: actor.userId,
      })
      .returning({ id: medicalRecords.id });
    await appendRecordAudit(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "medical_record.created",
      entityId: record.id,
      metadata: { petId: parsed.petId, status: "draft" },
    });
    return record.id;
  });
}

export async function updateDraftMedicalRecord(input: unknown): Promise<void> {
  const parsed = updateMedicalRecordSchema.parse(input);
  await mutateDraftRecord(
    parsed.recordId,
    "medical-records:write",
    (_record) => ({
      subjective: parsed.subjective,
      objective: parsed.objective,
      assessment: parsed.assessment,
      plan: parsed.plan,
      updatedAt: new Date(),
    }),
    "medical_record.updated",
    { status: "draft" },
  );
}

export async function finalizeMedicalRecord(input: unknown): Promise<void> {
  const parsed = finalizeMedicalRecordSchema.parse(input);
  await mutateDraftRecord(
    parsed.recordId,
    "medical-records:finalize",
    (_record) => ({
      status: "finalized",
      finalizedAt: new Date(),
      updatedAt: new Date(),
    }),
    "medical_record.finalized",
    { status: "finalized" },
  );
}

export async function correctFinalizedMedicalRecord(
  input: unknown,
): Promise<string> {
  const parsed = correctMedicalRecordSchema.parse(input);
  const database = getDb();

  return database.transaction(async (tx) => {
    const record = await getRecordForMutation(parsed.recordId, tx);
    if (record.status !== "finalized") {
      throw new MedicalDomainError(
        "Hanya rekam medis finalized yang dapat dikoreksi.",
      );
    }
    const actor = await requireRecordOwner(
      record,
      "medical-records:finalize",
    );

    await tx
      .update(medicalRecords)
      .set({ status: "corrected", updatedAt: new Date() })
      .where(eq(medicalRecords.id, record.id));
    const [corrected] = await tx
      .insert(medicalRecords)
      .values({
        organizationId: record.organizationId,
        branchId: record.branchId,
        petId: record.petId,
        appointmentId: record.appointmentId,
        status: "draft",
        visitType: parsed.visitType,
        subjective: parsed.subjective ?? null,
        objective: parsed.objective ?? null,
        assessment: parsed.assessment ?? null,
        plan: parsed.plan ?? null,
        attendingVeterinarianId: actor.userId,
        correctedRecordId: record.id,
      })
      .returning({ id: medicalRecords.id });
    await appendRecordAudit(tx, {
      actorUserId: actor.userId,
      organizationId: record.organizationId,
      branchId: record.branchId,
      action: "medical_record.corrected",
      entityId: corrected.id,
      metadata: {
        correctedFromRecordId: record.id,
        reason: parsed.correctionReason,
      },
    });
    return corrected.id;
  });
}