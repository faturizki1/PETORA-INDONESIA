import { AuthForm } from "@/modules/auth/components/auth-form";

export default function ForgotPasswordPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#f6faf6] px-4 py-12">
      <AuthForm mode="forgot-password" />
    </main>
  );
}
