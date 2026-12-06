import { getDb } from "@/db";
import { permissions, roles } from "@/db/schema";
import { permissionCatalog, systemRoles } from "../domain/access-control";

export async function seedAccessControl(database = getDb()): Promise<void> {
  await database.transaction(async (tx) => {
    for (const role of systemRoles) {
      await tx
        .insert(roles)
        .values({
          key: role.key,
          name: role.name,
          scope: role.scope,
          isSystem: true,
        })
        .onConflictDoNothing();
    }

    for (const permission of permissionCatalog) {
      await tx
        .insert(permissions)
        .values(permission)
        .onConflictDoNothing();
    }
  });
}
