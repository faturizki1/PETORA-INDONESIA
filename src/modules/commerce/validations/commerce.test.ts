import { describe, expect, it } from "vitest";
import {
  cashPaymentSchema,
  checkoutSchema,
  paymentReversalSchema,
  posOpenSchema,
  shippingUpdateSchema,
} from "./commerce";

describe("commerce validation", () => {
  it("accepts exact decimal money and checkout idempotency", () => {
    expect(
      checkoutSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        cartId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
        shippingMethodId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
        idempotencyKey: "checkout_20261206_001",
      }).success,
    ).toBe(true);
    expect(
      checkoutSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        cartId: "e10e4a52-08c6-4798-a9fb-0bb6b419e42c",
        shippingMethodId: "not-a-uuid",
        idempotencyKey: "checkout_20261206_001",
      }).success,
    ).toBe(false);
  });

  it("requires reversal reason and supports cash POS opening", () => {
    expect(
      cashPaymentSchema.safeParse({
        orderId: "e20e4a52-08c6-4798-a9fb-0bb6b419e42c",
        amount: "65000.00",
      }).success,
    ).toBe(true);
    expect(
      paymentReversalSchema.safeParse({
        paymentId: "e20e4a52-08c6-4798-a9fb-0bb6b419e42c",
        reason: "",
      }).success,
    ).toBe(false);
    expect(
      posOpenSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        openingCash: "500000",
      }).success,
    ).toBe(true);
  });

  it("accepts only documented manual shipping statuses", () => {
    expect(
      shippingUpdateSchema.safeParse({
        orderId: "e20e4a52-08c6-4798-a9fb-0bb6b419e42c",
        status: "in_transit",
        trackingNumber: "TRACK-001",
      }).success,
    ).toBe(true);
  });
});
