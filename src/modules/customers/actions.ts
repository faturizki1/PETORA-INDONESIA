"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/modules/auth/domain/action-state";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { runServerAction } from "@/lib/utils/server-action";
import { CustomerDomainError } from "./domain/errors";
import {
  archiveCustomerPet,
  createCustomerPet,
  revokeCustomerPetShare,
  shareCustomerPet,
  updateCustomerPet,
  updateSharedPet,
} from "./services/pets";
import {
  updateCustomerProfile,
  uploadCustomerProfilePhotoActionInput,
} from "./services/customer-profile";
import {
  deletePetDocument,
  uploadPetDocument,
} from "./services/pet-documents";
import { StorageConfigurationError } from "./server/storage";

const runAction = (successMessage: string, operation: () => Promise<unknown>) =>
  runServerAction(successMessage, operation, (error): error is Error =>
    error instanceof AccessDeniedError ||
    error instanceof CustomerDomainError ||
    error instanceof StorageConfigurationError,
  );

export async function updateCustomerProfileAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Profil pelanggan berhasil diperbarui.", async () => {
    const values = Object.fromEntries(formData);
    await updateCustomerProfile({
      ...values,
      email: values.email ?? "",
      sms: values.sms ?? "",
      whatsapp: values.whatsapp ?? "",
    });
    revalidatePath("/customer/profile");
  });
}

export async function savePetAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const petId = formData.get("petId");
  const branchId = formData.get("branchId");
  const values = Object.fromEntries(formData);
  const profile = Object.fromEntries(
    Object.entries(values).filter(
      ([key]) => key !== "petId" && key !== "branchId",
    ),
  );

  return runAction(
    petId ? "Profil hewan berhasil diperbarui." : "Hewan berhasil didaftarkan.",
    async () => {
      if (branchId) {
        await updateSharedPet(branchId, petId, profile);
        revalidatePath(`/branches/${branchId}/pets`);
        revalidatePath("/customer/pets");
        return;
      }

      if (petId) {
        await updateCustomerPet(petId, profile);
      } else {
        await createCustomerPet(profile);
      }
      revalidatePath("/customer/pets");
    },
  );
}

export async function sharePetWithBranchAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = {
    petId: formData.get("petId"),
    branchId: formData.get("branchId"),
  };
  return runAction("Pembagian profil hewan ke cabang berhasil.", async () => {
    await shareCustomerPet(values);
    revalidatePath("/customer/pets");
  });
}

export async function revokePetShareAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = {
    petId: formData.get("petId"),
    branchId: formData.get("branchId"),
  };
  return runAction("Akses cabang berhasil dicabut.", async () => {
    await revokeCustomerPetShare(values);
    revalidatePath("/customer/pets");
  });
}

export async function archivePetAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Hewan berhasil diarsipkan.", async () => {
    await archiveCustomerPet(formData.get("petId"));
    revalidatePath("/customer/pets");
  });
}

export async function uploadPetDocumentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Foto atau dokumen berhasil diunggah.", async () => {
    const petId = formData.get("petId");
    const kind = formData.get("kind");
    const file = formData.get("file");
    if (
      typeof petId !== "string" ||
      (kind !== "photo" && kind !== "supporting_document") ||
      !(file instanceof File)
    ) {
      throw new CustomerDomainError("Berkas yang diunggah tidak valid.", 403);
    }
    await uploadPetDocument({ petId, kind, file });
    revalidatePath("/customer/pets");
  });
}

export async function deletePetDocumentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Dokumen berhasil dihapus.", async () => {
    await deletePetDocument(formData.get("documentId"));
    revalidatePath("/customer/pets");
  });
}

export async function uploadCustomerProfilePhotoAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction("Foto profil berhasil diperbarui.", async () => {
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new CustomerDomainError("Foto profil tidak valid.", 403);
    }
    await uploadCustomerProfilePhotoActionInput(file);
    revalidatePath("/customer/profile");
  });
}
