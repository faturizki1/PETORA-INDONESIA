import Link from "next/link";

export default function VerifyEmailPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#f6faf6] px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-[#e1e9e1] bg-white p-7 shadow-sm sm:p-9">
        <p className="text-sm font-semibold text-[#31906a]">PETORA INDONESIA</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Verifikasi email Anda
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#668076]">
          Buka tautan verifikasi yang dikirim ke email. Setelah verifikasi,
          Anda dapat masuk atau menerima undangan staf.
        </p>
        <Link
          className="mt-6 inline-block text-sm font-medium text-[#24765c]"
          href="/auth/sign-in"
        >
          Kembali ke masuk
        </Link>
      </section>
    </main>
  );
}
