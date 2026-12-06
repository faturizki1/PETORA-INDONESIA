import { getPetDocumentDownload } from "@/modules/customers/services/pet-documents";

export async function GET(
  _request: Request,
  context: { params: Promise<{ documentId: string }> },
) {
  const { documentId } = await context.params;
  const url = new URL(
    _request.url,
  );
  const branchId = url.searchParams.get("branchId") ?? undefined;
  const downloadUrl = await getPetDocumentDownload(documentId, branchId);
  return Response.redirect(downloadUrl, 302);
}
