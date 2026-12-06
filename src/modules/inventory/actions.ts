"use server";

import type { ActionState } from "@/modules/auth/domain/action-state";
import { runServerAction } from "@/lib/utils/server-action";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { InventoryDomainError } from "./domain/errors";
import { adjustStock, transferStock } from "./services/inventory";
import { createProduct, createWarehouse } from "./services/products";

const runAction = (successMessage: string, operation: () => Promise<unknown>) =>
  runServerAction(successMessage, operation, (error): error is Error =>
    error instanceof AccessDeniedError || error instanceof InventoryDomainError,
  );

export async function createProductAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Produk berhasil dibuat.", async () => {
    await createProduct({
      organizationId: formData.get("organizationId"),
      name: formData.get("name"),
      slug: formData.get("slug"),
      sku: formData.get("sku"),
      barcode: formData.get("barcode") || undefined,
      description: formData.get("description") || undefined,
      purchasePrice: formData.get("purchasePrice"),
      sellingPrice: formData.get("sellingPrice"),
      promotionalPrice: formData.get("promotionalPrice") || undefined,
      taxRate: formData.get("taxRate") || "0",
      weightGram: formData.get("weightGram") || undefined,
      dimensions: formData.get("dimensions") || undefined,
      featured: formData.get("featured") || "",
      status: formData.get("status"),
    });
  });
}

export async function createWarehouseAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Gudang berhasil dibuat.", async () => {
    await createWarehouse({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      name: formData.get("name"),
      code: formData.get("code"),
      capacityUnits: formData.get("capacityUnits") || undefined,
    });
  });
}

export async function adjustStockAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Stok berhasil disesuaikan.", async () => {
    await adjustStock({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      warehouseId: formData.get("warehouseId"),
      productVariantId: formData.get("productVariantId"),
      quantityAfter: formData.get("quantityAfter"),
      reason: formData.get("reason"),
    });
  });
}

export async function transferStockAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Transfer stok berhasil diposting.", async () => {
    const itemsValue = formData.get("items");
    const variantId = formData.get("productVariantId");
    const quantity = formData.get("quantity");
    const fallbackItems =
      typeof variantId === "string" && typeof quantity === "string"
        ? [{ productVariantId: variantId, quantity: Number(quantity) }]
        : [];
    await transferStock({
      organizationId: formData.get("organizationId"),
      sourceWarehouseId: formData.get("sourceWarehouseId"),
      destinationWarehouseId: formData.get("destinationWarehouseId"),
      items:
        typeof itemsValue === "string"
          ? JSON.parse(itemsValue)
          : fallbackItems,
    });
  });
}
