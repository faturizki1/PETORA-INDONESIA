import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import { loadBranchData } from "@/lib/utils/load-authorized";
import {
  CreateSupplierForm,
  PurchaseOrderForm,
  PurchaseReceiptForm,
  PurchaseRequestForm,
} from "@/modules/finance/components/finance-form";
import { listProcurement } from "@/modules/finance/services/queries";

export default function ProcurementPage(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat procurement..." />}>
      <ProcurementContent {...props} />
    </Suspense>
  );
}

async function ProcurementContent(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const loaded = await loadBranchData(
    props,
    (organizationId, branchId) =>
      listProcurement(organizationId, branchId),
  );
  if ("error" in loaded) return loaded.error;
  const {
    data,
    organizationId,
    branchId,
  } = loaded;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="PROCUREMENT" title="Supplier dan purchase order" />
      <div className="grid gap-6 lg:grid-cols-2">
        <CreateSupplierForm organizationId={organizationId} />
        <PurchaseRequestForm
          organizationId={organizationId}
          branchId={branchId}
        />
        <PurchaseOrderForm
          organizationId={organizationId}
          branchId={branchId}
          suppliers={data.suppliers}
        />
      </div>
      <section className="mt-8 space-y-3">
        {data.orders.length ? data.orders.map((order) => (
          <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={order.id}>
            <p className="font-semibold">{order.number}</p>
            <p className="mt-1 text-sm text-[#668076]">{order.status} · Rp{order.totalAmount}</p>
            {order.status !== "received" && order.status !== "cancelled" ? (
              <div className="mt-3">
                <PurchaseReceiptForm purchaseOrderId={order.id} />
              </div>
            ) : null}
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada purchase order.</div>
        )}
      </section>
    </main>
  );
}
