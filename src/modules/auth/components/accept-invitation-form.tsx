"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { acceptInvitationAction } from "../actions";
import { initialActionState } from "../domain/action-state";

type AcceptInvitationFormProps = {
  token: string;
};

export function AcceptInvitationForm({
  token,
}: AcceptInvitationFormProps) {
  const [state, formAction, pending] = useActionState(
    acceptInvitationAction,
    initialActionState,
  );

  return (
    <section className="w-full max-w-md rounded-3xl border border-[#e1e9e1] bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-semibold text-[#31906a]">PETORA INDONESIA</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        Terima undangan
      </h1>
      <p className="mt-2 text-sm leading-6 text-[#668076]">
        Masuk dengan email yang menerima undangan. Akun harus diverifikasi
        sebelum akses staf diberikan.
      </p>
      <form className="mt-7" action={formAction}>
        <input name="token" type="hidden" value={token} />
        {state.message && (
          <p
            aria-live="polite"
            className={
              state.status === "error"
                ? "mb-4 text-sm text-red-700"
                : "mb-4 text-sm text-[#24765c]"
            }
            role={state.status === "error" ? "alert" : "status"}
          >
            {state.message}
          </p>
        )}
        <Button
          className="h-11 w-full rounded-xl bg-[#1f7057] text-white hover:bg-[#185c47]"
          disabled={pending || !token}
          type="submit"
        >
          {pending ? "Memeriksa..." : "Terima undangan"}
        </Button>
      </form>
      {state.status === "success" && (
        <Link
          className="mt-4 inline-block text-sm font-medium text-[#24765c]"
          href="/dashboard"
        >
          Buka dashboard
        </Link>
      )}
      <p className="mt-6 text-sm leading-6 text-[#668076]">
        Belum memiliki akun?{" "}
        <Link className="font-medium text-[#24765c]" href="/auth/sign-up">
          Daftar sebagai pelanggan
        </Link>
        , verifikasi email, lalu buka kembali tautan undangan ini.
      </p>
      <Link
        className="mt-3 inline-block text-sm font-medium text-[#24765c]"
        href="/auth/sign-in"
      >
        Sudah memiliki akun? Masuk
      </Link>
    </section>
  );
}
