"use server";

import type { ActionState } from "@/modules/auth/domain/action-state";
import { runServerAction } from "@/lib/utils/server-action";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { FinanceDomainError } from "./domain/errors";
import {
  closeAccountingPeriod,
  createAccount,
  openAccountingPeriod,
  postJournal,
  reversePostedJournal,
} from "./services/accounting";
import {
  createPurchaseOrder,
  createPurchaseReceipt,
  createPurchaseRequest,
  createSupplier,
  recordPayroll,
  upsertStaffProfile,
} from "./services/operations";

const runAction = (successMessage: string, operation: () => Promise<unknown>) =>
  runServerAction(successMessage, operation, (error): error is Error =>
    error instanceof AccessDeniedError || error instanceof FinanceDomainError,
  );

function parseLines(formData: FormData) {
  const accountIds = formData.getAll("accountId");
  const debits = formData.getAll("debit");
  const credits = formData.getAll("credit");
  const memos = formData.getAll("memo");
  return accountIds.map((accountId, index) => ({
    accountId,
    debit: debits[index] || "0",
    credit: credits[index] || "0",
    memo: memos[index] || undefined,
  }));
}

export async function postJournalAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Jurnal berhasil diposting.", () =>
    postJournal({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId") || undefined,
      periodId: formData.get("periodId"),
      entryNumber: formData.get("entryNumber"),
      description: formData.get("description"),
      lines: parseLines(formData),
    }),
  );
}

export async function reverseJournalAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Jurnal berhasil dibalik.", () =>
    reversePostedJournal({
      journalEntryId: formData.get("journalEntryId"),
      reason: formData.get("reason"),
      entryNumber: formData.get("entryNumber"),
    }),
  );
}

export async function closePeriodAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Periode akuntansi ditutup.", () =>
    closeAccountingPeriod({ periodId: formData.get("periodId") }),
  );
}

export async function openPeriodAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Periode akuntansi dibuka.", () =>
    openAccountingPeriod({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId") || undefined,
      periodMonth: formData.get("periodMonth"),
    }),
  );
}

export async function createAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Akun berhasil dibuat.", () =>
    createAccount({
      organizationId: formData.get("organizationId"),
      code: formData.get("code"),
      name: formData.get("name"),
      category: formData.get("category"),
    }),
  );
}

export async function createSupplierAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Supplier berhasil dibuat.", () =>
    createSupplier({
      organizationId: formData.get("organizationId"),
      name: formData.get("name"),
      code: formData.get("code"),
      email: formData.get("email") || undefined,
      phone: formData.get("phone") || undefined,
      address: formData.get("address") || undefined,
    }),
  );
}

export async function createPurchaseRequestAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Permintaan pembelian dibuat.", () =>
    createPurchaseRequest({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      description: formData.get("description"),
    }),
  );
}

export async function createPurchaseOrderAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Purchase order dibuat.", () =>
    createPurchaseOrder({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      supplierId: formData.get("supplierId"),
      number: formData.get("number"),
      totalAmount: formData.get("totalAmount"),
    }),
  );
}

export async function createPurchaseReceiptAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Penerimaan barang dicatat.", () =>
    createPurchaseReceipt({
      purchaseOrderId: formData.get("purchaseOrderId"),
      receivedAt: formData
        .get("receivedAt")
        ?.toString()
        .includes("T")
        ? new Date(String(formData.get("receivedAt"))).toISOString()
        : new Date().toISOString(),
      notes: formData.get("notes") || undefined,
    }),
  );
}

export async function upsertStaffProfileAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Profil staf diperbarui.", () =>
    upsertStaffProfile({
      organizationId: formData.get("organizationId"),
      userId: formData.get("userId"),
      employeeNumber: formData.get("employeeNumber"),
      position: formData.get("position") || undefined,
      department: formData.get("department") || undefined,
      status: formData.get("status"),
    }),
  );
}

export async function recordPayrollAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Catatan payroll disimpan.", () =>
    recordPayroll({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId") || undefined,
      periodMonth: formData.get("periodMonth"),
      userId: formData.get("userId"),
      grossAmount: formData.get("grossAmount"),
      deductionAmount: formData.get("deductionAmount") || "0",
    }),
  );
}
