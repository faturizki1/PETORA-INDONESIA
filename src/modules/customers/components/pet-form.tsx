"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import { savePetAction } from "../actions";

export type PetFormValues = {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  sex: "female" | "male" | "unknown";
  birthDate: string | null;
  color: string | null;
  weightKg: string | null;
  sterilized: boolean | null;
  microchipNumber: string | null;
  allergies: string | null;
  specialConditions: string | null;
  diet: string | null;
  temperament: string | null;
  behavior: string | null;
  ownerNotes: string | null;
};

type OptionalPetField = {
  name:
    | "breed"
    | "color"
    | "microchipNumber"
    | "allergies"
    | "specialConditions"
    | "diet"
    | "temperament"
    | "behavior"
    | "ownerNotes";
  label: string;
  maxLength: number;
  multiline?: boolean;
};

const optionalFields: OptionalPetField[] = [
  { name: "breed", label: "Ras", maxLength: 120 },
  { name: "color", label: "Warna", maxLength: 80 },
  { name: "microchipNumber", label: "Nomor microchip", maxLength: 100 },
  {
    name: "allergies",
    label: "Alergi (dilaporkan pemilik)",
    maxLength: 2000,
    multiline: true,
  },
  {
    name: "specialConditions",
    label: "Kondisi khusus (dilaporkan pemilik)",
    maxLength: 2000,
    multiline: true,
  },
  { name: "diet", label: "Pola makan", maxLength: 2000, multiline: true },
  { name: "temperament", label: "Karakter", maxLength: 1000, multiline: true },
  { name: "behavior", label: "Perilaku", maxLength: 1000, multiline: true },
  {
    name: "ownerNotes",
    label: "Catatan pemilik",
    maxLength: 2000,
    multiline: true,
  },
];

function OptionalPetFieldInput({
  field,
  value,
}: {
  field: OptionalPetField;
  value: string;
}) {
  if (field.multiline) {
    return (
      <label className="block space-y-2 text-sm font-medium">
        {field.label}
        <textarea
          className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2"
          defaultValue={value}
          maxLength={field.maxLength}
          name={field.name}
        />
      </label>
    );
  }

  return (
    <label className="block space-y-2 text-sm font-medium">
      {field.label}
      <input
        className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
        defaultValue={value}
        maxLength={field.maxLength}
        name={field.name}
      />
    </label>
  );
}

export function PetForm({
  pet,
  branchId,
}: {
  pet?: PetFormValues;
  branchId?: string;
}) {
  const [state, action, pending] = useActionState(savePetAction, initialActionState);

  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      {pet && <input name="petId" type="hidden" value={pet.id} />}
      {branchId && <input name="branchId" type="hidden" value={branchId} />}
      <label className="block space-y-2 text-sm font-medium">
        Nama hewan
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={pet?.name}
          maxLength={120}
          name="name"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Jenis
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={pet?.species}
          maxLength={80}
          name="species"
          placeholder="Contoh: kucing"
          required
        />
      </label>
      {optionalFields.slice(0, 1).map((field) => (
        <OptionalPetFieldInput
          field={field}
          key={field.name}
          value={pet?.[field.name] ?? ""}
        />
      ))}
      <label className="block space-y-2 text-sm font-medium">
        Jenis kelamin
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={pet?.sex ?? "unknown"}
          name="sex"
        >
          <option value="unknown">Tidak diketahui</option>
          <option value="female">Betina</option>
          <option value="male">Jantan</option>
        </select>
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Tanggal lahir
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={pet?.birthDate ?? ""}
          name="birthDate"
          type="date"
        />
      </label>
      {optionalFields.slice(1, 3).map((field) => (
        <OptionalPetFieldInput
          field={field}
          key={field.name}
          value={pet?.[field.name] ?? ""}
        />
      ))}
      <label className="block space-y-2 text-sm font-medium">
        Berat badan (kg)
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={pet?.weightKg ?? ""}
          inputMode="decimal"
          name="weightKg"
          pattern="[1-9][0-9]{0,3}(\.[0-9]{1,2})?"
          type="text"
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Status sterilisasi
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={pet?.sterilized === true ? "yes" : pet?.sterilized === false ? "no" : ""}
          name="sterilized"
        >
          <option value="">Tidak diketahui</option>
          <option value="yes">Sudah</option>
          <option value="no">Belum</option>
        </select>
      </label>
      {optionalFields.slice(3).map((field) => (
        <OptionalPetFieldInput
          field={field}
          key={field.name}
          value={pet?.[field.name] ?? ""}
        />
      ))}
      <p className="text-xs leading-5 text-[#668076]">
        Informasi kesehatan pada profil ini dilaporkan pemilik dan bukan diagnosis medis.
      </p>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>
        {pet ? "Simpan perubahan" : "Daftarkan hewan"}
      </FormSubmitButton>
    </form>
  );
}
