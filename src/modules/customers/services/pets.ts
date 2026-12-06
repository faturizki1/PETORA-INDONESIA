import { and, eq, inArray, isNull } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import {
  branches,
  organizations,
  petBranchShares,
  pets,
  user,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import {
  AccessDeniedError,
  getAuthenticatedActor,
  requirePermission,
} from "@/modules/auth/server/authorization";
import { CustomerDomainError } from "../domain/errors";
import { requireCustomerAccount } from "./customer-access";
import {
  branchIdSchema,
  petIdSchema,
  petProfileSchema,
  petShareSchema,
} from "../validations/pet";

type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];
type PetProfile = z.infer<typeof petProfileSchema>;

const petFields = {
  id: pets.id,
  name: pets.name,
  species: pets.species,
  breed: pets.breed,
  sex: pets.sex,
  birthDate: pets.birthDate,
  color: pets.color,
  weightKg: pets.weightKg,
  sterilized: pets.sterilized,
  microchipNumber: pets.microchipNumber,
  allergies: pets.allergies,
  specialConditions: pets.specialConditions,
  diet: pets.diet,
  temperament: pets.temperament,
  behavior: pets.behavior,
  ownerNotes: pets.ownerNotes,
  updatedAt: pets.updatedAt,
};

async function updatePetWithAudit(
  transaction: DatabaseTransaction,
  input: {
    actorUserId: string;
    branchId?: string;
    petId: string;
    profile: PetProfile;
  },
): Promise<void> {
  const conditions = [
    eq(pets.id, input.petId),
    isNull(pets.archivedAt),
    ...(input.branchId ? [] : [eq(pets.ownerUserId, input.actorUserId)]),
  ];
  const [updated] = await transaction
    .update(pets)
    .set({ ...input.profile, updatedAt: new Date() })
    .where(and(...conditions))
    .returning({ id: pets.id });

  if (!updated) {
    if (input.branchId) {
      throw new AccessDeniedError("Hewan tidak dibagikan ke cabang ini.");
    }
    throw new CustomerDomainError("Hewan tidak ditemukan.", 404);
  }

  await appendAuditEvent(transaction, {
    actorUserId: input.actorUserId,
    branchId: input.branchId,
    action: input.branchId ? "pet.updated_by_branch" : "pet.updated",
    entityType: "pet",
    entityId: input.petId,
    metadata: { fields: Object.keys(input.profile).join(",") },
  });
}

export async function listCustomerPets() {
  const { actor, database } = await requireCustomerAccount();
  const petRows = await database
    .select(petFields)
    .from(pets)
    .where(and(eq(pets.ownerUserId, actor.userId), isNull(pets.archivedAt)))
    .orderBy(pets.name);

  if (petRows.length === 0) return [];

  const shares = petRows.length
    ? await database
    .select({
      petId: petBranchShares.petId,
      branchId: branches.id,
      branchName: branches.name,
      organizationName: organizations.name,
    })
    .from(petBranchShares)
    .innerJoin(branches, eq(petBranchShares.branchId, branches.id))
    .innerJoin(organizations, eq(branches.organizationId, organizations.id))
    .where(
      and(
        isNull(petBranchShares.revokedAt),
        eq(branches.status, "active"),
        eq(organizations.status, "active"),
        inArray(
          petBranchShares.petId,
          petRows.map((pet) => pet.id),
        ),
      ),
    )
    : [];

  return petRows.map((pet) => ({
    ...pet,
    shares: shares
      .filter((share) => share.petId === pet.id)
      .map((share) => ({
        branchId: share.branchId,
        branchName: share.branchName,
        organizationName: share.organizationName,
      })),
  }));
}

