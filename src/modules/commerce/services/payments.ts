import { and, eq } from "drizzle-orm";
import Decimal from "decimal.js";
import { getDb } from "@/db";
import {
  orders,
  paymentReversals,
  payments,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { CommerceDomainError } from "../domain/errors";
import {
  cashPaymentSchema,
  paymentReversalSchema,
} from "../validations/commerce";
import { createPaymentAdapter } from "../server/payment-adapters";
import { transitionOrderStatusTx } from "./order-status";

export async function postCashPayment(input: unknown): Promise<string> {
  const parsed = cashPaymentSchema.parse(input);
  const database = getDb();

  return database.transaction(async (tx) => {
    const [order] = await tx
      .select({
        id: orders.id,
        organizationId: orders.organizationId,
        branchId: orders.branchId,
        totalAmount: orders.totalAmount,
        status: orders.status,
      })
      .from(orders)
      .where(eq(orders.id, parsed.orderId))
      .for("update")
      .limit(1);

    if (!order) {
      throw new CommerceDomainError("Pesanan tidak ditemukan.", 404);
    }
    if (order.status === "cancelled" || order.status === "returned") {
      throw new CommerceDomainError("Pesanan tidak dapat dibayar.");
    }

    const actor = await requirePermission("payments:manage", {
      kind: "branch",
      branchId: order.branchId,
      organizationId: order.organizationId,
    });
    const amount = new Decimal(parsed.amount);
    const total = new Decimal(order.totalAmount);
    if (!amount.equals(total)) {
      throw new CommerceDomainError(
        "Jumlah pembayaran tunai harus sama dengan total pesanan.",
      );
    }

    const [existing] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.orderId, order.id),
          eq(payments.status, "posted"),
        ),
      )
      .limit(1);
    if (existing) {
      throw new CommerceDomainError("Pesanan sudah memiliki pembayaran posted.");
    }

    const adapter = createPaymentAdapter("cash");
    const adapterResult = await adapter.post({
      amount: parsed.amount,
      orderId: order.id,
      reference: `cash-${order.id}`,
    });
    const [payment] = await tx
      .insert(payments)
      .values({
        organizationId: order.organizationId,
        orderId: order.id,
        provider: adapterResult.provider,
        externalReference: adapterResult.externalReference,
        amount: parsed.amount,
        status: adapterResult.posted ? "posted" : "failed",
        postedBy: actor.userId,
        postedAt: new Date(),
      })
      .returning({ id: payments.id });

    if (adapterResult.posted) {
      await transitionOrderStatusTx(
        tx,
        order.id,
        "confirmed",
        actor.userId,
        order.organizationId,
        order.branchId,
        "Pembayaran tunai diterima",
      );
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: order.organizationId,
      branchId: order.branchId,
      action: "payment.posted",
      entityType: "payment",
      entityId: payment.id,
      metadata: { orderId: order.id, amount: parsed.amount, provider: "cash" },
    });
    return payment.id;
  });
}

export async function reversePostedPayment(input: unknown): Promise<void> {
  const parsed = paymentReversalSchema.parse(input);
  const database = getDb();
  const [payment] = await database
    .select({
      id: payments.id,
      organizationId: payments.organizationId,
      orderId: payments.orderId,
      amount: payments.amount,
      status: payments.status,
    })
    .from(payments)
    .where(eq(payments.id, parsed.paymentId))
    .limit(1);
  if (!payment) {
    throw new CommerceDomainError("Pembayaran tidak ditemukan.", 404);
  }
  if (payment.status !== "posted") {
    throw new CommerceDomainError("Hanya pembayaran posted yang dapat dibalik.");
  }

  const [order] = await database
    .select({ branchId: orders.branchId })
    .from(orders)
    .where(eq(orders.id, payment.orderId))
    .limit(1);
  if (!order) {
    throw new CommerceDomainError("Pesanan pembayaran tidak ditemukan.", 404);
  }
  const actor = await requirePermission("payments:manage", {
    kind: "branch",
    branchId: order.branchId,
    organizationId: payment.organizationId,
  });

  await database.transaction(async (tx) => {
    await tx.insert(paymentReversals).values({
      paymentId: payment.id,
      amount: payment.amount,
      reason: parsed.reason,
      reversedBy: actor.userId,
    });
    await tx
      .update(payments)
      .set({ status: "reversed", updatedAt: new Date() })
      .where(eq(payments.id, payment.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: payment.organizationId,
      branchId: order.branchId,
      action: "payment.reversed",
      entityType: "payment",
      entityId: payment.id,
      metadata: { amount: payment.amount, reason: parsed.reason },
    });
  });
}