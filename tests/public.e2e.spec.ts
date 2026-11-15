import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "./test-fixtures";

const courseTitles = [
  "Dasar Perpajakan untuk Langkah Pertama Anda",
  "Mengenal PPh 21 dari Dasar",
  "Memahami PPN dalam Aktivitas Bisnis",
  "Pencatatan dan Pajak untuk Usaha Anda",
];

let browserErrors: string[];

test.beforeAll(async () => {
  await mkdir(".local/qa", { recursive: true });
});

test.beforeEach(async ({ page }) => {
  browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error")
      browserErrors.push(`${message.text()} (${message.location().url})`);
  });
});

test.afterEach(() => {
  expect(
    browserErrors,
    "Public journeys should not produce browser errors",
  ).toEqual([]);
});

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(
    dimensions.content,
    `Content width at ${dimensions.viewport}px`,
  ).toBeLessThanOrEqual(dimensions.viewport);
}

async function capturePublicPage(page: Page, filename: string) {
  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("complete", true);
    expect(
      await image.evaluate(
        (element) => (element as HTMLImageElement).naturalWidth,
      ),
    ).toBeGreaterThan(0);
  }
  await page.getByRole("banner").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.local/qa/${filename}`, fullPage: true });
}

test("home leads to all seeded classes and real category results", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pajak lebih jelas.Langkah Anda lebih pasti.",
  );

  await page
    .getByRole("navigation", { name: "Navigasi utama" })
    .getByRole("link", { name: "Kelas belajar", exact: true })
    .click();
  await expect(page).toHaveURL(/\/kelas$/);
  await expect(
    page.getByRole("heading", { name: "Pilih langkah belajar Anda." }),
  ).toBeVisible();
  for (const title of courseTitles) {
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
  }

  for (const title of courseTitles) {
    await page
      .getByRole("heading", { name: title, exact: true })
      .getByRole("link")
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name:
          title === "Dasar Perpajakan untuk Langkah Pertama Anda"
            ? "Mulai belajar"
            : "Beli kelas ini",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pre-test", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Katalog kelas", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/kelas$/);
  }

  const categoryNavigation = page.getByRole("navigation", {
    name: "Filter kategori kelas",
  });
  const categories = (
    await categoryNavigation.getByRole("link").allTextContents()
  ).filter((name) => name !== "Semua kelas");
  expect(categories).toHaveLength(4);
  for (const category of categories) {
    await categoryNavigation
      .getByRole("link", { name: category, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { level: 2, name: category, exact: true }),
    ).toBeVisible();
    await expect(page.locator("main h3")).toHaveCount(1);
    await expect(
      page.getByText("1 kelas tersedia", { exact: true }),
    ).toBeVisible();
  }
});

test("requested home simplification preserves navigation and catalog filters", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  expect(
    await header
      .getByText("Tax Education & Consulting", { exact: true })
      .count(),
  ).toBe(0);
  expect(
    await header
      .getByText("Pemahaman yang tumbuh bersama Anda.", { exact: true })
      .count(),
  ).toBe(0);
  expect(
    await header
      .getByRole("link", { name: "Website perusahaan", exact: true })
      .count(),
  ).toBe(0);
  expect(
    await page.getByText("Mulai dari topik Anda", { exact: true }).count(),
  ).toBe(0);
  expect(
    await page
      .getByText("Versi MVP dengan konten dan sertifikat contoh.", {
        exact: true,
      })
      .count(),
  ).toBe(0);

  await expect(
    header.getByRole("link", { name: "Taxedco, beranda", exact: true }),
  ).toBeVisible();
  await expect(
    header.getByRole("button", { name: "Buka pencarian", exact: true }),
  ).toBeVisible();
  await expect(
    header.getByRole("button", {
      name: "Ganti tema terang atau gelap",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    header.getByRole("link", { name: "Masuk akun", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Paket Premium", exact: true }),
  ).toBeVisible();
  await expect(page.locator('a[href^="https://taxedco.com"]')).toHaveCount(0);

  await header
    .getByRole("link", { name: "Kelas belajar", exact: true })
    .click();
  const filters = page.getByRole("navigation", {
    name: "Filter kategori kelas",
  });
  await filters
    .getByRole("link", { name: "Dasar Perpajakan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: courseTitles[0], exact: true }),
  ).toBeVisible();
  await expect(page.locator("main h3")).toHaveCount(1);
});

test("insight navigation opens a complete article and returns to the catalog", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Navigasi utama" })
    .getByRole("link", { name: "Insight", exact: true })
    .click();
  await expect(page).toHaveURL(/\/insight$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Bacaan untuk membuka perspektif.",
    }),
  ).toBeVisible();

  const articleLink = page.locator("main article h2 a").first();
  const articleTitle = await articleLink.innerText();
  expect(articleTitle.trim().length).toBeGreaterThan(10);
  await articleLink.click();
  await expect(page).toHaveURL(/\/insight\/[^/]+$/);
  await expect(
    page.getByRole("heading", { level: 1, name: articleTitle, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Catatan konten MVP", { exact: true }),
  ).toHaveCount(0);
  await expect(page.locator("main article img")).toBeVisible();
  await page
    .getByRole("link", { name: "Lanjut ke katalog kelas", exact: true })
    .click();
  await expect(page).toHaveURL(/\/kelas$/);
});

test("search supports shortcut, categories, empty results, escape and navigation", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", {
    name: "Temukan topik belajar Anda",
  });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByText(
      "Cari kelas, bacaan, dan halaman untuk melanjutkan belajar.",
    ),
  ).toBeVisible();
  const search = dialog.getByRole("combobox");

  await search.fill("tidak-ada-topik-ini-98651");
  await expect(
    dialog.getByText("Belum ada hasil yang cocok.", { exact: false }),
  ).toBeVisible();
  await search.fill("");
  await dialog.getByRole("button", { name: "Insight", exact: true }).click();
  await expect(dialog.getByRole("option")).toHaveCount(1);
  await dialog
    .getByRole("option", { name: /Catatan dan perspektif perpajakan/ })
    .click();
  await expect(page).toHaveURL(/\/insight$/);
  await expect(dialog).not.toBeVisible();

  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();

  await page
    .getByRole("button", { name: "Buka pencarian", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Kelas", exact: true }).click();
  await search.fill("dasar");
  await dialog.getByRole("option", { name: /Kenali dasar perpajakan/ }).click();
  await expect(page).toHaveURL(/\/kelas\?kategori=/);
  await expect(
    page.getByRole("heading", { name: courseTitles[0], exact: true }),
  ).toBeVisible();
});

test("mobile menu opens, navigates and closes with escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menuButton = page.getByRole("button", {
    name: "Buka navigasi",
    exact: true,
  });
  await menuButton.click();
  const sheet = page.getByRole("dialog", { name: "taxedco.", exact: true });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("link", { name: "Kelas belajar", exact: true }).click();
  await expect(page).toHaveURL(/\/kelas$/);
  await expect(sheet).not.toBeVisible();
  await menuButton.click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).not.toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("theme persists and public pages fit mobile, tablet and desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const html = page.locator("html");
  const themeButton = page.getByRole("button", {
    name: "Ganti tema terang atau gelap",
    exact: true,
  });
  if (await html.evaluate((element) => element.classList.contains("dark")))
    await themeButton.click();
  await expect(html).not.toHaveClass(/dark/);
  const lightBackground = await page
    .locator("body")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  await capturePublicPage(page, "public-light.png");

  await themeButton.click();
  await expect(html).toHaveClass(/dark/);
  const darkBackground = await page
    .locator("body")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(darkBackground).not.toBe(lightBackground);
  await capturePublicPage(page, "public-dark.png");
  await page.reload();
  await expect(html).toHaveClass(/dark/);

  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await expectNoHorizontalOverflow(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/kelas");
    await expectNoHorizontalOverflow(page);
    await page.goto("/");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await themeButton.click();
  await expect(html).not.toHaveClass(/dark/);
  await capturePublicPage(page, "public-mobile.png");
});
