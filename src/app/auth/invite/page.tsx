import { Suspense } from "react";
import Link from "next/link";
import { AcceptInvitationForm } from "@/modules/auth/components/accept-invitation-form";
import { RouteLoading } from "@/components/route-loading";

type InvitationPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default function InvitationPage({
  searchParams,
}: InvitationPageProps) {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#f6faf6] px-4 py-12">
      <Suspense fallback={<RouteLoading label="Memuat undangan..." />}>
        <InvitationContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function InvitationContent({ searchParams }: InvitationPageProps) {
  const { token } = await searchParams;

  return (
    token ? (
      <AcceptInvitationForm token={token} />
    ) : (
      <section className="w-full max-w-md rounded-3xl border border-[#e1e9e1] bg-white p-7 shadow-sm sm:p-9">
        <h1 className="text-2xl font-semibold">Tautan undangan tidak valid</h1>
        <p className="mt-2 text-sm leading-6 text-[#668076]">
          Minta pengundang mengirim tautan undangan yang baru.
        </p>
        <Link
          className="mt-6 inline-block text-sm font-medium text-[#24765c]"
          href="/auth/sign-in"
        >
          Masuk
        </Link>
      </section>
    )
  );
}
