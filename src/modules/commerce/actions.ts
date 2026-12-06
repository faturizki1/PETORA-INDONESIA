"use server";

import type { ActionState } from "@/modules/auth/domain/action-state";
import { runServerAction } from "@/lib/utils/server-action";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { CommerceDomainError } from "./domain/errors";
import { addCartItem } from "./services/cart";
import { checkoutCart } from "./services/checkout";
import {
  postCashPayment,
  reversePostedPayment,
} from "./services/payments";
import {
  createPosSale,
  openPosSession,
  updateShippingStatus,
} from "./services/operations";

const runAction = (successMessage: string, operation: () => Promise<unknown>) =>
  runServerAction(successMessage, operation, (error): error is Error =>
    error instanceof AccessDeniedError || error instanceof CommerceDomainError,
  );

export async function addCartItemAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Produk ditambahkan ke keranjang.", () =>
    addCartItem({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      productVariantId: formData.get("productVariantId"),
      quantity: formData.get("quantity"),
    }),
  );
}

export async function checkoutAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Pesanan berhasil dibuat.", () =>
    checkoutCart({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      cartId: formData.get("cartId"),
      shippingAddress: formData.get("shippingAddress") || undefined,
      shippingAmount: formData.get("shippingAmount") || "0",
      idempotencyKey: formData.get("idempotencyKey"),
    }),
  );
}

export async function postCashPaymentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Pembayaran tunai diposting.", () =>
    postCashPayment({
      orderId: formData.get("orderId"),
      amount: formData.get("amount"),
    }),
  );
}

export async function reversePaymentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Pembayaran berhasil dibalik.", () =>
    reversePostedPayment({
      paymentId: formData.get("paymentId"),
      reason: formData.get("reason"),
    }),
  );
}

export async function shippingStatusAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Status pengiriman diperbarui.", () =>
    updateShippingStatus({
      orderId: formData.get("orderId"),
      status: formData.get("status"),
      trackingNumber: formData.get("trackingNumber") || undefined,
      courierName: formData.get("courierName") || undefined,
    }),
  );
}

export async function openPosSessionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Sesi POS dibuka.", () =>
    openPosSession({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      openingCash: formData.get("openingCash"),
    }),
  );
}

export async function posSaleAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Transaksi POS berhasil dibuat.", () =>
    createPosSale({
      sessionId: formData.get("sessionId"),
      orderId: formData.get("orderId"),
      amount: formData.get("amount"),
      receivedCash: formData.get("receivedCash"),
    }),
  );
}
