import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import { PageHeader } from "@/components/page-header";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import {
  AppointmentStatusForm,
  RescheduleAppointmentForm,
} from "@/modules/services/components/appointment-form";
import { listBranchAppointments } from "@/modules/services/services/queries";

type BranchAppointmentsPageProps = {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ organizationId?: string }>;
};

export default function BranchAppointmentsPage(props: BranchAppointmentsPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat janji temu cabang..." />}>
      <BranchAppointmentsContent {...props} />
    </Suspense>
  );
}

async function BranchAppointmentsContent(props: BranchAppointmentsPageProps) {
  const { branchId } = await props.params;
  const { organizationId } = await props.searchParams;
  if (!organizationId) redirect("/dashboard");
  let appointmentRows: Awaited<ReturnType<typeof listBranchAppointments>>;
  try {
    appointmentRows = await listBranchAppointments(organizationId, branchId);
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="KALENDER CABANG" title="Janji temu" />
      {appointmentRows.length ? (
        <div className="space-y-4">
          {appointmentRows.map((appointment) => (
            <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={appointment.id}>
              <h2 className="font-semibold">{appointment.customerName} — {appointment.petName}</h2>
              <p className="mt-1 text-sm text-[#668076]">{appointment.status} · {appointment.startAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              {appointment.status === "pending" || appointment.status === "confirmed" ? (
                <div className="mt-4 space-y-4">
                  <RescheduleAppointmentForm appointmentId={appointment.id} />
                  <AppointmentStatusForm appointmentId={appointment.id} status={appointment.status} />
                </div>
              ) : null}
              {appointment.status === "checked_in" || appointment.status === "in_progress" ? (
                <div className="mt-4">
                  <AppointmentStatusForm appointmentId={appointment.id} status={appointment.status} />
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">Belum ada janji temu.</div>
      )}
    </main>
  );
}
