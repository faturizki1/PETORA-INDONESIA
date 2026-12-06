import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import { PageHeader } from "@/components/page-header";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { getDashboardAccess } from "@/modules/auth/services/access-queries";

export default function DashboardPage() {
  return (
    <Suspense fallback={<RouteLoading label="Memuat dashboard..." />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  let access: Awaited<ReturnType<typeof getDashboardAccess>>;
  try {
    access = await getDashboardAccess();
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="DASHBOARD PETORA"
        title={`Halo, ${access.name}`}
      />

      {access.isPlatformOwner && (
        <section className="mb-8 rounded-2xl border border-[#d6e2d9] bg-white p-6">
          <h2 className="text-lg font-semibold">Administrasi platform</h2>
          <p className="mt-2 text-sm text-[#668076]">
            Kelola organisasi, cabang, akun, dan akses platform.
          </p>
          <Link
            className="mt-4 inline-block text-sm font-medium text-[#24765c] hover:underline"
            href="/platform/organizations"
          >
            Kelola organisasi
          </Link>
        </section>
      )}

      {access.isCustomer && (
        <section className="mb-8 rounded-2xl border border-[#d6e2d9] bg-white p-6">
          <h2 className="text-lg font-semibold">Portal pelanggan</h2>
          <p className="mt-2 text-sm text-[#668076]">
            Perbarui profil dan kelola informasi hewan Anda.
          </p>
          <div className="mt-4 flex flex-wrap gap-5">
            <Link
              className="text-sm font-medium text-[#24765c] hover:underline"
              href="/customer/profile"
            >
              Profil saya
            </Link>
            <Link
              className="text-sm font-medium text-[#24765c] hover:underline"
              href="/customer/pets"
            >
              Hewan saya
            </Link>
            <Link
              className="text-sm font-medium text-[#24765c] hover:underline"
              href="/customer/appointments"
            >
              Janji temu
            </Link>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-lg font-semibold">Organisasi Anda</h2>
        {access.organizations.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {access.organizations.map((organization) => (
              <li
                className="rounded-2xl border border-[#e1e9e1] bg-white p-5"
                key={organization.id}
              >
                <h3 className="font-semibold">{organization.name}</h3>
                <p className="mt-1 text-sm text-[#668076]">{organization.slug}</p>
                <Link
                  className="mt-4 inline-block text-sm font-medium text-[#24765c] hover:underline"
                  href={`/organizations/${organization.id}/access`}
                >
                  Kelola akses
                </Link>
                {access.isPlatformOwner && (
                  <Link
                    className="ml-5 mt-4 inline-block text-sm font-medium text-[#24765c] hover:underline"
                    href={`/platform/organizations/${organization.id}/branches`}
                  >
                    Kelola cabang
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm leading-6 text-[#668076]">
            Anda belum menjadi anggota organisasi. Pelanggan dapat melanjutkan
            ke halaman utama, sedangkan staf perlu menerima undangan organisasi.
            <Link
              className="ml-1 font-medium text-[#24765c] hover:underline"
              href="/"
            >
              Kembali ke beranda
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
