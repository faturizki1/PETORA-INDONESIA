import type { RoleScope } from "./types";

export const systemRoles = [
  { key: "platform_owner", name: "Platform Owner", scope: "platform" },
  { key: "super_admin", name: "Super Admin", scope: "platform" },
  { key: "business_owner", name: "Business Owner", scope: "organization" },
  { key: "business_admin", name: "Business Admin", scope: "organization" },
  { key: "branch_manager", name: "Branch Manager", scope: "branch" },
  { key: "operations_manager", name: "Operations Manager", scope: "branch" },
  { key: "veterinarian", name: "Veterinarian", scope: "branch" },
  { key: "veterinary_assistant", name: "Veterinary Assistant", scope: "branch" },
  { key: "groomer", name: "Groomer", scope: "branch" },
  { key: "boarding_staff", name: "Boarding Staff", scope: "branch" },
  { key: "cashier", name: "Cashier", scope: "branch" },
  { key: "inventory_staff", name: "Inventory Staff", scope: "branch" },
  { key: "warehouse_staff", name: "Warehouse Staff", scope: "branch" },
  { key: "procurement_staff", name: "Procurement Staff", scope: "branch" },
  { key: "finance_staff", name: "Finance Staff", scope: "branch" },
  { key: "accountant", name: "Accountant", scope: "branch" },
  { key: "marketing_staff", name: "Marketing Staff", scope: "branch" },
  { key: "customer_service", name: "Customer Service", scope: "branch" },
  { key: "customer", name: "Customer", scope: "platform" },
] as const satisfies readonly {
  key: string;
  name: string;
  scope: RoleScope;
}[];

export type SystemRoleKey = (typeof systemRoles)[number]["key"];

export const permissionCatalog = [
  {
    key: "platform:organizations:manage",
    description: "Create and manage organizations across the platform.",
  },
  {
    key: "platform:branches:manage",
    description: "Create and manage branches and their memberships.",
  },
  {
    key: "organizations:members:manage",
    description: "Manage organization membership and staff invitations.",
  },
  {
    key: "organizations:roles:manage",
    description: "Create and manage organization roles.",
  },
  {
    key: "organizations:permissions:manage",
    description: "Grant and revoke permissions on organization roles.",
  },
  {
    key: "pets:read",
    description: "Read pet profiles explicitly shared with the branch.",
  },
  {
    key: "pets:update",
    description: "Update pet profiles explicitly shared with the branch.",
  },
  {
    key: "services:manage",
    description: "Create and manage pet-care services in a branch.",
  },
  {
    key: "appointments:manage",
    description: "Confirm, reschedule, check in, and complete appointments in a branch.",
  },
  {
    key: "appointments:book",
    description: "Book an appointment as a customer.",
  },
  {
    key: "products:manage",
    description: "Create and manage product catalog data in an organization.",
  },
  {
    key: "inventory:manage",
    description: "Adjust, reserve, transfer, and reconcile branch inventory.",
  },
  {
    key: "warehouses:manage",
    description: "Create and manage warehouses and warehouse locations.",
  },
  {
    key: "orders:manage",
    description: "Manage and fulfill orders in a branch.",
  },
  {
    key: "payments:manage",
    description: "Post and reverse branch payments.",
  },
  {
    key: "shipping:manage",
    description: "Manage manual shipping status and tracking.",
  },
  {
    key: "pos:operate",
    description: "Operate a POS session and create cash transactions.",
  },
  {
    key: "medical-records:read",
    description: "Read protected pet medical records.",
  },
  {
    key: "medical-records:write",
    description: "Create and draft pet medical records.",
  },
  {
    key: "medical-records:finalize",
    description: "Finalize pet medical records.",
  },
  {
    key: "vaccinations:manage",
    description: "Manage vaccination records.",
  },
  {
    key: "medications:manage",
    description: "Manage medication prescriptions.",
  },
  {
    key: "grooming:manage",
    description: "Manage grooming records and limited health notes.",
  },
  {
    key: "boarding:manage",
    description: "Manage boarding reservations and logs.",
  },
  {
    key: "accounting:manage",
    description: "Manage chart of accounts and post journals.",
  },
  {
    key: "finance:manage",
    description: "Manage finance records and financial adjustments.",
  },
  {
    key: "procurement:manage",
    description: "Manage suppliers, purchase requests, orders, and receipts.",
  },
  {
    key: "staff:manage",
    description: "Manage staff profiles and employment records.",
  },
  {
    key: "payroll:manage",
    description: "Record payroll periods and totals.",
  },
] as const;

export type PermissionKey = (typeof permissionCatalog)[number]["key"] | string;

const platformOwnerPermissions = new Set<PermissionKey>([
  "platform:organizations:manage",
  "platform:branches:manage",
  "organizations:members:manage",
  "organizations:roles:manage",
  "organizations:permissions:manage",
]);

const businessOwnerPermissions = new Set<PermissionKey>([
  "organizations:members:manage",
  "organizations:roles:manage",
  "organizations:permissions:manage",
]);

export type RoleAssignment = {
  roleKey: string;
  scopeKey: string;
};

export type PermissionGrant = {
  roleKey: string;
  scopeKey: string;
  permissionKey: string;
};

export function isPermissionGranted(
  assignments: readonly RoleAssignment[],
  grants: readonly PermissionGrant[],
  permissionKey: string,
  requestedScopeKey: string,
): boolean {
  const scopedAssignments = assignments.filter(
    (assignment) =>
      assignment.scopeKey === requestedScopeKey ||
      (assignment.roleKey === "platform_owner" &&
        assignment.scopeKey === "platform"),
  );

  if (
    scopedAssignments.some((assignment) => assignment.roleKey === "platform_owner") &&
    platformOwnerPermissions.has(permissionKey)
  ) {
    return true;
  }

  if (
    scopedAssignments.some(
      (assignment) =>
        assignment.roleKey === "business_owner" &&
        assignment.scopeKey === requestedScopeKey &&
        requestedScopeKey.startsWith("organization:"),
    ) &&
    businessOwnerPermissions.has(permissionKey)
  ) {
    return true;
  }

  return grants.some(
    (grant) =>
      grant.permissionKey === permissionKey &&
      scopedAssignments.some(
        (assignment) =>
          assignment.roleKey === grant.roleKey &&
          assignment.scopeKey === grant.scopeKey,
      ),
  );
}
