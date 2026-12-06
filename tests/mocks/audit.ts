export async function appendAuditEvent(
  _transaction: unknown,
  _input: {
    actorUserId: string | null;
    organizationId: string | null;
    branchId: string | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata: Record<string, string | number | boolean | null>;
  },
): Promise<void> {
  // No-op for tests
}