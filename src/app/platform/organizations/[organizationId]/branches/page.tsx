import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import {
  BranchStatusForm,
  CreateBranchForm,
} from "@/modules/auth/components/access-forms";
import { getOrganizationBranches } from "@/modules/auth/services/access-queries";

type BranchesPageProps = {
  params: Promise<{ organizationId: string }>;
};

export default function OrganizationBranchesPage({
  params,
}: BranchesPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat cabang..." />}>
      <OrganizationBranchesContent params={params} />
    </Suspense>
  );
}

async function OrganizationBranchesContent({ params }: BranchesPageProps) {
  const { organizationId } = await params;
  const result = await getOrganizationBranches(organizationId);
  if (!result) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">KELOLA CABANG</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {result.organization.name}
        </h1>
        <p className="mt-2 text-sm text-[#668076]">
          {result.organization.slug} · Organisasi{" "}
          {result.organization.status === "active" ? "aktif" : "ditangguhkan"}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Daftar cabang</h2>
          {result.branches.length ? (
            <ul className="space-y-3">
              {result.branches.map((branch) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
                  key={branch.id}
                >
                  <div>
                    <h3 className="font-semibold">{branch.name}</h3>
                    <p className="mt-1 text-sm text-[#668076]">{branch.slug}</p>
                  </div>
                  <BranchStatusForm
                    branchId={branch.id}
                    status={branch.status}
                  />
                  <Link
                    className="text-sm font-medium text-[#24765c] hover:underline"
                    href={`/platform/organizations/${organizationId}/branches/${branch.id}/members`}
                  >
                    Kelola anggota cabang
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
              Belum ada cabang untuk organisasi ini.
            </div>
          )}
        </section>
        <CreateBranchForm organizationId={organizationId} />
      </div>
    </main>
  );
}
