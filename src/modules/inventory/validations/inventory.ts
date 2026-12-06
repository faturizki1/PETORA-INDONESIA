import { z } from "zod";

export const stockAdjustmentSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  productVariantId: z.string().uuid(),
  quantityAfter: z.coerce.number().int().min(0).max(100000000),
  reason: z.string().trim().min(3).max(500),
});

export const stockTransferSchema = z.object({
  organizationId: z.string().uuid(),
  sourceWarehouseId: z.string().uuid(),
  destinationWarehouseId: z.string().uuid(),
  items: z.array(
    z.object({
      productVariantId: z.string().uuid(),
      quantity: z.number().int().min(1).max(100000000),
    }),
  ).min(1).max(100),
});
