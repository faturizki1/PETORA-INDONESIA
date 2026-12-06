import { and, eq } from "drizzle-orm";
import Decimal from "decimal.js";
import { getDb } from "@/db";
import {
  accountingPeriods,
  chartOfAccounts,
  journalEntries,
  journalLines,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { FinanceDomainError } from "../domain/errors";
import {
  closePeriodSchema,
  createJournalSchema,
  createAccountSchema,
  openPeriodSchema,
  reversalSchema,
} from "../validations/finance";

function sumAmount(lines: { debit: string; credit: string }[]) {
  return lines.reduce(
    (total, line) => ({
      debit: total.debit.plus(new Decimal(line.debit)),
      credit: total.credit.plus(new Decimal(line.credit)),
    }),
    { debit: new Decimal(0), credit: new Decimal(0) },
  );
}

function accountingScope(
  organizationId: string,
  branchId: string | null | undefined,
) {
  return branchId
    ? {
        kind: "branch" as const,
        organizationId,
        branchId,
      }
    : { kind: "organization" as const, organizationId };
}

async function getAccountingPeriod(periodId: string) {
  const [period] = await getDb()
    .select({
      id: accountingPeriods.id,
      organizationId: accountingPeriods.organizationId,
      branchId: accountingPeriods.branchId,
      status: accountingPeriods.status,
    })
    .from(accountingPeriods)
    .where(eq(accountingPeriods.id, periodId))
    .limit(1);
  if (!period) {
    throw new FinanceDomainError("Periode akuntansi tidak ditemukan.", 404);
  }
  return period;
}

export async function openAccountingPeriod(input: unknown): Promise<string> {
  const parsed = openPeriodSchema.parse(input);
  const actor = await requirePermission(
    "accounting:manage",
    accountingScope(parsed.organizationId, parsed.branchId),
  );
  const database = getDb();
  return database.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: accountingPeriods.id })
      .from(accountingPeriods)
      .where(
        and(
          eq(accountingPeriods.organizationId, parsed.organizationId),
          eq(accountingPeriods.periodMonth, parsed.periodMonth),
        ),
      )
      .limit(1);
    if (existing) return existing.id;
    const [period] = await tx
      .insert(accountingPeriods)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId ?? null,
        periodMonth: parsed.periodMonth,
      })
      .returning({ id: accountingPeriods.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId ?? null,
      action: "accounting_period.opened",
      entityType: "accounting_period",
      entityId: period.id,
      metadata: { periodMonth: parsed.periodMonth },
    });
    return period.id;
  });
}

export async function createAccount(input: unknown): Promise<string> {
  const parsed = createAccountSchema.parse(input);
  const actor = await requirePermission("accounting:manage", {
    kind: "organization",
    organizationId: parsed.organizationId,
  });
  const database = getDb();
  return database.transaction(async (tx) => {
    const [account] = await tx
      .insert(chartOfAccounts)
      .values({
        organizationId: parsed.organizationId,
        code: parsed.code,
        name: parsed.name,
        category: parsed.category,
      })
      .returning({ id: chartOfAccounts.id });
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      action: "account.created",
      entityType: "chart_of_accounts",
      entityId: account.id,
      metadata: { code: parsed.code, category: parsed.category },
    });
    return account.id;
  });
}

