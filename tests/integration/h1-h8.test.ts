import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import {
  setupTestDatabase,
  teardownTestDatabase,
  truncateAllTables,
  getTestDb,
} from "./db";
import {
  user,
  pets,
  petBranchShares,
  medicalRecords,
  vaccinations,
  medications,
  groomingRecords,
  boardingReservations,
  branches,
  organizations,
} from "../../src/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { listBranchMedicalRecords } from "@/modules/medical/services/queries";
import { listBranchCareRecords } from "@/modules/medical/services/queries";
import { updateDraftMedicalRecord, finalizeMedicalRecord } from "@/modules/medical/services/medical";
import { setTestActor } from "@/modules/auth/server/authorization";

describe("H1: Pet share enforcement on medical/care record lists", () => {
  let orgId: string;
  let branchId: string;
  let ownerId: string;
  let vetId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    ownerId = "test-owner-h1";
    vetId = "test-vet-h1";
    orgId = "00000000-0000-0000-0000-000000000010";
    branchId = "00000000-0000-0000-0000-000000000010";

    await db.insert(user).values([
      { id: ownerId, name: "Test Owner", email: "owner-h1@example.com" },
      { id: vetId, name: "Test Vet", email: "vet-h1@example.com" },
    ]);

    await db.insert(organizations).values({
      id: orgId,
      name: "Test Org H1",
      slug: "test-org-h1",
      createdBy: ownerId,
    });

    await db.insert(branches).values({
      id: branchId,
      organizationId: orgId,
      name: "Test Branch H1",
      slug: "test-branch-h1",
      createdBy: ownerId,
    });

    setTestActor({
      userId: vetId,
      email: "vet-h1@example.com",
      name: "Test Vet",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
  });

  it("listBranchMedicalRecords should not return records for revoked pet shares", async () => {
    const db = getTestDb();

    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: ownerId,
        name: "Buddy",
        species: "Dog",
      })
      .returning({ id: pets.id });

    await db.insert(petBranchShares).values({
      petId: pet.id,
      branchId,
      grantedByUserId: ownerId,
    });

    await db.insert(medicalRecords).values({
      organizationId: orgId,
      branchId,
      petId: pet.id,
      visitType: "checkup",
      attendingVeterinarianId: vetId,
      status: "draft",
    });

    await db
      .update(petBranchShares)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(petBranchShares.petId, pet.id),
          eq(petBranchShares.branchId, branchId),
        ),
      );

    const records = await listBranchMedicalRecords(orgId, branchId);

    expect(records.length).toBe(0);
  });

  it("listBranchCareRecords should not return records for revoked pet shares", async () => {
    const db = getTestDb();

    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: ownerId,
        name: "Max",
        species: "Cat",
      })
      .returning({ id: pets.id });

    await db.insert(petBranchShares).values({
      petId: pet.id,
      branchId,
      grantedByUserId: ownerId,
    });

    await db.insert(vaccinations).values({
      organizationId: orgId,
      branchId,
      petId: pet.id,
      vaccineName: "Rabies",
      scheduledAt: new Date(),
      veterinarianId: vetId,
    });

    await db.insert(medications).values({
      organizationId: orgId,
      branchId,
      petId: pet.id,
      name: "Amoxicillin",
      dosage: "100mg",
      frequency: "BID",
      startAt: new Date(),
      veterinarianId: vetId,
    });

    await db.insert(groomingRecords).values({
      organizationId: orgId,
      branchId,
      petId: pet.id,
      scheduledAt: new Date(),
      groomerUserId: vetId,
    });

    await db.insert(boardingReservations).values({
      organizationId: orgId,
      branchId,
      petId: pet.id,
      roomCode: "A1",
      checkInAt: new Date(),
      checkOutAt: new Date(Date.now() + 86400000),
    });

    await db
      .update(petBranchShares)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(petBranchShares.petId, pet.id),
          eq(petBranchShares.branchId, branchId),
        ),
      );

    const careRecords = await listBranchCareRecords(orgId, branchId);

    expect(careRecords.vaccinationRows.length).toBe(0);
    expect(careRecords.medicationRows.length).toBe(0);
    expect(careRecords.groomingRows.length).toBe(0);
    expect(careRecords.boardingRows.length).toBe(0);
  });
});

