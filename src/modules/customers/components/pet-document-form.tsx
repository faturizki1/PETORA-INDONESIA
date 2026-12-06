"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import {
  deletePetDocumentAction,
  uploadPetDocumentAction,
} from "../actions";

type PetDocument = {
  id: string;
  kind: "photo" | "supporting_document";
  name: string;
  contentType: string;
  sizeBytes: string;
};

export function PetDocumentForm({ petId }: { petId: string }) {
  const [state, action, pending] = useActionState(
    uploadPetDocumentAction,
    initialActionState,
  );

  return (
    <form action={action} className="space-y-3 rounded-xl bg-white p-4">
      <input name="petId" type="hidden" value={petId} />
      <label className="block space-y-2 text-sm font-medium">
        Jenis berkas
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          name="kind"
          required
        >
          <option value="supporting_document">Dokumen pendukung</option>
          <option value="photo">Foto hewan</option>
        </select>
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Pilih berkas
        <input
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="block w-full text-sm"
          name="file"
          required
          type="file"
        />
      </label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Unggah berkas</FormSubmitButton>
    </form>
  );
}

export function DeletePetDocumentForm({
  document,
}: {
  document: PetDocument;
}) {
  const [state, action, pending] = useActionState(
    deletePetDocumentAction,
    initialActionState,
  );

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input name="documentId" type="hidden" value={document.id} />
      <span className="text-sm">
        {document.name} ({document.kind === "photo" ? "Foto" : "Dokumen"})
      </span>
      <FormSubmitButton pending={pending}>Hapus</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}
