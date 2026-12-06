import {
  RemoveBranchMemberForm,
  RemoveOrganizationMemberForm,
  RevokeInvitationForm,
} from "./access-forms";

type PendingInvitation = {
  id: string;
  email: string;
  roleName: string;
  expiresAt: Date;
};

function MemberSummary({
  name,
  email,
  detail,
}: {
  name: string;
  email: string;
  detail?: string;
}) {
  return (
    <div>
      <h3 className="font-semibold">{name}</h3>
      <p className="mt-1 text-sm text-[#668076]">{email}</p>
      {detail && <p className="mt-2 text-sm text-[#526c63]">{detail}</p>}
    </div>
  );
}

export function OrganizationMemberRow({
  organizationId,
  userId,
  name,
  email,
}: {
  organizationId: string;
  userId: string;
  name: string;
  email: string;
}) {
  return (
    <li className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <MemberSummary email={email} name={name} />
      <RemoveOrganizationMemberForm
        organizationId={organizationId}
        userId={userId}
      />
    </li>
  );
}

export function BranchMemberRow({
  branchId,
  userId,
  name,
  email,
  roleNames,
}: {
  branchId: string;
  userId: string;
  name: string;
  email: string;
  roleNames: string[];
}) {
  return (
    <li className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
      <MemberSummary
        detail={`Role: ${roleNames.length ? roleNames.join(", ") : "Belum ditetapkan"}`}
        email={email}
        name={name}
      />
      <RemoveBranchMemberForm branchId={branchId} userId={userId} />
    </li>
  );
}

export function PendingInvitations({
  organizationId,
  invitations,
}: {
  organizationId: string;
  invitations: PendingInvitation[];
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">Undangan tertunda</h2>
      {invitations.length ? (
        <ul className="space-y-3">
          {invitations.map((invitation) => (
            <li
              className="rounded-2xl border border-[#e1e9e1] bg-white p-5"
              key={invitation.id}
            >
              <p className="font-medium">{invitation.email}</p>
              <p className="mt-1 text-sm text-[#668076]">
                {invitation.roleName} · kedaluwarsa{" "}
                {invitation.expiresAt.toLocaleDateString("id-ID")}
              </p>
              <RevokeInvitationForm
                invitationId={invitation.id}
                organizationId={organizationId}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-6 text-sm text-[#668076]">
          Tidak ada undangan tertunda.
        </div>
      )}
    </section>
  );
}
