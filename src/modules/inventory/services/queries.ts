import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  inventory,
  productVariants,
  products,
  warehouses,
} from "@/db/schema";
import { requirePermission } from "@/modules/auth/server/authorization";

export async function listOrganizationProducts(organizationId: string) {
  await requirePermission("products:manage", {
    kind: "organization",
    organizationId,
  });
  return getDb()
    .select({
      productVariantId: inventory.productVariantId,
      id: products.id,
      name: products.name,
      sku: products.sku,
      sellingPrice: products.sellingPrice,
      status: products.status,
      featured: products.featured,
    })
    .from(products)
    .where(eq(products.organizationId, organizationId));
}

export async function listBranchInventory(
  organizationId: string,
  branchId: string,
) {
  await requirePermission("inventory:manage", {
    kind: "branch",
    branchId,
    organizationId,
  });
  const database = getDb();
  const warehouseRows = await database
    .select({
      id: warehouses.id,
      name: warehouses.name,
      code: warehouses.code,
    })
    .from(warehouses)
    .where(
      and(
        eq(warehouses.organizationId, organizationId),
        eq(warehouses.branchId, branchId),
        eq(warehouses.active, true),
      ),
    );

  const stockRows = await database
    .select({
      productVariantId: inventory.productVariantId,
      warehouseId: inventory.warehouseId,
      quantity: inventory.quantity,
      reservedQuantity: inventory.reservedQuantity,
      minimumQuantity: inventory.minimumQuantity,
      variantName: productVariants.name,
      sku: productVariants.sku,
    })
    .from(inventory)
    .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
    .innerJoin(warehouses, eq(inventory.warehouseId, warehouses.id))
    .where(
      and(
        eq(warehouses.organizationId, organizationId),
        eq(warehouses.branchId, branchId),
      ),
    );

  return { warehouses: warehouseRows, stock: stockRows };
}
