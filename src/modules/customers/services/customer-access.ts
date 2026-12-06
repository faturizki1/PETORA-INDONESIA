import { getDb } from "@/db";
import { hasPlatformRole } from "@/modules/auth";
import {
  AccessDeniedError,
  getAuthenticatedActor,
} from "@/modules/auth/server/authorization";

export async function requireCustomerAccount() {
  const actor = await getAuthenticatedActor();
  if (!actor.emailVerified) {
    throw new AccessDeniedError("Verifikasi email diperlukan.", 403);
  }

  const database = getDb();
  if (!(await hasPlatformRole(database, actor.userId, "customer"))) {
    throw new AccessDeniedError("Akun pelanggan diperlukan.", 403);
  }

  return { actor, database };
}
