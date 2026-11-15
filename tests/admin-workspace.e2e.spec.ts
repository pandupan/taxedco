import { expect, test, type Page, type TestInfo } from "./test-fixtures";

async function signIn(page: Page, info: TestInfo) {
  const email = process.env.DEMO_ADMIN_EMAIL;
  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!email || !password)
    throw new Error("Kredensial admin harus tersedia untuk pengujian.");
  const origin = new URL(String(info.project.use.baseURL)).origin;
  const response = await page.request.post("/api/auth/sign-in/email", {
    headers: { Origin: origin },
    data: { email, password },
  });
  expect(response.status()).toBe(200);
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Ringkasan pembelajaran", exact: true }),
  ).toBeVisible();
}

test("workspace admin mandiri, filter pengguna, profil, harga, dan batas peran", async ({
  page,
}, info) => {
  await signIn(page, info);
  await expect(
    page.getByRole("navigation", { name: "Navigasi utama", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator("footer")).toHaveCount(0);
  await expect(page.locator("main")).toHaveCount(1);

  await page
    .getByRole("button", { name: "Ringkas sidebar", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Perluas sidebar", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("link", { name: "Pengguna", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Perluas sidebar", exact: true })
    .click();

  const wasDark = (await page.locator("html").getAttribute("class"))
    ?.split(" ")
    .includes("dark");
  await page
    .getByRole("button", { name: "Ganti tema terang atau gelap", exact: true })
    .click();
  if (wasDark) await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  else await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.reload();
  if (wasDark) await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  else await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.getByRole("link", { name: "Pengguna", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Kelola pengguna", exact: true }),
  ).toBeVisible();
  const learnerEmail = process.env.DEMO_USER_EMAIL;
  if (!learnerEmail)
    throw new Error("Email peserta diperlukan untuk filter pengujian.");
  await page.getByLabel("Cari", { exact: true }).fill(learnerEmail);
  await page.getByLabel("Peran", { exact: true }).click();
  await page.getByRole("option", { name: "Peserta", exact: true }).click();
  await page.getByRole("button", { name: "Terapkan", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`role=USER`));
  const learner = page.getByRole("row").filter({ hasText: learnerEmail });
  await expect(learner).toHaveCount(1);
  await learner
    .getByRole("button", { name: "Edit profil", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Email akun", { exact: true })).toHaveValue(
    learnerEmail,
  );
  await expect(
    dialog.getByLabel("Email akun", { exact: true }),
  ).toHaveAttribute("readonly", "");
  await expect(
    dialog.getByLabel("Nama lengkap", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByLabel("Akun aktif", { exact: true })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await page
    .getByRole("link", { name: "Harga & Premium", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Harga & Premium", exact: true }),
  ).toBeVisible();
  for (const months of [1, 3, 6, 12]) {
    await expect(
      page.getByLabel(`Harga ${months} bulan (Rp)`, { exact: true }),
    ).toBeEnabled();
  }
  await expect(
    page.getByRole("link", { name: "Administrator", exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin/administrator");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Ringkasan pembelajaran", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("workspace-desktop.png"),
    fullPage: true,
  });
});

test("navigasi admin seluler dan filter kosong tanpa overflow", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, info);
  await page
    .getByRole("button", { name: "Buka navigasi admin", exact: true })
    .click();
  const sheet = page.getByRole("dialog");
  await expect(
    sheet.getByRole("navigation", { name: "Navigasi admin", exact: true }),
  ).toBeVisible();
  await sheet.getByRole("link", { name: "Transaksi", exact: true }).click();
  await expect(sheet).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Transaksi pembayaran", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Cari", { exact: true })
    .fill("qa-no-matching-transaction");
  await page.getByRole("button", { name: "Terapkan", exact: true }).click();
  await expect(
    page.getByText("Belum ada transaksi yang cocok dengan filter ini.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Buka navigasi admin", exact: true })
    .click();
  await sheet.getByRole("link", { name: "Pengguna", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Kelola pengguna", exact: true }),
  ).toBeVisible();
  const learnerEmail = process.env.DEMO_USER_EMAIL;
  if (!learnerEmail)
    throw new Error("Email peserta diperlukan untuk pengujian.");
  await page.getByLabel("Cari", { exact: true }).fill(learnerEmail);
  await page.getByRole("button", { name: "Terapkan", exact: true }).click();
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("q") === learnerEmail,
  );
  const edit = page
    .getByRole("row")
    .filter({ hasText: learnerEmail })
    .getByRole("button", { name: "Edit profil", exact: true });
  await expect(edit).toBeInViewport();
  await edit.click();
  await expect(
    page.getByRole("dialog").getByLabel("Nama lengkap", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath("workspace-mobile.png"),
    fullPage: true,
  });
});
