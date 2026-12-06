import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

const optionalWeight = z
  .string()
  .trim()
  .regex(/^(?:[1-9]\d{0,3})(?:\.\d{1,2})?$/)
  .or(z.literal(""))
  .transform((value) => value || null);

const birthDate = z
  .string()
  .date()
  .or(z.literal(""))
  .refine(
    (value) => !value || value <= new Date().toISOString().slice(0, 10),
    "Tanggal lahir tidak boleh di masa depan.",
  )
  .transform((value) => value || null);

export const petProfileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  species: z.string().trim().min(1).max(80),
  breed: optionalText(120),
  sex: z.enum(["female", "male", "unknown"]),
  birthDate,
  color: optionalText(80),
  weightKg: optionalWeight,
  sterilized: z.enum(["yes", "no", ""]).transform((value) => {
    if (value === "yes") return true;
    if (value === "no") return false;
    return null;
  }),
  microchipNumber: optionalText(100),
  allergies: optionalText(2000),
  specialConditions: optionalText(2000),
  diet: optionalText(2000),
  temperament: optionalText(1000),
  behavior: optionalText(1000),
  ownerNotes: optionalText(2000),
});

export const petIdSchema = z.string().uuid();
export const branchIdSchema = z.string().uuid();
export const documentIdSchema = z.string().uuid();

export const petShareSchema = z.object({
  petId: petIdSchema,
  branchId: branchIdSchema,
});

export const petDocumentUploadSchema = z.object({
  petId: petIdSchema,
  kind: z.enum(["photo", "supporting_document"]),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(180),
  contentType: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ]),
  sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});
