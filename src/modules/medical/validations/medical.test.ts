import { describe, expect, it } from "vitest";
import {
  boardingLogSchema,
  boardingSchema,
  groomingSchema,
  medicationSchema,
  vaccinationSchema,
} from "./care";
import {
  correctMedicalRecordSchema,
  createMedicalRecordSchema,
  finalizeMedicalRecordSchema,
  updateMedicalRecordSchema,
} from "./medical";

describe("medical and care validation", () => {
  it("accepts draft medical records and finalized/correction actions", () => {
    expect(
      createMedicalRecordSchema.safeParse({
        organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
        petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        visitType: "Physical examination",
        assessment: "Sehat",
      }).success,
    ).toBe(true);
    expect(
      updateMedicalRecordSchema.safeParse({
        recordId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        plan: "Kontrol 7 hari",
      }).success,
    ).toBe(true);
    expect(
      finalizeMedicalRecordSchema.safeParse({
        recordId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
      }).success,
    ).toBe(true);
    expect(
      correctMedicalRecordSchema.safeParse({
        recordId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        visitType: "Physical examination",
        correctionReason: "Perbaikan hasil pemeriksaan",
      }).success,
    ).toBe(true);
  });

  it("validates vaccination, medication, grooming, and boarding schedules", () => {
    const scope = {
      organizationId: "62ea13e0-6230-45c9-90d5-5f71d16ab344",
      branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
      petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
    };
    expect(
      vaccinationSchema.safeParse({
        ...scope,
        vaccineName: "Rabies",
        scheduledAt: "2026-12-07T09:00:00+07:00",
      }).success,
    ).toBe(true);
    expect(
      medicationSchema.safeParse({
        ...scope,
        name: "Amoxicillin",
        dosage: "1 tablet",
        frequency: "2 kali sehari",
        startAt: "2026-12-07T09:00:00+07:00",
      }).success,
    ).toBe(true);
    expect(
      groomingSchema.safeParse({
        ...scope,
        scheduledAt: "2026-12-07T09:00:00+07:00",
        healthNotes: "Kulit sensitif",
      }).success,
    ).toBe(true);
    expect(
      boardingSchema.safeParse({
        ...scope,
        roomCode: "K-01",
        checkInAt: "2026-12-07T09:00:00+07:00",
        checkOutAt: "2026-12-08T09:00:00+07:00",
        healthNotes: "Kontak darurat tersedia",
      }).success,
    ).toBe(true);
    expect(
      boardingLogSchema.safeParse({
        reservationId: "8e6a4384-8b5a-483e-a26d-d70942f4c38d",
        activity: "Pakan dan minum",
        loggedAt: "2026-12-07T09:00:00+07:00",
      }).success,
    ).toBe(true);
  });
});
