import { z } from "zod";
import { slugSchema } from "@/lib/validations/slug";

const money = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/);

export const createProductSchema = z.object({
  organizationId: z.string().uuid(),
  categoryId: z.string().uuid().optional(),
  brandId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  sku: z.string().trim().min(1).max(80),
  barcode: z.string().trim().max(80).optional(),
  description: z.string().trim().max(4000).optional(),
  purchasePrice: money,
  sellingPrice: money,
  promotionalPrice: money.optional(),
  taxRate: money,
  weightGram: z.coerce.number().int().min(0).max(1000000).optional(),
  dimensions: z.string().trim().max(120).optional(),
  featured: z.enum(["on", ""]).transform((value) => value === "on"),
  status: z.enum(["draft", "active", "inactive", "discontinued"]),
});

export const createWarehouseSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/),
  capacityUnits: z.coerce.number().int().min(1).max(100000000).optional(),
});
