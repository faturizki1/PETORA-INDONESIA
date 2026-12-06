import { z } from "zod";
import { branchIdSchema } from "./access-control";

export const setBranchStatusSchema = z.object({
  branchId: branchIdSchema,
  status: z.enum(["active", "inactive"]),
});
