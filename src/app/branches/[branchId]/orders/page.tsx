import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import {
  CashPaymentForm,
  PaymentReverseForm,
  ShippingStatusForm,
} from "@/modules/commerce/components/commerce-form";
import { listBranchOrders } from "@/modules/commerce/services/queries";
import {
  loadBranchData,
} from "@/lib/utils/load-authorized";

export default function BranchOrdersPage(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat pesanan cabang..." />}>
      <BranchOrdersContent {...props} />
    </Suspense>
  );
}

async function BranchOrdersContent(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const loaded = await loadBranchData(
    props,
    (organizationId, branchId) =>
      listBranchOrders(organizationId, branchId),
  );
  if ("error" in loaded) return loaded.error;
  const { data: orderRows } = loaded;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="PESANAN CABANG" title="Pesanan dan pengiriman" />
      {orderRows.length ? (
        <div className="space-y-4">
          {orderRows.map((order) => (
            <article className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5" key={order.id}>
              <h2 className="font-semibold">{order.id}</h2>
              <p className="text-sm text-[#668076]">{order.status} · Rp{order.totalAmount}</p>
              {order.payment?.status === "posted" ? (
                <div className="space-y-3">
                  <p className="text-sm">Pembayaran tunai Rp{order.payment.amount}</p>
                  <PaymentReverseForm paymentId={order.payment.id} />
                </div>
              ) : (
                <CashPaymentForm orderId={order.id} amount={order.totalAmount} />
              )}
              <ShippingStatusForm orderId={order.id} />
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada pesanan.</div>
      )}
    </main>
  );
}
