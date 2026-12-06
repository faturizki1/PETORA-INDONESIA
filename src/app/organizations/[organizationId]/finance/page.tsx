import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import { loadAuthorizedData } from "@/lib/utils/load-authorized";
import {
  CreateAccountForm,
  ClosePeriodForm,
  JournalForm,
  OpenPeriodForm,
  PayrollForm,
  ReverseJournalForm,
  StaffProfileForm,
} from "@/modules/finance/components/finance-form";
import {
  listAccountingPeriods,
  listChartOfAccounts,
  listPayroll,
  listPostedJournals,
  listStaff,
} from "@/modules/finance/services/queries";

export default function FinancePage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat keuangan..." />}>
      <FinanceContent params={params} />
    </Suspense>
  );
}

async function FinanceContent({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  const loaded = await loadAuthorizedData(() =>
    Promise.all([
      listAccountingPeriods(organizationId),
      listChartOfAccounts(organizationId),
      listStaff(organizationId),
      listPayroll(organizationId),
      listPostedJournals(organizationId),
    ]),
  );
  if ("error" in loaded) return loaded.error;
  const [periods, accounts, staff, payroll, journals] = loaded.data;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="KEUANGAN" title="Akuntansi, staf, dan payroll" />
      <div className="grid gap-6 lg:grid-cols-2">
        <OpenPeriodForm organizationId={organizationId} />
        <CreateAccountForm organizationId={organizationId} />
        <StaffProfileForm organizationId={organizationId} />
        <PayrollForm organizationId={organizationId} />
      </div>
      {periods.find((period) => period.status === "open") ? (
        <section className="mt-8">
          <h2 className="mb-4 text-xl font-semibold">Posting jurnal</h2>
          <JournalForm
            organizationId={organizationId}
            periodId={periods.find((period) => period.status === "open")?.id ?? ""}
            accounts={accounts}
          />
        </section>
      ) : null}
      {journals.length ? (
        <section className="mt-8 space-y-3">
          <h2 className="text-xl font-semibold">Jurnal posted</h2>
          {journals.filter((journal) => journal.status === "posted").map((journal) => (
            <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={journal.id}>
              <p className="font-semibold">{journal.entryNumber}</p>
              <p className="mt-1 text-sm text-[#668076]">{journal.description}</p>
              <div className="mt-3">
                <ReverseJournalForm journalEntryId={journal.id} />
              </div>
            </article>
          ))}
        </section>
      ) : null}
      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
          <h2 className="font-semibold">Periode akuntansi</h2>
          {periods.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {periods.map((period) => (
                <li className="space-y-2" key={period.id}>
                  <p>{period.periodMonth} · {period.status}</p>
                  {period.status === "open" ? (
                    <ClosePeriodForm periodId={period.id} />
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[#668076]">Belum ada periode.</p>
          )}
        </article>
        <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
          <h2 className="font-semibold">Chart of Accounts</h2>
          <p className="mt-3 text-sm text-[#668076]">{accounts.length} akun tersedia.</p>
        </article>
        <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
          <h2 className="font-semibold">Staf</h2>
          <p className="mt-3 text-sm text-[#668076]">{staff.length} profil staf tercatat.</p>
        </article>
        <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
          <h2 className="font-semibold">Payroll</h2>
          <p className="mt-3 text-sm text-[#668076]">{payroll.length} catatan payroll.</p>
        </article>
      </section>
    </main>
  );
}
