import { and, eq } from "drizzle-orm";
import Decimal from "decimal.js";
import {
  cartItems,
  carts,
  inventory,
  orderItems,
  orders,
  orderStatusHistory,
  productVariants,
  products,
  shipping,
  shippingMethods,
  stockMovements,
  warehouses,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requireCustomerAccount } from "@/modules/customers";
import { CommerceDomainError } from "../domain/errors";
import { checkoutSchema } from "../validations/commerce";

Decimal.set({ precision: 30 });

export async function checkoutCart(input: unknown): Promise<string> {
  const parsed = checkoutSchema.parse(input);
  const { actor, database } = await requireCustomerAccount();

  const [existingOrder] = await database
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.organizationId, parsed.organizationId),
        eq(orders.idempotencyKey, parsed.idempotencyKey),
      ),
    )
    .limit(1);
  if (existingOrder) return existingOrder.id;

  const [cart] = await database
    .select({ id: carts.id })
    .from(carts)
    .where(
      and(
        eq(carts.id, parsed.cartId),
        eq(carts.organizationId, parsed.organizationId),
        eq(carts.branchId, parsed.branchId),
        eq(carts.customerUserId, actor.userId),
        eq(carts.status, "active"),
      ),
    )
    .limit(1);
  if (!cart) {
    throw new CommerceDomainError("Keranjang tidak tersedia.", 404);
  }

  const items = await database
    .select({
      productVariantId: cartItems.productVariantId,
      quantity: cartItems.quantity,
      priceSnapshot: cartItems.priceSnapshot,
      nameSnapshot: products.name,
      skuSnapshot: productVariants.sku,
      weightGram: products.weightGram,
    })
    .from(cartItems)
    .innerJoin(
      productVariants,
      eq(cartItems.productVariantId, productVariants.id),
    )
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(cartItems.cartId, cart.id));
  if (!items.length) {
    throw new CommerceDomainError("Keranjang kosong.", 409);
  }

  // Get shipping method details
  const [shippingMethod] = await database
    .select({
      id: shippingMethods.id,
      baseFee: shippingMethods.baseFee,
      perKgFee: shippingMethods.perKgFee,
      minWeightKg: shippingMethods.minWeightKg,
      maxWeightKg: shippingMethods.maxWeightKg,
    })
    .from(shippingMethods)
    .where(
      and(
        eq(shippingMethods.id, parsed.shippingMethodId),
        eq(shippingMethods.isActive, true),
      ),
    )
    .limit(1);
  if (!shippingMethod) {
    throw new CommerceDomainError("Metode pengiriman tidak tersedia.", 404);
  }

  return database.transaction(async (tx) => {
    const [lockedCart] = await tx
      .select({ id: carts.id, status: carts.status })
      .from(carts)
      .where(eq(carts.id, cart.id))
      .for("update")
      .limit(1);

    if (!lockedCart || lockedCart.status !== "active") {
      throw new CommerceDomainError("Keranjang tidak tersedia.", 404);
    }

    const [warehouse] = await tx
      .select({ id: warehouses.id })
      .from(warehouses)
      .where(
        and(
          eq(warehouses.organizationId, parsed.organizationId),
          eq(warehouses.branchId, parsed.branchId),
          eq(warehouses.active, true),
        ),
      )
      .limit(1);
    if (!warehouse) {
      throw new CommerceDomainError("Gudang cabang belum tersedia.", 404);
    }

    let subtotal = new Decimal(0);
    let totalWeightGram = 0;
    for (const item of items) {
      const [stock] = await tx
        .select({
          id: inventory.id,
          quantity: inventory.quantity,
          reservedQuantity: inventory.reservedQuantity,
        })
        .from(inventory)
        .where(
          and(
            eq(inventory.warehouseId, warehouse.id),
            eq(inventory.productVariantId, item.productVariantId),
          ),
        )
        .limit(1)
        .for("update");
      if (
        !stock ||
        stock.quantity - stock.reservedQuantity < item.quantity
      ) {
        throw new CommerceDomainError(
          `Stok tidak mencukupi untuk ${item.nameSnapshot}.`,
        );
      }
      const lineTotal = new Decimal(item.priceSnapshot).mul(item.quantity);
      subtotal = subtotal.plus(lineTotal);

      // Accumulate weight for shipping calculation
      if (item.weightGram) {
        totalWeightGram += item.weightGram * item.quantity;
      }

      await tx
        .update(inventory)
        .set({
          quantity: stock.quantity - item.quantity,
          updatedAt: new Date(),
        })
        .where(eq(inventory.id, stock.id));
      await tx.insert(stockMovements).values({
        inventoryId: stock.id,
        type: "sale",
        quantityDelta: -item.quantity,
        reason: "Checkout order",
        actorUserId: actor.userId,
      });
    }

    // Calculate shipping cost server-side
    const totalWeightKg = new Decimal(totalWeightGram).div(1000);
    const minWeightKg = new Decimal(shippingMethod.minWeightKg);
    const maxWeightKg = shippingMethod.maxWeightKg
      ? new Decimal(shippingMethod.maxWeightKg)
      : null;
    const chargeableWeightKg = Decimal.max(totalWeightKg, minWeightKg);
    if (maxWeightKg && chargeableWeightKg.greaterThan(maxWeightKg)) {
      throw new CommerceDomainError(
        `Total berat melebihi batas maksimum untuk metode pengiriman ini (${maxWeightKg.toFixed(2)} kg).`,
      );
    }
    const baseFee = new Decimal(shippingMethod.baseFee);
    const perKgFee = new Decimal(shippingMethod.perKgFee);
    const shippingAmount = baseFee.plus(perKgFee.mul(chargeableWeightKg));
    const totalAmount = subtotal.plus(shippingAmount);

    const [order] = await tx
      .insert(orders)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        customerUserId: actor.userId,
        subtotal: subtotal.toFixed(2),
        taxAmount: "0.00",
        shippingAmount: shippingAmount.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        shippingAddress: parsed.shippingAddress ?? null,
        idempotencyKey: parsed.idempotencyKey,
        createdBy: actor.userId,
      })
      .returning({ id: orders.id });

    await tx.insert(orderItems).values(
      items.map((item) => {
        const unitPrice = new Decimal(item.priceSnapshot);
        const lineTotal = unitPrice.mul(item.quantity);
        return {
          orderId: order.id,
          productVariantId: item.productVariantId,
          nameSnapshot: item.nameSnapshot,
          skuSnapshot: item.skuSnapshot,
          quantity: item.quantity,
          unitPrice: unitPrice.toFixed(2),
          lineTotal: lineTotal.toFixed(2),
        };
      }),
    );

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      toStatus: "pending",
      changedBy: actor.userId,
    });

    await tx
      .update(carts)
      .set({ status: "converted", updatedAt: new Date() })
      .where(eq(carts.id, cart.id));

    await tx.insert(shipping).values({
      orderId: order.id,
      status: parsed.shippingAddress ? "pending" : "not_required",
      address: parsed.shippingAddress ?? "Pickup at branch",
    });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "order.checkout",
      entityType: "order",
      entityId: order.id,
      metadata: {
        subtotal: subtotal.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        itemCount: items.length,
        shippingMethodId: shippingMethod.id,
        shippingAmount: shippingAmount.toFixed(2),
        totalWeightKg: chargeableWeightKg.toFixed(2),
      },
    });

    return order.id;
  });
}