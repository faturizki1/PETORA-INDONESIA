"use client";

import { useActionState } from "react";
import { FormFeedback, FormSubmitButton } from "@/components/form-feedback";
import { initialActionState } from "@/modules/auth/domain/action-state";
import { BranchScopeFields } from "@/components/branch-scope-fields";
import {
  addCartItemAction,
  checkoutAction,
  openPosSessionAction,
  posSaleAction,
  postCashPaymentAction,
  reversePaymentAction,
  shippingStatusAction,
} from "../actions";

export function CheckoutForm({
  organizationId,
  branchId,
  cartId,
  totalAmount,
}: {
  organizationId: string;
  branchId: string;
  cartId: string;
  totalAmount: string;
}) {
  const [state, action, pending] = useActionState(checkoutAction, initialActionState);
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <input name="cartId" type="hidden" value={cartId} />
      <input name="idempotencyKey" type="hidden" value={`checkout-${crypto.randomUUID()}`} />
      <label className="block space-y-2 text-sm font-medium">
        Alamat pengiriman
        <textarea className="min-h-24 w-full rounded-xl border border-[#d6e2d9] px-3 py-2" name="shippingAddress" maxLength={1000} />
      </label>
      <input name="shippingAmount" type="hidden" value="0" />
      <p className="text-sm text-[#668076]">Subtotal keranjang: Rp{totalAmount}</p>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Buat pesanan</FormSubmitButton>
    </form>
  );
}

export function AddCartItemForm({
  organizationId,
  branchId,
  productVariantId,
  quantity,
}: {
  organizationId: string;
  branchId: string;
  productVariantId: string;
  quantity: number;
}) {
  const [state, action, pending] = useActionState(
    addCartItemAction,
    initialActionState,
  );
  return (
    <form
      action={action}
      className="flex flex-wrap items-end gap-3"
    >
      <BranchScopeFields organizationId={organizationId} branchId={branchId} />
      <input
        name="productVariantId"
        type="hidden"
        value={productVariantId}
      />
      <label className="space-y-2 text-sm font-medium">
        Jumlah
        <input
          className="h-10 rounded-xl border border-[#d6e2d9] px-3"
          defaultValue={quantity}
          min={1}
          name="quantity"
          required
          type="number"
        />
      </label>
      <FormSubmitButton pending={pending}>Perbarui keranjang</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function CashPaymentForm({ orderId, amount }: { orderId: string; amount: string }) {
  const [state, action, pending] = useActionState(postCashPaymentAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="orderId" type="hidden" value={orderId} />
      <input name="amount" type="hidden" value={amount} />
      <FormSubmitButton pending={pending}>{`Post pembayaran tunai Rp${amount}`}</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function PaymentReverseForm({ paymentId }: { paymentId: string }) {
  const [state, action, pending] = useActionState(reversePaymentAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input name="paymentId" type="hidden" value={paymentId} />
      <label className="space-y-2 text-sm font-medium">Alasan
        <input className="h-10 rounded-xl border border-[#d6e2d9] px-3" name="reason" minLength={3} maxLength={500} required />
      </label>
      <FormSubmitButton pending={pending}>Reverse pembayaran</FormSubmitButton>
      <FormFeedback status={state.status} message={state.message} />
    </form>
  );
}

export function ShippingStatusForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(shippingStatusAction, initialActionState);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-3">
      <input name="orderId" type="hidden" value={orderId} />
      <label className="space-y-2 text-sm font-medium">Status
        <select className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="status" required>
          {["pending", "packed", "handover", "in_transit", "delivered", "cancelled"].map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </label>
      <label className="space-y-2 text-sm font-medium">Tracking
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="trackingNumber" maxLength={100} />
      </label>
      <label className="space-y-2 text-sm font-medium">Kurir
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="courierName" maxLength={100} />
      </label>
      <div className="sm:col-span-3">
        <FormFeedback status={state.status} message={state.message} />
        <FormSubmitButton pending={pending}>Perbarui pengiriman</FormSubmitButton>
      </div>
    </form>
  );
}

export function OpenPosSessionForm({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  const [state, action, pending] = useActionState(
    openPosSessionAction,
    initialActionState,
  );
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="branchId" type="hidden" value={branchId} />
      <label className="block space-y-2 text-sm font-medium">
        Modal tunai pembuka
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="openingCash" pattern="(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,2})?" required />
      </label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Buka sesi POS</FormSubmitButton>
    </form>
  );
}

export function PosSaleForm({ sessionId }: { sessionId: string }) {
  const [state, action, pending] = useActionState(
    posSaleAction,
    initialActionState,
  );
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <input name="sessionId" type="hidden" value={sessionId} />
      <label className="block space-y-2 text-sm font-medium">
        Order ID
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="orderId" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Total
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="amount" required />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Tunai diterima
        <input className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3" name="receivedCash" required />
      </label>
      <FormFeedback status={state.status} message={state.message} />
      <FormSubmitButton pending={pending}>Catat penjualan POS</FormSubmitButton>
    </form>
  );
}
