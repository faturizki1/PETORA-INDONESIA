import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { renderAccessDeniedError } from "./access-error";

export async function loadAuthorizedData<T>(
  operation: () => Promise<T>,
): Promise<{ data: T } | { error: ReactNode }> {
  try {
    return { data: await operation() };
  } catch (error) {
    const accessError = renderAccessDeniedError(error);
    if (accessError) return { error: accessError };
    throw error;
  }
}

async function getBranchContext(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const { branchId } = await props.params;
  const { organizationId } = await props.searchParams;
  if (!organizationId) redirect("/dashboard");
  return { branchId, organizationId };
}

export async function loadBranchData<T>(
  props: {
    params: Promise<{ branchId: string }>;
    searchParams: Promise<{ organizationId?: string }>;
  },
  operation: (organizationId: string, branchId: string) => Promise<T>,
) {
  const { branchId, organizationId } = await getBranchContext(props);
  const loaded = await loadAuthorizedData(() =>
    operation(organizationId, branchId),
  );
  if ("error" in loaded) return loaded;
  return {
    data: loaded.data,
    branchId,
    organizationId,
  };
}
