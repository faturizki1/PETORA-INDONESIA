import { and, eq } from "drizzle-orm";
import Decimal from "decimal.js";
import { getDb } from "@/db";
import {
  payrollRecords,
  purchaseOrders,
  purchaseReceipts,
  purchaseRequests,
  staffProfiles,
  suppliers,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { FinanceDomainError } from "../domain/errors";
import {
  payrollRecordSchema,
  purchaseOrderSchema,
  purchaseRequestSchema,
  purchaseReceiptSchema,
  staffProfileSchema,
  supplierSchema,
} from "../validations/operations";

export async function createSupplier(input: unknown): Promise<string> {
  const parsed = supplierSchema.parse(input);
  const actor = await requirePermission("procurement:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  return database.transaction(async (tx) => {
    const [supplier] = await tx
      .insert(suppliers)
      .values({
        organizationId: parsed.organizationId,
        name: parsed.name,
        code: parsed.code,
        email: parsed.email ?? null,
        phone: parsed.phone ?? null,
        address: parsed.address ?? null,
      })
      .returning({ id: suppliers.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "supplier.created",
      entityType: "supplier",
      entityId: supplier.id,
      metadata: { code: parsed.code, name: parsed.name },
    });
    return supplier.id;
  });
}

export async function createPurchaseRequest(input: unknown): Promise<string> {
  const parsed = purchaseRequestSchema.parse(input);
  const actor = await requirePermission("procurement:manage", {
    kind: "branch",
    organizationId: parsed.organizationId,
    branchId: parsed.branchId,
  });
  const database = getDb();
  return database.transaction(async (tx) => {
    const [request] = await tx
      .insert(purchaseRequests)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        requestedBy: actor.userId,
        description: parsed.description,
      })
      .returning({ id: purchaseRequests.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "purchase_request.created",
      entityType: "purchase_request",
      entityId: request.id,
      metadata: { description: parsed.description },
    });
    return request.id;
  });
}

export async function createPurchaseOrder(input: unknown): Promise<string> {
  const parsed = purchaseOrderSchema.parse(input);
  const actor = await requirePermission("procurement:manage", {
    kind: "branch",
    organizationId: parsed.organizationId,
    branchId: parsed.branchId,
  });
  const database = getDb();
  const [supplier] = await database
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(
      and(
        eq(suppliers.id, parsed.supplierId),
        eq(suppliers.organizationId, parsed.organizationId),
        eq(suppliers.status, "active"),
      ),
    )
    .limit(1);
  if (!supplier) {
    throw new FinanceDomainError("Supplier tidak tersedia.", 404);
  }

  return database.transaction(async (tx) => {
    const [order] = await tx
      .insert(purchaseOrders)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        supplierId: parsed.supplierId,
        number: parsed.number,
        totalAmount: new Decimal(parsed.totalAmount).toFixed(2),
        createdBy: actor.userId,
      })
      .returning({ id: purchaseOrders.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "purchase_order.created",
      entityType: "purchase_order",
      entityId: order.id,
      metadata: {
        supplierId: parsed.supplierId,
        totalAmount: parsed.totalAmount,
      },
    });
    return order.id;
  });
}

export async function createPurchaseReceipt(input: unknown): Promise<string> {
  const parsed = purchaseReceiptSchema.parse(input);
  const database = getDb();
  const [order] = await database
    .select({
      id: purchaseOrders.id,
      organizationId: purchaseOrders.organizationId,
      branchId: purchaseOrders.branchId,
      status: purchaseOrders.status,
    })
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, parsed.purchaseOrderId))
    .limit(1);
  if (!order) {
    throw new FinanceDomainError("Purchase order tidak ditemukan.", 404);
  }
  if (order.status === "cancelled" || order.status === "received") {
    throw new FinanceDomainError(
      "Purchase order sudah tidak dapat diterima.",
    );
  }
  const actor = await requirePermission("procurement:manage", {
    kind: "branch",
    organizationId: order.organizationId,
    branchId: order.branchId,
  });

  return database.transaction(async (tx) => {
    const [receipt] = await tx
      .insert(purchaseReceipts)
      .values({
        purchaseOrderId: order.id,
        receivedBy: actor.userId,
        receivedAt: new Date(parsed.receivedAt),
        notes: parsed.notes ?? null,
      })
      .returning({ id: purchaseReceipts.id });
    await tx
      .update(purchaseOrders)
      .set({ status: "received", updatedAt: new Date() })
      .where(eq(purchaseOrders.id, order.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: order.organizationId,
      branchId: order.branchId,
      action: "purchase_receipt.created",
      entityType: "purchase_receipt",
      entityId: receipt.id,
      metadata: { purchaseOrderId: order.id },
    });
    return receipt.id;
  });
}

export async function upsertStaffProfile(input: unknown): Promise<void> {
  const parsed = staffProfileSchema.parse(input);
  const actor = await requirePermission("staff:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  await database.transaction(async (tx) => {
    await tx
      .insert(staffProfiles)
      .values({
        userId: parsed.userId,
        organizationId: parsed.organizationId,
        employeeNumber: parsed.employeeNumber,
        position: parsed.position ?? null,
        department: parsed.department ?? null,
        status: parsed.status,
      })
      .onConflictDoUpdate({
        target: staffProfiles.userId,
        set: {
          organizationId: parsed.organizationId,
          employeeNumber: parsed.employeeNumber,
          position: parsed.position ?? null,
          department: parsed.department ?? null,
          status: parsed.status,
          updatedAt: new Date(),
        },
      });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "staff_profile.updated",
      entityType: "staff_profile",
      entityId: parsed.userId,
      metadata: {
        employeeNumber: parsed.employeeNumber,
        status: parsed.status,
      },
    });
  });
}

export async function recordPayroll(input: unknown): Promise<string> {
  const parsed = payrollRecordSchema.parse(input);
  const actor = await requirePermission(
    "payroll:manage",
    parsed.branchId
      ? {
          kind: "branch",
          organizationId: parsed.organizationId,
          branchId: parsed.branchId,
        }
      : { kind: "organization", organizationId: parsed.organizationId },
  );
  const gross = new Decimal(parsed.grossAmount);
  const deduction = new Decimal(parsed.deductionAmount);
  if (deduction.greaterThan(gross)) {
    throw new FinanceDomainError("Potongan tidak boleh melebihi gross.");
  }
  const net = gross.minus(deduction);
  const database = getDb();

  return database.transaction(async (tx) => {
    const [record] = await tx
      .insert(payrollRecords)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId ?? null,
        periodMonth: parsed.periodMonth,
        userId: parsed.userId,
        grossAmount: gross.toFixed(2),
        deductionAmount: deduction.toFixed(2),
        netAmount: net.toFixed(2),
        status: "draft",
        createdBy: actor.userId,
      })
      .returning({ id: payrollRecords.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId ?? null,
      action: "payroll.recorded",
      entityType: "payroll_record",
      entityId: record.id,
      metadata: {
        periodMonth: parsed.periodMonth,
        grossAmount: gross.toFixed(2),
        netAmount: net.toFixed(2),
      },
    });
    return record.id;
  });
}
