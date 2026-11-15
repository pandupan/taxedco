import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import path from "node:path";
import { test, expect, type Page } from "./test-fixtures";
import { v2 as cloudinary } from "cloudinary";

type UploadFile = string | { name: string; mimeType: string; buffer: Buffer };

// Two-pixel fixtures exercise incoming PNG/JPEG conversion without another dependency.
const pngAvatar = {
  name: "qa-avatar.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWPQjV+qG7+UAUIBAB+KBMWUPbHHAAAAAElFTkSuQmCC",
    "base64",
  ),
};
const jpegCover = {
  name: "qa-cover.jpg",
  mimeType: "image/jpeg",
  buffer: Buffer.from(
    "/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAABv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AIoAxHH/2Q==",
    "base64",
  ),
};

async function uploadFile(page: Page, label: string, file: UploadFile) {
  const signed = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/media") &&
      response.request().method() === "POST" &&
      response.request().postDataJSON()?.action === "sign",
  );
  const providerUploaded = page.waitForResponse(
    (response) =>
      new URL(response.url()).hostname === "api.cloudinary.com" &&
      response.request().method() === "POST",
  );
  const completed = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/media") &&
      response.request().method() === "POST" &&
      response.request().postDataJSON()?.action === "complete",
  );
  await page.getByLabel(label, { exact: true }).setInputFiles(file);
  const [signResponse, providerResponse, completeResponse] = await Promise.all([
    signed,
    providerUploaded,
    completed,
  ]);
  expect(signResponse.status()).toBe(200);
  expect(providerResponse.status()).toBe(200);
  expect(completeResponse.status()).toBe(200);
  for (const response of [signResponse, completeResponse]) {
    const request = response.request();
    expect(request.headers()["content-type"]).toContain("application/json");
    expect(Buffer.byteLength(request.postData() ?? "")).toBeLessThan(4096);
  }
  const size =
    typeof file === "string" ? statSync(file).size : file.buffer.length;
  expect(signResponse.request().postDataJSON().size).toBe(size);
  const providerHeaders = await providerResponse.request().allHeaders();
  expect(providerHeaders["content-type"]).toContain("multipart/form-data");
  expect(providerHeaders["cookie"]).toBeUndefined();
  expect(Object.keys(completeResponse.request().postDataJSON()).sort()).toEqual(
    ["action", "ticket"],
  );
  const { ticket } = await signResponse.json();
  const { url } = await completeResponse.json();
  expect(typeof url).toBe("string");
  return { url: url as string, ticket: ticket as string };
}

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
  playwright,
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
    const uploaded = await uploadFile(page, "Unggah foto profil", pngAvatar);
    mediaUrl = uploaded.url;
    expect(mediaUrl).toMatch(
      /^https:\/\/res\.cloudinary\.com\/dnfj9dlxr\/image\/upload\//,
    );
    expect(new URL(mediaUrl).pathname).toMatch(/\.webp$/);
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
      data: {
        action: "sign",
        kind: "image",
        size: 100,
        contentType: "image/png",
      },
    });
    expect(denied.status()).toBe(403);
    const tampered = await page.request.post("/api/media", {
      headers: { Origin: "http://localhost:3000" },
      data: { action: "complete", ticket: `${uploaded.ticket}x` },
    });
    expect(tampered.status()).toBe(403);
    const otherUser = await playwright.request.newContext({
      baseURL: "http://localhost:3000",
    });
    try {
      const otherSignup = await otherUser.post("/api/auth/sign-up/email", {
        headers: { Origin: "http://localhost:3000" },
        data: {
          name: "Peserta Uji Tiket",
          email: `qa-ticket-${randomUUID()}@taxedco.test`,
          password: randomUUID(),
        },
      });
      expect(otherSignup.status()).toBe(200);
      const foreignTicket = await otherUser.post("/api/media", {
        headers: { Origin: "http://localhost:3000" },
        data: { action: "complete", ticket: uploaded.ticket },
      });
      expect(foreignTicket.status()).toBe(403);
    } finally {
      await otherUser.dispose();
    }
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
    imageUrl = (await uploadFile(page, "Unggah gambar", jpegCover)).url;
    expect(new URL(imageUrl).pathname).toMatch(/\.webp$/);
    await expect(page.locator('input[name="image"]')).toHaveValue(imageUrl);
    await page.getByRole("button", { name: "Buat kelas", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/kelas\/(?!baru)[a-z0-9]+$/);
    courseId = new URL(page.url()).pathname.split("/").at(-1)!;
    await page
      .getByRole("tab", { name: "Modul video & PDF", exact: true })
      .click();
    await page
      .getByLabel("Judul modul", { exact: true })
      .fill("Modul uji video Cloudinary");
    await page
      .getByLabel("Ringkasan materi", { exact: true })
      .fill(
        "Lorem ipsum dolor sit amet, video contoh yang benar-benar diunggah.",
      );
    const videoPath = path.resolve("public/assets/videos/learning-demo.mp4");
    expect(statSync(videoPath).size).toBeGreaterThan(4.5 * 1024 * 1024);
    videoUrl = (await uploadFile(page, "Unggah video", videoPath)).url;
    expect(videoUrl).toMatch(
      /^https:\/\/res\.cloudinary\.com\/dnfj9dlxr\/video\/upload\//,
    );
    await expect(
      page.getByLabel("Alamat video (opsional)", { exact: true }),
    ).toHaveValue(videoUrl);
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
    await page
      .getByRole("tab", { name: "Modul video & PDF", exact: true })
      .click();
    await expect(
      page.getByLabel("Alamat video (opsional)", { exact: true }),
    ).toHaveValue(videoUrl);
    const cdn = await page.request.head(videoUrl);
    expect(cdn.status()).toBe(200);
    expect(cdn.headers()["content-type"]).toMatch(/^video\//);
    expect(Number(cdn.headers()["content-length"])).toBeGreaterThan(
      4.5 * 1024 * 1024,
    );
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
