"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import { createServiceAction } from "../actions";
import { BranchScopeFields } from "@/components/branch-scope-fields";

export function CreateServiceForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  const [state, action, pending] = useActionState(
    createServiceAction,
    initialActionState,
  );
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <label className="block space-y-2 text-sm font-medium">
        Nama layanan
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="name" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Slug
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Deskripsi
        <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="description" maxLength={2000} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2 text-sm font-medium">
          Harga (IDR)
          <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="price" pattern="(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,2})?" required />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Durasi (menit)
          <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="durationMinutes" type="number" min={5} max={1440} defaultValue={30} required />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Kapasitas
          <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="capacity" type="number" min={1} max={100} defaultValue={1} required />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Persyaratan
          <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="requirements" maxLength={2000} />
        </label>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Jenis hewan</legend>
        {["Anjing", "Kucing", "Lainnya"].map((species) => (
          <label className="flex items-center gap-2 text-sm" key={species}>
            <input name="supportedSpecies" type="checkbox" value={species} />
            {species}
          </label>
        ))}
      </fieldset>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Simpan layanan</FormSubmitButton>
    </form>
  );
}
