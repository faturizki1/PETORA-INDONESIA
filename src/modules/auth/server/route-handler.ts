import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "./auth";

export type AuthHttpMethod = keyof ReturnType<typeof toNextJsHandler>;

export function handleAuthRequest(
  method: AuthHttpMethod,
  request: Request,
): Promise<Response> {
  return toNextJsHandler(getAuth())[method](request);
}
