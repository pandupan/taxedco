import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";

test("profile changes persist and storage readiness is honest", async ({
  page,
}) => {
  await page.goto("/masuk");
  await page
    .getByLabel("Email", { exact: true })
    .fill(process.env.DEMO_USER_EMAIL!);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill(process.env.DEMO_USER_PASSWORD!);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/dashboard/profil");
  await page.getByLabel("Nama lengkap", { exact: true }).fill("Peserta Demo");
  await page
    .getByLabel("Perusahaan / instansi", { exact: true })
    .fill("Perusahaan Contoh");
  await page
    .getByRole("button", { name: "Simpan perubahan", exact: true })
    .click();
  await expect(
    page
      .getByRole("main")
      .getByText("Profil berhasil disimpan.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByLabel("Perusahaan / instansi", { exact: true }),
  ).toHaveValue("Perusahaan Contoh");
  const config = await page.request.get("/api/media");
  expect(config.status()).toBe(200);
  if (!(await config.json()).enabled) {
    await expect(
      page.getByLabel("Unggah foto profil", { exact: true }),
    ).toBeDisabled();
    const failedUpload = await page.request.post("/api/media", {
      headers: { Origin: "http://localhost:3000" },
      multipart: {
        kind: "avatar",
        file: {
          name: "example.png",
          mimeType: "image/png",
          buffer: Buffer.from("invalid"),
        },
      },
    });
    expect(failedUpload.status()).toBe(503);
  }
});

test("media upload rejects anonymous and cross-origin requests", async ({
  request,
}) => {
  const crossOrigin = await request.post("/api/media", {
    headers: { Origin: "https://untrusted.example" },
  });
  expect(crossOrigin.status()).toBe(403);
  const anonymous = await request.post("/api/media", {
    headers: { Origin: "http://localhost:3000" },
  });
  expect(anonymous.status()).toBe(401);
});

test("registration validates names and ignores a forged administrator role", async ({
  page,
}) => {
  const request = page.request;
  const suffix = randomBytes(6).toString("hex");
  const password = randomBytes(18).toString("base64url");
  const invalid = await request.post("/api/auth/sign-up/email", {
    headers: { Origin: "http://localhost:3000" },
    data: { name: "x", email: `qa-invalid-${suffix}@taxedco.test`, password },
  });
  expect(invalid.status()).toBe(400);
  const attempt = await request.post("/api/auth/sign-up/email", {
    headers: { Origin: "http://localhost:3000" },
    data: {
      name: "QA Role Guard",
      email: `qa-role-${suffix}@taxedco.test`,
      password,
      role: "ADMIN",
    },
  });
  expect(attempt.status()).toBe(200);
  expect((await attempt.json()).user.role).toBe("USER");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Ringkasan pembelajaran", exact: true }),
  ).toHaveCount(0);
});
