import { redirect } from "next/navigation";
import { AccessDeniedPage } from "@/components/access-denied-page";
import { AccessDeniedError } from "@/modules/auth/server/authorization";

export function getCustomerAccessErrorPage(error: unknown) {
  if (!(error instanceof AccessDeniedError)) return null;
  if (error.status === 401) redirect("/auth/sign-in");
  return <AccessDeniedPage message={error.message} />;
}
