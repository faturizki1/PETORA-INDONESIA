import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import {
  AdjustStockForm,
  CreateWarehouseForm,
  TransferStockForm,
} from "@/modules/inventory/components/inventory-form";
import { listBranchInventory } from "@/modules/inventory/services/queries";

export default function BranchInventoryPage(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat inventaris cabang..." />}>
      <BranchInventoryContent {...props} />
    </Suspense>
  );
}

async function BranchInventoryContent(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const { branchId } = await props.params;
  const { organizationId } = await props.searchParams;
  if (!organizationId) redirect("/dashboard");
  let inventoryData: Awaited<ReturnType<typeof listBranchInventory>>;
  try {
    inventoryData = await listBranchInventory(organizationId, branchId);
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="INVENTARIS CABANG" title="Gudang dan stok" />
      <CreateWarehouseForm organizationId={organizationId} branchId={branchId} />
      {inventoryData.warehouses.length ? (
        <div className="mt-8">
          <TransferStockForm
            organizationId={organizationId}
            warehouses={inventoryData.warehouses}
            variants={inventoryData.stock}
          />
        </div>
      ) : null}
      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-semibold">Gudang aktif</h2>
        {inventoryData.warehouses.length ? inventoryData.warehouses.map((warehouse) => (
          <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={warehouse.id}>
            <h3 className="font-semibold">{warehouse.name} ({warehouse.code})</h3>
            <div className="mt-4 space-y-4">
              {inventoryData.stock.filter((stock) => stock.warehouseId === warehouse.id).map((stock) => (
                <div className="rounded-xl bg-[#f7faf7] p-4" key={`${stock.warehouseId}-${stock.productVariantId}`}>
                  <p className="text-sm font-medium">{stock.variantName} · {stock.sku}</p>
                  <p className="mt-1 text-sm text-[#668076]">Tersedia {stock.quantity}, reserved {stock.reservedQuantity}, minimum {stock.minimumQuantity}</p>
                  <div className="mt-3">
                    <AdjustStockForm
                      organizationId={organizationId}
                      branchId={branchId}
                      warehouseId={warehouse.id}
                      productVariantId={stock.productVariantId}
                      quantity={stock.quantity}
                    />
                  </div>
                </div>
              ))}
              {!inventoryData.stock.some((stock) => stock.warehouseId === warehouse.id) ? (
                <p className="text-sm text-[#668076]">Belum ada stok tercatat di gudang ini.</p>
              ) : null}
            </div>
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada gudang aktif.</div>
        )}
      </section>
    </main>
  );
}
