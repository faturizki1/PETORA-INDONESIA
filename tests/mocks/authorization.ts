import type { AccessScope } from "@/modules/auth";

export class AccessDeniedError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 403 = 403,
  ) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export type AuthenticatedActor = {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
} & AccessScope;

let testActor: AuthenticatedActor | null = null;

export function setTestActor(actor: AuthenticatedActor | null) {
  testActor = actor;
}

export async function getAuthenticatedActor(): Promise<AuthenticatedActor> {
  if (!testActor) {
    throw new AccessDeniedError("Autentikasi diperlukan.", 401);
  }
  return testActor;
}

export async function requirePermission(
  _permissionKey: string,
  scope: AccessScope,
): Promise<AuthenticatedActor> {
  const actor = await getAuthenticatedActor();
  if (
    scope.kind === "branch" &&
    "branchId" in actor &&
    actor.branchId !== scope.branchId
  ) {
    throw new AccessDeniedError("Membership cabang tidak ditemukan.");
  }
  if (
    scope.kind === "organization" &&
    "organizationId" in actor &&
    actor.organizationId !== scope.organizationId
  ) {
    throw new AccessDeniedError("Membership organisasi tidak ditemukan.");
  }
  return { ...actor, ...scope };
}

export async function hasRoleAssignment(
  _database: unknown,
  _userId: string,
  _scopeKey: string,
  _roleKey: string,
): Promise<boolean> {
  return true;
}

export async function hasPlatformRole(
  _database: unknown,
  _userId: string,
  _roleKey: string,
): Promise<boolean> {
  return true;
}