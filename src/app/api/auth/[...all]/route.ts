import { handleAuthRequest } from "@/modules/auth/server/route-handler";

export const GET = (request: Request) => handleAuthRequest("GET", request);
export const POST = (request: Request) => handleAuthRequest("POST", request);
export const PATCH = (request: Request) => handleAuthRequest("PATCH", request);
export const PUT = (request: Request) => handleAuthRequest("PUT", request);
export const DELETE = (request: Request) =>
  handleAuthRequest("DELETE", request);
