import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  boardingReservations,
  groomingRecords,
  medicalRecords,
  medications,
  petBranchShares,
  pets,
  vaccinations,
} from "@/db/schema";
import { requirePermission } from "@/modules/auth/server/authorization";

function activePetShareCondition(branchId: string) {
  return and(
    eq(petBranchShares.branchId, branchId),
    isNull(petBranchShares.revokedAt),
    eq(petBranchShares.petId, pets.id),
  );
}

export async function listBranchMedicalRecords(
  organizationId: string,
  branchId: string,
) {
  await requirePermission("medical-records:read", {
    kind: "branch",
    branchId,
    organizationId,
  });
  return getDb()
    .select({
      id: medicalRecords.id,
      petId: medicalRecords.petId,
      petName: pets.name,
      status: medicalRecords.status,
      visitType: medicalRecords.visitType,
      createdAt: medicalRecords.createdAt,
    })
    .from(medicalRecords)
    .innerJoin(pets, eq(medicalRecords.petId, pets.id))
    .innerJoin(petBranchShares, activePetShareCondition(branchId))
    .where(
      and(
        eq(medicalRecords.organizationId, organizationId),
        eq(medicalRecords.branchId, branchId),
      ),
    );
}

export async function listBranchCareRecords(
  organizationId: string,
  branchId: string,
) {
  await requirePermission("pets:read", {
    kind: "branch",
    branchId,
    organizationId,
  });
  const database = getDb();
  const [vaccinationRows, medicationRows, groomingRows, boardingRows] =
    await Promise.all([
      database
        .select({
          id: vaccinations.id,
          petName: pets.name,
          vaccineName: vaccinations.vaccineName,
          status: vaccinations.status,
          scheduledAt: vaccinations.scheduledAt,
        })
        .from(vaccinations)
        .innerJoin(pets, eq(vaccinations.petId, pets.id))
        .innerJoin(petBranchShares, activePetShareCondition(branchId))
        .where(
          and(
            eq(vaccinations.organizationId, organizationId),
            eq(vaccinations.branchId, branchId),
          ),
        ),
      database
        .select({
          id: medications.id,
          petName: pets.name,
          name: medications.name,
          dosage: medications.dosage,
          status: medications.status,
        })
        .from(medications)
        .innerJoin(pets, eq(medications.petId, pets.id))
        .innerJoin(petBranchShares, activePetShareCondition(branchId))
        .where(
          and(
            eq(medications.organizationId, organizationId),
            eq(medications.branchId, branchId),
          ),
        ),
      database
        .select({
          id: groomingRecords.id,
          petName: pets.name,
          status: groomingRecords.status,
          scheduledAt: groomingRecords.scheduledAt,
        })
        .from(groomingRecords)
        .innerJoin(pets, eq(groomingRecords.petId, pets.id))
        .innerJoin(petBranchShares, activePetShareCondition(branchId))
        .where(
          and(
            eq(groomingRecords.organizationId, organizationId),
            eq(groomingRecords.branchId, branchId),
          ),
        ),
      database
        .select({
          id: boardingReservations.id,
          petName: pets.name,
          status: boardingReservations.status,
          roomCode: boardingReservations.roomCode,
          checkInAt: boardingReservations.checkInAt,
        })
        .from(boardingReservations)
        .innerJoin(pets, eq(boardingReservations.petId, pets.id))
        .innerJoin(petBranchShares, activePetShareCondition(branchId))
        .where(
          and(
            eq(boardingReservations.organizationId, organizationId),
            eq(boardingReservations.branchId, branchId),
          ),
        ),
    ]);
  return { vaccinationRows, medicationRows, groomingRows, boardingRows };
}