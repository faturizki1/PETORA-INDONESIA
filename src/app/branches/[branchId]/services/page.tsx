import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import { PageHeader } from "@/components/page-header";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { CreateServiceForm } from "@/modules/services/components/service-form";
import { listBranchServices } from "@/modules/services/services/services";

type BranchServicesPageProps = {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
};

export default function BranchServicesPage(props: BranchServicesPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat layanan cabang..." />}>
      <BranchServicesContent {...props} />
    </Suspense>
  );
}

async function BranchServicesContent(props: BranchServicesPageProps) {
  const { branchId } = await props.params;
  const { organizationId } = await props.searchParams;
  if (!organizationId) redirect("/dashboard");
  let serviceRows: Awaited<ReturnType<typeof listBranchServices>>;
  try {
    serviceRows = await listBranchServices(organizationId, branchId);
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="LAYANAN CABANG" title="Katalog layanan" />
      <CreateServiceForm organizationId={organizationId} branchId={branchId} />
      <section className="mt-8 space-y-3">
        {serviceRows.length ? serviceRows.map((service) => (
          <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={service.id}>
            <h2 className="font-semibold">{service.name}</h2>
            <p className="mt-1 text-sm text-[#668076]">Rp{service.price} · {service.durationMinutes} menit · {service.status}</p>
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada layanan.</div>
        )}
      </section>
    </main>
  );
}
