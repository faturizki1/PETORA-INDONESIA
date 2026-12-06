import { eq } from "drizzle-orm";
import { customerProfiles, user } from "@/db/schema";
import { appendAuditEvent } from "@/modules/auth/server/audit";
import { requireCustomerAccount } from "./customer-access";
import { updateCustomerProfileSchema } from "../validations/customer";
import {
  deletePetObject,
  uploadCustomerProfilePhoto,
} from "../server/storage";
import { CustomerDomainError } from "../domain/errors";

const defaultCommunicationPreferences = {
  email: true,
  sms: false,
  whatsapp: false,
};

export async function getCustomerProfile() {
  const { actor, database } = await requireCustomerAccount();
  const [profile] = await database
    .select({
      name: user.name,
      email: user.email,
      phone: customerProfiles.phone,
      primaryAddress: customerProfiles.primaryAddress,
      additionalAddresses: customerProfiles.additionalAddresses,
      emergencyContactName: customerProfiles.emergencyContactName,
      emergencyContactPhone: customerProfiles.emergencyContactPhone,
      communicationPreferences: customerProfiles.communicationPreferences,
    })
    .from(user)
    .leftJoin(customerProfiles, eq(customerProfiles.userId, user.id))
    .where(eq(user.id, actor.userId))
    .limit(1);

  if (!profile) {
    throw new Error("Akun pelanggan tidak ditemukan.");
  }

  return {
    ...profile,
    phone: profile.phone ?? "",
    primaryAddress: profile.primaryAddress ?? "",
    additionalAddresses: profile.additionalAddresses ?? "",
    emergencyContactName: profile.emergencyContactName ?? "",
    emergencyContactPhone: profile.emergencyContactPhone ?? "",
    communicationPreferences:
      profile.communicationPreferences ?? defaultCommunicationPreferences,
  };
}

export async function updateCustomerProfile(input: unknown): Promise<void> {
  const { actor, database } = await requireCustomerAccount();
  const parsed = updateCustomerProfileSchema.parse(input);
  const communicationPreferences = {
    email: parsed.email,
    sms: parsed.sms,
    whatsapp: parsed.whatsapp,
  };

  await database.transaction(async (tx) => {
    await tx
      .update(user)
      .set({ name: parsed.name, updatedAt: new Date() })
      .where(eq(user.id, actor.userId));

    await tx
      .insert(customerProfiles)
      .values({
        userId: actor.userId,
        phone: parsed.phone,
        primaryAddress: parsed.primaryAddress,
        additionalAddresses: parsed.additionalAddresses,
        emergencyContactName: parsed.emergencyContactName,
        emergencyContactPhone: parsed.emergencyContactPhone,
        communicationPreferences,
      })
      .onConflictDoUpdate({
        target: customerProfiles.userId,
        set: {
          phone: parsed.phone,
          primaryAddress: parsed.primaryAddress,
          additionalAddresses: parsed.additionalAddresses,
          emergencyContactName: parsed.emergencyContactName,
          emergencyContactPhone: parsed.emergencyContactPhone,
          communicationPreferences,
          updatedAt: new Date(),
        },
      });

    await appendAuditEvent(tx, {
      actorUserId: actor.userId,
      action: "customer.profile.updated",
      entityType: "customer_profile",
      entityId: actor.userId,
      metadata: {
        fields:
          "name,phone,primaryAddress,additionalAddresses,emergencyContactName,emergencyContactPhone,communicationPreferences",
      },
    });
  });
}

export async function uploadCustomerProfilePhotoActionInput(
  file: File,
): Promise<void> {
  const { actor, database } = await requireCustomerAccount();
  let contentType: "image/jpeg" | "image/png" | "image/webp" | null = null;
  if (file.type === "image/jpeg") contentType = "image/jpeg";
  if (file.type === "image/png") contentType = "image/png";
  if (file.type === "image/webp") contentType = "image/webp";
  if (!contentType || file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new CustomerDomainError(
      "Foto harus berupa JPEG, PNG, atau WebP maksimal 10 MB.",
    );
  }
  const uploaded = await uploadCustomerProfilePhoto({
    userId: actor.userId,
    fileName: file.name,
    contentType,
    body: new Uint8Array(await file.arrayBuffer()),
  });

  const [existing] = await database
    .select({ profilePhotoKey: customerProfiles.profilePhotoKey })
    .from(customerProfiles)
    .where(eq(customerProfiles.userId, actor.userId))
    .limit(1);

  try {
    await database.transaction(async (tx) => {
      await tx
        .insert(customerProfiles)
        .values({
          userId: actor.userId,
          profilePhotoKey: uploaded.key,
        })
        .onConflictDoUpdate({
          target: customerProfiles.userId,
          set: {
            profilePhotoKey: uploaded.key,
            updatedAt: new Date(),
          },
        });
      await appendAuditEvent(tx, {
        actorUserId: actor.userId,
        action: "customer.profile_photo.updated",
        entityType: "customer_profile",
        entityId: actor.userId,
        metadata: { contentType: file.type, sizeBytes: file.size },
      });
    });
  } catch (error) {
    await deletePetObject(uploaded.key);
    throw error;
  }

  if (existing?.profilePhotoKey) {
    await deletePetObject(existing.profilePhotoKey);
  }
}
