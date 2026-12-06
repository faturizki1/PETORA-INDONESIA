import { and, eq, gt, isNull, lt, ne, notInArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  appointmentServices,
  appointmentStatusHistory,
  appointments,
  petBranchShares,
  pets,
  services,
} from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import {
  getAuthenticatedActor,
  requirePermission,
} from "@/modules/auth/server/authorization";
import { requireCustomerAccount } from "@/modules/customers";
import { PetCareDomainError } from "../domain/errors";
import {
  appointmentStatusSchema,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
} from "../validations/appointments";

const terminalStatuses = ["completed", "cancelled", "no_show"] as const;

type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0];

async function hasScheduleConflict(
  transaction: DatabaseTransaction,
  branchId: string,
  startAt: Date,
  endAt: Date,
  excludedAppointmentId?: string,
) {
  const conditions = [
    eq(appointments.branchId, branchId),
    lt(appointments.startAt, endAt),
    gt(appointments.endAt, startAt),
    notInArray(appointments.status, [...terminalStatuses]),
  ];
  if (excludedAppointmentId) {
    conditions.push(ne(appointments.id, excludedAppointmentId));
  }
  const [conflict] = await transaction
    .select({ id: appointments.id })
    .from(appointments)
    .where(and(...conditions))
    .limit(1);
  return Boolean(conflict);
}

async function getAppointmentForMutation(appointmentId: string) {
  const [appointment] = await getDb()
    .select({
      id: appointments.id,
      organizationId: appointments.organizationId,
      branchId: appointments.branchId,
      customerUserId: appointments.customerUserId,
      startAt: appointments.startAt,
      endAt: appointments.endAt,
      status: appointments.status,
    })
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .limit(1);
  if (!appointment) {
    throw new PetCareDomainError("Janji temu tidak ditemukan.", 404);
  }
  return appointment;
}

const allowedTransitions: Record<
  "pending" | "confirmed" | "checked_in" | "in_progress" | "completed" | "cancelled" | "no_show",
  readonly string[]
> = {
  pending: ["confirmed", "cancelled", "no_show"],
  confirmed: ["checked_in", "cancelled", "no_show"],
  checked_in: ["in_progress", "cancelled", "no_show"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  no_show: [],
};

function assertFutureStart(startAt: Date): void {
  if (startAt.getTime() <= Date.now()) {
    throw new PetCareDomainError(
      "Waktu janji temu harus di masa depan.",
      409,
    );
  }
}

export async function createAppointment(input: unknown): Promise<string> {
  const parsed = createAppointmentSchema.parse(input);
  const { actor, database } = await requireCustomerAccount();
  const startAt = new Date(parsed.startAt);
  assertFutureStart(startAt);

  const [ownedPet] = await database
    .select({ id: pets.id })
    .from(pets)
    .innerJoin(
      petBranchShares,
      and(
        eq(petBranchShares.petId, pets.id),
        eq(petBranchShares.branchId, parsed.branchId),
      ),
    )
    .where(
      and(
        eq(pets.id, parsed.petId),
        eq(pets.ownerUserId, actor.userId),
        isNull(petBranchShares.revokedAt),
      ),
    )
    .limit(1);
  if (!ownedPet) {
    throw new PetCareDomainError(
      "Hewan harus dimiliki dan dibagikan ke cabang yang dipilih.",
      403,
    );
  }

  return database.transaction(async (tx) => {
    const selectedServices = await tx
      .select({
        id: services.id,
        price: services.price,
        durationMinutes: services.durationMinutes,
        capacity: services.capacity,
      })
      .from(services)
      .where(
        and(
          eq(services.organizationId, parsed.organizationId),
          eq(services.branchId, parsed.branchId),
          eq(services.status, "active"),
        ),
      );
    const selected = selectedServices.filter((service) =>
      parsed.serviceIds.includes(service.id),
    );
    if (selected.length !== parsed.serviceIds.length) {
      throw new PetCareDomainError(
        "Satu atau beberapa layanan tidak tersedia di cabang ini.",
        404,
      );
    }

    const durationMinutes = selected.reduce(
      (total, service) => total + service.durationMinutes,
      0,
    );
    const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);

    if (
      await hasScheduleConflict(
        tx,
        parsed.branchId,
        startAt,
        endAt,
      )
    ) {
      throw new PetCareDomainError(
        "Slot waktu tersebut sudah digunakan.",
        409,
      );
    }

    const [appointment] = await tx
      .insert(appointments)
      .values({
        organizationId: parsed.organizationId,
        branchId: parsed.branchId,
        customerUserId: actor.userId,
        petId: parsed.petId,
        startAt,
        endAt,
        notes: parsed.notes ?? null,
        createdBy: actor.userId,
      })
      .returning({ id: appointments.id });

    await tx.insert(appointmentServices).values(
      selected.map((service) => ({
        appointmentId: appointment.id,
        serviceId: service.id,
        priceSnapshot: service.price,
        durationSnapshotMinutes: service.durationMinutes,
      })),
    );

    await tx.insert(appointmentStatusHistory).values({
      appointmentId: appointment.id,
      toStatus: "pending",
      changedBy: actor.userId,
    });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: parsed.organizationId,
      branchId: parsed.branchId,
      action: "appointment.created",
      entityType: "appointment",
      entityId: appointment.id,
      metadata: {
        petId: parsed.petId,
        serviceCount: selected.length,
        startAt: startAt.toISOString(),
      },
    });

    return appointment.id;
  });
}

