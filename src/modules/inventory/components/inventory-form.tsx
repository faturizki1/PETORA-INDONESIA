"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import {
  adjustStockAction,
  createProductAction,
  createWarehouseAction,
  transferStockAction,
} from "../actions";

export function CreateProductForm({ organizationId }: { organizationId: string }) {
  const [state, action, pending] = useActionState(createProductAction, initialActionState);
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <label className="block space-y-2 text-sm font-medium">Nama produk<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="name" required /></label>
      <label className="block space-y-2 text-sm font-medium">Slug<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></label>
      <label className="block space-y-2 text-sm font-medium">SKU<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="sku" required /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2 text-sm font-medium">Harga beli<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="purchasePrice" required /></label>
        <label className="block space-y-2 text-sm font-medium">Harga jual<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="sellingPrice" required /></label>
      </div>
      <label className="block space-y-2 text-sm font-medium">Status
        <select className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="status" defaultValue="draft">
          <option value="draft">Draf</option><option value="active">Aktif</option><option value="inactive">Tidak aktif</option><option value="discontinued">Dihentikan</option>
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm"><input name="featured" type="checkbox" />Produk unggulan</label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Simpan produk</FormSubmitButton>
    </form>
  );
}

export function CreateWarehouseForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  const [state, action, pending] = useActionState(createWarehouseAction, initialActionState);
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="branchId" type="hidden" value={branchId} />
      <label className="block space-y-2 text-sm font-medium">Nama gudang<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="name" required /></label>
      <label className="block space-y-2 text-sm font-medium">Kode gudang<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="code" pattern="[A-Z0-9]+(?:-[A-Z0-9]+)*" required /></label>
      <label className="block space-y-2 text-sm font-medium">Kapasitas unit<input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="capacityUnits" type="number" min={1} /></label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Simpan gudang</FormSubmitButton>
    </form>
  );
}

export function AdjustStockForm({
  organizationId,
  branchId,
  warehouseId,
  productVariantId,
  quantity,
}: {
  organizationId: string;
  branchId: string;
  warehouseId: string;
  productVariantId: string;
  quantity: number;
}) {
  const [state, action, pending] = useActionState(adjustStockAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="branchId" type="hidden" value={branchId} />
      <input name="warehouseId" type="hidden" value={warehouseId} />
      <input name="productVariantId" type="hidden" value={productVariantId} />
      <label className="space-y-2 text-sm font-medium">Stok aktual
        <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="quantityAfter" type="number" min={0} defaultValue={quantity} required />
      </label>
      <label className="space-y-2 text-sm font-medium">Alasan
        <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="reason" minLength={3} maxLength={500} required />
      </label>
      <FormSubmitButton pending={pending}>Sesuaikan</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

function WarehouseSelect({
  label,
  name,
  warehouses,
}: {
  label: string;
  name: string;
  warehouses: { id: string; name: string }[];
}) {
  return (
    <label className="space-y-2 text-sm font-medium">
      {label}
      <select
        className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
        name={name}
        required
      >
        {warehouses.map((warehouse) => (
          <option key={warehouse.id} value={warehouse.id}>
            {warehouse.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TransferStockForm({
  organizationId,
  warehouses,
  variants,
}: {
  organizationId: string;
  warehouses: { id: string; name: string }[];
  variants: { productVariantId: string; variantName: string; sku: string }[];
}) {
  const [state, action, pending] = useActionState(
    transferStockAction,
    initialActionState,
  );
  return (
    <form
      action={action}
      className="grid gap-3 rounded-2xl border border-[#e1e9e1] bg-white p-5 sm:grid-cols-2"
    >
      <input name="organizationId" type="hidden" value={organizationId} />
      <WarehouseSelect
        label="Gudang sumber"
        name="sourceWarehouseId"
        warehouses={warehouses}
      />
      <WarehouseSelect
        label="Gudang tujuan"
        name="destinationWarehouseId"
        warehouses={warehouses}
      />
      <label className="space-y-2 text-sm font-medium">
        Varian produk
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          name="productVariantId"
          required
        >
          {variants.map((variant) => (
            <option
              key={variant.productVariantId}
              value={variant.productVariantId}
            >
              {variant.variantName} · {variant.sku}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-2 text-sm font-medium">
        Jumlah
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          name="quantity"
          min={1}
          required
          type="number"
        />
      </label>
      <div className="sm:col-span-2">
        <FormFeedback status={state.status} message={state.message} />
        <FormSubmitButton pending={pending}>Transfer stok</FormSubmitButton>
      </div>
    </form>
  );
}
