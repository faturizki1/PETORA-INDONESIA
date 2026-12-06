import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { petBranchShares } from "@/db/schema";
import { MedicalDomainError } from "../domain/errors";

export async function requireSharedPet(
  database: ReturnType<typeof getDb>,
  petId: string,
  branchId: string,
) {
  const [share] = await database
    .select({ id: petBranchShares.id })
    .from(petBranchShares)
    .where(
      and(
        eq(petBranchShares.petId, petId),
        eq(petBranchShares.branchId, branchId),
        isNull(petBranchShares.revokedAt),
      ),
    )
    .limit(1);
  if (!share) {
    throw new MedicalDomainError("Hewan belum dibagikan ke cabang ini.", 403);
  }
}
