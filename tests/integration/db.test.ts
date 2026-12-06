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
  branches,
  organizations,
} from "../../src/db/schema";
import { eq, and, isNull } from "drizzle-orm";

describe("Integration test database harness", () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await truncateAllTables();
  });

  it("should connect to test database and run migrations", async () => {
    const db = getTestDb();

    const result = await db.execute("SELECT 1 as test");
    expect(result.rows[0].test).toBe(1);
  });

  it("should create and query pets with branch shares", async () => {
    const db = getTestDb();

    await db.insert(user).values({
      id: "test-owner-id",
      name: "Test Owner",
      email: "test@example.com",
    });

    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: "test-owner-id",
        name: "Buddy",
        species: "Dog",
        breed: "Golden Retriever",
      })
      .returning({ id: pets.id });

    expect(pet.id).toBeDefined();

    await db.insert(organizations).values({
      id: "00000000-0000-0000-0000-000000000001",
      name: "Test Org",
      slug: "test-org",
      createdBy: "test-owner-id",
    });

    await db.insert(branches).values({
      id: "00000000-0000-0000-0000-000000000001",
      organizationId: "00000000-0000-0000-0000-000000000001",
      name: "Test Branch",
      slug: "test-branch",
      createdBy: "test-owner-id",
    });

    const [share] = await db
      .insert(petBranchShares)
      .values({
        petId: pet.id,
        branchId: "00000000-0000-0000-0000-000000000001",
        grantedByUserId: "test-owner-id",
      })
      .returning({ id: petBranchShares.id });

    expect(share.id).toBeDefined();

    const activeShares = await db
      .select()
      .from(petBranchShares)
      .where(
        and(
          eq(petBranchShares.petId, pet.id),
          eq(petBranchShares.branchId, "00000000-0000-0000-0000-000000000001"),
          isNull(petBranchShares.revokedAt),
        ),
      );

    expect(activeShares.length).toBe(1);
  });

  it("should enforce revokedAt filter on pet branch shares", async () => {
    const db = getTestDb();

    await db.insert(user).values({
      id: "test-owner-id-2",
      name: "Test Owner 2",
      email: "test2@example.com",
    });

    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: "test-owner-id-2",
        name: "Max",
        species: "Cat",
      })
      .returning({ id: pets.id });

    await db.insert(organizations).values({
      id: "00000000-0000-0000-0000-000000000002",
      name: "Test Org 2",
      slug: "test-org-2",
      createdBy: "test-owner-id-2",
    });

    await db.insert(branches).values({
      id: "00000000-0000-0000-0000-000000000002",
      organizationId: "00000000-0000-0000-0000-000000000002",
      name: "Test Branch 2",
      slug: "test-branch-2",
      createdBy: "test-owner-id-2",
    });

    await db
      .insert(petBranchShares)
      .values({
        petId: pet.id,
        branchId: "00000000-0000-0000-0000-000000000002",
        grantedByUserId: "test-owner-id-2",
        revokedAt: new Date(),
      })
      .returning({ id: petBranchShares.id });

    const activeShares = await db
      .select()
      .from(petBranchShares)
      .where(
        and(
          eq(petBranchShares.petId, pet.id),
          eq(petBranchShares.branchId, "00000000-0000-0000-0000-000000000002"),
          isNull(petBranchShares.revokedAt),
        ),
      );

    expect(activeShares.length).toBe(0);
  });

  it("should create and query medical records", async () => {
    const db = getTestDb();

    await db.insert(user).values({
      id: "test-owner-id-3",
      name: "Test Owner 3",
      email: "test3@example.com",
    });

    await db.insert(user).values({
      id: "test-vet-id",
      name: "Test Vet",
      email: "vet@example.com",
    });

    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: "test-owner-id-3",
        name: "Luna",
        species: "Rabbit",
      })
      .returning({ id: pets.id });

    await db.insert(organizations).values({
      id: "00000000-0000-0000-0000-000000000003",
      name: "Test Org 3",
      slug: "test-org-3",
      createdBy: "test-owner-id-3",
    });

    await db.insert(branches).values({
      id: "00000000-0000-0000-0000-000000000001",
      organizationId: "00000000-0000-0000-0000-000000000003",
      name: "Test Branch 3",
      slug: "test-branch-3",
      createdBy: "test-owner-id-3",
    });

    const [record] = await db
      .insert(medicalRecords)
      .values({
        organizationId: "00000000-0000-0000-0000-000000000003",
        branchId: "00000000-0000-0000-0000-000000000001",
        petId: pet.id,
        visitType: "checkup",
        attendingVeterinarianId: "test-vet-id",
        status: "draft",
      })
      .returning({ id: medicalRecords.id });

    expect(record.id).toBeDefined();
  });
});