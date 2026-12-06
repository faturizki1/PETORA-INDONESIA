"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "../client/auth-client";

type ResetPasswordFormProps = {
  token: string;
};

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  function submit(formData: FormData): void {
    setMessage("");
    setIsError(false);
    const newPassword = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirmation") ?? "");

    if (newPassword !== confirmation) {
      setIsError(true);
      setMessage("Konfirmasi kata sandi tidak sama.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await authClient.resetPassword({ newPassword, token });
        if (result.error) {
          setIsError(true);
          setMessage(result.error.message ?? "Kata sandi tidak dapat diperbarui.");
          return;
        }
        setMessage("Kata sandi diperbarui. Silakan masuk kembali.");
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        setIsError(true);
        setMessage("Permintaan tidak berhasil. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <section className="w-full max-w-md rounded-3xl border border-[#e1e9e1] bg-white p-7 shadow-sm sm:p-9">
      <h1 className="text-3xl font-semibold tracking-tight">
        Atur kata sandi baru
      </h1>
      <p className="mt-2 text-sm leading-6 text-[#668076]">
        Gunakan sedikitnya 8 karakter.
      </p>
      <form className="mt-7 space-y-4" action={submit}>
        <label className="block space-y-2 text-sm font-medium">
          Kata sandi baru
          <input
            autoComplete="new-password"
            className="h-11 w-full rounded-xl border border-[#d6e2d9] px-3 outline-none focus:border-[#31906a] focus:ring-2 focus:ring-[#31906a]/20"
            minLength={8}
            name="password"
            required
            type="password"
          />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Ulangi kata sandi
          <input
            autoComplete="new-password"
            className="h-11 w-full rounded-xl border border-[#d6e2d9] px-3 outline-none focus:border-[#31906a] focus:ring-2 focus:ring-[#31906a]/20"
            minLength={8}
            name="confirmation"
            required
            type="password"
          />
        </label>
        {message && (
          <p
            aria-live="polite"
            className={isError ? "text-sm text-red-700" : "text-sm text-[#24765c]"}
            role={isError ? "alert" : "status"}
          >
            {message}
          </p>
        )}
        <Button
          className="h-11 w-full rounded-xl bg-[#1f7057] text-white hover:bg-[#185c47]"
          disabled={pending || !token}
          type="submit"
        >
          {pending ? "Menyimpan..." : "Simpan kata sandi"}
        </Button>
      </form>
      <Link
        className="mt-6 inline-block text-sm font-medium text-[#24765c]"
        href="/auth/sign-in"
      >
        Kembali ke masuk
      </Link>
    </section>
  );
}
