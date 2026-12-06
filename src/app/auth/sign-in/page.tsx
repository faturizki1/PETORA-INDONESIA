import { AuthForm } from "@/modules/auth/components/auth-form";

export default function SignInPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#f6faf6] px-4 py-12">
      <AuthForm mode="sign-in" />
    </main>
  );
}
