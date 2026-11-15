import { randomUUID } from "node:crypto";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { v2 as cloudinary } from "cloudinary";
import { test, expect } from "./test-fixtures";

test("optional PDF persists, opens privately, and follows paid access plus pre-test", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(180_000);
  expect(baseURL).toBe("http://localhost:3000");
  const readiness = await page.request.get("/api/media");
  test.skip(
    !(await readiness.json()).enabled,
    "Cloudinary credentials required.",
  );
  const sql = neon(process.env.DATABASE_URL!);
  const cloud = new URL(process.env.CLOUDINARY_URL!);
  cloudinary.config({
    cloud_name: cloud.hostname,
    api_key: decodeURIComponent(cloud.username),
    api_secret: decodeURIComponent(cloud.password),
    secure: true,
  });
  const suffix = randomUUID();
  const courseId = randomUUID();
  const lessonId = randomUUID();
  const quizId = randomUUID();
  const slug = `qa-pdf-${suffix}`;
  const email = `qa-pdf-${suffix}@taxedco.test`;
  let publicId = "";
  const learnerContext = await browser.newContext({ baseURL });
  const learner = await learnerContext.newPage();
  try {
    await sql`INSERT INTO "Course" (id,slug,title,description,category,level,image,duration,price,published,"updatedAt") VALUES (${courseId},${slug},'QA Kelas Modul PDF','Kelas pengujian dokumen PDF terproteksi.','Dasar Perpajakan','Perunggu','/assets/images/course-business.webp',15,10000,true,NOW())`;
    await sql`INSERT INTO "Lesson" (id,"courseId",title,description,position,duration,"videoUrl") VALUES (${lessonId},${courseId},'QA Modul PDF','Pelajari dokumen pendamping kelas.',1,15,'/assets/videos/learning-demo.mp4')`;
    await sql`INSERT INTO "Quiz" (id,"courseId",type) VALUES (${quizId},${courseId},'PRE'::"QuizType")`;
    await sql`INSERT INTO "QuizQuestion" (id,"quizId",prompt,options,answer,position) VALUES (${randomUUID()},${quizId},'Pilih jawaban untuk memulai materi.','["Jawaban uji", "Pilihan lainnya"]'::jsonb,0,1)`;

    const login = await page.request.post("/api/auth/sign-in/email", {
      headers: { Origin: baseURL! },
      data: {
        email: process.env.DEMO_ADMIN_EMAIL,
        password: process.env.DEMO_ADMIN_PASSWORD,
      },
    });
    expect(login.status()).toBe(200);
    await page.goto(`/belajar/${slug}`);
    await expect(
      page.getByRole("heading", { name: "QA Modul PDF", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Baca modul PDF", exact: true }),
    ).toHaveCount(0);

    await page.goto(`/admin/kelas/${courseId}`);
    await page
      .getByRole("tab", { name: "Modul video & PDF", exact: true })
      .click();
    const documentInput = page.getByLabel("Unggah modul PDF", { exact: true });
    await expect(documentInput).toBeEnabled();
    const signed = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/media") &&
        response.request().method() === "POST" &&
        response.request().postDataJSON()?.action === "sign",
    );
    const completed = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/media") &&
        response.request().method() === "POST" &&
        response.request().postDataJSON()?.action === "complete",
    );
    await documentInput.setInputFiles(
      path.resolve("tests/fixtures/lesson-module.pdf"),
    );
    const signResponse = await signed;
    expect(signResponse.status()).toBe(200);
    const signData = await signResponse.json();
    publicId = `${signData.params.folder}/${signData.params.public_id}`;
    const completeResponse = await completed;
    expect(completeResponse.status()).toBe(200);
    expect((await completeResponse.json()).publicId).toBe(publicId);
    await expect(
      page
        .locator('input[name="documentPublicId"]:visible')
        .or(page.locator('input[name="documentPublicId"]')),
    ).toHaveValue(publicId);
    await page.getByLabel("Alamat video (opsional)", { exact: true }).fill("");
    await page
      .getByRole("button", { name: "Simpan modul", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (
            await sql`SELECT "documentPublicId", "videoUrl" FROM "Lesson" WHERE id=${lessonId}`
          )[0],
      )
      .toMatchObject({ documentPublicId: publicId, videoUrl: "" });
    await page.reload();
    await page
      .getByRole("tab", { name: "Modul video & PDF", exact: true })
      .click();
    await expect(page.locator('input[name="documentPublicId"]')).toHaveValue(
      publicId,
    );
    await page.goto(`/belajar/${slug}`);
    await expect(page.locator("video")).toHaveCount(0);
    const resolved = page.waitForResponse((response) =>
      response.url().includes(`/api/lessons/${lessonId}/document?resolve=1`),
    );
    await page
      .getByRole("button", { name: "Baca modul PDF", exact: true })
      .click();
    expect((await resolved).status()).toBe(200);
    await expect(page.getByTitle(/Modul PDF:/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    expect(
      (await learner.request.get(`/api/lessons/${lessonId}/document`)).status(),
    ).toBe(401);
    const signup = await learner.request.post("/api/auth/sign-up/email", {
      headers: { Origin: baseURL! },
      data: {
        name: `Peserta Uji PDF ${suffix}`,
        email,
        password: randomUUID(),
      },
    });
    expect(signup.status()).toBe(200);
    const userId = (await signup.json()).user.id as string;
    expect(
      (await learner.request.get(`/api/lessons/${lessonId}/document`)).status(),
    ).toBe(403);
    const uploadDenied = await learner.request.post("/api/media", {
      headers: { Origin: baseURL! },
      data: {
        action: "sign",
        kind: "document",
        size: 100,
        contentType: "application/pdf",
      },
    });
    expect(uploadDenied.status()).toBe(403);
    const orderId = `qa-pdf-order-${suffix}`;
    const activeSince = new Date(Date.now() - 60_000).toISOString();
    await sql`INSERT INTO "Order" (id,"userId",kind,"courseId",amount,status,"paidAt","updatedAt") VALUES (${orderId},${userId},'COURSE',${courseId},10000,'PAID',NOW(),NOW())`;
    await sql`INSERT INTO "AccessGrant" (id,"userId","courseId","orderId","startsAt") VALUES (${randomUUID()},${userId},${courseId},${orderId},${activeSince})`;
    await learner.goto(`/kelas/${slug}`);
    await learner
      .getByRole("button", { name: "Mulai belajar", exact: true })
      .click();
    await expect(
      learner.getByRole("heading", {
        name: "Pre-test: titik awal Anda",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      (await learner.request.get(`/api/lessons/${lessonId}/document`)).status(),
    ).toBe(403);
    await learner
      .getByRole("radio", { name: "Jawaban uji", exact: true })
      .check();
    await learner
      .getByRole("button", { name: "Kirim pre-test", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (
            await sql`SELECT a.score FROM "QuizAttempt" a JOIN "Enrollment" e ON e.id=a."enrollmentId" WHERE a."quizId"=${quizId} AND e."userId"=${userId}`
          )[0]?.score,
      )
      .toBe(100);
    await expect(
      learner.getByRole("heading", { name: "QA Modul PDF", exact: true }),
    ).toBeVisible();
    await learner
      .getByRole("button", { name: "Baca modul PDF", exact: true })
      .click();
    await expect(learner.getByTitle(/Modul PDF:/)).toBeVisible();
    const allowed = await learner.request.get(
      `/api/lessons/${lessonId}/document?resolve=1`,
    );
    expect(allowed.status()).toBe(200);
    const signedUrl = (await allowed.json()).url;
    const file = await learner.request.get(signedUrl);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toContain("application/pdf");
    expect((await file.body()).subarray(0, 5).toString()).toBe("%PDF-");
    expect(
      (
        await learner.request.get(
          `https://res.cloudinary.com/${cloud.hostname}/raw/authenticated/${publicId}`,
        )
      ).status(),
    ).toBe(401);
    await learner.keyboard.press("Escape");
    await expect(learner.getByRole("dialog")).toHaveCount(0);
    await sql`UPDATE "AccessGrant" SET "revokedAt"=NOW() WHERE "orderId"=${orderId}`;
    expect(
      (await learner.request.get(`/api/lessons/${lessonId}/document`)).status(),
    ).toBe(403);
    await learner.reload({ waitUntil: "domcontentloaded" });
    await expect(learner).toHaveURL(
      new RegExp(`/kelas/${slug}\\?akses=berakhir$`),
    );
    await expect(
      learner.getByRole("button", { name: "Beli kelas ini", exact: true }),
    ).toBeVisible();
  } finally {
    await learnerContext.close();
    await sql.transaction([
      sql`DELETE FROM "Certificate" WHERE "enrollmentId" IN (SELECT id FROM "Enrollment" WHERE "courseId"=${courseId})`,
      sql`DELETE FROM "Enrollment" WHERE "courseId"=${courseId}`,
      sql`DELETE FROM "AccessGrant" WHERE "courseId"=${courseId}`,
      sql`DELETE FROM "Order" WHERE "courseId"=${courseId}`,
      sql`DELETE FROM "Course" WHERE id=${courseId}`,
      sql`DELETE FROM "User" WHERE email=${email}`,
    ]);
    if (publicId && /^taxedco\/document\/[0-9a-f-]{36}\.pdf$/.test(publicId)) {
      const removed = await cloudinary.uploader.destroy(publicId, {
        resource_type: "raw",
        type: "authenticated",
        invalidate: true,
      });
      expect(["ok", "not found"]).toContain(removed.result);
    }
  }
});
