import { getTestInstance } from "better-auth/test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAuthOptions } from "./auth-options";
import type { AuthEmailMessage } from "./email";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Better Auth integration", () => {
  it("allows customer registration and sends verification before session access", async () => {
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
    vi.stubEnv(
      "BETTER_AUTH_SECRET",
      "petora-test-secret-that-is-long-enough-123",
    );

    const sentMessages: AuthEmailMessage[] = [];
    const registeredUsers: { id: string; email: string }[] = [];
    const { client } = await getTestInstance(
      createAuthOptions({
        sendEmail: async (message) => {
          sentMessages.push(message);
        },
        onUserCreated: async (user) => {
          registeredUsers.push(user);
        },
      }),
      { disableTestUser: true, testWith: "sqlite" },
    );

    const registration = await client.signUp.email({
      name: "Pelanggan Uji",
      email: "customer@example.test",
      password: "secure-password-123",
    });

    expect(registration.error).toBeNull();
    expect(registration.data?.user.emailVerified).toBe(false);
    expect(registeredUsers).toHaveLength(1);
    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0]?.subject).toBe("Verifikasi email PETORA");
    expect(sentMessages[0]?.actionUrl).toContain("/api/auth/verify-email");

    const minimumPasswordRegistration = await client.signUp.email({
      name: "Pelanggan Uji Minimum",
      email: "minimum@example.test",
      password: "pass1234",
    });

    expect(minimumPasswordRegistration.error).toBeNull();

    const signIn = await client.signIn.email({
      email: "customer@example.test",
      password: "secure-password-123",
    });

    expect(signIn.error).not.toBeNull();

    const resetRequest = await client.requestPasswordReset({
      email: "customer@example.test",
      redirectTo: "http://localhost:3000/auth/reset-password",
    });

    expect(resetRequest.error).toBeNull();
    expect(sentMessages).toHaveLength(3);
    expect(sentMessages[2]?.subject).toBe("Atur ulang kata sandi PETORA");
    expect(sentMessages[2]?.actionUrl).toContain("/api/auth/reset-password/");
  });
});
