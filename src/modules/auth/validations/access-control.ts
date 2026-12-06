import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const normalizedEmailSchema = z
  .string()
  .trim()
  .email()
  .transform((email) => email.toLowerCase());

export const branchIdSchema = z.string().uuid();

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  ownerEmail: normalizedEmailSchema,
});

export const setOrganizationStatusSchema = z.object({
  organizationId: z.string().uuid(),
  status: z.enum(["active", "suspended"]),
});

export const createBranchSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
});

export const createInvitationSchema = z.object({
  email: normalizedEmailSchema,
  organizationId: z.string().uuid(),
  roleId: z.string().uuid(),
  branchId: z.string().uuid().optional(),
});

export const createRoleSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  key: slugSchema,
  scope: z.enum(["organization", "branch"]),
});

export const setRolePermissionsSchema = z.object({
  organizationId: z.string().uuid(),
  roleId: z.string().uuid(),
  permissionKeys: z
    .array(
      z
        .string()
        .regex(/^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*){1,2}$/),
    )
    .max(100),
});

export const acceptInvitationSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});

export const revokeInvitationSchema = z.object({
  invitationId: z.string().uuid(),
  organizationId: z.string().uuid(),
});

export const removeOrganizationMemberSchema = z.object({
  organizationId: z.string().uuid(),
  userId: z.string().min(1).max(255),
});

export const removeBranchMemberSchema = z.object({
  branchId: z.string().uuid(),
  userId: z.string().min(1).max(255),
});
