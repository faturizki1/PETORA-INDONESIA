import { z } from "zod";

const limitedText = (max: number) =>
  z.string().trim().max(max).optional();

function clinicalTextFields() {
  return {
    subjective: limitedText(4000),
    objective: limitedText(4000),
    assessment: limitedText(4000),
    plan: limitedText(4000),
  };
}

export const createMedicalRecordSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  petId: z.string().uuid(),
  appointmentId: z.string().uuid().optional(),
  visitType: z.string().trim().min(2).max(120),
  ...clinicalTextFields(),
});

export const updateMedicalRecordSchema = z.object({
  recordId: z.string().uuid(),
  ...clinicalTextFields(),
});

export const finalizeMedicalRecordSchema = z.object({
  recordId: z.string().uuid(),
});

export const correctMedicalRecordSchema = z.object({
  recordId: z.string().uuid(),
  visitType: z.string().trim().min(2).max(120),
  ...clinicalTextFields(),
  correctionReason: z.string().trim().min(3).max(1000),
});
