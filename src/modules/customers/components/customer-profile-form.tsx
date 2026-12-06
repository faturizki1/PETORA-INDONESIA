"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import { updateCustomerProfileAction } from "../actions";
import { uploadCustomerProfilePhotoAction } from "../actions";

type CustomerProfile = {
  name: string;
  email: string;
  phone: string;
  primaryAddress: string;
  additionalAddresses: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  communicationPreferences: {
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
  };
};

export function CustomerProfileForm({
  profile,
}: {
  profile: CustomerProfile;
}) {
  const [state, action, pending] = useActionState(
    updateCustomerProfileAction,
    initialActionState,
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
    >
      <label className="block space-y-2 text-sm font-medium">
        Nama lengkap
        <input
          autoComplete="name"
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={profile.name}
          maxLength={120}
          minLength={2}
          name="name"
          required
        />
      </label>
      <p className="-mt-2 text-xs text-[#668076]">
        Alamat email dikelola melalui proses autentikasi dan verifikasi.
      </p>
      <label className="block space-y-2 text-sm font-medium">
        Email
        <input
          autoComplete="email"
          className="h-10 w-full rounded-xl border border-[#d6e2d9] bg-[#f7faf7] px-3"
          readOnly
          value={profile.email}
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Alamat tambahan
        <textarea
          className="min-h-24 w-full rounded-xl border border-[#d6e2d9] px-3 py-2"
          maxLength={2000}
          name="additionalAddresses"
          placeholder="Satu alamat per baris"
          defaultValue={profile.additionalAddresses}
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Nomor telepon
        <input
          autoComplete="tel"
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={20}
          name="phone"
          pattern="[+0-9()\- ]*"
          defaultValue={profile.phone}
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Alamat utama
        <textarea
          autoComplete="street-address"
          className="min-h-24 w-full rounded-xl border border-[#d6e2d9] px-3 py-2"
          maxLength={500}
          name="primaryAddress"
          defaultValue={profile.primaryAddress}
        />
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Kontak darurat</legend>
        <label className="block space-y-2 text-sm font-medium">
          Nama kontak
          <input
            className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
            maxLength={120}
            name="emergencyContactName"
            defaultValue={profile.emergencyContactName}
          />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Nomor kontak
          <input
            className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
            maxLength={20}
            name="emergencyContactPhone"
            pattern="[+0-9()\- ]*"
            defaultValue={profile.emergencyContactPhone}
          />
        </label>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Preferensi komunikasi</legend>
        {(
          [
            ["email", "Email"],
            ["sms", "SMS"],
            ["whatsapp", "WhatsApp"],
          ] as const
        ).map(([name, label]) => (
          <label className="flex items-center gap-2 text-sm" key={name}>
            <input
              defaultChecked={profile.communicationPreferences[name]}
              name={name}
              type="checkbox"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Simpan profil</FormSubmitButton>
    </form>
  );
}

export function CustomerProfilePhotoForm() {
  const [state, action, pending] = useActionState(
    uploadCustomerProfilePhotoAction,
    initialActionState,
  );
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <h2 className="text-lg font-semibold">Foto profil</h2>
      <input
        accept="image/jpeg,image/png,image/webp"
        className="block w-full text-sm"
        name="file"
        required
        type="file"
      />
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Unggah foto</FormSubmitButton>
    </form>
  );
}
