import { z } from "zod";

const slug = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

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
  slug,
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
