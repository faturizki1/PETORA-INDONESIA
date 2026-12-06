export type RoleScope = "platform" | "organization" | "branch";

export type AccessScope =
  | { kind: "platform" }
  | { kind: "organization"; organizationId: string }
  | {
      kind: "branch";
      organizationId: string;
      branchId: string;
    };
