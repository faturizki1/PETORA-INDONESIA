import { getDb } from "@/db";
import {
  productVariants,
  products,
  warehouses,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import {
  createProductSchema,
  createWarehouseSchema,
} from "../validations/products";

export async function createProduct(input: unknown): Promise<string> {
  const parsed = createProductSchema.parse(input);
  const actor = await requirePermission("products:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();

  return database.transaction(async (tx) => {
    const [product] = await tx
      .insert(products)
      .values({
        organizationId: parsed.organizationId,
        categoryId: parsed.categoryId ?? null,
        brandId: parsed.brandId ?? null,
        name: parsed.name,
        slug: parsed.slug,
        sku: parsed.sku,
        barcode: parsed.barcode ?? null,
        description: parsed.description ?? null,
        purchasePrice: parsed.purchasePrice,
        sellingPrice: parsed.sellingPrice,
        promotionalPrice: parsed.promotionalPrice ?? null,
        taxRate: parsed.taxRate,
        weightGram: parsed.weightGram ?? null,
        dimensions: parsed.dimensions ?? null,
        featured: parsed.featured,
        status: parsed.status,
        createdBy: actor.userId,
      })
      .returning({ id: products.id });

    await tx.insert(productVariants).values({
      productId: product.id,
      name: "Default",
      sku: parsed.sku,
      barcode: parsed.barcode ?? null,
      sellingPrice: parsed.sellingPrice,
      active: true,
    });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "product.created",
      entityType: "product",
      entityId: product.id,
      metadata: {
        sku: parsed.sku,
        purchasePrice: parsed.purchasePrice,
        sellingPrice: parsed.sellingPrice,
        status: parsed.status,
      },
    });
    return product.id;
  });
}

export async function createWarehouse(input: unknown): Promise<string> {
  const parsed = createWarehouseSchema.parse(input);
  const actor = await requirePermission("warehouses:manage", {
    kind: "branch",
    branchId: parsed.branchId,
    organizationId: parsed.organizationId,
  });
  const database = getDb();

  return database.transaction(async (tx) => {
    const [warehouse] = await tx
      .insert(warehouses)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        name: parsed.name,
        code: parsed.code,
        capacityUnits: parsed.capacityUnits ?? null,
        createdBy: actor.userId,
      })
      .returning({ id: warehouses.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "warehouse.created",
      entityType: "warehouse",
      entityId: warehouse.id,
      metadata: { code: parsed.code, name: parsed.name },
    });
    return warehouse.id;
  });
}
