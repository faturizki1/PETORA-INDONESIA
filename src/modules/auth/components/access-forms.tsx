"use client";

import { useActionState } from "react";
import {
  createBranchAction,
  createOrganizationAction,
  createOrganizationRoleAction,
  createStaffInvitationAction,
  removeBranchMemberAction,
  removeOrganizationMemberAction,
  revokeOrganizationInvitationAction,
  setOrganizationStatusAction,
  setBranchStatusAction,
  setOrganizationRolePermissionsAction,
} from "../actions";
import { initialActionState } from "../domain/action-state";

type RoleOption = {
  id: string;
  name: string;
  scope: "platform" | "organization" | "branch";
};

type PermissionOption = {
  key: string;
  description: string;
};

function ActionNotice({
  status,
  message,
}: {
  status: "idle" | "success" | "error";
  message: string;
}) {
  if (!message) return null;

  return (
    <p
      aria-live="polite"
      className={
        status === "error" ? "text-sm text-red-700" : "text-sm text-[#24765c]"
      }
      role={status === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}

function SubmitButton({
  pending,
  disabled = false,
  children,
}: {
  pending: boolean;
  disabled?: boolean;
  children: string;
}) {
  return (
    <button
      className="rounded-xl bg-[#1f7057] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#185c47] disabled:cursor-not-allowed disabled:opacity-60"
      disabled={pending || disabled}
      type="submit"
    >
      {pending ? "Menyimpan..." : children}
    </button>
  );
}

export function CreateOrganizationForm() {
  const [state, action, pending] = useActionState(
    createOrganizationAction,
    initialActionState,
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
    >
      <h2 className="text-lg font-semibold">Buat organisasi</h2>
      <label className="block space-y-2 text-sm font-medium">
        Nama organisasi
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={120}
          minLength={2}
          name="name"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Slug organisasi
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={80}
          minLength={2}
          name="slug"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Email Business Owner
        <input
          autoComplete="email"
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={254}
          name="ownerEmail"
          required
          type="email"
        />
      </label>
      <ActionNotice status={state.status} message={state.message} />
      <SubmitButton pending={pending}>Buat organisasi & kirim undangan</SubmitButton>
    </form>
  );
}

export function CreateBranchForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const [state, action, pending] = useActionState(
    createBranchAction,
    initialActionState,
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
    >
      <h2 className="text-lg font-semibold">Tambah cabang</h2>
      <input name="organizationId" type="hidden" value={organizationId} />
      <label className="block space-y-2 text-sm font-medium">
        Nama cabang
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={120}
          minLength={2}
          name="name"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Slug cabang
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={80}
          minLength={2}
          name="slug"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
        />
      </label>
      <ActionNotice status={state.status} message={state.message} />
      <SubmitButton pending={pending}>Tambah cabang</SubmitButton>
    </form>
  );
}

export function BranchStatusForm({
  branchId,
  status,
}: {
  branchId: string;
  status: "active" | "inactive";
}) {
  const [state, action, pending] = useActionState(
    setBranchStatusAction,
    initialActionState,
  );
  const nextStatus = status === "active" ? "inactive" : "active";

  return (
    <form action={action} className="flex items-center gap-3">
      <input name="branchId" type="hidden" value={branchId} />
      <input name="status" type="hidden" value={nextStatus} />
      <span className="text-sm text-[#668076]">
        {status === "active" ? "Aktif" : "Nonaktif"}
      </span>
      <button
        className="text-sm font-medium text-[#24765c] hover:underline disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Memperbarui..." : status === "active" ? "Nonaktifkan" : "Aktifkan"}
      </button>
      <ActionNotice status={state.status} message={state.message} />
    </form>
  );
}

export function OrganizationStatusForm({
  organizationId,
  status,
}: {
  organizationId: string;
  status: "active" | "suspended";
}) {
  const [state, action, pending] = useActionState(
    setOrganizationStatusAction,
    initialActionState,
  );
  const nextStatus = status === "active" ? "suspended" : "active";

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="status" type="hidden" value={nextStatus} />
      <span className="text-sm text-[#668076]">
        {status === "active" ? "Aktif" : "Ditangguhkan"}
      </span>
      <button
        className="text-sm font-medium text-[#24765c] hover:underline disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending
          ? "Memperbarui..."
          : status === "active"
            ? "Tangguhkan"
            : "Aktifkan"}
      </button>
      <ActionNotice status={state.status} message={state.message} />
    </form>
  );
}

