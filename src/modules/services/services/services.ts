import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { services } from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requirePermission } from "@/modules/auth/server/authorization";
import { createServiceSchema } from "../validations/services";

export async function createBranchService(input: unknown): Promise<string> {
  const parsed = createServiceSchema.parse(input);
  const actor = await requirePermission("services:manage", {
    kind: "branch",
    branchId: parsed.branchId,
    organizationId: parsed.organizationId,
  });
  const database = getDb();

  return database.transaction(async (tx) => {
    const [service] = await tx
      .insert(services)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        categoryId: parsed.categoryId ?? null,
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description ?? null,
        price: parsed.price,
        durationMinutes: parsed.durationMinutes,
        capacity: parsed.capacity,
        supportedSpecies: parsed.supportedSpecies,
        requirements: parsed.requirements ?? null,
        createdBy: actor.userId,
      })
      .returning({ id: services.id });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "service.created",
      entityType: "service",
      entityId: service.id,
      metadata: {
        name: parsed.name,
        price: parsed.price,
        durationMinutes: parsed.durationMinutes,
      },
    });
    return service.id;
  });
}

export async function listBranchServices(
  organizationId: unknown,
  branchId: unknown,
) {
  const parsed = createServiceSchema.pick({
    organizationId: true,
    branchId: true,
  }).parse({
    organizationId,
    branchId,
  });
  await requirePermission("services:manage", {
    kind: "branch",
    branchId: parsed.branchId,
    organizationId: parsed.organizationId,
  });
  return getDb()
    .select({
      id: services.id,
      name: services.name,
      slug: services.slug,
      description: services.description,
      price: services.price,
      durationMinutes: services.durationMinutes,
      capacity: services.capacity,
      status: services.status,
      supportedSpecies: services.supportedSpecies,
    })
    .from(services)
    .where(
      and(
        eq(services.organizationId, parsed.organizationId),
        eq(services.branchId, parsed.branchId),
      ),
    );
}
