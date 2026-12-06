"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "../client/auth-client";

type AuthFormMode = "sign-in" | "sign-up" | "forgot-password";

type AuthFormProps = {
  mode: AuthFormMode;
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function submit(formData: FormData): void {
    setErrorMessage("");
    setSuccessMessage("");
    const email = String(formData.get("email") ?? "");

    startTransition(async () => {
      try {
        if (mode === "sign-up") {
          const result = await authClient.signUp.email({
            name: String(formData.get("name") ?? ""),
            email,
            password: String(formData.get("password") ?? ""),
            callbackURL: "/auth/verify",
          });
          if (result.error) {
            setErrorMessage(result.error.message ?? "Pendaftaran gagal.");
            return;
          }
          setSuccessMessage(
            "Akun dibuat. Periksa email untuk verifikasi sebelum masuk.",
          );
          return;
        }

        if (mode === "forgot-password") {
          const result = await authClient.requestPasswordReset({
            email,
            redirectTo: "/auth/reset-password",
          });
          if (result.error) {
            setErrorMessage(result.error.message ?? "Permintaan reset gagal.");
            return;
          }
          setSuccessMessage(
            "Jika email terdaftar, tautan reset kata sandi akan dikirim.",
          );
          return;
        }

        const result = await authClient.signIn.email({
          email,
          password: String(formData.get("password") ?? ""),
          callbackURL: "/dashboard",
        });
        if (result.error) {
          setErrorMessage(result.error.message ?? "Email atau kata sandi salah.");
          return;
        }
        router.replace("/dashboard");
        router.refresh();
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        setErrorMessage("Permintaan tidak berhasil. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  const isSignUp = mode === "sign-up";
  const isForgotPassword = mode === "forgot-password";
  const heading = isSignUp
    ? "Buat akun pelanggan"
    : isForgotPassword
      ? "Atur ulang kata sandi"
      : "Selamat datang kembali";

  return (
    <section className="w-full max-w-md rounded-3xl border border-[#e1e9e1] bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-semibold text-[#31906a]">PETORA INDONESIA</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{heading}</h1>
      <p className="mt-2 text-sm leading-6 text-[#668076]">
        {isSignUp
          ? "Daftar sebagai pelanggan untuk mengelola kebutuhan hewan kesayangan."
          : isForgotPassword
            ? "Kami akan mengirim tautan pemulihan ke email akun Anda."
            : "Masuk dengan email yang sudah diverifikasi."}
      </p>

      <form
        className="mt-7 space-y-4"
        action={(formData) => submit(formData)}
      >
        {isSignUp && (
          <label className="block space-y-2 text-sm font-medium">
            Nama lengkap
            <input
              autoComplete="name"
              className="h-11 w-full rounded-xl border border-[#d6e2d9] px-3 outline-none focus:border-[#31906a] focus:ring-2 focus:ring-[#31906a]/20"
              maxLength={120}
              minLength={2}
              name="name"
              required
            />
          </label>
        )}
        <label className="block space-y-2 text-sm font-medium">
          Email
          <input
            autoComplete="email"
            className="h-11 w-full rounded-xl border border-[#d6e2d9] px-3 outline-none focus:border-[#31906a] focus:ring-2 focus:ring-[#31906a]/20"
            maxLength={254}
            name="email"
            required
            type="email"
          />
        </label>
        {!isForgotPassword && (
          <label className="block space-y-2 text-sm font-medium">
            Kata sandi
            <input
              autoComplete={isSignUp ? "new-password" : "current-password"}
              className="h-11 w-full rounded-xl border border-[#d6e2d9] px-3 outline-none focus:border-[#31906a] focus:ring-2 focus:ring-[#31906a]/20"
              maxLength={128}
              minLength={isSignUp ? 8 : 1}
              name="password"
              required
              type="password"
            />
          </label>
        )}

        {errorMessage && (
          <p aria-live="polite" className="text-sm text-red-700" role="alert">
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p
            aria-live="polite"
            className="text-sm text-[#24765c]"
            role="status"
          >
            {successMessage}
          </p>
        )}
        <Button
          className="h-11 w-full rounded-xl bg-[#1f7057] text-white hover:bg-[#185c47]"
          disabled={pending}
          type="submit"
        >
          {pending
            ? "Memproses..."
            : isSignUp
              ? "Buat akun"
              : isForgotPassword
                ? "Kirim tautan reset"
                : "Masuk"}
        </Button>
      </form>

      <div className="mt-6 flex flex-col gap-3 text-sm text-[#526c63]">
        {mode === "sign-in" && (
          <>
            <Link className="hover:text-[#24765c]" href="/auth/forgot-password">
              Lupa kata sandi?
            </Link>
            <p>
              Belum memiliki akun?{" "}
              <Link className="font-medium text-[#24765c]" href="/auth/sign-up">
                Daftar sebagai pelanggan
              </Link>
            </p>
          </>
        )}
        {mode === "sign-up" && (
          <p>
            Sudah memiliki akun?{" "}
            <Link className="font-medium text-[#24765c]" href="/auth/sign-in">
              Masuk
            </Link>
          </p>
        )}
        {isForgotPassword && (
          <Link className="font-medium text-[#24765c]" href="/auth/sign-in">
            Kembali ke masuk
          </Link>
        )}
      </div>
    </section>
  );
}