export async function postJournal(input: unknown): Promise<string> {
  const parsed = createJournalSchema.parse(input);
  const actor = await requirePermission(
    "accounting:manage",
    accountingScope(parsed.organizationId, parsed.branchId),
  );
  const database = getDb();
  const period = await getAccountingPeriod(parsed.periodId);
  if (period.organizationId !== parsed.organizationId) {
    throw new FinanceDomainError("Periode akuntansi tidak ditemukan.", 404);
  }
  if (period.status !== "open") {
    throw new FinanceDomainError("Periode akuntansi sudah ditutup.");
  }

  const totals = sumAmount(parsed.lines);
  if (!totals.debit.equals(totals.credit)) {
    throw new FinanceDomainError(
      "Jurnal tidak seimbang: total debit dan kredit harus sama.",
    );
  }
  if (totals.debit.isZero()) {
    throw new FinanceDomainError("Jurnal tidak boleh bernilai nol.");
  }

  return database.transaction(async (tx) => {
    for (const line of parsed.lines) {
      const debit = new Decimal(line.debit);
      const credit = new Decimal(line.credit);
      if (!debit.isZero() && !credit.isZero()) {
        throw new FinanceDomainError(
          "Satu baris jurnal hanya boleh memiliki debit atau kredit.",
        );
      }
      const [account] = await tx
        .select({ id: chartOfAccounts.id })
        .from(chartOfAccounts)
        .where(
          and(
            eq(chartOfAccounts.id, line.accountId),
            eq(chartOfAccounts.organizationId, parsed.organizationId),
          ),
        )
        .limit(1);
      if (!account) {
        throw new FinanceDomainError(
          "Akun tidak tersedia dalam organisasi.",
          404,
        );
      }
    }

    const [entry] = await tx
      .insert(journalEntries)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId ?? null,
        periodId: parsed.periodId,
        entryNumber: parsed.entryNumber,
        description: parsed.description,
        status: "posted",
        postedAt: new Date(),
        postedBy: actor.userId,
        createdBy: actor.userId,
      })
      .returning({ id: journalEntries.id });

    await tx.insert(journalLines).values(
      parsed.lines.map((line) => ({
        journalEntryId: entry.id,
        accountId: line.accountId,
        debit: new Decimal(line.debit).toFixed(2),
        credit: new Decimal(line.credit).toFixed(2),
        memo: line.memo ?? null,
      })),
    );

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId ?? null,
      action: "journal.posted",
      entityType: "journal_entry",
      entityId: entry.id,
      metadata: {
        entryNumber: parsed.entryNumber,
        debit: totals.debit.toFixed(2),
        credit: totals.credit.toFixed(2),
      },
    });
    return entry.id;
  });
}

export async function closeAccountingPeriod(input: unknown): Promise<void> {
  const parsed = closePeriodSchema.parse(input);
  const database = getDb();
  const period = await getAccountingPeriod(parsed.periodId);
  const actor = await requirePermission(
    "accounting:manage",
    accountingScope(period.organizationId, period.branchId),
  );

  await database.transaction(async (tx) => {
    await tx
      .update(accountingPeriods)
      .set({
        status: "closed",
        closedAt: new Date(),
        closedBy: actor.userId,
        updatedAt: new Date(),
      })
      .where(eq(accountingPeriods.id, period.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: period.organizationId,
      branchId: period.branchId,
      action: "accounting_period.closed",
      entityType: "accounting_period",
      entityId: period.id,
    });
  });
}

export async function reversePostedJournal(input: unknown): Promise<string> {
  const parsed = reversalSchema.parse(input);
  const database = getDb();
  const [entry] = await database
    .select({
      id: journalEntries.id,
      organizationId: journalEntries.organizationId,
      branchId: journalEntries.branchId,
      periodId: journalEntries.periodId,
      status: journalEntries.status,
    })
    .from(journalEntries)
    .where(eq(journalEntries.id, parsed.journalEntryId))
    .limit(1);
  if (!entry) {
    throw new FinanceDomainError("Jurnal tidak ditemukan.", 404);
  }
  if (entry.status !== "posted") {
    throw new FinanceDomainError("Hanya jurnal posted yang dapat dibalik.");
  }
  const actor = await requirePermission(
    "accounting:manage",
    accountingScope(entry.organizationId, entry.branchId),
  );

  const lines = await database
    .select({
      accountId: journalLines.accountId,
      debit: journalLines.debit,
      credit: journalLines.credit,
      memo: journalLines.memo,
    })
    .from(journalLines)
    .where(eq(journalLines.journalEntryId, entry.id));
  if (!lines.length) {
    throw new FinanceDomainError("Jurnal tidak memiliki baris.");
  }

  return database.transaction(async (tx) => {
    const [reversal] = await tx
      .insert(journalEntries)
      .values({
        organizationId: entry.organizationId,
        branchId: entry.branchId,
        periodId: entry.periodId,
        entryNumber: parsed.entryNumber,
        description: `Reversal: ${parsed.reason}`,
        status: "posted",
        postedAt: new Date(),
        postedBy: actor.userId,
        reversedEntryId: entry.id,
        createdBy: actor.userId,
      })
      .returning({ id: journalEntries.id });
    await tx.insert(journalLines).values(
      lines.map((line) => ({
        journalEntryId: reversal.id,
        accountId: line.accountId,
        debit: new Decimal(line.credit).toFixed(2),
        credit: new Decimal(line.debit).toFixed(2),
        memo: `Reversal: ${parsed.reason}`,
      })),
    );
    await tx
      .update(journalEntries)
      .set({ status: "reversed", updatedAt: new Date() })
      .where(eq(journalEntries.id, entry.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: entry.organizationId,
      branchId: entry.branchId,
      action: "journal.reversed",
      entityType: "journal_entry",
      entityId: reversal.id,
      metadata: { reversedEntryId: entry.id, reason: parsed.reason },
    });
    return reversal.id;
  });
}
