import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  cartItems,
  orders,
  payments,
  productVariants,
  shipping,
} from "@/db/schema";
import { requirePermission } from "@/modules/auth/server/authorization";
import { requireCustomerAccount } from "@/modules/customers";
import { findActiveCart } from "./cart";

export async function getCustomerCart(
  organizationId: string,
  branchId: string,
) {
  const { actor, database } = await requireCustomerAccount();
  const cartId = await findActiveCart(
    database,
    actor.userId,
    organizationId,
    branchId,
  );
  if (!cartId) return { id: null, items: [] };

  const items = await database
    .select({
      productVariantId: cartItems.productVariantId,
      quantity: cartItems.quantity,
      priceSnapshot: cartItems.priceSnapshot,
      sku: productVariants.sku,
    })
    .from(cartItems)
    .innerJoin(
      productVariants,
      eq(cartItems.productVariantId, productVariants.id),
    )
    .where(eq(cartItems.cartId, cartId));
  return { id: cartId, items };
}

export async function listBranchOrders(
  organizationId: string,
  branchId: string,
) {
  await requirePermission("orders:manage", {
    kind: "branch",
    branchId,
    organizationId,
  });
  const database = getDb();
  const orderRows = await database
    .select({
      id: orders.id,
      status: orders.status,
      totalAmount: orders.totalAmount,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(
      and(
        eq(orders.organizationId, organizationId),
        eq(orders.branchId, branchId),
      ),
    );
  return Promise.all(
    orderRows.map(async (order) => {
      const [payment] = await database
        .select({
          id: payments.id,
          status: payments.status,
          amount: payments.amount,
        })
        .from(payments)
        .where(eq(payments.orderId, order.id))
        .limit(1);
      const [shipment] = await database
        .select({
          status: shipping.status,
          trackingNumber: shipping.trackingNumber,
        })
        .from(shipping)
        .where(eq(shipping.orderId, order.id))
        .limit(1);
      return { ...order, payment, shipping: shipment };
    }),
  );
}
