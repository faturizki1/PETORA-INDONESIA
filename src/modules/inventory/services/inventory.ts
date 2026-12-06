import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  inventory,
  stockAdjustments,
  stockMovements,
  stockTransferItems,
  stockTransfers,
  warehouses,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { InventoryDomainError } from "../domain/errors";
import {
  stockAdjustmentSchema,
  stockTransferSchema,
} from "../validations/inventory";

export async function adjustStock(input: unknown): Promise<void> {
  const parsed = stockAdjustmentSchema.parse(input);
  const actor = await requirePermission("inventory:manage", {
    kind: "branch",
    branchId: parsed.branchId,
    organizationId: parsed.organizationId,
  });
  const database = getDb();

  await database.transaction(async (tx) => {
    const [warehouse] = await tx
      .select({ id: warehouses.id })
      .from(warehouses)
      .where(
        and(
          eq(warehouses.id, parsed.warehouseId),
          eq(warehouses.branchId, parsed.branchId),
          eq(warehouses.organizationId, parsed.organizationId),
        ),
      )
      .limit(1);
    if (!warehouse) {
      throw new InventoryDomainError("Gudang tidak tersedia.", 404);
    }

    const [current] = await tx
      .select({
        id: inventory.id,
        quantity: inventory.quantity,
      })
      .from(inventory)
      .where(
        and(
          eq(inventory.warehouseId, parsed.warehouseId),
          eq(inventory.productVariantId, parsed.productVariantId),
        ),
      )
      .limit(1);
    if (!current) {
      throw new InventoryDomainError("Stok varian produk belum tersedia.", 404);
    }

    await tx
      .update(inventory)
      .set({
        quantity: parsed.quantityAfter,
        updatedAt: new Date(),
      })
      .where(eq(inventory.id, current.id));

    await tx.insert(stockAdjustments).values({
      warehouseId: parsed.warehouseId,
      productVariantId: parsed.productVariantId,
      quantityBefore: current.quantity,
      quantityAfter: parsed.quantityAfter,
      reason: parsed.reason,
      actorUserId: actor.userId,
    });

    await tx.insert(stockMovements).values({
      inventoryId: current.id,
      type: "adjustment",
      quantityDelta: parsed.quantityAfter - current.quantity,
      reason: parsed.reason,
      actorUserId: actor.userId,
    });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "inventory.adjusted",
      entityType: "inventory",
      entityId: current.id,
      metadata: {
        quantityBefore: current.quantity,
        quantityAfter: parsed.quantityAfter,
        reason: parsed.reason,
      },
    });
  });
}

export async function transferStock(input: unknown): Promise<string> {
  const parsed = stockTransferSchema.parse(input);
  const database = getDb();
  const [source] = await database
    .select({
      id: warehouses.id,
      branchId: warehouses.branchId,
      organizationId: warehouses.organizationId,
    })
    .from(warehouses)
    .where(eq(warehouses.id, parsed.sourceWarehouseId))
    .limit(1);
  if (!source || source.organizationId !== parsed.organizationId) {
    throw new InventoryDomainError("Gudang sumber tidak tersedia.", 404);
  }
  const [destination] = await database
    .select({
      id: warehouses.id,
      organizationId: warehouses.organizationId,
    })
    .from(warehouses)
    .where(eq(warehouses.id, parsed.destinationWarehouseId))
    .limit(1);
  if (
    !destination ||
    destination.organizationId !== parsed.organizationId ||
    source.id === destination.id
  ) {
    throw new InventoryDomainError("Gudang tujuan tidak tersedia.", 404);
  }

  const actor = await requirePermission("inventory:manage", {
    kind: "branch",
    branchId: source.branchId,
    organizationId: parsed.organizationId,
  });

  return database.transaction(async (tx) => {
    for (const item of parsed.items) {
      const [sourceInventory] = await tx
        .select({ id: inventory.id, quantity: inventory.quantity })
        .from(inventory)
        .where(
          and(
            eq(inventory.warehouseId, source.id),
            eq(inventory.productVariantId, item.productVariantId),
          ),
        )
        .limit(1)
        .for("update");
      if (!sourceInventory || sourceInventory.quantity < item.quantity) {
        throw new InventoryDomainError(
          "Stok sumber tidak mencukupi untuk transfer.",
        );
      }

      await tx
        .update(inventory)
        .set({
          quantity: sourceInventory.quantity - item.quantity,
          updatedAt: new Date(),
        })
        .where(eq(inventory.id, sourceInventory.id));
      await tx.insert(stockMovements).values({
        inventoryId: sourceInventory.id,
        type: "transfer_out",
        quantityDelta: -item.quantity,
        reason: "Stock transfer",
        actorUserId: actor.userId,
      });

      let [destinationInventory] = await tx
        .select({ id: inventory.id, quantity: inventory.quantity })
        .from(inventory)
        .where(
          and(
            eq(inventory.warehouseId, destination.id),
            eq(inventory.productVariantId, item.productVariantId),
          ),
        )
        .limit(1)
        .for("update");
      if (!destinationInventory) {
        [destinationInventory] = await tx
          .insert(inventory)
          .values({
            warehouseId: destination.id,
            productVariantId: item.productVariantId,
            quantity: item.quantity,
          })
          .returning({ id: inventory.id, quantity: inventory.quantity });
      } else {
        await tx
          .update(inventory)
          .set({
            quantity: destinationInventory.quantity + item.quantity,
            updatedAt: new Date(),
          })
          .where(eq(inventory.id, destinationInventory.id));
      }
      await tx.insert(stockMovements).values({
        inventoryId: destinationInventory.id,
        type: "transfer_in",
        quantityDelta: item.quantity,
        reason: "Stock transfer",
        actorUserId: actor.userId,
      });
    }

    const [transfer] = await tx
      .insert(stockTransfers)
      .values({
        organizationId: parsed.organizationId,
        sourceWarehouseId: source.id,
        destinationWarehouseId: destination.id,
        status: "received",
        createdBy: actor.userId,
      })
      .returning({ id: stockTransfers.id });
    await tx.insert(stockTransferItems).values(
      parsed.items.map((item) => ({
        transferId: transfer.id,
        productVariantId: item.productVariantId,
        quantity: item.quantity,
      })),
    );
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: source.branchId,
      action: "inventory.transferred",
      entityType: "stock_transfer",
      entityId: transfer.id,
      metadata: {
        sourceWarehouseId: source.id,
        destinationWarehouseId: destination.id,
        itemCount: parsed.items.length,
      },
    });
    return transfer.id;
  });
}