export function CreateOrganizationRoleForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const [state, action, pending] = useActionState(
    createOrganizationRoleAction,
    initialActionState,
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
    >
      <h2 className="text-lg font-semibold">Buat role organisasi</h2>
      <input name="organizationId" type="hidden" value={organizationId} />
      <label className="block space-y-2 text-sm font-medium">
        Nama role
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={80}
          minLength={2}
          name="name"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Key role
        <input
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={80}
          minLength={2}
          name="key"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Scope role
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] bg-white px-3"
          name="scope"
          required
        >
          <option value="organization">Organisasi</option>
          <option value="branch">Cabang</option>
        </select>
      </label>
      <ActionNotice status={state.status} message={state.message} />
      <SubmitButton pending={pending}>Buat role</SubmitButton>
    </form>
  );
}

export function RolePermissionsForm({
  organizationId,
  roleId,
  permissions,
  assignedPermissions,
}: {
  organizationId: string;
  roleId: string;
  permissions: PermissionOption[];
  assignedPermissions: string[];
}) {
  const [state, action, pending] = useActionState(
    setOrganizationRolePermissionsAction,
    initialActionState,
  );

  return (
    <form action={action} className="space-y-3">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="roleId" type="hidden" value={roleId} />
      {permissions.map((permission) => (
        <label
          className="flex items-start gap-3 rounded-xl bg-[#f7faf7] p-3 text-sm"
          key={permission.key}
        >
          <input
            className="mt-1 accent-[#1f7057]"
            defaultChecked={assignedPermissions.includes(permission.key)}
            name="permissionKeys"
            type="checkbox"
            value={permission.key}
          />
          <span>
            <span className="block font-medium">{permission.key}</span>
            <span className="mt-1 block text-[#668076]">
              {permission.description}
            </span>
          </span>
        </label>
      ))}
      <ActionNotice status={state.status} message={state.message} />
      <SubmitButton pending={pending}>Simpan grant</SubmitButton>
    </form>
  );
}

export function CreateStaffInvitationForm({
  organizationId,
  roles: roleOptions,
  branchId,
  scope = "organization",
}: {
  organizationId: string;
  roles: RoleOption[];
  branchId?: string;
  scope?: "organization" | "branch";
}) {
  const scopedRoles = roleOptions.filter(
    (role) => role.scope === scope,
  );
  const [state, action, pending] = useActionState(
    createStaffInvitationAction,
    initialActionState,
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-[#e1e9e1] bg-white p-5"
    >
      <h2 className="text-lg font-semibold">
        {scope === "branch" ? "Undang staf cabang" : "Undang staf organisasi"}
      </h2>
      <input name="organizationId" type="hidden" value={organizationId} />
      {branchId && <input name="branchId" type="hidden" value={branchId} />}
      <label className="block space-y-2 text-sm font-medium">
        Email staf
        <input
          autoComplete="email"
          className="h-10 w-full rounded-xl border border-[#d6e2d9] px-3"
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Role
        <select
          className="h-10 w-full rounded-xl border border-[#d6e2d9] bg-white px-3"
          name="roleId"
          required
        >
          {scopedRoles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </select>
      </label>
      {!scopedRoles.length && (
        <p className="text-sm text-amber-800">
          Belum ada role {scope === "branch" ? "cabang" : "organisasi"} yang
          dapat digunakan.
        </p>
      )}
      <ActionNotice status={state.status} message={state.message} />
      <SubmitButton
        disabled={!scopedRoles.length}
        pending={pending}
      >
        Kirim undangan
      </SubmitButton>
    </form>
  );
}

export function RemoveOrganizationMemberForm({
  organizationId,
  userId,
}: {
  organizationId: string;
  userId: string;
}) {
  const [state, action, pending] = useActionState(
    removeOrganizationMemberAction,
    initialActionState,
  );

  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="userId" type="hidden" value={userId} />
      <button
        className="text-sm font-medium text-red-700 hover:underline disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Mencabut..." : "Cabut akses organisasi"}
      </button>
      <ActionNotice status={state.status} message={state.message} />
    </form>
  );
}

export function RevokeInvitationForm({
  organizationId,
  invitationId,
}: {
  organizationId: string;
  invitationId: string;
}) {
  const [state, action, pending] = useActionState(
    revokeOrganizationInvitationAction,
    initialActionState,
  );

  return (
    <form action={action} className="mt-2 flex flex-wrap items-center gap-3">
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="invitationId" type="hidden" value={invitationId} />
      <button
        className="text-sm font-medium text-red-700 hover:underline disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Mencabut..." : "Cabut undangan"}
      </button>
      <ActionNotice status={state.status} message={state.message} />
    </form>
  );
}

export function RemoveBranchMemberForm({
  branchId,
  userId,
}: {
  branchId: string;
  userId: string;
}) {
  const [state, action, pending] = useActionState(
    removeBranchMemberAction,
    initialActionState,
  );

  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3">
      <input name="branchId" type="hidden" value={branchId} />
      <input name="userId" type="hidden" value={userId} />
      <button
        className="text-sm font-medium text-red-700 hover:underline disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Mencabut..." : "Cabut akses cabang"}
      </button>
      <ActionNotice status={state.status} message={state.message} />
    </form>
  );
}
