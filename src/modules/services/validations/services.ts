import { z } from "zod";
import { slugSchema } from "@/lib/validations/slug";

const money = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/)
  .transform((value) => value);

export const createServiceSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  categoryId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().max(2000).optional(),
  price: money,
  durationMinutes: z.coerce.number().int().min(5).max(1440),
  capacity: z.coerce.number().int().min(1).max(100),
  supportedSpecies: z
    .array(z.string().trim().min(1).max(80))
    .max(20)
    .default([]),
  requirements: z.string().trim().max(2000).optional(),
});
