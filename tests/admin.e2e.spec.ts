import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "./test-fixtures";

async function signInAdmin(page: Page) {
  const email = process.env.DEMO_ADMIN_EMAIL;
  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!email || !password)
    throw new Error("Kredensial admin demo harus tersedia untuk pengujian.");

  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  const response = page.waitForResponse(
    (entry) =>
      entry.url().includes("/api/auth/sign-in/email") &&
      entry.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  expect((await response).status()).toBe(200);
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Ringkasan pembelajaran", exact: true }),
  ).toBeVisible();
}

async function courseCount(page: Page) {
  const card = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByText("Kelas", { exact: true }) });
  return Number(await card.getByText(/^\d+$/).innerText());
}

async function confirmDelete(page: Page) {
  await Promise.all([
    page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame()),
    page.getByRole("button", { name: "Ya, hapus", exact: true }).click(),
  ]);
  await page.waitForLoadState("domcontentloaded");
}

async function removeRecord(
  page: Page,
  section: "kelas" | "artikel",
  title: string,
  id?: string,
) {
  await page.goto(`/admin/${section}`);
  await expect(page.getByRole("table")).toBeVisible();
  const row = id
    ? page
        .getByRole("row")
        .filter({ has: page.locator(`a[href="/admin/${section}/${id}"]`) })
    : page.getByRole("row").filter({ hasText: title });
  if ((await row.count()) === 0) return;
  await row.getByRole("button", { name: "Hapus", exact: true }).click();
  await confirmDelete(page);
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(row).toHaveCount(0);
}

async function openModules(page: Page, courseId: string) {
  await page.goto(`/admin/kelas/${courseId}`);
  await page
    .getByRole("tab", { name: "Modul video & PDF", exact: true })
    .click();
}

async function createLesson(page: Page, title: string, position: number) {
  await page.getByRole("tab", { name: "+ Modul baru", exact: true }).click();
  await page.getByLabel("Judul modul", { exact: true }).fill(title);
  await page
    .getByLabel("Ringkasan materi", { exact: true })
    .fill(
      "Lorem ipsum dolor sit amet, materi video contoh untuk pengujian admin.",
    );
  await page.getByLabel("Urutan modul", { exact: true }).fill(String(position));
  await page.getByLabel("Durasi (menit)", { exact: true }).fill("12");
  await page
    .getByLabel("Alamat video (opsional)", { exact: true })
    .fill("/assets/videos/learning-demo.mp4");
  await page
    .getByRole("button", { name: "Tambahkan modul", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: `${position}. ${title}`, exact: true }),
  ).toHaveAttribute("aria-selected", "true");
}

