import { Suspense } from "react";
import { RouteLoading } from "@/components/route-loading";
import { PetForm } from "@/modules/customers/components/pet-form";
import { getCustomerAccessErrorPage } from "@/modules/customers/server/access-error";
import { listBranchSharedPets } from "@/modules/customers/services/pets";
import { listBranchPetDocuments } from "@/modules/customers/services/pet-documents";

type BranchPetsPageProps = {
  params: Promise<{ branchId: string }>;
};

export default function BranchPetsPage({ params }: BranchPetsPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat hewan yang dibagikan..." />}>
      <BranchPetsContent params={params} />
    </Suspense>
  );
}

async function BranchPetsContent({ params }: BranchPetsPageProps) {
  const { branchId } = await params;
  let pets: Awaited<ReturnType<typeof listBranchSharedPets>>;
  try {
    pets = await listBranchSharedPets(branchId);
    const documents = await Promise.all(
      pets.map((pet) => listBranchPetDocuments(pet.id, branchId)),
    );
    return renderBranchPets(branchId, pets, documents);
  } catch (error) {
    const accessErrorPage = getCustomerAccessErrorPage(error);
    if (accessErrorPage) return accessErrorPage;
    throw error;
  }

}

function renderBranchPets(
  branchId: string,
  pets: Awaited<ReturnType<typeof listBranchSharedPets>>,
  documentsByPet: Awaited<ReturnType<typeof listBranchPetDocuments>>[],
) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">DATA HEWAN CABANG</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Profil yang dibagikan pelanggan
        </h1>
      </header>
      {pets.length ? (
        <div className="space-y-6">
          {pets.map((pet, index) => (
            <article
              className="space-y-4 rounded-2xl border border-[#d6e2d9] bg-white p-5"
              key={pet.id}
            >
              <div>
                <h2 className="text-lg font-semibold">{pet.name}</h2>
                <p className="mt-1 text-sm text-[#668076]">
                  Pemilik: {pet.ownerName}
                </p>
              </div>
              <PetForm branchId={branchId} pet={pet} />
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Dokumen pendukung</h3>
                {documentsByPet[index]?.length ? (
                  <ul className="space-y-2">
                    {documentsByPet[index].map((document) => (
                      <li key={document.id}>
                        <a
                          className="text-sm font-medium text-[#24765c] hover:underline"
                          href={`/api/pet-documents/${document.id}?branchId=${branchId}`}
                        >
                          Unduh {document.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#668076]">
                    Belum ada dokumen pendukung.
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
          Belum ada profil hewan yang dibagikan ke cabang ini.
        </div>
      )}
    </main>
  );
}
