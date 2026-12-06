"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import {
  createAppointmentAction,
  rescheduleAppointmentAction,
  setAppointmentStatusAction,
} from "../actions";
import { BranchScopeFields } from "@/components/branch-scope-fields";

type ServiceOption = {
  id: string;
  name: string;
  price: string;
  durationMinutes: number;
};

type PetOption = {
  id: string;
  name: string;
};

export function BookAppointmentForm({
  organizationId,
  branchId,
  pets,
  services,
}: {
  organizationId: string;
  branchId: string;
  pets: PetOption[];
  services: ServiceOption[];
}) {
  const [state, action, pending] = useActionState(
    createAppointmentAction,
    initialActionState,
  );
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <label className="block space-y-2 text-sm font-medium">
        Hewan
        <select className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="petId" required>
          <option value="">Pilih hewan</option>
          {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name}</option>)}
        </select>
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Layanan</legend>
        {services.map((service) => (
          <label className="flex items-center gap-2 text-sm" key={service.id}>
            <input name="serviceIds" type="checkbox" value={service.id} />
            {service.name} — Rp{service.price} · {service.durationMinutes} menit
          </label>
        ))}
      </fieldset>
      <label className="block space-y-2 text-sm font-medium">
        Waktu mulai
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="startAt" type="datetime-local" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Catatan
        <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="notes" maxLength={2000} />
      </label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Buat janji temu</FormSubmitButton>
    </form>
  );
}

export function RescheduleAppointmentForm({ appointmentId }: { appointmentId: string }) {
  const [state, action, pending] = useActionState(rescheduleAppointmentAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="appointmentId" type="hidden" value={appointmentId} />
      <label className="space-y-2 text-sm font-medium">
        Waktu baru
        <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="startAt" type="datetime-local" required />
      </label>
      <FormSubmitButton pending={pending}>Jadwalkan ulang</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function AppointmentStatusForm({
  appointmentId,
  status,
}: {
  appointmentId: string;
  status: string;
}) {
  const [state, action, pending] = useActionState(setAppointmentStatusAction, initialActionState);
  const options =
    status === "pending"
      ? ["confirmed", "cancelled", "no_show"]
      : status === "confirmed"
        ? ["checked_in", "cancelled", "no_show"]
        : status === "checked_in"
          ? ["in_progress", "cancelled", "no_show"]
          : status === "in_progress"
            ? ["completed", "cancelled"]
            : [];
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="appointmentId" type="hidden" value={appointmentId} />
      <label className="space-y-2 text-sm font-medium">
        Status
        <select className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="status" required>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </label>
      <label className="space-y-2 text-sm font-medium">
        Alasan
        <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="reason" maxLength={500} />
      </label>
      <FormSubmitButton pending={pending}>Perbarui</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}
