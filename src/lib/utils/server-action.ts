import { ZodError } from "zod";
import type { ActionState } from "@/modules/auth/domain/action-state";

export async function runServerAction(
  successMessage: string,
  operation: () => Promise<unknown>,
  isHandledError: (error: unknown) => error is Error,
): Promise<ActionState> {
  try {
    await operation();
    return { status: "success", message: successMessage };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        status: "error",
        message: "Periksa kembali data yang dimasukkan.",
      };
    }
    if (isHandledError(error)) {
      return { status: "error", message: error.message };
    }
    throw error;
  }
}
