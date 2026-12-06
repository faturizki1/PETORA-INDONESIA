import { z } from "zod";
import { uppercaseCodeSchema } from "@/lib/validations/slug";

export const supplierSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  code: uppercaseCodeSchema,
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(1000).optional(),
});

export const purchaseRequestSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  description: z.string().trim().min(3).max(2000),
});

export const purchaseOrderSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  supplierId: z.string().uuid(),
  number: z.string().trim().min(2).max(80),
  totalAmount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
});

export const purchaseReceiptSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  receivedAt: z.string().datetime({ offset: true }),
  notes: z.string().trim().max(2000).optional(),
});

export const staffProfileSchema = z.object({
  organizationId: z.string().uuid(),
  userId: z.string().min(1).max(255),
  employeeNumber: z.string().trim().min(1).max(50),
  position: z.string().trim().max(120).optional(),
  department: z.string().trim().max(120).optional(),
  status: z.enum(["active", "inactive", "terminated"]),
});

export const payrollRecordSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid().optional(),
  periodMonth: z
    .string()
    .regex(/^\d{4}-\d{2}$/),
  userId: z.string().min(1).max(255),
  grossAmount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
  deductionAmount: z
    .string()
    .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/)
    .default("0"),
});
