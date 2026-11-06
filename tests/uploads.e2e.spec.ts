import { randomUUID } from "node:crypto";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { v2 as cloudinary } from "cloudinary";

async function removeTestAsset(url: string, resourceType: "image" | "video") {
  const assetPath = decodeURIComponent(
    new URL(url).pathname.split("/upload/")[1] || "",
  );
  const publicId = assetPath.replace(/^v\d+\//, "").replace(/\.[^/.]+$/, "");
  if (!/^taxedco\/(?:avatar|image|video)\/[0-9a-f-]{36}$/.test(publicId)) {
    throw new Error(
      "Refusing to delete a resource outside the test upload folders.",
    );
  }
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
  expect(["ok", "not found"]).toContain(result.result);
}

test("a learner uploads a profile photo that remains after reload", async ({
  page,
}) => {
  const readiness = await page.request.get("/api/media");
  test.skip(
    !(await readiness.json()).enabled,
    "Live Cloudinary credentials are required.",
  );
  const email = `qa-upload-${randomUUID()}@taxedco.test`;
  const signup = await page.request.post("/api/auth/sign-up/email", {
    headers: { Origin: "http://localhost:3000" },
    data: { name: "Peserta Uji Unggahan", email, password: randomUUID() },
  });
  expect(signup.status()).toBe(200);
  let mediaUrl = "";
  try {
    await page.goto("/dashboard/profil");
    const fileInput = page.getByLabel("Unggah foto profil", { exact: true });
    await expect(fileInput).toBeEnabled();
    const uploaded = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/media") &&
        response.request().method() === "POST",
    );
    await fileInput.setInputFiles(
      path.resolve("public/assets/images/course-tax.webp"),
    );
    const response = await uploaded;
    expect(response.status()).toBe(200);
    mediaUrl = (await response.json()).url;
    expect(mediaUrl).toMatch(
      /^https:\/\/res\.cloudinary\.com\/dnfj9dlxr\/image\/upload\//,
    );
    await expect(page.locator('input[name="image"]')).toHaveValue(mediaUrl);
    await expect(
      page.getByAltText("Foto profil", { exact: true }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page
          .getByAltText("Foto profil", { exact: true })
          .evaluate(
            (image: HTMLImageElement) =>
              image.complete && image.naturalWidth > 0,
          ),
      )
      .toBe(true);
    await page
      .getByRole("button", { name: "Simpan perubahan", exact: true })
      .click();
    await expect(
      page
        .getByRole("main")
        .getByText("Profil berhasil disimpan.", { exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator('input[name="image"]')).toHaveValue(mediaUrl);
    await expect(
      page.getByAltText("Foto profil", { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: ".local/qa/profile-upload-working.png",
      fullPage: true,
    });
    const denied = await page.request.post("/api/media", {
      headers: { Origin: "http://localhost:3000" },
      multipart: {
        kind: "image",
        file: {
          name: "forbidden.png",
          mimeType: "image/png",
          buffer: Buffer.from("invalid"),
        },
      },
    });
    expect(denied.status()).toBe(403);
  } finally {
    if (mediaUrl) {
      await page.goto("/dashboard/profil");
      await page
        .getByRole("button", { name: "Hapus foto", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Simpan perubahan", exact: true })
        .click();
      await expect(
        page
          .getByRole("main")
          .getByText("Profil berhasil disimpan.", { exact: true }),
      ).toBeVisible();
      await removeTestAsset(mediaUrl, "image");
    }
  }
});

test("an administrator uploads an image and video and saves their URLs in a module", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const readiness = await page.request.get("/api/media");
  test.skip(
    !(await readiness.json()).enabled,
    "Live Cloudinary credentials are required.",
  );
  const login = await page.request.post("/api/auth/sign-in/email", {
    headers: { Origin: "http://localhost:3000" },
    data: {
      email: process.env.DEMO_ADMIN_EMAIL,
      password: process.env.DEMO_ADMIN_PASSWORD,
    },
  });
  expect(login.status()).toBe(200);
  expect((await login.json()).user.role).toBe("ADMIN");
  const suffix = randomUUID();
  const title = `QA Kelas Perunggu Unggahan ${suffix}`;
  let courseId = "";
  let imageUrl = "";
  let videoUrl = "";
  try {
    await page.goto("/admin/kelas/baru");
    await page.getByLabel("Judul kelas", { exact: true }).fill(title);
    await page
      .getByLabel("Alamat kelas", { exact: true })
      .fill(`qa-kelas-upload-${suffix}`);
    await page
      .getByLabel("Deskripsi", { exact: true })
      .fill(
        "Lorem ipsum dolor sit amet, kelas uji unggahan gambar dan video Taxedco.",
      );
    const imageUploaded = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/media") &&
        response.request().method() === "POST",
    );
    await page
      .getByLabel("Unggah gambar", { exact: true })
      .setInputFiles(path.resolve("public/assets/images/course-income.webp"));
    const imageResponse = await imageUploaded;
    expect(imageResponse.status()).toBe(200);
    imageUrl = (await imageResponse.json()).url;
    await expect(page.locator('input[name="image"]')).toHaveValue(imageUrl);
    await page.getByRole("button", { name: "Buat kelas", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/kelas\/(?!baru)[a-z0-9]+$/);
    courseId = new URL(page.url()).pathname.split("/").at(-1)!;
    await page.getByRole("tab", { name: "Modul video", exact: true }).click();
    await page
      .getByLabel("Judul modul", { exact: true })
      .fill("Modul uji video Cloudinary");
    await page
      .getByLabel("Ringkasan materi", { exact: true })
      .fill(
        "Lorem ipsum dolor sit amet, video contoh yang benar-benar diunggah.",
      );
    const videoUploaded = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/media") &&
        response.request().method() === "POST",
    );
    await page
      .getByLabel("Unggah video", { exact: true })
      .setInputFiles(path.resolve("public/assets/videos/learning-demo.mp4"));
    const videoResponse = await videoUploaded;
    expect(videoResponse.status()).toBe(200);
    videoUrl = (await videoResponse.json()).url;
    expect(videoUrl).toMatch(
      /^https:\/\/res\.cloudinary\.com\/dnfj9dlxr\/video\/upload\//,
    );
    await expect(page.getByLabel("Alamat video", { exact: true })).toHaveValue(
      videoUrl,
    );
    await page
      .getByRole("button", { name: "Tambahkan modul", exact: true })
      .click();
    await expect(
      page.getByRole("tab", {
        name: "1. Modul uji video Cloudinary",
        exact: true,
      }),
    ).toHaveAttribute("aria-selected", "true");
    await page.reload();
    await page.getByRole("tab", { name: "Modul video", exact: true }).click();
    await expect(page.getByLabel("Alamat video", { exact: true })).toHaveValue(
      videoUrl,
    );
    const cdn = await page.request.head(videoUrl);
    expect(cdn.status()).toBe(200);
    expect(cdn.headers()["content-type"]).toMatch(/^video\//);
    await page.screenshot({
      path: ".local/qa/admin-video-upload-working.png",
      fullPage: true,
    });
  } finally {
    if (courseId) {
      await page.goto("/admin/kelas");
      await expect(page.getByRole("table")).toBeVisible();
      const row = page
        .getByRole("row")
        .filter({ has: page.locator(`a[href="/admin/kelas/${courseId}"]`) });
      await row.getByRole("button", { name: "Hapus", exact: true }).click();
      await Promise.all([
        page.waitForEvent(
          "framenavigated",
          (frame) => frame === page.mainFrame(),
        ),
        page.getByRole("button", { name: "Ya, hapus", exact: true }).click(),
      ]);
      await expect(page.getByRole("table")).toBeVisible();
      await expect(row).toHaveCount(0);
    }
    if (imageUrl) await removeTestAsset(imageUrl, "image");
    if (videoUrl) await removeTestAsset(videoUrl, "video");
  }
});
