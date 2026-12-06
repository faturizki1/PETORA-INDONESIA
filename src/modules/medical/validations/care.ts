import { z } from "zod";

export const vaccinationSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  petId: z.string().uuid(),
  vaccineName: z.string().trim().min(2).max(120),
  scheduledAt: z.string().datetime({ offset: true }),
  batchNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const medicationSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  petId: z.string().uuid(),
  medicalRecordId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  dosage: z.string().trim().min(1).max(200),
  route: z.string().trim().max(100).optional(),
  frequency: z.string().trim().min(1).max(200),
  startAt: z.string().datetime({ offset: true }),
  endAt: z.string().datetime({ offset: true }).optional(),
  instructions: z.string().trim().max(2000).optional(),
});

export const groomingSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  petId: z.string().uuid(),
  scheduledAt: z.string().datetime({ offset: true }),
  coatCondition: z.string().trim().max(2000).optional(),
  skinCondition: z.string().trim().max(2000).optional(),
  behaviorNotes: z.string().trim().max(2000).optional(),
  healthNotes: z.string().trim().max(2000).optional(),
  checklist: z.string().trim().max(4000).optional(),
});

export const boardingSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  petId: z.string().uuid(),
  roomCode: z.string().trim().min(1).max(50),
  checkInAt: z.string().datetime({ offset: true }),
  checkOutAt: z.string().datetime({ offset: true }),
  emergencyContact: z.string().trim().max(300).optional(),
  healthNotes: z.string().trim().max(2000).optional(),
});

export const boardingLogSchema = z.object({
  reservationId: z.string().uuid(),
  activity: z.string().trim().min(2).max(2000),
  feedingNotes: z.string().trim().max(2000).optional(),
  medicationNotes: z.string().trim().max(2000).optional(),
  behaviorNotes: z.string().trim().max(2000).optional(),
  loggedAt: z.string().datetime({ offset: true }),
});
