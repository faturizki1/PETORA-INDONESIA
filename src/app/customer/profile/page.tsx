import { Suspense } from "react";
import { RouteLoading } from "@/components/route-loading";
import {
  CustomerProfileForm,
  CustomerProfilePhotoForm,
} from "@/modules/customers/components/customer-profile-form";
import { getCustomerAccessErrorPage } from "@/modules/customers/server/access-error";
import { getCustomerProfile } from "@/modules/customers/services/customer-profile";

export default function CustomerProfilePage() {
  return (
    <Suspense fallback={<RouteLoading label="Memuat profil pelanggan..." />}>
      <CustomerProfileContent />
    </Suspense>
  );
}

async function CustomerProfileContent() {
  let profile: Awaited<ReturnType<typeof getCustomerProfile>>;
  try {
    profile = await getCustomerProfile();
  } catch (error) {
    const accessErrorPage = getCustomerAccessErrorPage(error);
    if (accessErrorPage) return accessErrorPage;
    throw error;
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold text-[#31906a]">PORTAL PELANGGAN</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Profil saya</h1>
      </header>
      <div className="mb-6">
        <CustomerProfilePhotoForm />
      </div>
      <CustomerProfileForm profile={profile} />
    </main>
  );
}
