import type { getDb } from "@/db";
import { auditLogs } from "@/db/schema";

type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];

type AuditEvent = {
  actorUserId: string | null;
  organizationId?: string | null;
  branchId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, string | number | boolean | null>;
};

export async function appendAuditEvent(
  transaction: DatabaseTransaction,
  event: AuditEvent,
): Promise<void> {
  await transaction.insert(auditLogs).values({
    actorUserId: event.actorUserId,
    organizationId: event.organizationId ?? null,
    branchId: event.branchId ?? null,
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId,
    metadata: event.metadata ?? {},
  });
}
