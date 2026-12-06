import { createHash, randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../src/db";
import {
  invitations,
  platformOwnerBootstrap,
  roles,
  userRoles,
} from "../src/db/schema";
import { appendAuditEvent } from "../src/modules/auth/server/audit";
import { sendAuthEmail } from "../src/modules/auth/server/email";
import { seedAccessControl } from "../src/modules/auth/services/seed-access-control";

async function main(): Promise<void> {
  const configuration = z
    .object({
      APP_URL: z.string().url(),
      PLATFORM_OWNER_EMAIL: z.string().email(),
    })
    .parse(process.env);

  const invitationLifetimeMs = 24 * 60 * 60 * 1000;
  const bootstrapId = "platform-owner";
  const normalizedEmail = configuration.PLATFORM_OWNER_EMAIL
    .trim()
    .toLowerCase();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const database = getDb();

  await seedAccessControl(database);
  const [platformOwnerRole] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.key, "platform_owner"))
    .limit(1);

  if (!platformOwnerRole) {
    throw new Error("System role Platform Owner belum tersedia.");
  }

  const [invitation] = await database.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(7465321901)`);

    const [bootstrap] = await tx
      .select()
      .from(platformOwnerBootstrap)
      .where(eq(platformOwnerBootstrap.id, bootstrapId))
      .for("update");

    if (bootstrap?.consumedAt) {
      throw new Error("Bootstrap Platform Owner sudah pernah digunakan.");
    }

    const [existingOwner] = await tx
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(
        and(
          eq(roles.key, "platform_owner"),
          eq(userRoles.scopeKey, "platform"),
        ),
      )
      .limit(1);

    if (existingOwner) {
      throw new Error(
        "Platform Owner sudah ada; gunakan undangan administrasi.",
      );
    }

    if (bootstrap?.invitationId) {
      await tx
        .update(invitations)
        .set({ status: "revoked", revokedAt: new Date() })
        .where(eq(invitations.id, bootstrap.invitationId));
    }

    const [createdInvitation] = await tx
      .insert(invitations)
      .values({
        email: normalizedEmail,
        kind: "platform_owner",
        roleId: platformOwnerRole.id,
        tokenHash,
        expiresAt: new Date(Date.now() + invitationLifetimeMs),
      })
      .returning({ id: invitations.id });

    if (!createdInvitation) {
      throw new Error("Undangan Platform Owner tidak berhasil dibuat.");
    }

    await tx
      .insert(platformOwnerBootstrap)
      .values({
        id: bootstrapId,
        email: normalizedEmail,
        invitationId: createdInvitation.id,
        issuedAt: new Date(),
        consumedAt: null,
      })
      .onConflictDoUpdate({
        target: platformOwnerBootstrap.id,
        set: {
          email: normalizedEmail,
          invitationId: createdInvitation.id,
          issuedAt: new Date(),
          updatedAt: new Date(),
        },
      });

    await appendAuditEvent(tx, {
      actorUserId: null,
      action: "platform_owner.bootstrap_invited",
      entityType: "invitation",
      entityId: createdInvitation.id,
      metadata: { email: normalizedEmail },
    });

    return [createdInvitation] as const;
  });

  const inviteUrl = new URL("/auth/invite", configuration.APP_URL);
  inviteUrl.searchParams.set("token", token);

  try {
    await sendAuthEmail({
      to: normalizedEmail,
      subject: "Undangan Platform Owner PETORA",
      actionUrl: inviteUrl.toString(),
      body: "Gunakan tautan satu kali berikut untuk membuat akun Platform Owner PETORA.",
    });
  } catch (error) {
    await database.transaction(async (tx) => {
      await tx
        .update(invitations)
        .set({ status: "revoked", revokedAt: new Date() })
        .where(eq(invitations.id, invitation.id));
      await tx
        .update(platformOwnerBootstrap)
        .set({
          invitationId: null,
          issuedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(platformOwnerBootstrap.id, bootstrapId));
      await appendAuditEvent(tx, {
        actorUserId: null,
        action: "platform_owner.bootstrap_email_failed",
        entityType: "invitation",
        entityId: invitation.id,
      });
    });

    throw error;
  }

  console.log(`Undangan bootstrap terkirim ke ${normalizedEmail}.`);
}

void main();
