import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  accountingPeriods,
  chartOfAccounts,
  journalEntries,
  payrollRecords,
  purchaseOrders,
  purchaseReceipts,
  staffProfiles,
  suppliers,
} from "@/db/schema";
import { requirePermission } from "@/modules/auth/server/authorization";

export async function listAccountingPeriods(organizationId: string) {
  await requirePermission("accounting:manage", {
    kind: "organization",
    organizationId,
  });
  return getDb()
    .select({
      id: accountingPeriods.id,
      periodMonth: accountingPeriods.periodMonth,
      status: accountingPeriods.status,
    })
    .from(accountingPeriods)
    .where(eq(accountingPeriods.organizationId, organizationId));
}

export async function listChartOfAccounts(organizationId: string) {
  await requirePermission("accounting:manage", {
    kind: "organization",
    organizationId,
  });
  return getDb()
    .select({
      id: chartOfAccounts.id,
      code: chartOfAccounts.code,
      name: chartOfAccounts.name,
      category: chartOfAccounts.category,
    })
    .from(chartOfAccounts)
    .where(eq(chartOfAccounts.organizationId, organizationId));
}

export async function listProcurement(
  organizationId: string,
  branchId: string,
) {
  await requirePermission("procurement:manage", {
    kind: "branch",
    organizationId,
    branchId,
  });
  const database = getDb();
  const [supplierRows, orderRows, receiptRows] = await Promise.all([
    database
      .select({
        id: suppliers.id,
        name: suppliers.name,
        code: suppliers.code,
        status: suppliers.status,
      })
      .from(suppliers)
      .where(eq(suppliers.organizationId, organizationId)),
    database
      .select({
        id: purchaseOrders.id,
        number: purchaseOrders.number,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        supplierId: purchaseOrders.supplierId,
      })
      .from(purchaseOrders)
      .where(
        and(
          eq(purchaseOrders.organizationId, organizationId),
          eq(purchaseOrders.branchId, branchId),
        ),
      ),
    database
      .select({
        id: purchaseReceipts.id,
        purchaseOrderId: purchaseReceipts.purchaseOrderId,
        receivedAt: purchaseReceipts.receivedAt,
      })
      .from(purchaseReceipts),
  ]);
  return { suppliers: supplierRows, orders: orderRows, receipts: receiptRows };
}

export async function listPostedJournals(organizationId: string) {
  await requirePermission("accounting:manage", {
    kind: "organization",
    organizationId,
  });
  return getDb()
    .select({
      id: journalEntries.id,
      entryNumber: journalEntries.entryNumber,
      description: journalEntries.description,
      status: journalEntries.status,
    })
    .from(journalEntries)
    .where(eq(journalEntries.organizationId, organizationId));
}

export async function listStaff(organizationId: string) {
  await requirePermission("staff:manage", {
    kind: "organization",
    organizationId,
  });
  return getDb()
    .select({
      userId: staffProfiles.userId,
      employeeNumber: staffProfiles.employeeNumber,
      position: staffProfiles.position,
      department: staffProfiles.department,
      status: staffProfiles.status,
    })
    .from(staffProfiles)
    .where(eq(staffProfiles.organizationId, organizationId));
}

export async function listPayroll(organizationId: string) {
  await requirePermission("payroll:manage", {
    kind: "organization",
    organizationId,
  });
  return getDb()
    .select({
      id: payrollRecords.id,
      periodMonth: payrollRecords.periodMonth,
      grossAmount: payrollRecords.grossAmount,
      deductionAmount: payrollRecords.deductionAmount,
      netAmount: payrollRecords.netAmount,
      status: payrollRecords.status,
      userId: payrollRecords.userId,
    })
    .from(payrollRecords)
    .where(eq(payrollRecords.organizationId, organizationId));
}
