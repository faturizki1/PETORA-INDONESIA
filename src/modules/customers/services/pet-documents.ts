import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  petBranchShares,
  petDocuments,
  pets,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import {
  AccessDeniedError,
  getAuthenticatedActor,
} from "@/modules/auth/server/authorization";
import { CustomerDomainError } from "../domain/errors";
import { requireCustomerAccount } from "./customer-access";
import { requireBranchPetPermission } from "./pets";
import {
  branchIdSchema,
  documentIdSchema,
  petDocumentUploadSchema,
  petIdSchema,
} from "../validations/pet";
import {
  createPetObjectDownloadUrl,
  deletePetObject,
  uploadPetObject,
} from "../server/storage";

function getPetDocumentRows(database: ReturnType<typeof getDb>, petId: string) {
  return database
    .select({
      id: petDocuments.id,
      kind: petDocuments.kind,
      name: petDocuments.name,
      contentType: petDocuments.contentType,
      sizeBytes: petDocuments.sizeBytes,
      createdAt: petDocuments.createdAt,
    })
    .from(petDocuments)
    .where(
      and(
        eq(petDocuments.petId, petId),
        isNull(petDocuments.deletedAt),
      ),
    );
}

async function requireOwnedPet(petId: string) {
  const { actor, database } = await requireCustomerAccount();
  const [pet] = await database
    .select({ id: pets.id })
    .from(pets)
    .where(
      and(
        eq(pets.id, petId),
        eq(pets.ownerUserId, actor.userId),
        isNull(pets.archivedAt),
      ),
    )
    .limit(1);
  if (!pet) {
    throw new CustomerDomainError("Hewan tidak ditemukan.", 404);
  }
  return { actor, database };
}

export async function listPetDocuments(petId: unknown) {
  const id = petIdSchema.parse(petId);
  const { actor, database } = await requireCustomerAccount();
  const [ownedPet] = await database
    .select({ id: pets.id })
    .from(pets)
    .where(
      and(
        eq(pets.id, id),
        eq(pets.ownerUserId, actor.userId),
        isNull(pets.archivedAt),
      ),
    )
    .limit(1);
  if (!ownedPet) {
    throw new CustomerDomainError("Hewan tidak ditemukan.", 404);
  }

  return getPetDocumentRows(database, id);
}

export async function listBranchPetDocuments(
  petId: unknown,
  branchId: unknown,
) {
  const pet = petIdSchema.parse(petId);
  const branch = branchIdSchema.parse(branchId);
  await requireBranchPetPermission("pets:read", branch);

  const [share] = await getDb()
    .select({ id: petBranchShares.id })
    .from(petBranchShares)
    .where(
      and(
        eq(petBranchShares.petId, pet),
        eq(petBranchShares.branchId, branch),
        isNull(petBranchShares.revokedAt),
      ),
    )
    .limit(1);
  if (!share) {
    throw new AccessDeniedError("Dokumen belum dibagikan ke cabang ini.");
  }

  return getPetDocumentRows(getDb(), pet);
}

export async function uploadPetDocument(input: {
  petId: unknown;
  kind: "photo" | "supporting_document";
  file: File;
}): Promise<void> {
  const petId = petIdSchema.parse(input.petId);
  const { actor, database } = await requireOwnedPet(petId);
  const parsed = petDocumentUploadSchema.parse({
    petId,
    kind: input.kind,
    fileName: input.file.name,
    contentType: input.file.type,
    sizeBytes: input.file.size,
  });

  const uploaded = await uploadPetObject({
    petId,
    kind: parsed.kind,
    fileName: parsed.fileName,
    contentType: parsed.contentType,
    body: new Uint8Array(await input.file.arrayBuffer()),
  });

  try {
    await database.transaction(async (tx) => {
      if (parsed.kind === "photo") {
        await tx
          .update(pets)
          .set({ photoKey: uploaded.key, updatedAt: new Date() })
          .where(eq(pets.id, petId));
      }

      const [document] = await tx
        .insert(petDocuments)
        .values({
          petId,
          kind: parsed.kind,
          name: parsed.fileName,
          objectKey: uploaded.key,
          contentType: parsed.contentType,
          sizeBytes: String(parsed.sizeBytes),
          uploadedByUserId: actor.userId,
        })
        .returning({ id: petDocuments.id });

      await appendAuditEvent(tx, {
        actorUserId: actor.userId,
        action: "pet.document_uploaded",
        entityType: "pet_document",
        entityId: document.id,
        metadata: {
          petId,
          kind: parsed.kind,
          contentType: parsed.contentType,
          sizeBytes: parsed.sizeBytes,
        },
      });
    });
  } catch (error) {
    await deletePetObject(uploaded.key);
    throw error;
  }
}

export async function deletePetDocument(documentId: unknown): Promise<void> {
  const id = documentIdSchema.parse(documentId);
  const { actor, database } = await requireCustomerAccount();
  const [document] = await database
    .select({
      id: petDocuments.id,
      petId: petDocuments.petId,
      objectKey: petDocuments.objectKey,
    })
    .from(petDocuments)
    .innerJoin(pets, eq(petDocuments.petId, pets.id))
    .where(
      and(
        eq(petDocuments.id, id),
        eq(pets.ownerUserId, actor.userId),
        isNull(petDocuments.deletedAt),
      ),
    )
    .limit(1);
  if (!document) {
    throw new CustomerDomainError("Dokumen tidak ditemukan.", 404);
  }

  await database.transaction(async (tx) => {
    await tx
      .update(petDocuments)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(petDocuments.id, document.id));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      action: "pet.document_deleted",
      entityType: "pet_document",
      entityId: document.id,
      metadata: { petId: document.petId },
    });
  });

  await deletePetObject(document.objectKey);
}

export async function getPetDocumentDownload(
  documentId: string,
  branchId?: string,
): Promise<string> {
  const database = getDb();
  const [document] = await database
    .select({
      id: petDocuments.id,
      petId: petDocuments.petId,
      ownerUserId: pets.ownerUserId,
      name: petDocuments.name,
      objectKey: petDocuments.objectKey,
      contentType: petDocuments.contentType,
    })
    .from(petDocuments)
    .innerJoin(pets, eq(petDocuments.petId, pets.id))
    .where(
      and(
        eq(petDocuments.id, documentId),
        isNull(petDocuments.deletedAt),
      ),
    )
    .limit(1);
  if (!document) {
    throw new CustomerDomainError("Dokumen tidak ditemukan.", 404);
  }

  const actor = await getAuthenticatedActor();
  const isOwner = document.ownerUserId === actor.userId;
  if (isOwner) {
    return createPetObjectDownloadUrl(
      document.objectKey,
      document.name,
      document.contentType,
    );
  }

  if (!branchId) {
    throw new AccessDeniedError("Akses dokumen tidak diberikan.");
  }

  await requireBranchPetPermission("pets:read", branchId);

  const [share] = await database
    .select({ id: petBranchShares.id })
    .from(petBranchShares)
    .where(
      and(
        eq(petBranchShares.petId, document.petId),
        eq(petBranchShares.branchId, branchId),
        isNull(petBranchShares.revokedAt),
      ),
    )
    .limit(1);
  if (!share) {
    throw new AccessDeniedError("Dokumen belum dibagikan ke cabang ini.");
  }

  return createPetObjectDownloadUrl(
    document.objectKey,
    document.name,
    document.contentType,
  );
}
