import { z } from "zod";

export const createAppointmentSchema = z.object({
  organizationId: z.string().uuid(),
  branchId: z.string().uuid(),
  petId: z.string().uuid(),
  serviceIds: z.array(z.string().uuid()).min(1).max(20),
  startAt: z.string().datetime({ offset: true }),
  notes: z.string().trim().max(2000).optional(),
});

export const rescheduleAppointmentSchema = z.object({
  appointmentId: z.string().uuid(),
  startAt: z.string().datetime({ offset: true }),
});

export const appointmentStatusSchema = z.object({
  appointmentId: z.string().uuid(),
  status: z.enum([
    "pending",
    "confirmed",
    "checked_in",
    "in_progress",
    "completed",
    "cancelled",
    "no_show",
  ]),
  reason: z.string().trim().max(500).optional(),
});
