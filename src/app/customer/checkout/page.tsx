import { Suspense } from "react";
import Decimal from "decimal.js";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import {
  AddCartItemForm,
  CheckoutForm,
} from "@/modules/commerce/components/commerce-form";
import { getCustomerCart } from "@/modules/commerce/services/queries";

export default function CustomerCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; branchId?: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat checkout..." />}>
      <CustomerCheckoutContent searchParams={searchParams} />
    </Suspense>
  );
}

async function CustomerCheckoutContent({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; branchId?: string }>;
}) {
  const { organizationId, branchId } = await searchParams;
  if (!organizationId || !branchId) redirect("/dashboard");
  let cart: Awaited<ReturnType<typeof getCustomerCart>>;
  try {
    cart = await getCustomerCart(organizationId, branchId);
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }
  if (!cart.id) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <PageHeader eyebrow="CHECKOUT" title="Keranjang" />
        <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">
          Keranjang aktif kosong.
        </div>
      </main>
    );
  }
  const total = cart.items
    .reduce(
      (sum, item) =>
        sum.plus(new Decimal(item.priceSnapshot).mul(item.quantity)),
      new Decimal(0),
    )
    .toFixed(2);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="CHECKOUT" title="Konfirmasi pesanan" />
      <section className="mb-6 space-y-3">
        {cart.items.map((item) => (
          <article
            className="rounded-2xl border border-[#e1e9e1] bg-white p-4"
            key={item.productVariantId}
          >
            <p className="text-sm font-medium">
              SKU {item.sku} · Rp{item.priceSnapshot}
            </p>
            <div className="mt-3">
              <AddCartItemForm
                organizationId={organizationId}
                branchId={branchId}
                productVariantId={item.productVariantId}
                quantity={item.quantity}
              />
            </div>
          </article>
        ))}
      </section>
      <CheckoutForm
        organizationId={organizationId}
        branchId={branchId}
        cartId={cart.id}
        totalAmount={total}
      />
    </main>
  );
}
