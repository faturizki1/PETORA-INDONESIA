"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/modules/auth/domain/action-state";
import { runServerAction } from "@/lib/utils/server-action";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { PetCareDomainError } from "./domain/errors";
import {
  createAppointment,
  rescheduleAppointment,
  setAppointmentStatus,
} from "./services/appointments";
import { createBranchService } from "./services/services";

const runAction = (successMessage: string, operation: () => Promise<unknown>) =>
  runServerAction(successMessage, operation, (error): error is Error =>
    error instanceof AccessDeniedError || error instanceof PetCareDomainError,
  );

export async function createServiceAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Layanan berhasil dibuat.", async () => {
    await createBranchService({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      name: formData.get("name"),
      slug: formData.get("slug"),
      description: formData.get("description") || undefined,
      price: formData.get("price"),
      durationMinutes: formData.get("durationMinutes"),
      capacity: formData.get("capacity"),
      supportedSpecies:
        formData.getAll("supportedSpecies").length
          ? formData.getAll("supportedSpecies")
          : [],
      requirements: formData.get("requirements") || undefined,
    });
  });
}

export async function createAppointmentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Janji temu berhasil dibuat.", async () => {
    const startAtValue = formData.get("startAt");
    if (typeof startAtValue !== "string") {
      throw new PetCareDomainError("Waktu mulai janji temu diperlukan.");
    }
    await createAppointment({
      organizationId: formData.get("organizationId"),
      branchId: formData.get("branchId"),
      petId: formData.get("petId"),
      serviceIds: formData.getAll("serviceIds"),
      startAt: new Date(startAtValue).toISOString(),
      notes: formData.get("notes") || undefined,
    });
    revalidatePath("/customer/appointments");
  });
}

export async function rescheduleAppointmentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Janji temu berhasil dijadwalkan ulang.", async () => {
    const startAtValue = formData.get("startAt");
    if (typeof startAtValue !== "string") {
      throw new PetCareDomainError("Waktu mulai janji temu diperlukan.");
    }
    await rescheduleAppointment({
      appointmentId: formData.get("appointmentId"),
      startAt: new Date(startAtValue).toISOString(),
    });
  });
}

export async function setAppointmentStatusAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Status janji temu berhasil diperbarui.", async () => {
    await setAppointmentStatus({
      appointmentId: formData.get("appointmentId"),
      status: formData.get("status"),
      reason: formData.get("reason") || undefined,
    });
  });
}