export async function listActiveBranches() {
  const { database } = await requireCustomerAccount();
  return database
    .select({
      id: branches.id,
      name: branches.name,
      organizationId: organizations.id,
      organizationName: organizations.name,
    })
    .from(branches)
    .innerJoin(organizations, eq(branches.organizationId, organizations.id))
    .where(and(eq(branches.status, "active"), eq(organizations.status, "active")))
    .orderBy(organizations.name, branches.name);
}

export async function createCustomerPet(input: unknown): Promise<string> {
  const { actor, database } = await requireCustomerAccount();
  const parsed = petProfileSchema.parse(input);

  return database.transaction(async (tx) => {
    const [pet] = await tx
      .insert(pets)
      .values({
        ownerUserId: actor.userId,
        ...parsed,
      })
      .returning({ id: pets.id });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      action: "pet.created",
      entityType: "pet",
      entityId: pet.id,
      metadata: { fields: Object.keys(parsed).join(",") },
    });
    return pet.id;
  });
}

export async function updateCustomerPet(
  petId: unknown,
  input: unknown,
): Promise<void> {
  const { actor, database } = await requireCustomerAccount();
  const id = petIdSchema.parse(petId);
  const parsed = petProfileSchema.parse(input);

  await database.transaction(async (tx) => {
    await updatePetWithAudit(tx, {
      actorUserId: actor.userId,
      petId: id,
      profile: parsed,
    });
  });
}

export async function archiveCustomerPet(petId: unknown): Promise<void> {
  const { actor, database } = await requireCustomerAccount();
  const id = petIdSchema.parse(petId);

  await database.transaction(async (tx) => {
    const revokedShares = await tx
      .update(petBranchShares)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(petBranchShares.petId, id),
          isNull(petBranchShares.revokedAt),
        ),
      )
      .returning({ branchId: petBranchShares.branchId });

    for (const share of revokedShares) {
      await appendAuditEvent(tx, {
        actorUserId: actor.userId,
        branchId: share.branchId,
        action: "pet.share_revoked",
        entityType: "pet",
        entityId: id,
        metadata: { reason: "pet.archived" },
      });
    }

    const [archived] = await tx
      .update(pets)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(pets.id, id),
          eq(pets.ownerUserId, actor.userId),
          isNull(pets.archivedAt),
        ),
      )
      .returning({ id: pets.id });

    if (!archived) {
      throw new CustomerDomainError("Hewan tidak ditemukan.", 404);
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      action: "pet.archived",
      entityType: "pet",
      entityId: id,
    });
  });
}

export async function updateSharedPet(
  branchId: unknown,
  petId: unknown,
  input: unknown,
): Promise<void> {
  const id = petIdSchema.parse(petId);
  const branch = branchIdSchema.parse(branchId);
  const actor = await requireBranchPetPermission("pets:update", branch);
  const database = getDb();
  const parsed = petProfileSchema.parse(input);

  await database.transaction(async (tx) => {
    const [share] = await tx
      .select({ id: petBranchShares.id })
      .from(petBranchShares)
      .where(
        and(
          eq(petBranchShares.petId, id),
          eq(petBranchShares.branchId, branch),
          isNull(petBranchShares.revokedAt),
        ),
      )
      .limit(1)
      .for("update");
    if (!share) {
      throw new AccessDeniedError("Hewan tidak dibagikan ke cabang ini.");
    }

    await updatePetWithAudit(tx, {
      actorUserId: actor.userId,
      branchId: branch,
      petId: id,
      profile: parsed,
    });
  });
}

