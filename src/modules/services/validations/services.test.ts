import { describe, expect, it } from "vitest";
import {
  appointmentStatusSchema,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
} from "./appointments";
import { createServiceSchema } from "./services";

describe("pet-care service validation", () => {
  it("accepts exact numeric prices and valid service durations", () => {
    const parsed = createServiceSchema.safeParse({
      organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
      branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
      name: "Pembersihan Bulu",
      slug: "pembersihan-bulu",
      price: "125000.50",
      durationMinutes: "45",
      capacity: "2",
      supportedSpecies: ["Anjing", "Kucing"],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects floating-point prices and invalid durations", () => {
    expect(
      createServiceSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        name: "Layanan",
        slug: "layanan",
        price: "12.345",
        durationMinutes: 30,
        capacity: 1,
      }).success,
    ).toBe(false);
  });

  it("validates appointment booking and status inputs", () => {
    expect(
      createAppointmentSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        serviceIds: ["a00e4a52-08c6-4798-a9fb-0bb6b419e42c"],
        startAt: "2026-12-07T09:00:00+07:00",
      }).success,
    ).toBe(true);
    expect(
      rescheduleAppointmentSchema.safeParse({
        appointmentId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        startAt: "2026-12-07T09:00:00+07:00",
      }).success,
    ).toBe(true);
    expect(
      appointmentStatusSchema.safeParse({
        appointmentId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        status: "deleted",
      }).success,
    ).toBe(false);
  });
});
