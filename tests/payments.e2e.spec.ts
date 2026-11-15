import { createHash, randomBytes } from "node:crypto";
import {
  expect,
  test,
  request as playwrightRequest,
  type APIRequestContext,
} from "./test-fixtures";
import { neon } from "@neondatabase/serverless";
import { sandboxPaymentConfigured } from "../lib/midtrans-rules";

test.describe("Sandbox payment boundary", () => {
  test("anonymous and foreign-origin requests cannot start or reconcile payments", async ({
    request,
  }) => {
    const foreign = await request.post("/api/payments/checkout", {
      headers: { Origin: "https://untrusted.example" },
      data: { kind: "PREMIUM", planId: "premium-1" },
    });
    expect(foreign.status()).toBe(403);
    const anonymous = await request.post("/api/payments/checkout", {
      headers: { Origin: "http://localhost:3000" },
      data: { kind: "PREMIUM", planId: "premium-1" },
    });
    expect(anonymous.status()).toBe(401);
    const status = await request.post("/api/payments/unknown/status", {
      headers: { Origin: "http://localhost:3000" },
    });
    expect(status.status()).toBe(401);
  });

  test("real Sandbox checkout uses stored prices, denies forged payments and keeps pending materials locked", async ({
    baseURL,
    page,
  }) => {
    test.skip(
      !sandboxPaymentConfigured(
        process.env.MIDTRANS_SERVER_KEY,
        process.env.MIDTRANS_IS_PRODUCTION,
      ),
      "Sandbox credentials required for the real provider check.",
    );
    expect(new URL(baseURL!).origin).toBe("http://localhost:3000");
    expect(new URL(process.env.DATABASE_URL!).hostname).not.toContain(
      "ep-raspy-forest-aodnetye",
    );
    const sql = neon(process.env.DATABASE_URL!);
    const suffix = randomBytes(6).toString("hex");
    const ids: string[] = [];
    const clients: APIRequestContext[] = [];
    let courseId: string | undefined;
    try {
      for (const identity of ["buyer", "other"]) {
        const client = await playwrightRequest.newContext({
          baseURL,
          extraHTTPHeaders: { Origin: "http://localhost:3000" },
        });
        clients.push(client);
        const signup = await client.post("/api/auth/sign-up/email", {
          data: {
            name: `QA Payment ${identity}`,
            email: `qa-payment-${identity}-${suffix}@taxedco.test`,
            password: randomBytes(24).toString("base64url"),
          },
        });
        expect(signup.status()).toBe(200);
        ids.push((await signup.json()).user.id);
      }
      const [buyer, other] = clients;
      const slug = `qa-payment-${suffix}`;
      const [course] = await sql`
        INSERT INTO "Course" ("id", "slug", "title", "description", "category", "image", "duration", "price", "published", "updatedAt")
        VALUES (${slug}, ${slug}, 'Kelas untuk pengujian pembayaran', 'Fixture lokal untuk memverifikasi hak akses transaksi Sandbox.', 'Dasar Perpajakan', '/assets/images/course-tax.webp', 30, 149000, true, CURRENT_TIMESTAMP)
        RETURNING "id", "slug"
      `;
      courseId = course.id;
      const tampered = await buyer.post("/api/payments/checkout", {
        data: { kind: "COURSE", courseId: course.id, amount: 1 },
      });
      expect(tampered.status()).toBe(400);
      const checkout = await buyer.post("/api/payments/checkout", {
        data: { kind: "COURSE", courseId: course.id },
      });
      expect(checkout.status()).toBe(200);
      const payment = await checkout.json();
      expect(payment.token.length).toBeGreaterThan(10);
      expect(new URL(payment.redirectUrl).origin).toBe(
        "https://app.sandbox.midtrans.com",
      );
      const [order] =
        await sql`SELECT "id", "amount", "status", "userId" FROM "Order" WHERE "id" = ${payment.orderId}`;
      expect(order.amount).toBe(149000);
      expect(order.status).toBe("PENDING");
      expect(order.userId).toBe(ids[0]);
      expect(
        (
          await sql`SELECT COUNT(*)::integer AS count FROM "AccessGrant" WHERE "orderId" = ${order.id}`
        )[0].count,
      ).toBe(0);

      const foreign = await other.post(`/api/payments/${order.id}/status`);
      expect(foreign.status()).toBe(404);
      const forged = await buyer.post("/api/payments/notification", {
        data: {
          order_id: order.id,
          status_code: "200",
          gross_amount: "149000.00",
          signature_key: "0".repeat(128),
          transaction_status: "settlement",
        },
      });
      expect(forged.status()).toBe(403);
      const misleading = await buyer.post("/api/payments/notification", {
        data: {
          order_id: order.id,
          status_code: "200",
          gross_amount: "149000.00",
          signature_key: createHash("sha512")
            .update(order.id + "200149000.00" + process.env.MIDTRANS_SERVER_KEY)
            .digest("hex"),
          transaction_status: "settlement",
        },
      });
      expect(misleading.status()).toBe(200);
      expect(
        (await sql`SELECT "status" FROM "Order" WHERE "id" = ${order.id}`)[0]
          .status,
      ).toBe("PENDING");
      const status = await buyer.post(`/api/payments/${order.id}/status`);
      expect(status.status()).toBe(200);
      expect((await status.json()).status).toBe("PENDING");
      await page.context().addCookies((await buyer.storageState()).cookies);
      await page.goto(`/belajar/${course.slug}`);
      await expect(page).toHaveURL(new RegExp(`/kelas/${course.slug}`));
      await expect(
        page.locator("video, iframe[title='Video pembelajaran']"),
      ).toHaveCount(0);
      expect(
        (
          await sql`SELECT COUNT(*)::integer AS count FROM "AccessGrant" WHERE "orderId" = ${order.id}`
        )[0].count,
      ).toBe(0);
      expect(
        (
          await sql`SELECT COUNT(*)::integer AS count FROM "Enrollment" WHERE "userId" = ${ids[0]} AND "courseId" = ${course.id}`
        )[0].count,
      ).toBe(0);
    } finally {
      if (ids.length) {
        await sql.transaction([
          sql`DELETE FROM "AccessGrant" WHERE "userId" = ANY(${ids}::text[])`,
          sql`DELETE FROM "Order" WHERE "userId" = ANY(${ids}::text[])`,
          sql`DELETE FROM "Enrollment" WHERE "userId" = ANY(${ids}::text[])`,
          sql`DELETE FROM "User" WHERE "id" = ANY(${ids}::text[])`,
        ]);
      }
      if (courseId) await sql`DELETE FROM "Course" WHERE "id" = ${courseId}`;
      await Promise.all(clients.map((client) => client.dispose()));
    }
  });

  test("seeded access ledger enforces Premium expiry on stale mutations and preserves progress and purchased classes", async ({
    baseURL,
    page,
  }) => {
    expect(new URL(baseURL!).origin).toBe("http://localhost:3000");
    expect(new URL(process.env.DATABASE_URL!).hostname).not.toContain(
      "ep-raspy-forest-aodnetye",
    );
    const sql = neon(process.env.DATABASE_URL!);
    const suffix = randomBytes(6).toString("hex");
    const prefix = `qa-payment-access-${suffix}`;
    const buyer = await playwrightRequest.newContext({
      baseURL,
      extraHTTPHeaders: { Origin: "http://localhost:3000" },
    });
    let userId: string | undefined;
    const courses = [prefix, `${prefix}-other`];
    try {
      const signup = await buyer.post("/api/auth/sign-up/email", {
        data: {
          name: "QA Payment Access",
          email: `${prefix}@taxedco.test`,
          password: randomBytes(24).toString("base64url"),
        },
      });
      expect(signup.status()).toBe(200);
      userId = (await signup.json()).user.id;
      for (const id of courses) {
        await sql`
          INSERT INTO "Course" ("id", "slug", "title", "description", "category", "image", "duration", "price", "published", "updatedAt")
          VALUES (${id}, ${id}, 'Kelas uji masa akses', 'Fixture lokal untuk memverifikasi kedaluwarsa akses dan progres kelas.', 'Dasar Perpajakan', '/assets/images/course-tax.webp', 30, 149000, true, CURRENT_TIMESTAMP)
        `;
        await sql`INSERT INTO "Enrollment" ("id", "userId", "courseId") VALUES (${`${id}-enrollment`}, ${userId}, ${id})`;
      }
      // These local ledger fixtures test access rules, not simulated provider settlement.
      await sql.transaction([
        sql`INSERT INTO "Lesson" ("id", "courseId", "title", "description", "position", "duration", "videoUrl") VALUES (${`${prefix}-lesson1`}, ${prefix}, 'Materi pertama', 'Materi yang sudah dipelajari.', 1, 5, '/assets/videos/learning-demo.mp4')`,
        sql`INSERT INTO "Lesson" ("id", "courseId", "title", "description", "position", "duration", "videoUrl") VALUES (${`${prefix}-lesson2`}, ${prefix}, 'Materi kedua', 'Materi untuk pemeriksaan aksi yang sudah kedaluwarsa.', 2, 5, '/assets/videos/learning-demo.mp4')`,
        sql`INSERT INTO "Quiz" ("id", "courseId", "type") VALUES (${`${prefix}-pre`}, ${prefix}, 'PRE')`,
        sql`INSERT INTO "QuizAttempt" ("id", "enrollmentId", "quizId", "score", "passed", "answers") VALUES (${`${prefix}-attempt`}, ${`${prefix}-enrollment`}, ${`${prefix}-pre`}, 100, true, '{}'::jsonb)`,
        sql`INSERT INTO "LessonProgress" ("id", "enrollmentId", "lessonId") VALUES (${`${prefix}-progress`}, ${`${prefix}-enrollment`}, ${`${prefix}-lesson1`})`,
        sql`INSERT INTO "Order" ("id", "userId", "kind", "amount", "months", "status", "updatedAt") VALUES (${`${prefix}-premium-order`}, ${userId}, 'PREMIUM', 100000, 1, 'PAID', CURRENT_TIMESTAMP)`,
        sql`INSERT INTO "AccessGrant" ("id", "userId", "orderId", "startsAt", "expiresAt") VALUES (${`${prefix}-premium-grant`}, ${userId}, ${`${prefix}-premium-order`}, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '1 day')`,
      ]);
      await page.context().addCookies((await buyer.storageState()).cookies);
      await page.goto(`/belajar/${prefix}`);
      await expect(
        page.getByRole("heading", { name: "Materi kedua", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Tandai selesai", exact: true }),
      ).toBeEnabled();

      // Keep this fixture in the application's past even when the local PC and Neon clocks differ.
      const expiredAt = new Date(Date.now() - 60_000).toISOString();
      await sql`UPDATE "AccessGrant" SET "expiresAt" = ${expiredAt}::timestamp WHERE "id" = ${`${prefix}-premium-grant`}`;
      await page
        .getByRole("button", { name: "Tandai selesai", exact: true })
        .click();
      await expect(page).toHaveURL(new RegExp(`/kelas/${prefix}`));
      expect(
        (
          await sql`SELECT COUNT(*)::integer AS count FROM "LessonProgress" WHERE "enrollmentId" = ${`${prefix}-enrollment`}`
        )[0].count,
      ).toBe(1);
      await page.goto(`/belajar/${prefix}`);
      await expect(page).toHaveURL(new RegExp(`/kelas/${prefix}`));

      await sql`UPDATE "AccessGrant" SET "startsAt" = CURRENT_TIMESTAMP + INTERVAL '1 day', "expiresAt" = CURRENT_TIMESTAMP + INTERVAL '2 days' WHERE "id" = ${`${prefix}-premium-grant`}`;
      await page.goto(`/belajar/${prefix}`);
      await expect(page).toHaveURL(new RegExp(`/kelas/${prefix}`));
      await sql`UPDATE "AccessGrant" SET "startsAt" = CURRENT_TIMESTAMP - INTERVAL '1 day', "expiresAt" = CURRENT_TIMESTAMP + INTERVAL '1 day' WHERE "id" = ${`${prefix}-premium-grant`}`;
      await page.goto(`/belajar/${prefix}`);
      await page
        .getByRole("button", { name: "Tandai selesai", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Materi selesai", exact: true }),
      ).toBeDisabled();
      expect(
        (
          await sql`SELECT COUNT(*)::integer AS count FROM "LessonProgress" WHERE "enrollmentId" = ${`${prefix}-enrollment`}`
        )[0].count,
      ).toBe(2);

      await sql`UPDATE "AccessGrant" SET "expiresAt" = ${expiredAt}::timestamp WHERE "id" = ${`${prefix}-premium-grant`}`;
      await sql.transaction([
        sql`INSERT INTO "Order" ("id", "userId", "kind", "courseId", "amount", "status", "updatedAt") VALUES (${`${prefix}-course-order`}, ${userId}, 'COURSE', ${prefix}, 149000, 'PAID', CURRENT_TIMESTAMP)`,
        sql`INSERT INTO "AccessGrant" ("id", "userId", "courseId", "orderId", "startsAt") VALUES (${`${prefix}-course-grant`}, ${userId}, ${prefix}, ${`${prefix}-course-order`}, CURRENT_TIMESTAMP - INTERVAL '1 day')`,
      ]);
      await page.goto(`/belajar/${prefix}`);
      await expect(page).toHaveURL(new RegExp(`/belajar/${prefix}`));
      await expect(
        page.getByRole("button", { name: "Materi selesai", exact: true }),
      ).toBeDisabled();
      await page.goto(`/belajar/${courses[1]}`);
      await expect(page).toHaveURL(new RegExp(`/kelas/${courses[1]}`));
      expect(
        (
          await sql`SELECT COUNT(*)::integer AS count FROM "LessonProgress" WHERE "enrollmentId" = ${`${prefix}-enrollment`}`
        )[0].count,
      ).toBe(2);
    } finally {
      if (userId)
        await sql.transaction([
          sql`DELETE FROM "AccessGrant" WHERE "userId" = ${userId}`,
          sql`DELETE FROM "Order" WHERE "userId" = ${userId}`,
          sql`DELETE FROM "Enrollment" WHERE "userId" = ${userId}`,
          sql`DELETE FROM "User" WHERE "id" = ${userId}`,
        ]);
      await sql`DELETE FROM "Course" WHERE "id" = ANY(${courses}::text[])`;
      await buyer.dispose();
    }
  });
});
