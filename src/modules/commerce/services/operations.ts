import { and, eq } from "drizzle-orm";
import Decimal from "decimal.js";
import { getDb } from "@/db";
import {
  orders,
  payments,
  posSessions,
  posTransactions,
  shipping,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { CommerceDomainError } from "../domain/errors";
import {
  posOpenSchema,
  posSaleSchema,
  shippingUpdateSchema,
} from "../validations/commerce";
import { transitionOrderStatusTx } from "./order-status";


export async function updateShippingStatus(input: unknown): Promise<void> {
  const parsed = shippingUpdateSchema.parse(input);
  const database = getDb();
  const [order] = await database
    .select({
      orderId: orders.id,
      organizationId: orders.organizationId,
      branchId: orders.branchId,
      currentStatus: orders.status,
    })
    .from(orders)
    .where(eq(orders.id, parsed.orderId))
    .limit(1);
  if (!order) {
    throw new CommerceDomainError("Pesanan tidak ditemukan.", 404);
  }
  const actor = await requirePermission("shipping:manage", {
    kind: "branch",
    branchId: order.branchId,
    organizationId: order.organizationId,
  });

  // Map shipping status to order status
  const shippingToOrderStatus: Record<string, string | null> = {
    packed: "processing",
    handover: "ready",
    in_transit: "shipped",
    delivered: "delivered",
    cancelled: "cancelled",
    not_required: null,
    pending: null,
  };

  const targetOrderStatus = shippingToOrderStatus[parsed.status];

  await database.transaction(async (tx) => {
    await tx
      .insert(shipping)
      .values({
        orderId: order.orderId,
        status: parsed.status,
        address: "Pickup at branch",
        trackingNumber: parsed.trackingNumber ?? null,
        courierName: parsed.courierName ?? null,
      })
      .onConflictDoUpdate({
        target: shipping.orderId,
        set: {
          status: parsed.status,
          trackingNumber: parsed.trackingNumber ?? null,
          courierName: parsed.courierName ?? null,
          updatedAt: new Date(),
        },
      });

    if (targetOrderStatus) {
      await transitionOrderStatusTx(
        tx,
        order.orderId,
        targetOrderStatus as "processing" | "ready" | "shipped" | "delivered" | "cancelled",
        actor.userId,
        order.organizationId,
        order.branchId,
        `Status pengiriman diubah ke ${parsed.status}`,
      );
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: order.organizationId,
      branchId: order.branchId,
      action: "shipping.status_changed",
      entityType: "shipping",
      entityId: order.orderId,
      metadata: {
        status: parsed.status,
        trackingNumber: parsed.trackingNumber ?? null,
        courierName: parsed.courierName ?? null,
      },
    });
  });
}

export async function openPosSession(input: unknown): Promise<string> {
  const parsed = posOpenSchema.parse(input);
  const actor = await requirePermission("pos:operate", {
    kind: "branch",
    branchId: parsed.branchId,
    organizationId: parsed.organizationId,
  });
  const database = getDb();

  return database.transaction(async (tx) => {
    const [openSession] = await tx
      .select({ id: posSessions.id })
      .from(posSessions)
      .where(
        and(
          eq(posSessions.organizationId, parsed.organizationId),
          eq(posSessions.branchId, parsed.branchId),
          eq(posSessions.cashierUserId, actor.userId),
          eq(posSessions.status, "open"),
        ),
      )
      .limit(1);
    if (openSession) {
      throw new CommerceDomainError("Kasir sudah memiliki sesi POS terbuka.");
    }

    const [session] = await tx
      .insert(posSessions)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        cashierUserId: actor.userId,
        openingCash: parsed.openingCash,
        openedAt: new Date(),
      })
      .returning({ id: posSessions.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "pos.session_opened",
      entityType: "pos_session",
      entityId: session.id,
      metadata: { openingCash: parsed.openingCash },
    });
    return session.id;
  });
}

