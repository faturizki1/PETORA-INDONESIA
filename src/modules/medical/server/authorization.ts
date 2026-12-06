import { getDb } from "@/db";
import {
  hasRoleAssignment,
  requirePermission,
} from "@/modules/auth/server/authorization";
import type { AccessScope } from "@/modules/auth";
import { MedicalDomainError } from "../domain/errors";
import { requireSharedPet } from "./pet-share";

export async function requireVeterinarian(
  permissionKey: string,
  scope: AccessScope,
) {
  const actor = await requirePermission(permissionKey, scope);
  const database = getDb();
  const scopeKey =
    scope.kind === "branch"
      ? `branch:${scope.branchId}`
      : scope.kind === "organization"
        ? `organization:${scope.organizationId}`
        : "platform";
  if (!(await hasRoleAssignment(
    database,
    actor.userId,
    scopeKey,
    "veterinarian",
  ))) {
    throw new MedicalDomainError(
      "Hanya Veterinarian yang dapat melakukan tindakan klinis ini.",
      403,
    );
  }
  return actor;
}

export async function requireVeterinarianPetContext(
  permissionKey: string,
  organizationId: string,
  branchId: string,
  petId: string,
) {
  const actor = await requireVeterinarian(permissionKey, {
    kind: "branch",
    branchId,
    organizationId,
  });
  const database = getDb();
  await requireSharedPet(database, petId, branchId);
  return { actor, database };
}
