export type { AccessScope } from "@/modules/auth";

export { 
  AccessDeniedError,
  getAuthenticatedActor,
  requirePermission,
  hasRoleAssignment,
  hasPlatformRole,
  setTestActor,
} from "./authorization";