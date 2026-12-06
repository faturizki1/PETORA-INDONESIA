import { Suspense } from "react";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";
import { RouteLoading } from "@/components/route-loading";

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#f6faf6] px-4 py-12">
      <Suspense fallback={<RouteLoading label="Memuat formulir reset..." />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ResetPasswordContent({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams;

  return (
    token ? (
      <ResetPasswordForm token={token} />
    ) : (
      <section className="w-full max-w-md rounded-3xl border border-[#e1e9e1] bg-white p-7 shadow-sm sm:p-9">
        <h1 className="text-2xl font-semibold">Tautan reset tidak valid</h1>
        <p className="mt-2 text-sm leading-6 text-[#668076]">
          Minta tautan reset kata sandi yang baru.
        </p>
      </section>
    )
  );
}
