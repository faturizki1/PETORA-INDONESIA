import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RouteLoading } from "@/components/route-loading";
import { PageHeader } from "@/components/page-header";
import { AccessDeniedError } from "@/modules/auth/server/authorization";
import { BookAppointmentForm } from "@/modules/services/components/appointment-form";
import {
  RescheduleAppointmentForm,
} from "@/modules/services/components/appointment-form";
import { listCustomerAppointments, listBookableServices } from "@/modules/services/services/queries";
import { listActiveBranches, listCustomerPets } from "@/modules/customers";

type CustomerAppointmentsPageProps = {
  searchParams: Promise<{ organizationId?: string; branchId?: string }>;
};

export default function CustomerAppointmentsPage(props: CustomerAppointmentsPageProps) {
  return (
    <Suspense fallback={<RouteLoading label="Memuat janji temu..." />}>
      <CustomerAppointmentsContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function CustomerAppointmentsContent({
  searchParams,
}: CustomerAppointmentsPageProps) {
  const { organizationId, branchId } = await searchParams;
  let appointments: Awaited<ReturnType<typeof listCustomerAppointments>>;
  let pets: Awaited<ReturnType<typeof listCustomerPets>> = [];
  let services: Awaited<ReturnType<typeof listBookableServices>> = [];
  let branches: Awaited<ReturnType<typeof listActiveBranches>> = [];

  try {
    [appointments, branches, pets] = await Promise.all([
      listCustomerAppointments(),
      listActiveBranches(),
      listCustomerPets(),
    ]);
    if (organizationId && branchId) {
      services = await listBookableServices(organizationId, branchId);
    }
  } catch (error) {
    if (error instanceof AccessDeniedError && error.status === 401) {
      redirect("/auth/sign-in");
    }
    throw error;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <PageHeader eyebrow="JANJI TEMU" title="Booking layanan" />
      {organizationId && branchId ? (
        <BookAppointmentForm
          branchId={branchId}
          organizationId={organizationId}
          pets={pets.filter((pet) =>
            pet.shares.some((share) => share.branchId === branchId),
          )}
          services={services}
        />
      ) : (
        <div className="rounded-2xl border border-[#e1e9e1] bg-white p-5">
          <h2 className="font-semibold">Pilih cabang</h2>
          {branches.length ? (
            <ul className="mt-3 space-y-2">
              {branches.map((branch) => (
                <li key={branch.id}>
                  <a
                    className="text-sm font-medium text-[#24765c] hover:underline"
                    href={`/customer/appointments?organizationId=${branch.organizationId}&branchId=${branch.id}`}
                  >
                    {branch.organizationName} — {branch.name}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[#668076]">Belum ada cabang aktif.</p>
          )}
        </div>
      )}
      <section className="mt-10 space-y-4">
        <h2 className="text-xl font-semibold">Janji temu saya</h2>
        {appointments.length ? (
          appointments.map((appointment) => (
            <article className="rounded-2xl border border-[#e1e9e1] bg-white p-5" key={appointment.id}>
              <h3 className="font-semibold">{appointment.petName}</h3>
              <p className="mt-1 text-sm text-[#668076]">{appointment.status}</p>
              <p className="mt-1 text-sm">{appointment.startAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              {appointment.status === "pending" || appointment.status === "confirmed" ? (
                <div className="mt-4">
                  <RescheduleAppointmentForm appointmentId={appointment.id} />
                </div>
              ) : null}
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-[#cad9ce] p-8 text-sm text-[#668076]">
            Belum ada janji temu.
          </div>
        )}
      </section>
    </main>
  );
}
