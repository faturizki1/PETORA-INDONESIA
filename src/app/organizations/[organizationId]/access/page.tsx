import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import {
  CreateOrganizationRoleForm,
  CreateStaffInvitationForm,
  RolePermissionsForm,
} from "@/modules/auth/components/access-forms";
import {
  OrganizationMemberRow,
  PendingInvitations,
} from "@/modules/auth/components/member-access-lists";
import { getOrganizationAccess } from "@/modules/auth/services/access-queries";

type OrganizationAccessPageProps = {
  params: Promise<{ organizationId: string }>;
};

export default function OrganizationAccessPage({
  params,
}: OrganizationAccessPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat akses organisasi..." />}>
      <OrganizationAccessContent params={params} />
    </Suspense>
  );
}

async function OrganizationAccessContent({
  params,
}: OrganizationAccessPageProps) {
  const { organizationId } = await params;
  const access = await getOrganizationAccess(organizationId);
  if (!access) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">AKSES ORGANISASI</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {access.organization.name}
        </h1>
        <p className="mt-2 text-sm text-[#668076]">
          Kelola staf dan grant permission untuk organisasi ini.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Anggota organisasi</h2>
          {access.members.length ? (
            <ul className="space-y-3">
              {access.members.map((member) => (
                <OrganizationMemberRow
                  key={member.userId}
                  email={member.email}
                  name={member.name}
                  organizationId={organizationId}
                  userId={member.userId}
                />
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
              Belum ada anggota organisasi.
            </div>
          )}
          <div className="mt-6">
            <CreateStaffInvitationForm
              organizationId={organizationId}
              roles={access.roles}
            />
          </div>
          <PendingInvitations
            invitations={access.invitations}
            organizationId={organizationId}
          />
        </section>

        <section className="space-y-6">
          <CreateOrganizationRoleForm organizationId={organizationId} />
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Role dan permission</h2>
            {access.roles.length ? (
              access.roles.map((role) => (
                <article
                  className="rounded-2xl border border-[#e1e9e1] bg-white p-5"
                  key={role.id}
                >
                  <h3 className="font-semibold">{role.name}</h3>
                  <p className="mt-1 text-xs text-[#668076]">
                    {role.key} · Scope {role.scope} ·{" "}
                    {role.isSystem ? "Role sistem" : "Role organisasi"}
                  </p>
                  {role.isSystem ? (
                    <p className="mt-4 text-sm text-[#668076]">
                      Permission role sistem ditentukan oleh kebijakan platform.
                    </p>
                  ) : (
                    <div className="mt-4">
                      <RolePermissionsForm
                        assignedPermissions={role.permissions}
                        organizationId={organizationId}
                        permissions={access.permissions}
                        roleId={role.id}
                      />
                    </div>
                  )}
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
                Belum ada role yang tersedia.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
