import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

const phone = z
  .string()
  .trim()
  .max(20)
  .regex(/^[+0-9()\-\s]*$/)
  .transform((value) => value || null);

export const updateCustomerProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone,
  primaryAddress: optionalText(500),
  additionalAddresses: optionalText(2000),
  emergencyContactName: optionalText(120),
  emergencyContactPhone: phone,
  email: z.enum(["on", ""]).transform((value) => value === "on"),
  sms: z.enum(["on", ""]).transform((value) => value === "on"),
  whatsapp: z.enum(["on", ""]).transform((value) => value === "on"),
});
