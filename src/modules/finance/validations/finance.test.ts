import { describe, expect, it } from "vitest";
import {
  createJournalSchema,
  openPeriodSchema,
  reversalSchema,
} from "./finance";
import {
  payrollRecordSchema,
  purchaseOrderSchema,
  staffProfileSchema,
  supplierSchema,
} from "./operations";

describe("finance validation", () => {
  it("accepts exact numeric journal and payroll values", () => {
    expect(
      createJournalSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        periodId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        entryNumber: "JE-2026-001",
        description: "Penerimaan kas",
        lines: [
          {
            accountId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
            debit: "100000.50",
            credit: "0",
          },
          {
            accountId: "e20e4a52-08c6-4798-a9fb-0bb6b419e42c",
            debit: "0",
            credit: "100000.50",
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      payrollRecordSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        periodMonth: "2026-12",
        userId: "staff-1",
        grossAmount: "5000000",
        deductionAmount: "500000.25",
      }).success,
    ).toBe(true);
  });

  it("rejects more than two decimal places and invalid periods", () => {
    expect(
      openPeriodSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        periodMonth: "2026-1",
      }).success,
    ).toBe(false);
    expect(
      createJournalSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        periodId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        entryNumber: "JE-1",
        description: "Jurnal",
        lines: [
          {
            accountId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
            debit: "12.345",
            credit: "0",
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("validates reversal, supplier, PO, and staff operations", () => {
    expect(
      reversalSchema.safeParse({
        journalEntryId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        reason: "Pembayaran ganda",
        entryNumber: "JE-R-001",
      }).success,
    ).toBe(true);
    expect(
      supplierSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        name: "Supplier Hewan",
        code: "SUP-001",
        email: "supplier@example.test",
      }).success,
    ).toBe(true);
    expect(
      purchaseOrderSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        supplierId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
        number: "PO-001",
        totalAmount: "125000",
      }).success,
    ).toBe(true);
    expect(
      staffProfileSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        userId: "staff-1",
        employeeNumber: "EMP-001",
        status: "active",
      }).success,
    ).toBe(true);
  });
});