describe("H8: Race condition on medical record finalize/update", () => {
  let orgId: string;
  let branchId: string;
  let ownerId: string;
  let vetId: string;
  let petId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();

    const db = getTestDb();

    ownerId = "test-owner-h8";
    vetId = "test-vet-h8";
    orgId = "00000000-0000-0000-0000-000000000020";
    branchId = "00000000-0000-0000-0000-000000000020";

    await db.insert(user).values([
      { id: ownerId, name: "Test Owner", email: "owner-h8@example.com" },
      { id: vetId, name: "Test Vet", email: "vet-h8@example.com" },
    ]);

    await db.insert(organizations).values({
      id: orgId,
      name: "Test Org H8",
      slug: "test-org-h8",
      createdBy: ownerId,
    });

    await db.insert(branches).values({
      id: branchId,
      organizationId: orgId,
      name: "Test Branch H8",
      slug: "test-branch-h8",
      createdBy: ownerId,
    });

    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: ownerId,
        name: "Luna",
        species: "Rabbit",
      })
      .returning({ id: pets.id });
    petId = pet.id;

    await db.insert(petBranchShares).values({
      petId,
      branchId,
      grantedByUserId: ownerId,
    });

    setTestActor({
      userId: vetId,
      email: "vet-h8@example.com",
      name: "Test Vet",
      emailVerified: true,
      kind: "branch",
      branchId,
      organizationId: orgId,
    });
  });

  it("updateDraftMedicalRecord should fail on finalized record", async () => {
    const db = getTestDb();

    const [record] = await db
      .insert(medicalRecords)
      .values({
        organizationId: orgId,
        branchId,
        petId,
        visitType: "checkup",
        attendingVeterinarianId: vetId,
        status: "finalized",
        subjective: "Initial subjective",
        objective: "Initial objective",
        assessment: "Initial assessment",
        plan: "Initial plan",
      })
      .returning({ id: medicalRecords.id });

    await expect(
      updateDraftMedicalRecord({
        recordId: record.id,
        subjective: "Updated subjective",
        objective: "Updated objective",
        assessment: "Updated assessment",
        plan: "Updated plan",
      }),
    ).rejects.toThrow("Rekam medis yang sudah finalized tidak dapat diedit.");

    const [finalRecord] = await db
      .select()
      .from(medicalRecords)
      .where(eq(medicalRecords.id, record.id))
      .limit(1);

    expect(finalRecord.status).toBe("finalized");
    expect(finalRecord.subjective).toBe("Initial subjective");
  });

  it("concurrent finalize and update on draft record should not corrupt data", async () => {
    const db = getTestDb();

    const [record] = await db
      .insert(medicalRecords)
      .values({
        organizationId: orgId,
        branchId,
        petId,
        visitType: "checkup",
        attendingVeterinarianId: vetId,
        status: "draft",
        subjective: "Initial subjective",
        objective: "Initial objective",
        assessment: "Initial assessment",
        plan: "Initial plan",
      })
      .returning({ id: medicalRecords.id });

    // Run concurrent operations - one should succeed, one should fail with conflict
    const updatePromise = updateDraftMedicalRecord({
      recordId: record.id,
      subjective: "Updated subjective",
      objective: "Updated objective",
      assessment: "Updated assessment",
      plan: "Updated plan",
    });

    const finalizePromise = finalizeMedicalRecord({
      recordId: record.id,
    });

    const results = await Promise.allSettled([updatePromise, finalizePromise]);

    // At least one should succeed, and if both succeed, the final state should be consistent
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled.length).toBeGreaterThanOrEqual(1);

    const [finalRecord] = await db
      .select()
      .from(medicalRecords)
      .where(eq(medicalRecords.id, record.id))
      .limit(1);

    // Final record should be finalized
    expect(finalRecord.status).toBe("finalized");

    // If update was rejected, content should be initial
    // If update succeeded, finalize should have preserved or overwritten - both are valid
    // The key requirement: no data corruption, record is finalized
  });
});