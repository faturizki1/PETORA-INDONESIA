"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import {
  closePeriodAction,
  createPurchaseReceiptAction,
  createAccountAction,
  createPurchaseOrderAction,
  createPurchaseRequestAction,
  createSupplierAction,
  openPeriodAction,
  postJournalAction,
  recordPayrollAction,
  reverseJournalAction,
  upsertStaffProfileAction,
} from "../actions";

function ScopeFields({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId?: string;
}) {
  return (
    <>
      <input name="organizationId" type="hidden" value={organizationId} />
      {branchId ? <input name="branchId" type="hidden" value={branchId} /> : null}
    </>
  );
}

function UserIdInput() {
  return (
    <input
      className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
      name="userId"
      placeholder="User ID"
      required
    />
  );
}

export function OpenPeriodForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId?: string;
}) {
  const [state, action, pending] = useActionState(openPeriodAction, initialActionState);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <ScopeFields organizationId={organizationId} branchId={branchId} />
      <label className="block space-y-2 text-sm font-medium">Periode YYYY-MM
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="periodMonth" pattern="\d{4}-\d{2}" required />
      </label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Buka periode</FormSubmitButton>
    </form>
  );
}

export function CreateAccountForm({ organizationId }: { organizationId: string }) {
  const [state, action, pending] = useActionState(createAccountAction, initialActionState);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <label className="block space-y-2 text-sm font-medium">Kode akun
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="code" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">Nama akun
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="name" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">Kategori
        <select className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="category" required>
          {["asset", "liability", "equity", "revenue", "expense"].map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Tambah akun</FormSubmitButton>
    </form>
  );
}

export function ClosePeriodForm({ periodId }: { periodId: string }) {
  const [state, action, pending] = useActionState(closePeriodAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input name="periodId" type="hidden" value={periodId} />
      <FormSubmitButton pending={pending}>Tutup periode</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function CreateSupplierForm({ organizationId }: { organizationId: string }) {
  const [state, action, pending] = useActionState(createSupplierAction, initialActionState);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="name" placeholder="Nama supplier" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="code" placeholder="Kode supplier" pattern="[A-Z0-9]+(?:-[A-Z0-9]+)*" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="email" placeholder="Email" type="email" />
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Tambah supplier</FormSubmitButton>
    </form>
  );
}

export function PurchaseRequestForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  const [state, action, pending] = useActionState(
    createPurchaseRequestAction,
    initialActionState,
  );
  return (
    <form
      action={action}
      className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5"
    >
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="branchId" type="hidden" value={branchId} />
      <textarea
        className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2"
        name="description"
        placeholder="Deskripsi kebutuhan pembelian"
        required
      />
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Buat permintaan</FormSubmitButton>
    </form>
  );
}

export function PurchaseOrderForm({
  organizationId,
  branchId,
  suppliers,
}: {
  organizationId: string;
  branchId: string;
  suppliers: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createPurchaseOrderAction, initialActionState);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="branchId" type="hidden" value={branchId} />
      <label className="block space-y-2 text-sm font-medium">Supplier
        <select className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="supplierId" required>
          {suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
          ))}
        </select>
      </label>
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="number" placeholder="Nomor PO" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="totalAmount" placeholder="Total IDR" required />
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Buat purchase order</FormSubmitButton>
    </form>
  );
}

export function PurchaseReceiptForm({
  purchaseOrderId,
}: {
  purchaseOrderId: string;
}) {
  const [state, action, pending] = useActionState(
    createPurchaseReceiptAction,
    initialActionState,
  );
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="purchaseOrderId" type="hidden" value={purchaseOrderId} />
      <label className="space-y-2 text-sm font-medium">
        Waktu diterima
        <input
          className="h-10 rounded-xl border border-[#d6e2d9] px-3"
          name="receivedAt"
          required
          type="datetime-local"
        />
      </label>
      <FormSubmitButton pending={pending}>Catat penerimaan</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function StaffProfileForm({ organizationId }: { organizationId: string }) {
  const [state, action, pending] = useActionState(upsertStaffProfileAction, initialActionState);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <UserIdInput />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="employeeNumber" placeholder="Nomor karyawan" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="position" placeholder="Posisi" />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="department" placeholder="Departemen" />
      <select className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="status" defaultValue="active">
        <option value="active">Aktif</option>
        <option value="inactive">Tidak aktif</option>
        <option value="terminated">Berakhir</option>
      </select>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Simpan profil staf</FormSubmitButton>
    </form>
  );
}

export function PayrollForm({ organizationId }: { organizationId: string }) {
  const [state, action, pending] = useActionState(recordPayrollAction, initialActionState);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <UserIdInput />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="periodMonth" placeholder="YYYY-MM" pattern="\d{4}-\d{2}" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="grossAmount" placeholder="Gross amount" required />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="deductionAmount" placeholder="Deduction amount" defaultValue="0" />
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Catat payroll</FormSubmitButton>
    </form>
  );
}

export function JournalForm({
  organizationId,
  periodId,
  accounts,
}: {
  organizationId: string;
  periodId: string;
  accounts: { id: string; code: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(postJournalAction, initialActionState);
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="periodId" type="hidden" value={periodId} />
      <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="entryNumber" placeholder="Nomor jurnal" required />
      <textarea className="min-h-20 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="description" placeholder="Deskripsi" required />
      {[0, 1].map((index) => (
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]" key={index}>
          <select className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="accountId" required>
            <option value="">Pilih akun</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>{account.code} — {account.name}</option>
            ))}
          </select>
          <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="debit" defaultValue="0" placeholder="Debit" required />
          <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="credit" defaultValue="0" placeholder="Kredit" required />
          <input className="sm:col-span-3 h-10 rounded-xl border border-[#d6e2d9] px-3" name="memo" placeholder="Memo" />
        </div>
      ))}
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Posting jurnal</FormSubmitButton>
    </form>
  );
}

export function ReverseJournalForm({ journalEntryId }: { journalEntryId: string }) {
  const [state, action, pending] = useActionState(reverseJournalAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="journalEntryId" type="hidden" value={journalEntryId} />
      <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="entryNumber" placeholder="Nomor reversal" required />
      <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="reason" placeholder="Alasan reversal" required />
      <FormSubmitButton pending={pending}>Reversal jurnal</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}
