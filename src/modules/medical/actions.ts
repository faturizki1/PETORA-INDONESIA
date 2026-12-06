"use server";

import type { ActionState } from "@/modules/auth/domain/action-state";
import { runServerAction } from "@/lib/utils/server-action";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { MedicalDomainError } from "./domain/errors";
import {
  correctFinalizedMedicalRecord,
  createMedicalRecord,
  finalizeMedicalRecord,
  updateDraftMedicalRecord,
} from "./services/medical";
import {
  createBoardingLog,
  createBoardingReservation,
  createGroomingRecord,
  createMedication,
  createVaccination,
} from "./services/care";

function formScope(formData: FormData) {
  return {
    organizationId: formData.get("organizationId"),
    branchId: formData.get("branchId"),
  };
}

function formClinicalText(formData: FormData) {
  return {
    subjective: formData.get("subjective") || undefined,
    objective: formData.get("objective") || undefined,
    assessment: formData.get("assessment") || undefined,
    plan: formData.get("plan") || undefined,
  };
}

function formDateToIso(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") {
    throw new MedicalDomainError("Waktu diperlukan.");
  }
  return new Date(value).toISOString();
}

const runAction = (successMessage: string, operation: () => Promise<unknown>) =>
  runServerAction(successMessage, operation, (error): error is Error =>
    error instanceof AccessDeniedError || error instanceof MedicalDomainError,
  );

export async function createMedicalRecordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Rekam medis draft berhasil dibuat.", () =>
    createMedicalRecord({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      petId: formData.get("petId"),
      visitType: formData.get("visitType"),
      ...formClinicalText(formData),
    }),
  );
}

export async function updateMedicalRecordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Rekam medis draft diperbarui.", () =>
    updateDraftMedicalRecord({
      recordId: formData.get("recordId"),
      ...formClinicalText(formData),
    }),
  );
}

export async function finalizeMedicalRecordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Rekam medis berhasil difinalisasi.", () =>
    finalizeMedicalRecord({ recordId: formData.get("recordId") }),
  );
}

export async function correctMedicalRecordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Rekam medis koreksi berhasil dibuat.", () =>
    correctFinalizedMedicalRecord({
      recordId: formData.get("recordId"),
      visitType: formData.get("visitType"),
      ...formClinicalText(formData),
      correctionReason: formData.get("correctionReason"),
    }),
  );
}

export async function vaccinationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Vaksinasi dijadwalkan.", () =>
    createVaccination({
      ...formScope(formData),
      petId: formData.get("petId"),
      vaccineName: formData.get("vaccineName"),
      scheduledAt: formDateToIso(formData.get("scheduledAt")),
      batchNumber: formData.get("batchNumber") || undefined,
      notes: formData.get("notes") || undefined,
    }),
  );
}

export async function medicationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Resep obat berhasil dibuat.", () =>
    createMedication({
      ...formScope(formData),
      petId: formData.get("petId"),
      medicalRecordId: formData.get("medicalRecordId") || undefined,
      name: formData.get("name"),
      dosage: formData.get("dosage"),
      route: formData.get("route") || undefined,
      frequency: formData.get("frequency"),
      startAt: formDateToIso(formData.get("startAt")),
      endAt: formData.get("endAt")
        ? formDateToIso(formData.get("endAt"))
        : undefined,
      instructions: formData.get("instructions") || undefined,
    }),
  );
}

export async function groomingAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Catatan grooming disimpan.", () =>
    createGroomingRecord({
      ...formScope(formData),
      petId: formData.get("petId"),
      scheduledAt: formDateToIso(formData.get("scheduledAt")),
      coatCondition: formData.get("coatCondition") || undefined,
      skinCondition: formData.get("skinCondition") || undefined,
      behaviorNotes: formData.get("behaviorNotes") || undefined,
      healthNotes: formData.get("healthNotes") || undefined,
      checklist: formData.get("checklist") || undefined,
    }),
  );
}

export async function boardingAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Reservasi boarding dibuat.", () =>
    createBoardingReservation({
      ...formScope(formData),
      petId: formData.get("petId"),
      roomCode: formData.get("roomCode"),
      checkInAt: formDateToIso(formData.get("checkInAt")),
      checkOutAt: formDateToIso(formData.get("checkOutAt")),
      emergencyContact: formData.get("emergencyContact") || undefined,
      healthNotes: formData.get("healthNotes") || undefined,
    }),
  );
}

export async function boardingLogAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Log boarding dibuat.", () =>
    createBoardingLog({
      reservationId: formData.get("reservationId"),
      activity: formData.get("activity"),
      feedingNotes: formData.get("feedingNotes") || undefined,
      medicationNotes: formData.get("medicationNotes") || undefined,
      behaviorNotes: formData.get("behaviorNotes") || undefined,
      loggedAt: formDateToIso(formData.get("loggedAt")),
    }),
  );
}
