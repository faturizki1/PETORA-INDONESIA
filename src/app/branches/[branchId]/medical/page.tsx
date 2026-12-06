import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { RouteLoading } from "@/components/route-loading";
import { loadBranchData } from "@/lib/utils/load-authorized";
import {
  BoardingLogForm,
  BoardingForm,
  CorrectMedicalRecordForm,
  CreateMedicalRecordForm,
  FinalizeMedicalRecordForm,
  GroomingForm,
  MedicationForm,
  UpdateMedicalRecordForm,
  VaccinationForm,
} from "@/modules/medical/components/medical-form";
import {
  listBranchCareRecords,
  listBranchMedicalRecords,
} from "@/modules/medical/services/queries";

export default function BranchMedicalPage(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat modul medis cabang..." />}>
      <BranchMedicalContent {...props} />
    </Suspense>
  );
}

async function BranchMedicalContent(props: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const loaded = await loadBranchData(props, async (organizationId, branchId) =>
    Promise.all([
      listBranchMedicalRecords(organizationId, branchId),
      listBranchCareRecords(organizationId, branchId),
    ]),
  );
  if ("error" in loaded) return loaded.error;
  const {
    data: [medicalRows, careRows],
    branchId,
    organizationId,
  } = loaded;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="MODUL MEDIS" title="Rekam medis dan perawatan" />
      <div className="grid gap-6 lg:grid-cols-2">
        <CreateMedicalRecordForm organizationId={organizationId} branchId={branchId} />
        <VaccinationForm organizationId={organizationId} branchId={branchId} />
        <MedicationForm organizationId={organizationId} branchId={branchId} />
        <GroomingForm organizationId={organizationId} branchId={branchId} />
        <BoardingForm organizationId={organizationId} branchId={branchId} />
      </div>
      <section className="mt-10 space-y-4">
        <h2 className="text-xl font-semibold">Rekam medis draft/finalized</h2>
        {medicalRows.length ? medicalRows.map((record) => (
          <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={record.id}>
            <p className="font-semibold">{record.petName} · {record.visitType}</p>
            <p className="mt-1 text-sm text-[#668076]">{record.status}</p>
            {record.status === "draft" ? (
              <div className="mt-4 space-y-3">
                <UpdateMedicalRecordForm recordId={record.id} />
                <FinalizeMedicalRecordForm recordId={record.id} />
              </div>
            ) : null}
            {record.status === "finalized" ? (
              <div className="mt-4">
                <CorrectMedicalRecordForm recordId={record.id} />
              </div>
            ) : null}
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada rekam medis.</div>
        )}
        <h2 className="pt-4 text-xl font-semibold">Perawatan dan boarding</h2>
        <p className="text-sm text-[#668076]">
          {careRows.vaccinationRows.length} vaksinasi, {careRows.medicationRows.length} obat, {careRows.groomingRows.length} grooming, {careRows.boardingRows.length} reservasi boarding.
        </p>
        {careRows.boardingRows.map((reservation) => (
          <div className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={reservation.id}>
            <p className="font-semibold">{reservation.petName} · Ruang {reservation.roomCode}</p>
            <div className="mt-3">
              <BoardingLogForm reservationId={reservation.id} />
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