async function saveQuiz(page: Page, type: "pre" | "post") {
  await page
    .getByRole("tab", {
      name: type === "pre" ? "Pre-test" : "Post-test",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Pertanyaan", { exact: true })
    .fill(`Apa tujuan ${type}-test dalam materi contoh ini?`);
  for (const [index, letter] of ["A", "B", "C", "D"].entries()) {
    await page
      .getByLabel(`Pilihan ${letter}`, { exact: true })
      .fill(`Pilihan contoh ${index + 1}`);
  }
  await page.getByLabel("Jawaban yang benar", { exact: true }).click();
  await page.getByRole("option", { name: "Pilihan B", exact: true }).click();
  await page
    .getByRole("button", { name: `Simpan ${type}-test`, exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Pertanyaan tes berhasil disimpan.",
  );
}

test("admin mengelola draf, video, tes, publikasi, dan arsip kelas", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const suffix = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
  const title = `QA Kelas Perunggu ${suffix}`;
  const slug = `qa-kelas-${suffix}`;
  const lessonTitle = `Pengantar contoh ${suffix}`;
  const disposableLessonTitle = `Modul untuk dihapus ${suffix}`;
  let courseId: string | undefined;
  let journeyFailed = false;

  await signInAdmin(page);
  const beforeCount = await courseCount(page);

  try {
    await page.goto("/admin/kelas/baru");
    await page.getByLabel("Judul kelas", { exact: true }).fill(title);
    await page.getByLabel("Alamat kelas", { exact: true }).fill(slug);
    await page
      .getByLabel("Deskripsi", { exact: true })
      .fill(
        "Lorem ipsum dolor sit amet, kelas dummy yang dibuat pengujian CRUD admin Taxedco.",
      );

    await page.getByLabel("Publikasikan kelas", { exact: true }).check();
    await page.getByRole("button", { name: "Buat kelas", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Simpan sebagai draf dahulu.",
    );
    await expect(page.getByLabel("Judul kelas", { exact: true })).toHaveValue(
      title,
    );
    await expect(page.getByLabel("Alamat kelas", { exact: true })).toHaveValue(
      slug,
    );

    await page.getByLabel("Publikasikan kelas", { exact: true }).uncheck();
    await page.getByRole("button", { name: "Buat kelas", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/kelas\/(?!baru)[a-z0-9]+$/);
    courseId = new URL(page.url()).pathname.split("/").at(-1);
    if (!courseId)
      throw new Error("ID kelas hasil penyimpanan tidak ditemukan.");

    await page.goto("/admin");
    await expect.poll(() => courseCount(page)).toBe(beforeCount + 1);
    await openModules(page, courseId);
    await createLesson(page, lessonTitle, 1);

    await page
      .getByLabel("Alamat video (opsional)", { exact: true })
      .fill("https://www.youtube.com/watch?v=yyKdTxqHKMc");
    await page
      .getByRole("button", { name: "Simpan modul", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Modul berhasil disimpan.",
    );
    await openModules(page, courseId);
    await expect(
      page.getByLabel("Alamat video (opsional)", { exact: true }),
    ).toHaveValue("https://www.youtube.com/watch?v=yyKdTxqHKMc");

    await createLesson(page, disposableLessonTitle, 2);
    await page.getByRole("button", { name: "Hapus", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "Hapus modul ini?",
    );
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(
      page.getByRole("tab", {
        name: `2. ${disposableLessonTitle}`,
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Hapus", exact: true }).click();
    const deletion = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        new URL(response.url()).pathname.startsWith("/admin/"),
    );
    await confirmDelete(page);
    const deletionResponse = await deletion;
    expect(deletionResponse.status()).toBe(200);
    await expect(
      page.getByRole("tab", {
        name: `2. ${disposableLessonTitle}`,
        exact: true,
      }),
    ).toHaveCount(0);
    await openModules(page, courseId);
    await expect(
      page.getByRole("tab", {
        name: `2. ${disposableLessonTitle}`,
        exact: true,
      }),
    ).toHaveCount(0);

    await page.getByRole("tab", { name: "Pre/post-test", exact: true }).click();
    await page
      .getByRole("button", { name: "Tambahkan soal", exact: true })
      .click();
    await expect(page.getByLabel("Pertanyaan", { exact: true })).toHaveCount(2);
    await page
      .getByRole("button", { name: "Hapus soal 2", exact: true })
      .click();
    await expect(page.getByLabel("Pertanyaan", { exact: true })).toHaveCount(1);
    await saveQuiz(page, "pre");
    await saveQuiz(page, "post");

    await page.getByRole("tab", { name: "Informasi", exact: true }).click();
    await page.getByLabel("Publikasikan kelas", { exact: true }).check();
    await page
      .getByRole("button", { name: "Simpan perubahan kelas", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Kelas berhasil disimpan.",
    );
    await expect(page.getByText("Terbit", { exact: true })).toBeVisible();
    await page.goto(`/kelas/${slug}`);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();

    await page.goto(`/admin/kelas/${courseId}`);
    await page.getByLabel("Publikasikan kelas", { exact: true }).uncheck();
    await page
      .getByRole("button", { name: "Simpan perubahan kelas", exact: true })
      .click();
    await expect(page.getByText("Draf", { exact: true })).toBeVisible();
    await removeRecord(page, "kelas", title, courseId);
    await page.goto("/admin");
    await expect.poll(() => courseCount(page)).toBe(beforeCount);
  } catch (error) {
    journeyFailed = true;
    throw error;
  } finally {
    try {
      await removeRecord(page, "kelas", title, courseId);
    } catch (cleanupError) {
      if (!journeyFailed) throw cleanupError;
      console.error("Cleanup also failed after the course journey failed.");
    }
  }
});

test("admin membuat, memperbarui, dan menghapus artikel; slug duplikat menjaga draf", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const suffix = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
  const title = `QA Artikel Edukasi ${suffix}`;
  const updatedTitle = `${title} diperbarui`;
  const slug = `qa-artikel-${suffix}`;
  const excerpt =
    "Lorem ipsum dolor sit amet, ringkasan artikel dummy dari pengujian admin.";
  const content =
    "Lorem ipsum dolor sit amet, artikel ini adalah konten contoh untuk pengujian CRUD.\n\nParagraf kedua memeriksa penyimpanan konten sebagai teks biasa.";
  let articleId: string | undefined;

  await signInAdmin(page);
  try {
    await page.goto("/admin/artikel/baru");
    await page.getByLabel("Judul artikel", { exact: true }).fill(title);
    await page.getByLabel("Alamat artikel", { exact: true }).fill(slug);
    await page.getByLabel("Ringkasan", { exact: true }).fill(excerpt);
    await page.getByLabel("Konten artikel", { exact: true }).fill(content);
    await page.getByLabel("Publikasikan artikel", { exact: true }).check();
    await page
      .getByRole("button", { name: "Buat artikel", exact: true })
      .click();
    await expect(page).toHaveURL(/\/admin\/artikel\/(?!baru)[a-z0-9]+$/);
    articleId = new URL(page.url()).pathname.split("/").at(-1);
    if (!articleId)
      throw new Error("ID artikel hasil penyimpanan tidak ditemukan.");

    await page.goto(`/insight/${slug}`);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Paragraf kedua memeriksa penyimpanan konten sebagai teks biasa.",
        { exact: true },
      ),
    ).toBeVisible();

    await page.goto(`/admin/artikel/${articleId}`);
    await page.getByLabel("Judul artikel", { exact: true }).fill(updatedTitle);
    await page
      .getByRole("button", { name: "Simpan perubahan artikel", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Artikel berhasil disimpan.",
    );
    await page.reload();
    await expect(page.getByLabel("Judul artikel", { exact: true })).toHaveValue(
      updatedTitle,
    );

    await page.goto("/admin/artikel/baru");
    await page
      .getByLabel("Judul artikel", { exact: true })
      .fill(`${title} duplikat`);
    await page.getByLabel("Alamat artikel", { exact: true }).fill(slug);
    await page.getByLabel("Ringkasan", { exact: true }).fill(excerpt);
    await page.getByLabel("Konten artikel", { exact: true }).fill(content);
    await page
      .getByRole("button", { name: "Buat artikel", exact: true })
      .click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Alamat atau urutan tersebut sudah digunakan.",
    );
    await expect(page.getByLabel("Judul artikel", { exact: true })).toHaveValue(
      `${title} duplikat`,
    );
    await expect(page.getByLabel("Ringkasan", { exact: true })).toHaveValue(
      excerpt,
    );
    await expect(
      page.getByLabel("Konten artikel", { exact: true }),
    ).toHaveValue(content);

    await removeRecord(page, "artikel", updatedTitle, articleId);
    await expect(
      page.getByRole("link", { name: updatedTitle, exact: true }),
    ).toHaveCount(0);
  } finally {
    await removeRecord(page, "artikel", title, articleId);
  }
});
