"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { BranchScopeFields } from "@/components/branch-scope-fields";
import { initialActionState } from "@/modules/auth/domain/action-state";
import {
  boardingAction,
  boardingLogAction,
  correctMedicalRecordAction,
  createMedicalRecordAction,
  finalizeMedicalRecordAction,
  groomingAction,
  medicationAction,
  updateMedicalRecordAction,
  vaccinationAction,
} from "../actions";

function ActionForm({
  action,
  children,
}: {
  action: (previousState: typeof initialActionState, formData: FormData) => Promise<typeof initialActionState>;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  return (
    <form action={formAction} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      {children}
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Simpan</FormSubmitButton>
    </form>
  );
}

export function CreateMedicalRecordForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  return (
    <ActionForm action={createMedicalRecordAction}>
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <label className="block space-y-2 text-sm font-medium">
        Pet ID
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="petId" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Jenis kunjungan
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="visitType" required />
      </label>
      {(["subjective", "objective", "assessment", "plan"] as const).map((name) => (
        <label className="block space-y-2 text-sm font-medium" key={name}>
          {name}
          <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name={name} />
        </label>
      ))}
    </ActionForm>
  );
}

export function VaccinationForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  return (
    <ActionForm action={vaccinationAction}>
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="petId" placeholder="Pet ID" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="vaccineName" placeholder="Nama vaksin" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="scheduledAt" type="datetime-local" required />
    </ActionForm>
  );
}

export function MedicationForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  return (
    <ActionForm action={medicationAction}>
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="petId" placeholder="Pet ID" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="name" placeholder="Nama obat" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="dosage" placeholder="Dosis" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="frequency" placeholder="Frekuensi" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="startAt" type="datetime-local" required />
    </ActionForm>
  );
}

export function GroomingForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  return (
    <ActionForm action={groomingAction}>
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="petId" placeholder="Pet ID" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="scheduledAt" type="datetime-local" required />
      <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="healthNotes" placeholder="Catatan kesehatan terbatas" />
    </ActionForm>
  );
}

export function BoardingForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  return (
    <ActionForm action={boardingAction}>
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="petId" placeholder="Pet ID" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="roomCode" placeholder="Kode ruangan" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="checkInAt" type="datetime-local" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="checkOutAt" type="datetime-local" required />
      <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="healthNotes" placeholder="Catatan kesehatan terbatas" />
    </ActionForm>
  );
}

export function BoardingLogForm({
  reservationId,
}: {
  reservationId: string;
}) {
  return (
    <ActionForm action={boardingLogAction}>
      <input name="reservationId" type="hidden" value={reservationId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="activity" placeholder="Aktivitas" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="loggedAt" type="datetime-local" required />
    </ActionForm>
  );
}

export function UpdateMedicalRecordForm({
  recordId,
}: {
  recordId: string;
}) {
  return (
    <ActionForm action={updateMedicalRecordAction}>
      <input name="recordId" type="hidden" value={recordId} />
      <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="plan" placeholder="Rencana perawatan" />
    </ActionForm>
  );
}

export function FinalizeMedicalRecordForm({
  recordId,
}: {
  recordId: string;
}) {
  return (
    <ActionForm action={finalizeMedicalRecordAction}>
      <input name="recordId" type="hidden" value={recordId} />
    </ActionForm>
  );
}

export function CorrectMedicalRecordForm({
  recordId,
}: {
  recordId: string;
}) {
  return (
    <ActionForm action={correctMedicalRecordAction}>
      <input name="recordId" type="hidden" value={recordId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="visitType" placeholder="Jenis kunjungan koreksi" required />
      <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="correctionReason" placeholder="Alasan koreksi" required />
    </ActionForm>
  );
}
