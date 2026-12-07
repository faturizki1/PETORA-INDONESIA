import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  orderStatusHistory,
  orders,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { CommerceDomainError } from "../domain/errors";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

const validTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["ready", "cancelled"],
  ready: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return validTransitions[from]?.includes(to) ?? false;
}

function validateOrderForTransition(
  order: { id: string; status: OrderStatus; organizationId: string; branchId: string },
  toStatus: OrderStatus,
  organizationId: string,
  branchId: string,
): void {
  if (order.organizationId !== organizationId) {
    throw new CommerceDomainError("Pesanan tidak ditemukan.", 404);
  }
  if (order.branchId !== branchId) {
    throw new CommerceDomainError("Pesanan tidak ditemukan.", 404);
  }

  if (!canTransition(order.status, toStatus)) {
    throw new CommerceDomainError(
      `Tidak dapat mengubah status dari ${order.status} ke ${toStatus}.`,
      409,
    );
  }
}

async function executeOrderTransition(
  tx,
  order: { id: string; status: OrderStatus; organizationId: string; branchId: string },
  toStatus: OrderStatus,
  actorUserId: string,
  reason?: string,
): Promise<void> {
  const { id, status, organizationId, branchId } = order;

  await tx
    .update(orders)
    .set({ status: toStatus, updatedAt: new Date() })
    .where(eq(orders.id, id));

  await tx.insert(orderStatusHistory).values({
    orderId: id,
    fromStatus: status,
    toStatus,
    reason: reason ?? null,
    changedBy: actorUserId,
  });

  await appendAuditEvent(tx, {
    actorUserId,
    organizationId,
    branchId,
    action: "order.status_changed",
    entityType: "order",
    entityId: id,
    metadata: {
      fromStatus: status,
      toStatus,
      reason: reason ?? null,
    },
  });
}

export async function transitionOrderStatus(
  orderId: string,
  toStatus: OrderStatus,
  actorUserId: string,
  organizationId: string,
  branchId: string,
  reason?: string,
): Promise<void> {
  const database = getDb();

  const orderRecords = await database
    .select({
      id: orders.id,
      status: orders.status,
      organizationId: orders.organizationId,
      branchId: orders.branchId,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (orderRecords.length === 0) {
    throw new CommerceDomainError("Pesanan tidak ditemukan.", 404);
  }

  const orderRecord = orderRecords[0];
  validateOrderForTransition(orderRecord, toStatus, organizationId, branchId);

  await database.transaction(async (tx) => {
    await executeOrderTransition(tx, orderRecord, toStatus, actorUserId, reason);
  });
}

export async function transitionOrderStatusTx(
  tx,
  orderId: string,
  toStatus: OrderStatus,
  actorUserId: string,
  organizationId: string,
  branchId: string,
  reason?: string,
): Promise<void> {
  const lockedOrders = await tx
    .select({
      id: orders.id,
      status: orders.status,
      organizationId: orders.organizationId,
      branchId: orders.branchId,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .for("update")
    .limit(1)
    .execute();

  if (lockedOrders.length === 0) {
    throw new CommerceDomainError("Pesanan tidak ditemukan.", 404);
  }

  const lockedOrder = lockedOrders[0];
  validateOrderForTransition(lockedOrder, toStatus, organizationId, branchId);

  await executeOrderTransition(tx, lockedOrder, toStatus, actorUserId, reason);
}