import { describe, expect, it } from "vitest";
import { updateCustomerProfileSchema } from "./customer";
import {
  petDocumentUploadSchema,
  petProfileSchema,
  petShareSchema,
} from "./pet";

const validPet = {
  name: "Milo",
  species: "Kucing",
  breed: "",
  sex: "male",
  birthDate: "2020-05-10",
  color: "",
  weightKg: "4.25",
  sterilized: "yes",
  microchipNumber: "",
  allergies: "Udang",
  specialConditions: "",
  diet: "",
  temperament: "Tenang",
  behavior: "",
  ownerNotes: "",
};

describe("customer and pet validation", () => {
  it("accepts self-reported pet health fields and keeps decimal weight exact", () => {
    const parsed = petProfileSchema.safeParse(validPet);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.weightKg).toBe("4.25");
      expect(parsed.data.sterilized).toBe(true);
      expect(parsed.data.allergies).toBe("Udang");
    }
  });

  it("rejects malformed or non-positive pet weights", () => {
    expect(
      petProfileSchema.safeParse({ ...validPet, weightKg: "4.259" }).success,
    ).toBe(false);
    expect(
      petProfileSchema.safeParse({ ...validPet, weightKg: "0" }).success,
    ).toBe(false);
  });

  it("accepts blank optional customer contact data and normalizes communication preferences", () => {
    const parsed = updateCustomerProfileSchema.safeParse({
      name: "Pelanggan Uji",
      phone: "",
      primaryAddress: "",
      additionalAddresses: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      email: "on",
      sms: "",
      whatsapp: "",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.phone).toBeNull();
      expect(parsed.data.email).toBe(true);
      expect(parsed.data.sms).toBe(false);
    }
  });

  it("requires valid identifiers for explicit branch sharing", () => {
    expect(
      petShareSchema.safeParse({
        petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        branchId: "e00e4a52-08c6-4798-a9fb-0bb6b419e42c",
      }).success,
    ).toBe(true);
    expect(
      petShareSchema.safeParse({
        petId: "pet-1",
        branchId: "branch-1",
      }).success,
    ).toBe(false);
  });

  it("allows only private document types and a 10 MB maximum", () => {
    expect(
      petDocumentUploadSchema.safeParse({
        petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        kind: "supporting_document",
        fileName: "surat-rujukan.pdf",
        contentType: "application/pdf",
        sizeBytes: 1024,
      }).success,
    ).toBe(true);
    expect(
      petDocumentUploadSchema.safeParse({
        petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        kind: "photo",
        fileName: "foto.exe",
        contentType: "application/octet-stream",
        sizeBytes: 1024,
      }).success,
    ).toBe(false);
    expect(
      petDocumentUploadSchema.safeParse({
        petId: "7e6a4384-8b5a-483e-a26d-d70942f4c38d",
        kind: "photo",
        fileName: "foto.jpg",
        contentType: "image/jpeg",
        sizeBytes: 10 * 1024 * 1024 + 1,
      }).success,
    ).toBe(false);
  });
});
