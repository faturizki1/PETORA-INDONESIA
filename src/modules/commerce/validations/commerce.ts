import { z } from "zod";

export const checkoutSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  cartId: z.string().uuid(),
  shippingAddress: z.string().trim().max(1000).optional(),
  shippingAmount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/)
    .default("0"),
  idempotencyKey: z
    .string()
    .trim()
    .min(8)
    .max(128)
    .regex(/^[A-Za-z0-9_-]+$/),
});

export const cashPaymentSchema = z.object({
  orderId: z.string().uuid(),
  amount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
  receivedByUserId: z.string().min(1).max(255).optional(),
});

export const paymentReversalSchema = z.object({
  paymentId: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
});

export const shippingUpdateSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum([
    "not_required",
    "pending",
    "packed",
    "handover",
    "in_transit",
    "delivered",
    "cancelled",
  ]),
  trackingNumber: z.string().trim().max(100).optional(),
  courierName: z.string().trim().max(100).optional(),
});

export const posOpenSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  openingCash: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
});

export const posSaleSchema = z.object({
  sessionId: z.string().uuid(),
  orderId: z.string().uuid(),
  amount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
  receivedCash: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
});
