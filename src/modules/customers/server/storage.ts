import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

export type StorageConfig = {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export class StorageConfigurationError extends Error {
  constructor() {
    super("Konfigurasi penyimpanan objek belum tersedia.");
    this.name = "StorageConfigurationError";
  }
}

function getStorageConfig(): StorageConfig {
  const endpoint = process.env.STORAGE_ENDPOINT;
  const region = process.env.STORAGE_REGION;
  const bucket = process.env.STORAGE_BUCKET;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY;
  const secretAccessKey = process.env.STORAGE_SECRET_KEY;

  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new StorageConfigurationError();
  }

  return {
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
  };
}

function createStorageClient(config: StorageConfig): S3Client {
  return new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export function createPetObjectKey(
  petId: string,
  kind: "photo" | "supporting_document",
  fileName: string,
): string {
  const extension = fileName.split(".").pop()?.toLowerCase() || "bin";
  return `pets/${petId}/${kind}/${randomUUID()}.${extension}`;
}

export function createCustomerObjectKey(
  userId: string,
  fileName: string,
): string {
  const extension = fileName.split(".").pop()?.toLowerCase() || "bin";
  return `customers/${userId}/profile/${randomUUID()}.${extension}`;
}

export async function uploadCustomerProfilePhoto(input: {
  userId: string;
  fileName: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  body: Uint8Array;
}): Promise<{ key: string }> {
  const config = getStorageConfig();
  const client = createStorageClient(config);
  const key = createCustomerObjectKey(input.userId, input.fileName);
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: input.body,
      ContentType: input.contentType,
      Metadata: { customerUserId: input.userId, kind: "profile_photo" },
    }),
  );
  return { key };
}

export async function uploadPetObject(input: {
  petId: string;
  kind: "photo" | "supporting_document";
  fileName: string;
  contentType: string;
  body: Uint8Array;
}): Promise<{ key: string; bucket: string }> {
  const config = getStorageConfig();
  const client = createStorageClient(config);
  const key = createPetObjectKey(input.petId, input.kind, input.fileName);

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: input.body,
      ContentType: input.contentType,
      Metadata: {
        petId: input.petId,
        kind: input.kind,
      },
    }),
  );

  return { key, bucket: config.bucket };
}

export async function deletePetObject(key: string): Promise<void> {
  const config = getStorageConfig();
  const client = createStorageClient(config);
  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }),
  );
}

export async function createPetObjectDownloadUrl(
  key: string,
  fileName: string,
  contentType: string,
): Promise<string> {
  const config = getStorageConfig();
  const client = createStorageClient(config);
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
      ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      ResponseContentType: contentType,
    }),
    { expiresIn: 300 },
  );
}
