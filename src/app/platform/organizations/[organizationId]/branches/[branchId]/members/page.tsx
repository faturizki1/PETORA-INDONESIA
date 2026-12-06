import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import {
  CreateStaffInvitationForm,
} from "@/modules/auth/components/access-forms";
import { getBranchAccess } from "@/modules/auth/services/access-queries";
import {
  BranchMemberRow,
  PendingInvitations,
} from "@/modules/auth/components/member-access-lists";

type BranchMembersPageProps = {
  params: Promise<{ organizationId: string; branchId: string }>;
};

export default function BranchMembersPage({
  params,
}: BranchMembersPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat anggota cabang..." />}>
      <BranchMembersContent params={params} />
    </Suspense>
  );
}

async function BranchMembersContent({ params }: BranchMembersPageProps) {
  const { organizationId, branchId } = await params;
  const access = await getBranchAccess(organizationId, branchId);
  if (!access) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">
          MEMBERSHIP CABANG · {access.branch.organizationName}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          {access.branch.name}
        </h1>
        <p className="mt-2 text-sm text-[#668076]">
          {access.branch.slug} ·{" "}
          {access.branch.status === "active" ? "Aktif" : "Nonaktif"}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <section>
          <h2 className="mb-4 text-lg font-semibold">Anggota cabang</h2>
          {access.members.length ? (
            <ul className="space-y-3">
              {access.members.map((member) => (
                <BranchMemberRow
                  key={member.userId}
                  branchId={branchId}
                  email={member.email}
                  name={member.name}
                  roleNames={member.roleNames}
                  userId={member.userId}
                />
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
              Belum ada anggota cabang.
            </div>
          )}

          <PendingInvitations
            invitations={access.invitations}
            organizationId={organizationId}
          />
        </section>

        <div>
          {access.branch.status === "active" ? (
            <CreateStaffInvitationForm
              branchId={branchId}
              organizationId={organizationId}
              roles={access.roles}
              scope="branch"
            />
          ) : (
            <div className="rounded-2xl border border-[#e1e9e1] bg-white p-5 text-sm text-[#668076]">
              Cabang nonaktif tidak dapat menerima undangan staf baru.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
