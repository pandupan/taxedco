import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "./test-fixtures";

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Buka menu akun" }).click();
  await page.getByRole("menuitem", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL("/");
}

async function answerDemoQuiz(page: Page) {
  const groups = page.getByRole("radiogroup");
  await expect(groups.first()).toBeVisible();
  const count = await groups.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    await groups.nth(index).getByRole("radio").nth(1).check();
  }
}

test("a new learner completes the gated course and receives an owner-only demo certificate", async ({
  page,
}, testInfo) => {
  const suffix = `${Date.now()}-${randomBytes(3).toString("hex")}`;
  const name = `Peserta Uji ${suffix}`;
  const email = `learner.e2e.${suffix}@example.test`;
  const password = `Taxedco-e2e-${randomBytes(12).toString("hex")}`;

  await page.goto("/daftar");
  await page.getByLabel("Nama lengkap", { exact: true }).fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Selamat belajar",
  );

  await page.goto("/kelas/dasar-perpajakan");
  await page
    .getByRole("button", { name: "Mulai belajar", exact: true })
    .click();
  await expect(page).toHaveURL(/\/belajar\/dasar-perpajakan$/);
  await expect(
    page.getByRole("heading", { name: "Pre-test: titik awal Anda" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Kirim pre-test" }),
  ).toBeDisabled();
  await expect(
    page.locator("aside[aria-label='Kurikulum kelas'] a[href*='?materi=']"),
  ).toHaveCount(0);
  await expect(
    page.locator("aside[aria-label='Kurikulum kelas'] a[href*='?tes=post']"),
  ).toHaveCount(0);

  await answerDemoQuiz(page);
  await page
    .getByRole("button", { name: "Kirim pre-test", exact: true })
    .click();
  await expect(
    page.locator("aside[aria-label='Kurikulum kelas'] a[href*='?materi=']"),
  ).toHaveCount(3);
  await page.reload();
  await expect(page.locator("iframe[title], video").first()).toBeVisible();

  const video = page.locator("video");
  await expect(video).toBeVisible();
  await expect
    .poll(
      async () =>
        video.evaluate((element) => {
          const media = element as HTMLVideoElement;
          return {
            metadataLoaded:
              Number.isFinite(media.duration) && media.duration > 0,
            hasFrame: media.videoWidth > 0 && media.videoHeight > 0,
            error: media.error?.code ?? null,
          };
        }),
      { timeout: 15_000 },
    )
    .toEqual({ metadataLoaded: true, hasFrame: true, error: null });
  const playbackStart = await video.evaluate(async (element) => {
    const media = element as HTMLVideoElement;
    media.muted = true;
    const start = media.currentTime;
    await media.play();
    return start;
  });
  await expect
    .poll(
      () =>
        video.evaluate((element) => (element as HTMLVideoElement).currentTime),
      { timeout: 10_000 },
    )
    .toBeGreaterThan(playbackStart + 0.15);
  await video.evaluate((element) => (element as HTMLVideoElement).pause());
  expect(
    await video.evaluate(
      (element) => (element as HTMLVideoElement).error?.code ?? null,
    ),
  ).toBeNull();
  await page.screenshot({
    path: ".local/qa/learner-player.png",
    fullPage: true,
  });

  const lessonLinks = page.locator(
    "aside[aria-label='Kurikulum kelas'] a[href*='?materi=']",
  );
  const hrefs = await lessonLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  expect(hrefs).toHaveLength(3);
  for (const href of hrefs) {
    expect(href).toBeTruthy();
    await page.goto(href!);
    await expect(page.locator("iframe[title], video").first()).toBeVisible();
    await page
      .getByRole("button", { name: "Tandai selesai", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Materi selesai", exact: true }),
    ).toBeDisabled();
  }
  await expect(
    page.getByRole("progressbar", { name: "100% materi selesai" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("progressbar", { name: "100% materi selesai" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Post-test", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Post-test: ukur pemahaman Anda" }),
  ).toBeVisible();
  await answerDemoQuiz(page);
  await page
    .getByRole("button", { name: "Kirim post-test", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Selamat, Anda lulus!", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Buka sertifikat saya", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard\/sertifikat$/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await page
    .getByRole("link", { name: "Lihat sertifikat", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Sertifikat Penyelesaian", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("SERTIFIKAT DEMO", { exact: true })).toHaveCount(
    0,
  );
  await page.emulateMedia({ media: "print" });
  const certificatePdf = await page.pdf({
    path: ".local/qa/certificate.pdf",
    format: "A4",
    landscape: true,
    printBackground: true,
    preferCSSPageSize: true,
  });
  expect(
    certificatePdf.toString("latin1").match(/\/Type\s*\/Page\b/g),
  ).toHaveLength(1);
  await page.emulateMedia({ media: "screen" });
  await expect(page.getByText(name, { exact: true }).last()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cetak / simpan PDF" }),
  ).toBeVisible();
  const certificateUrl = page.url();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Sertifikat Penyelesaian", exact: true }),
  ).toBeVisible();
  await testInfo.attach("sertifikat-demo", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });

  await signOut(page);
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/dashboard/kelas");
  await expect(
    page.getByRole("progressbar", { name: "100% materi selesai" }),
  ).toBeVisible();
  await signOut(page);
  await page.goto(certificateUrl);
  await expect(page).toHaveURL(/\/masuk$/);

  const otherEmail = process.env.DEMO_USER_EMAIL;
  const otherPassword = process.env.DEMO_USER_PASSWORD;
  if (!otherEmail || !otherPassword) {
    throw new Error(
      "Seeded learner credentials are required to verify certificate ownership.",
    );
  }
  await page.getByLabel("Email", { exact: true }).fill(otherEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(otherPassword);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const deniedResponse = await page.goto(certificateUrl);
  // Next.js can stream not-found pages with HTTP 200; the certificate must remain absent.
  expect([200, 404]).toContain(deniedResponse?.status());
  await expect(
    page
      .getByRole("heading", { name: /404|tidak ditemukan|could not be found/i })
      .first(),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Sertifikat Penyelesaian", exact: true }),
  ).toHaveCount(0);
});

test("email login rejects a wrong password and a learner cannot access admin", async ({
  page,
}) => {
  const email = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;
  if (!email || !password)
    throw new Error(
      "DEMO_USER_EMAIL and DEMO_USER_PASSWORD are required for the seeded login test.",
    );

  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("Incorrect-taxedco-password-123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/masuk$/);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard$/);
  await signOut(page);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/masuk$/);
});
