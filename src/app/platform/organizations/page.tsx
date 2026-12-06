import { Suspense } from "react";
import Link from "next/link";
import { RouteLoading } from "@/components/route-loading";
import {
  CreateOrganizationForm,
  OrganizationStatusForm,
} from "@/modules/auth/components/access-forms";
import { listOrganizations } from "@/modules/auth/services/access-queries";

export default function PlatformOrganizationsPage() {
  return (
    <Suspense fallback={<RouteLoading label="Memuat organisasi..." />}>
      <PlatformOrganizationsContent />
    </Suspense>
  );
}

async function PlatformOrganizationsContent() {
  const organizations = await listOrganizations();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">PENGELOLAAN PLATFORM</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Organisasi
        </h1>
        <p className="mt-2 text-sm text-[#668076]">
          Buat organisasi dan undang Business Owner melalui email.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Daftar organisasi</h2>
          {organizations.length ? (
            <ul className="space-y-3">
              {organizations.map((organization) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
                  key={organization.id}
                >
                  <div>
                    <h3 className="font-semibold">{organization.name}</h3>
                    <p className="mt-1 text-sm text-[#668076]">
                      {organization.slug}
                    </p>
                  </div>
                  <OrganizationStatusForm
                    organizationId={organization.id}
                    status={organization.status}
                  />
                  <Link
                    className="text-sm font-medium text-[#24765c] hover:underline"
                    href={`/platform/organizations/${organization.id}/branches`}
                  >
                    Kelola cabang
                  </Link>
                  <Link
                    className="text-sm font-medium text-[#24765c] hover:underline"
                    href={`/organizations/${organization.id}/access`}
                  >
                    Kelola akses
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
              Belum ada organisasi. Buat organisasi untuk memulai.
            </div>
          )}
        </section>
        <CreateOrganizationForm />
      </div>
    </main>
  );
}
