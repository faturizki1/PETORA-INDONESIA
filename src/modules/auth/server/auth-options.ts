import { twoFactor } from "better-auth/plugins/two-factor";
import { z } from "zod";
import type { registerCustomerRole } from "./register-customer";
import { sendAuthEmail } from "./email";

const authEnvironmentSchema = z.object({
  APP_URL: z.string().url(),
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
});

type AuthOptionsDependencies = {
  sendEmail?: typeof sendAuthEmail;
  onUserCreated?: typeof registerCustomerRole;
};

export function createAuthOptions(
  dependencies: AuthOptionsDependencies = {},
) {
  const { APP_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } =
    authEnvironmentSchema.parse(process.env);
  const sendEmail = dependencies.sendEmail ?? sendAuthEmail;
  const onUserCreated =
    dependencies.onUserCreated ??
    (async (user) => {
      const { registerCustomerRole } = await import("./register-customer");
      await registerCustomerRole(user);
    });

  return {
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    trustedOrigins: [APP_URL],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 30 * 60,
      sendResetPassword: ({ user, url }: { user: { email: string }; url: string }) =>
        sendEmail({
          to: user.email,
          subject: "Atur ulang kata sandi PETORA",
          actionUrl: url,
          body: "Gunakan tautan berikut untuk mengatur ulang kata sandi akun PETORA.",
        }),
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      expiresIn: 30 * 60,
      sendVerificationEmail: ({
        user,
        url,
      }: {
        user: { email: string };
        url: string;
      }) =>
        sendEmail({
          to: user.email,
          subject: "Verifikasi email PETORA",
          actionUrl: url,
          body: "Verifikasi alamat email untuk mengaktifkan akun PETORA.",
        }),
    },
    plugins: [twoFactor({ issuer: "PETORA INDONESIA" })],
    databaseHooks: {
      user: {
        create: {
          after: onUserCreated,
        },
      },
    },
  };
}