export async function rescheduleAppointment(input: unknown): Promise<void> {
  const parsed = rescheduleAppointmentSchema.parse(input);
  const startAt = new Date(parsed.startAt);
  assertFutureStart(startAt);

  const database = getDb();
  const appointment = await getAppointmentForMutation(parsed.appointmentId);
  if ((terminalStatuses as readonly string[]).includes(appointment.status)) {
    throw new PetCareDomainError("Janji temu sudah tidak dapat dijadwal ulang.");
  }

  const actor = await getAuthenticatedActor();
  if (appointment.customerUserId !== actor.userId) {
    await requirePermission("appointments:manage", {
      kind: "branch",
      branchId: appointment.branchId,
      organizationId: appointment.organizationId,
    });
  }

  const durationMs =
    appointment.endAt.getTime() - appointment.startAt.getTime();
  const endAt = new Date(startAt.getTime() + durationMs);
  await database.transaction(async (tx) => {
    if (
      await hasScheduleConflict(
        tx,
        appointment.branchId,
        startAt,
        endAt,
        parsed.appointmentId,
      )
    ) {
      throw new PetCareDomainError(
        "Slot waktu tersebut sudah digunakan.",
        409,
      );
    }
    await tx
      .update(appointments)
      .set({ startAt, endAt, updatedAt: new Date() })
      .where(eq(appointments.id, parsed.appointmentId));
    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      organizationId: appointment.organizationId,
      branchId: appointment.branchId,
      action: "appointment.rescheduled",
      entityType: "appointment",
      entityId: appointment.id,
      metadata: { startAt: startAt.toISOString(), endAt: endAt.toISOString() },
    });
  });
}

export async function setAppointmentStatus(input: unknown): Promise<void> {
  const parsed = appointmentStatusSchema.parse(input);
  const database = getDb();
  const appointment = await getAppointmentForMutation(parsed.appointmentId);

  if (
    !allowedTransitions[appointment.status].includes(parsed.status)
  ) {
    throw new PetCareDomainError(
      `Status janji temu tidak dapat berubah dari ${appointment.status} menjadi ${parsed.status}.`,
    );
  }

  let actorUserId: string;
  if (parsed.status === "cancelled") {
    const actor = await getAuthenticatedActor();
    if (actor.userId !== appointment.customerUserId) {
      await requirePermission("appointments:manage", {
        kind: "branch",
        branchId: appointment.branchId,
        organizationId: appointment.organizationId,
      });
    }
    actorUserId = actor.userId;
  } else {
    const actor = await requirePermission("appointments:manage", {
      kind: "branch",
      branchId: appointment.branchId,
      organizationId: appointment.organizationId,
    });
    actorUserId = actor.userId;
  }

  await database.transaction(async (tx) => {
    await tx
      .update(appointments)
      .set({ status: parsed.status, updatedAt: new Date() })
      .where(eq(appointments.id, parsed.appointmentId));
    await tx.insert(appointmentStatusHistory).values({
      appointmentId: appointment.id,
      fromStatus: appointment.status,
      toStatus: parsed.status,
      reason: parsed.reason ?? null,
      changedBy: actorUserId,
    });
    await appendAuditEvent(tx, {
      actorUserId,
      organizationId: appointment.organizationId,
      branchId: appointment.branchId,
      action: "appointment.status_changed",
      entityType: "appointment",
      entityId: appointment.id,
      metadata: {
        fromStatus: appointment.status,
        toStatus: parsed.status,
        reason: parsed.reason ?? null,
      },
    });
  });
}
