import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { CreateProductForm } from "@/modules/inventory/components/inventory-form";
import { listOrganizationProducts } from "@/modules/inventory/services/queries";

export default function OrganizationProductsPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat katalog produk..." />}>
      <OrganizationProductsContent params={params} />
    </Suspense>
  );
}

async function OrganizationProductsContent({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  let products: Awaited<ReturnType<typeof listOrganizationProducts>>;
  try {
    products = await listOrganizationProducts(organizationId);
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="KATALOG PRODUK" title="Produk organisasi" />
      <CreateProductForm organizationId={organizationId} />
      <section className="mt-8 space-y-3">
        {products.length ? products.map((product) => (
          <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={product.id}>
            <h2 className="font-semibold">{product.name}</h2>
            <p className="mt-1 text-sm text-[#668076]">{product.sku} · Rp{product.sellingPrice} · {product.status}</p>
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada produk.</div>
        )}
      </section>
    </main>
  );
}
