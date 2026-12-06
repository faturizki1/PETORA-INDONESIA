import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import {
  OpenPosSessionForm,
  PosSaleForm,
} from "@/modules/commerce/components/commerce-form";

export default function BranchPosPage(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string; sessionId?: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat POS..." />}>
      <BranchPosContent {...props} />
    </Suspense>
  );
}

async function BranchPosContent(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string; sessionId?: string }>;
}) {
  const { branchId } = await props.params;
  const { organizationId, sessionId } = await props.searchParams;
  if (!organizationId) redirect("/dashboard");
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="POINT OF SALE" title="Kasir tunai" />
      {sessionId ? (
        <PosSaleForm sessionId={sessionId} />
      ) : (
        <OpenPosSessionForm organizationId={organizationId} branchId={branchId} />
      )}
    </main>
  );
}
