import { expect, test } from "playwright/test";

test("customer sign-up displays a rejected registration response", async ({
  page,
}) => {
  await page.route("**/api/auth/sign-up/email", async (route) => {
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Alamat email sudah digunakan.",
        code: "USER_ALREADY_EXISTS",
      }),
    });
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Daftar" }).click();
  await expect(
    page.getByRole("heading", { name: "Buat akun pelanggan" }),
  ).toBeVisible();
  await page.getByLabel("Nama lengkap").fill("Pelanggan Uji");
  await page.getByLabel("Email").fill("customer@example.test");
  await page.getByLabel("Kata sandi").fill("secure-password-123");
  await page.getByRole("button", { name: "Buat akun" }).click();

  await expect(
    page.getByText("Alamat email sudah digunakan.", { exact: true }),
  ).toBeVisible();
});

test("password reset shows the generic success response", async ({ page }) => {
  await page.route("**/api/auth/request-password-reset", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: true,
        message: "Reset email sent",
      }),
    });
  });

  await page.goto("/auth/forgot-password");
  await page.getByLabel("Email").fill("customer@example.test");
  await page.getByRole("button", { name: "Kirim tautan reset" }).click();

  await expect(page.getByRole("status")).toHaveText(
    "Jika email terdaftar, tautan reset kata sandi akan dikirim.",
  );
});
