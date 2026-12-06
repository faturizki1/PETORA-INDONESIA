"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import {
  archivePetAction,
  revokePetShareAction,
  sharePetWithBranchAction,
} from "../actions";

type BranchOption = {
  id: string;
  name: string;
  organizationName: string;
};

export function SharePetForm({
  petId,
  branches,
}: {
  petId: string;
  branches: BranchOption[];
}) {
  const [state, action, pending] = useActionState(
    sharePetWithBranchAction,
    initialActionState,
  );

  if (!branches.length) {
    return (
      <p className="text-sm text-[#668076]">
        Belum ada cabang aktif yang dapat dipilih.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="petId" type="hidden" value={petId} />
      <label className="min-w-52 flex-1 space-y-2 text-sm font-medium">
        Bagikan ke cabang
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          name="branchId"
          required
        >
          <option value="">Pilih cabang</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.organizationName} — {branch.name}
            </option>
          ))}
        </select>
      </label>
      <FormSubmitButton pending={pending}>Bagikan</FormSubmitButton>
      <div className="basis-full">
        <FormFeedback status={state.status} message={state.message} />
      </div>
    </form>
  );
}

export function RevokePetShareForm({
  petId,
  branchId,
}: {
  petId: string;
  branchId: string;
}) {
  const [state, action, pending] = useActionState(
    revokePetShareAction,
    initialActionState,
  );

  return (
    <form action={action} className="flex items-center gap-3">
      <input name="petId" type="hidden" value={petId} />
      <input name="branchId" type="hidden" value={branchId} />
      <FormSubmitButton pending={pending}>Cabut akses</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function ArchivePetForm({ petId }: { petId: string }) {
  const [state, action, pending] = useActionState(
    archivePetAction,
    initialActionState,
  );

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input name="petId" type="hidden" value={petId} />
      <FormSubmitButton pending={pending}>Arsipkan hewan</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}
