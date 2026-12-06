import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { invitations, roles, userRoles } from "@/db/schema";
import { appendAuditEvent } from "./audit";
import { seedAccessControl } from "../services/seed-access-control";

type NewAuthUser = {
  id: string;
  email: string;
};

export async function registerCustomerRole(user: NewAuthUser): Promise<void> {
  const database = getDb();
  await seedAccessControl(database);

  const [pendingInvitation] = await database
    .select({
      id: invitations.id,
      organizationId: invitations.organizationId,
    })
    .from(invitations)
    .where(
      and(
        eq(invitations.email, user.email.trim().toLowerCase()),
        eq(invitations.status, "pending"),
        gt(invitations.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (pendingInvitation) {
    await database.transaction(async (tx) => {
      await appendAuditEvent(tx, {
        actorUserId: user.id,
        organizationId: pendingInvitation.organizationId,
        action: "auth.invitee_registered",
        entityType: "invitation",
        entityId: pendingInvitation.id,
      });
    });
    return;
  }

  const [customerRole] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.key, "customer"))
    .limit(1);
  if (!customerRole) {
    throw new Error("System role customer belum tersedia.");
  }

  await database.transaction(async (tx) => {
    await tx
      .insert(userRoles)
      .values({
        userId: user.id,
        roleId: customerRole.id,
        scopeKey: "platform",
      })
      .onConflictDoNothing();
    await appendAuditEvent(tx, {
      actorUserId: user.id,
      action: "customer.registered",
      entityType: "user",
      entityId: user.id,
    });
  });
}
