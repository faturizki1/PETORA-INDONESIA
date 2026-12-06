import { describe, expect, it } from "vitest";
import {
  stockAdjustmentSchema,
  stockTransferSchema,
} from "./inventory";
import {
  createProductSchema,
  createWarehouseSchema,
} from "./products";

describe("inventory validation", () => {
  it("uses exact numeric prices and validates product identifiers", () => {
    const parsed = createProductSchema.safeParse({
      organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
      name: "Pakan Kucing",
      slug: "pakan-kucing",
      sku: "CAT-FOOD-001",
      purchasePrice: "45000.50",
      sellingPrice: "65000",
      taxRate: "11",
      featured: "on",
      status: "active",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects float-style price precision and negative stock", () => {
    expect(
      createProductSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        name: "Produk",
        slug: "produk",
        sku: "SKU-1",
        purchasePrice: "12.345",
        sellingPrice: "20",
        taxRate: "0",
        featured: "",
        status: "active",
      }).success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        warehouseId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
        productVariantId: "e20e4a52-08c6-4798-a9fb-0bb6b419e42c",
        quantityAfter: -1,
        reason: "Stock opname",
      }).success,
    ).toBe(false);
  });

  it("validates warehouse codes and transfer items", () => {
    expect(
      createWarehouseSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        name: "Gudang Utama",
        code: "GD-UTAMA",
        capacityUnits: 100,
      }).success,
    ).toBe(true);
    expect(
      stockTransferSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        sourceWarehouseId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
        destinationWarehouseId: "e20e4a52-08c6-4798-a9fb-0bb6b419e42c",
        items: [
          {
            productVariantId: "e30e4a52-08c6-4798-a9fb-0bb6b419e42c",
            quantity: 5,
          },
        ],
      }).success,
    ).toBe(true);
  });
});
