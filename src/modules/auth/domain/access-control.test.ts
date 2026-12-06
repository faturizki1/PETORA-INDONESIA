import { describe, expect, it } from "vitest";
import {
  isPermissionGranted,
  type PermissionGrant,
  type RoleAssignment,
} from "./access-control";

describe("server permission policy", () => {
  it("limits platform owner bypass to platform administration", () => {
    const assignments: RoleAssignment[] = [
      { roleKey: "platform_owner", scopeKey: "platform" },
    ];

    expect(
      isPermissionGranted(
        assignments,
        [],
        "platform:organizations:manage",
        "platform",
      ),
    ).toBe(true);
    expect(
      isPermissionGranted(
        assignments,
        [],
        "platform:accounts:manage",
        "platform",
      ),
    ).toBe(false);
    expect(
      isPermissionGranted(
        assignments,
        [],
        "platform:roles:manage",
        "platform",
      ),
    ).toBe(false);
    expect(
      isPermissionGranted(
        assignments,
        [],
        "medical-records:read",
        "organization:org-1",
      ),
    ).toBe(false);
  });

  it("limits business owner defaults to access management in its organization", () => {
    const assignments: RoleAssignment[] = [
      { roleKey: "business_owner", scopeKey: "organization:org-1" },
    ];

    expect(
      isPermissionGranted(
        assignments,
        [],
        "organizations:roles:manage",
        "organization:org-1",
      ),
    ).toBe(true);
    expect(
      isPermissionGranted(
        assignments,
        [],
        "organizations:roles:manage",
        "organization:org-2",
      ),
    ).toBe(false);
    expect(
      isPermissionGranted(
        assignments,
        [],
        "platform:branches:manage",
        "platform",
      ),
    ).toBe(false);
  });

  it("requires a matching scoped assignment for explicit grants", () => {
    const assignments: RoleAssignment[] = [
      { roleKey: "veterinarian", scopeKey: "branch:branch-1" },
    ];
    const grants: PermissionGrant[] = [
      {
        roleKey: "veterinarian",
        scopeKey: "branch:branch-1",
        permissionKey: "medical-records:read",
      },
    ];

    expect(
      isPermissionGranted(
        assignments,
        grants,
        "medical-records:read",
        "branch:branch-1",
      ),
    ).toBe(true);
    expect(
      isPermissionGranted(
        assignments,
        grants,
        "medical-records:read",
        "branch:branch-2",
      ),
    ).toBe(false);
  });

  it("keeps pet access deny-by-default and bound to the granted branch", () => {
    const assignments: RoleAssignment[] = [
      { roleKey: "veterinarian", scopeKey: "branch:branch-1" },
    ];
    const grants: PermissionGrant[] = [
      {
        roleKey: "veterinarian",
        scopeKey: "branch:branch-1",
        permissionKey: "pets:update",
      },
    ];

    expect(
      isPermissionGranted([], [], "pets:read", "branch:branch-1"),
    ).toBe(false);
    expect(
      isPermissionGranted(
        assignments,
        grants,
        "pets:update",
        "branch:branch-1",
      ),
    ).toBe(true);
    expect(
      isPermissionGranted(
        assignments,
        grants,
        "pets:update",
        "branch:branch-2",
      ),
    ).toBe(false);
    expect(
      isPermissionGranted(
        assignments,
        grants,
        "pets:read",
        "branch:branch-1",
      ),
    ).toBe(false);
  });
});
