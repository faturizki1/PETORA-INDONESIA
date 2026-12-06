import { describe, expect, it } from "vitest";
import {
  createOrganizationSchema,
  setOrganizationStatusSchema,
} from "./access-control";
import { setBranchStatusSchema } from "./branch-status";

describe("organization and branch validation", () => {
  it("normalizes the invited owner email and rejects malformed slugs", () => {
    const valid = createOrganizationSchema.safeParse({
      name: "Klinik Hewan",
      slug: "klinik-hewan",
      ownerEmail: "OWNER@EXAMPLE.TEST",
    });

    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.ownerEmail).toBe("owner@example.test");
    }

    expect(
      createOrganizationSchema.safeParse({
        name: "Klinik Hewan",
        slug: "Klinik Hewan",
        ownerEmail: "owner@example.test",
      }).success,
    ).toBe(false);
  });

  it("accepts only supported organization and branch status transitions", () => {
    const organizationId = "62ea13e0-6230-45c9-90d5-5f71d16ab344";

    expect(
      setOrganizationStatusSchema.safeParse({
        organizationId,
        status: "suspended",
      }).success,
    ).toBe(true);
    expect(
      setOrganizationStatusSchema.safeParse({
        organizationId,
        status: "deleted",
      }).success,
    ).toBe(false);
    expect(
      setBranchStatusSchema.safeParse({
        branchId: organizationId,
        status: "inactive",
      }).success,
    ).toBe(true);
  });
});