export async function createPosSale(input: unknown): Promise<string> {
  const parsed = posSaleSchema.parse(input);
  const database = getDb();

  const [session] = await database
    .select({
      sessionId: posSessions.id,
      organizationId: posSessions.organizationId,
      branchId: posSessions.branchId,
      cashierUserId: posSessions.cashierUserId,
      sessionStatus: posSessions.status,
    })
    .from(posSessions)
    .where(eq(posSessions.id, parsed.sessionId))
    .limit(1);
  if (!session || session.sessionStatus !== "open") {
    throw new CommerceDomainError("Sesi POS tidak aktif.", 404);
  }

  const actor = await requirePermission("pos:operate", {
    kind: "branch",
    branchId: session.branchId,
    organizationId: session.organizationId,
  });
  if (actor.userId !== session.cashierUserId) {
    throw new CommerceDomainError("Sesi POS hanya dapat digunakan oleh kasir pembuka.");
  }

  return database.transaction(async (tx) => {
    const [lockedSession] = await tx
      .select({
        sessionId: posSessions.id,
        organizationId: posSessions.organizationId,
        branchId: posSessions.branchId,
        cashierUserId: posSessions.cashierUserId,
        status: posSessions.status,
      })
      .from(posSessions)
      .where(eq(posSessions.id, session.sessionId))
      .for("update")
      .limit(1);
    if (!lockedSession || lockedSession.status !== "open") {
      throw new CommerceDomainError("Sesi POS tidak aktif.", 404);
    }
    if (actor.userId !== lockedSession.cashierUserId) {
      throw new CommerceDomainError("Sesi POS hanya dapat digunakan oleh kasir pembuka.");
    }

    const [order] = await tx
      .select({
        orderId: orders.id,
        organizationId: orders.organizationId,
        branchId: orders.branchId,
        totalAmount: orders.totalAmount,
        orderStatus: orders.status,
      })
      .from(orders)
      .where(eq(orders.id, parsed.orderId))
      .for("update")
      .limit(1);
    if (!order) {
      throw new CommerceDomainError("Pesanan POS tidak ditemukan.", 404);
    }
    if (order.organizationId !== lockedSession.organizationId) {
      throw new CommerceDomainError("Pesanan POS tidak ditemukan.", 404);
    }
    if (order.branchId !== lockedSession.branchId) {
      throw new CommerceDomainError("Pesanan POS tidak ditemukan.", 404);
    }
    if (order.orderStatus === "cancelled" || order.orderStatus === "returned") {
      throw new CommerceDomainError("Pesanan tidak dapat dibayar.", 409);
    }

    const [postedPayment] = await tx
      .select({ paymentId: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.orderId, order.orderId),
          eq(payments.status, "posted"),
        ),
      )
      .limit(1);
    if (postedPayment) {
      throw new CommerceDomainError("Pesanan sudah memiliki pembayaran posted.", 409);
    }

    const [existingPosTx] = await tx
      .select({ id: posTransactions.id })
      .from(posTransactions)
      .where(eq(posTransactions.orderId, order.orderId))
      .limit(1);
    if (existingPosTx) {
      throw new CommerceDomainError("Pesanan sudah memiliki transaksi POS.", 409);
    }

    const amount = new Decimal(parsed.amount);
    const orderAmount = new Decimal(order.totalAmount);
    const received = new Decimal(parsed.receivedCash);
    if (!amount.equals(orderAmount)) {
      throw new CommerceDomainError("Jumlah transaksi tidak sama dengan total pesanan.", 409);
    }
    if (received.lessThan(amount)) {
      throw new CommerceDomainError("Uang tunai yang diterima tidak mencukupi.", 409);
    }
    const change = received.minus(amount);

    const [transaction] = await tx
      .insert(posTransactions)
      .values({
        sessionId: lockedSession.sessionId,
        orderId: order.orderId,
        amount: amount.toFixed(2),
        receivedCash: received.toFixed(2),
        changeCash: change.toFixed(2),
      })
      .returning({ id: posTransactions.id });
    await appendAuditEvent(tx, {
      entityId: transaction.id,
      entityType: "pos_transaction",
      action: "pos.sale",
      actorUserId: actor.userId,
      organizationId: lockedSession.organizationId,
      branchId: lockedSession.branchId,
      metadata: {
        orderId: order.orderId,
        amount: amount.toFixed(2),
        receivedCash: received.toFixed(2),
        changeCash: change.toFixed(2),
      },
    });
    return transaction.id;
  });
}