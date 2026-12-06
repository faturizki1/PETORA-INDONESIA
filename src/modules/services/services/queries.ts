import { and, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/db";
import {
  appointments,
  pets,
  services,
  user,
} from "@/db/schema";
import { requirePermission } from "@/modules/auth/server/authorization";
import { requireCustomerAccount } from "@/modules/customers";

export async function listCustomerAppointments() {
  const { actor, database } = await requireCustomerAccount();
  return database
    .select({
      id: appointments.id,
      branchId: appointments.branchId,
      petName: pets.name,
      startAt: appointments.startAt,
      endAt: appointments.endAt,
      status: appointments.status,
      notes: appointments.notes,
    })
    .from(appointments)
    .innerJoin(pets, eq(appointments.petId, pets.id))
    .where(eq(appointments.customerUserId, actor.userId));
}

export async function listBookableServices(
  organizationId: string,
  branchId: string,
) {
  await requireCustomerAccount();
  return getDb()
    .select({
      id: services.id,
      name: services.name,
      description: services.description,
      price: services.price,
      durationMinutes: services.durationMinutes,
      supportedSpecies: services.supportedSpecies,
      requirements: services.requirements,
    })
    .from(services)
    .where(
      and(
        eq(services.organizationId, organizationId),
        eq(services.branchId, branchId),
        eq(services.status, "active"),
      ),
    );
}

export async function listBranchAppointments(
  organizationId: string,
  branchId: string,
  day?: Date,
) {
  await requirePermission("appointments:manage", {
    kind: "branch",
    branchId,
    organizationId,
  });
  const database = getDb();
  const conditions = [
    eq(appointments.organizationId, organizationId),
    eq(appointments.branchId, branchId),
  ];
  if (day) {
    const start = new Date(day);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    conditions.push(gte(appointments.startAt, start), lte(appointments.startAt, end));
  }

  return database
    .select({
      id: appointments.id,
      customerName: user.name,
      petName: pets.name,
      startAt: appointments.startAt,
      endAt: appointments.endAt,
      status: appointments.status,
      notes: appointments.notes,
    })
    .from(appointments)
    .innerJoin(user, eq(appointments.customerUserId, user.id))
    .innerJoin(pets, eq(appointments.petId, pets.id))
    .where(and(...conditions));
}