export async function shareCustomerPet(input: unknown): Promise<void> {
  const { actor, database } = await requireCustomerAccount();
  const parsed = petShareSchema.parse(input);
  const [ownedPet] = await database
    .select({ id: pets.id })
    .from(pets)
    .where(
      and(
        eq(pets.id, parsed.petId),
        eq(pets.ownerUserId, actor.userId),
        isNull(pets.archivedAt),
      ),
    )
    .limit(1);
  if (!ownedPet) throw new CustomerDomainError("Hewan tidak ditemukan.", 404);

  const [branch] = await database
    .select({ id: branches.id })
    .from(branches)
    .innerJoin(organizations, eq(branches.organizationId, organizations.id))
    .where(
      and(
        eq(branches.id, parsed.branchId),
        eq(branches.status, "active"),
        eq(organizations.status, "active"),
      ),
    )
    .limit(1);
  if (!branch) throw new CustomerDomainError("Cabang tidak tersedia.", 404);

  await database.transaction(async (tx) => {
    const [existingShare] = await tx
      .select({
        id: petBranchShares.id,
        revokedAt: petBranchShares.revokedAt,
      })
      .from(petBranchShares)
      .where(
        and(
          eq(petBranchShares.petId, parsed.petId),
          eq(petBranchShares.branchId, parsed.branchId),
        ),
      )
      .limit(1);

    if (existingShare && !existingShare.revokedAt) return;

    await tx
      .insert(petBranchShares)
      .values({
        petId: parsed.petId,
        branchId: parsed.branchId,
        grantedByUserId: actor.userId,
      })
      .onConflictDoUpdate({
        target: [petBranchShares.petId, petBranchShares.branchId],
        set: {
          grantedByUserId: actor.userId,
          revokedAt: null,
          createdAt: new Date(),
        },
      });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      branchId: parsed.branchId,
      action: "pet.shared_with_branch",
      entityType: "pet",
      entityId: parsed.petId,
    });
  });
}

export async function revokeCustomerPetShare(input: unknown): Promise<void> {
  const { actor, database } = await requireCustomerAccount();
  const parsed = petShareSchema.parse(input);

  await database.transaction(async (tx) => {
    const [share] = await tx
      .select({ id: petBranchShares.id })
      .from(petBranchShares)
      .innerJoin(pets, eq(petBranchShares.petId, pets.id))
      .where(
        and(
          eq(petBranchShares.petId, parsed.petId),
          eq(petBranchShares.branchId, parsed.branchId),
          eq(pets.ownerUserId, actor.userId),
          isNull(petBranchShares.revokedAt),
        ),
      )
      .limit(1)
      .for("update");
    if (!share) {
      throw new CustomerDomainError("Pembagian cabang tidak ditemukan.", 404);
    }

    const [revoked] = await tx
      .update(petBranchShares)
      .set({ revokedAt: new Date() })
      .where(eq(petBranchShares.id, share.id))
      .returning({ id: petBranchShares.id });

    if (!revoked) {
      throw new CustomerDomainError("Pembagian cabang tidak ditemukan.", 404);
    }

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      branchId: parsed.branchId,
      action: "pet.share_revoked",
      entityType: "pet",
      entityId: parsed.petId,
    });
  });
}

export async function listBranchSharedPets(branchId: unknown) {
  const branch = branchIdSchema.parse(branchId);
  await requireBranchPetPermission("pets:read", branch);
  const database = getDb();

  return database
    .select({
      ...petFields,
      ownerName: user.name,
    })
    .from(petBranchShares)
    .innerJoin(pets, eq(petBranchShares.petId, pets.id))
    .innerJoin(user, eq(pets.ownerUserId, user.id))
    .where(
      and(
        eq(petBranchShares.branchId, branch),
        isNull(petBranchShares.revokedAt),
        isNull(pets.archivedAt),
      ),
    )
    .orderBy(pets.name);
}

export async function requireBranchPetPermission(
  permissionKey: "pets:read" | "pets:update",
  branchId: string,
) {
  await getAuthenticatedActor();
  const database = getDb();
  const [branch] = await database
    .select({ organizationId: branches.organizationId })
    .from(branches)
    .where(eq(branches.id, branchId))
    .limit(1);
  if (!branch) {
    throw new AccessDeniedError("Cabang tidak tersedia.");
  }
  return requirePermission(permissionKey, {
    kind: "branch",
    branchId,
    organizationId: branch.organizationId,
  });
}
