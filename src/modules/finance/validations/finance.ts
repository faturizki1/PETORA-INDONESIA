import { z } from "zod";

export const createJournalSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid().optional(),
  periodId: z.string().uuid(),
  entryNumber: z.string().trim().min(2).max(80),
  description: z.string().trim().min(3).max(1000),
  lines: z
    .array(
      z.object({
        accountId: z.string().uuid(),
        debit: z
          .string()
          .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
        credit: z
          .string()
          .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
        memo: z.string().trim().max(500).optional(),
      }),
    )
    .min(2)
    .max(100),
});

export const closePeriodSchema = z.object({
  periodId: z.string().uuid(),
});

export const createAccountSchema = z.object({
  organizationId: z.string().uuid(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/),
  name: z.string().trim().min(2).max(120),
  category: z.enum(["asset", "liability", "equity", "revenue", "expense"]),
});

export const openPeriodSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid().optional(),
  periodMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export const reversalSchema = z.object({
  journalEntryId: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
  entryNumber: z.string().trim().min(2).max(80),
});
