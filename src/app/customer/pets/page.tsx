import { Suspense } from "react";
import { RouteLoading } from "@/components/route-loading";
import { PetForm } from "@/modules/customers/components/pet-form";
import {
  DeletePetDocumentForm,
  PetDocumentForm,
} from "@/modules/customers/components/pet-document-form";
import { getCustomerAccessErrorPage } from "@/modules/customers/server/access-error";
import {
  ArchivePetForm,
  RevokePetShareForm,
  SharePetForm,
} from "@/modules/customers/components/pet-sharing-forms";
import {
  listActiveBranches,
  listCustomerPets,
} from "@/modules/customers/services/pets";
import { listPetDocuments } from "@/modules/customers/services/pet-documents";

export default function CustomerPetsPage() {
  return (
    <Suspense fallback={<RouteLoading label="Memuat hewan..." />}>
      <CustomerPetsContent />
    </Suspense>
  );
}

async function CustomerPetsContent() {
  let pets: Awaited<ReturnType<typeof listCustomerPets>>;
  let branches: Awaited<ReturnType<typeof listActiveBranches>>;

  try {
    [pets, branches] = await Promise.all([
      listCustomerPets(),
      listActiveBranches(),
    ]);
    const documents = await Promise.all(
      pets.map((pet) => listPetDocuments(pet.id)),
    );
    return renderCustomerPets(pets, branches, documents);
  } catch (error) {
    const accessErrorPage = getCustomerAccessErrorPage(error);
    if (accessErrorPage) return accessErrorPage;
    throw error;
  }

}

function renderCustomerPets(
  pets: Awaited<ReturnType<typeof listCustomerPets>>,
  branches: Awaited<ReturnType<typeof listActiveBranches>>,
  documentsByPet: Awaited<ReturnType<typeof listPetDocuments>>[],
) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">PORTAL PELANGGAN</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Hewan saya</h1>
        <p className="mt-2 text-sm text-[#668076]">
          Data kesehatan di sini dilaporkan pemilik dan bukan rekam medis klinis.
        </p>
      </header>

      <section className="mb-10">
        <h2 className="mb-4 text-xl font-semibold">Daftarkan hewan</h2>
        <PetForm />
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Hewan terdaftar</h2>
        {pets.length ? (
          pets.map((pet, index) => (
            <article
              className="space-y-5 rounded-2xl border border-[#d6e2d9] bg-[#fbfdfb] p-5"
              key={pet.id}
            >
              <h3 className="text-lg font-semibold">{pet.name}</h3>
              <PetForm pet={pet} />
              <div className="space-y-3 rounded-xl bg-white p-4">
                <h4 className="font-semibold">Foto dan dokumen pendukung</h4>
                <PetDocumentForm petId={pet.id} />
                {documentsByPet[index]?.length ? (
                  <ul className="space-y-2">
                    {documentsByPet[index].map((document) => (
                      <li
                        className="flex flex-wrap items-center justify-between gap-3"
                        key={document.id}
                      >
                        <a
                          className="text-sm font-medium text-[#24765c] hover:underline"
                          href={`/api/pet-documents/${document.id}`}
                        >
                          Unduh {document.name}
                        </a>
                        <DeletePetDocumentForm document={document} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#668076]">
                    Belum ada foto atau dokumen pendukung.
                  </p>
                )}
              </div>
              <div className="space-y-3 rounded-xl bg-white p-4">
                <h4 className="font-semibold">Pembagian ke cabang</h4>
                {pet.shares.length ? (
                  <ul className="space-y-3">
                    {pet.shares.map((share) => (
                      <li
                        className="flex flex-wrap items-center justify-between gap-3 text-sm"
                        key={share.branchId}
                      >
                        <span>
                          {share.organizationName} — {share.branchName}
                        </span>
                        <RevokePetShareForm
                          branchId={share.branchId}
                          petId={pet.id}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#668076]">
                    Profil belum dibagikan ke cabang mana pun.
                  </p>
                )}
                <SharePetForm branches={branches} petId={pet.id} />
              </div>
              <ArchivePetForm petId={pet.id} />
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] bg-white p-8 text-sm text-[#668076]">
            Belum ada hewan terdaftar. Gunakan formulir di atas untuk memulai.
          </div>
        )}
      </section>
    </main>
  );
}
