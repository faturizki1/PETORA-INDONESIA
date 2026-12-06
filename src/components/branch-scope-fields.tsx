export function BranchScopeFields({
  organizationId,
  branchId,
}: {
  organizationId: string;
  branchId: string;
}) {
  return (
    <>
      <input name="organizationId" type="hidden" value={organizationId} />
      <input name="branchId" type="hidden" value={branchId} />
    </>
  );
}
