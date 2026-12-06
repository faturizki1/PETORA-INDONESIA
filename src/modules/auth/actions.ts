"use server";

import { ZodError } from "zod";
import { AuthDomainError } from "./domain/errors";
import type { ActionState } from "./domain/action-state";
import { AccessDeniedError } from "./server/authorization";
import {
  acceptInvitation,
  createBranch,
  createOrganization,
  createOrganizationRole,
  createStaffInvitation,
  removeBranchMember,
  removeOrganizationMember,
  revokeOrganizationInvitation,
  setOrganizationStatus,
  setBranchStatus,
  setOrganizationRolePermissions,
} from "./services/access-management";
import { setBranchStatusSchema } from "./validations/branch-status";

async function runAction(
  successMessage: string,
  operation: () => Promise<unknown>,
): Promise<ActionState> {
  try {
    await operation();
    return { status: "success", message: successMessage };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        status: "error",
        message: "Periksa kembali data yang dimasukkan.",
      };
    }
    if (
      error instanceof AuthDomainError ||
      error instanceof AccessDeniedError
    ) {
      return { status: "error", message: error.message };
    }
    throw error;
  }
}

export async function createOrganizationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Organisasi dibuat dan undangan Business Owner dikirim.", () =>
    createOrganization(Object.fromEntries(formData)),
  );
}

export async function setOrganizationStatusAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Status organisasi berhasil diperbarui.", () =>
    setOrganizationStatus({
      organizationId: formData.get("organizationId"),
      status: formData.get("status"),
    }),
  );
}

export async function createBranchAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Cabang berhasil dibuat.", () =>
    createBranch(Object.fromEntries(formData)),
  );
}

export async function setBranchStatusAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Status cabang berhasil diperbarui.", async () => {
    const parsed = setBranchStatusSchema.parse({
      branchId: formData.get("branchId"),
      status: formData.get("status"),
    });
    await setBranchStatus(parsed.branchId, parsed.status);
  });
}

export async function createOrganizationRoleAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Role berhasil dibuat.", () =>
    createOrganizationRole(Object.fromEntries(formData)),
  );
}

export async function setOrganizationRolePermissionsAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Grant permission role berhasil diperbarui.", () =>
    setOrganizationRolePermissions({
      organizationId: formData.get("organizationId"),
      roleId: formData.get("roleId"),
      permissionKeys: formData.getAll("permissionKeys"),
    }),
  );
}

export async function createStaffInvitationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Undangan staf berhasil dikirim.", () =>
    createStaffInvitation(Object.fromEntries(formData)),
  );
}

export async function acceptInvitationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Undangan berhasil diterima.", () =>
    acceptInvitation({ token: formData.get("token") }),
  );
}

export async function revokeOrganizationInvitationAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Undangan berhasil dicabut.", () =>
    revokeOrganizationInvitation({
      invitationId: formData.get("invitationId"),
      organizationId: formData.get("organizationId"),
    }),
  );
}

export async function removeOrganizationMemberAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Akses anggota organisasi berhasil dicabut.", () =>
    removeOrganizationMember({
      organizationId: formData.get("organizationId"),
      userId: formData.get("userId"),
    }),
  );
}

export async function removeBranchMemberAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Akses anggota cabang berhasil dicabut.", () =>
    removeBranchMember({
      branchId: formData.get("branchId"),
      userId: formData.get("userId"),
    }),
  );
}
