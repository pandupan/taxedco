import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { Pool } from "@neondatabase/serverless";
import { hashPassword } from "better-auth/crypto";
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
} from "./test-fixtures";

test("super admin mengelola peran, profil, status akun, dan harga tanpa membuka eskalasi admin", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(240000);
  test.skip(
    new URL(baseURL!).hostname !== "localhost",
    "Fixture sesi ini khusus database pengembangan lokal.",
  );
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || !process.env.DATABASE_URL)
    throw new Error("Konfigurasi pengujian lokal belum lengkap.");
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  const suffix = randomBytes(6).toString("hex");
  const targetId = randomUUID();
  const peerId = randomUUID();
  const email = `qa-role-${suffix}@taxedco.test`;
  const password = randomBytes(24).toString("base64url");
  const sessionIds: string[] = [];
  const contexts: BrowserContext[] = [];
  let originalPrice: number | undefined;

  async function contextFor(userId: string, engine: Browser = browser) {
    const context = await engine.newContext();
    contexts.push(context);
    const id = randomUUID();
    const token = randomBytes(32).toString("base64url");
    sessionIds.push(id);
    await db.query(
      'INSERT INTO "Session" (id,token,"userId","expiresAt","createdAt","updatedAt") VALUES ($1,$2,$3,NOW()+interval \'1 hour\',NOW(),NOW())',
      [id, token, userId],
    );
    // Match the installed Better Call cookie signer, using local test sessions only.
    const signed = encodeURIComponent(
      `${token}.${createHmac("sha256", secret!).update(token).digest("base64")}`,
    );
    await context.addCookies([
      {
        name: "better-auth.session_token",
        value: signed,
        url: baseURL!,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const session = await context.request.get(
      `${baseURL}/api/auth/get-session`,
    );
    expect((await session.json()).user.id).toBe(userId);
    return context;
  }

  try {
    const owner = await db.query(
      'SELECT id FROM "User" WHERE email=$1 AND "emailVerified"=true',
      ["pangestup60@gmail.com"],
    );
    const admin = await db.query(
      "SELECT id FROM \"User\" WHERE email=$1 AND role='ADMIN'",
      [process.env.DEMO_ADMIN_EMAIL],
    );
    expect(owner.rowCount).toBe(1);
    expect(admin.rowCount).toBe(1);
    for (const [id, userEmail, role, name] of [
      [targetId, email, "USER", `QA Role ${suffix}`],
      [
        peerId,
        `qa-admin-peer-${suffix}@taxedco.test`,
        "ADMIN",
        `QA Admin Peer ${suffix}`,
      ],
    ]) {
      await db.query(
        'INSERT INTO "User" (id,name,email,"emailVerified",role,"createdAt","updatedAt") VALUES ($1,$2,$3,true,$4,NOW(),NOW())',
        [id, name, userEmail, role],
      );
    }
    await db.query(
      'INSERT INTO "Account" (id,"accountId","providerId","userId",password,"createdAt","updatedAt") VALUES ($1,$2,\'credential\',$2,$3,NOW(),NOW())',
      [randomUUID(), targetId, await hashPassword(password)],
    );
    const ownerContext = await contextFor(owner.rows[0].id);
    const adminContext = await contextFor(admin.rows[0].id);
    const learnerContext = await contextFor(targetId);
    const adminPage = await adminContext.newPage();
    const ownerPage = await ownerContext.newPage();

    await adminPage.goto(`${baseURL}/admin/administrator`);
    await expect(adminPage).toHaveURL(`${baseURL}/admin`);
    await expect(
      adminPage.getByRole("link", {
        name: "Kelola administrator",
        exact: true,
      }),
    ).toHaveCount(0);
    await adminPage.goto(`${baseURL}/admin/peserta?q=${email}`);
    await adminPage
      .getByRole("button", { name: "Edit profil", exact: true })
      .click();
    await adminPage
      .getByLabel("Nama lengkap", { exact: true })
      .fill(`QA Role Diubah ${suffix}`);
    await adminPage
      .getByLabel("Perusahaan", { exact: true })
      .fill("Taxedco QA");
    await adminPage
      .getByRole("button", { name: "Simpan profil pengguna", exact: true })
      .click();
    await expect(
      adminPage.getByRole("dialog").getByRole("status"),
    ).toContainText("berhasil disimpan");
    expect(
      (
        await db.query('SELECT name,company FROM "User" WHERE id=$1', [
          targetId,
        ])
      ).rows[0],
    ).toEqual({ name: `QA Role Diubah ${suffix}`, company: "Taxedco QA" });

    await adminPage
      .getByRole("dialog")
      .locator('input[name="userId"]')
      .evaluate((input, id) => {
        (input as HTMLInputElement).value = id;
      }, peerId);
    await adminPage
      .getByRole("button", { name: "Simpan profil pengguna", exact: true })
      .click();
    await expect(
      adminPage.getByRole("dialog").getByRole("alert"),
    ).toContainText("tidak memiliki akses");
    expect(
      (await db.query('SELECT name FROM "User" WHERE id=$1', [peerId])).rows[0]
        .name,
    ).toBe(`QA Admin Peer ${suffix}`);

    await ownerPage.goto(`${baseURL}/admin/administrator`);
    await ownerPage
      .getByLabel("Email akun terdaftar", { exact: true })
      .fill(email);
    await ownerPage
      .getByRole("button", { name: "Jadikan administrator", exact: true })
      .click();
    await expect(ownerPage.getByRole("status")).toContainText(
      "Peran berhasil diubah",
    );
    expect(
      (await db.query('SELECT role FROM "User" WHERE id=$1', [targetId]))
        .rows[0].role,
    ).toBe("ADMIN");
    expect(
      (
        await db.query(
          'SELECT COUNT(*)::int AS count FROM "Session" WHERE "userId"=$1',
          [targetId],
        )
      ).rows[0].count,
    ).toBe(0);
    const expiredSessionPage = await learnerContext.newPage();
    await expiredSessionPage.goto(`${baseURL}/dashboard`);
    await expect(expiredSessionPage).toHaveURL(`${baseURL}/masuk`);

    await ownerPage
      .getByLabel("Email akun terdaftar", { exact: true })
      .fill("pangestup60@gmail.com");
    await ownerPage
      .getByRole("button", { name: "Jadikan administrator", exact: true })
      .click();
    await expect(ownerPage.getByRole("main").getByRole("alert")).toContainText(
      "tidak dapat diubah",
    );
    await ownerPage.goto(`${baseURL}/admin/peserta?q=${email}`);
    await ownerPage
      .getByRole("button", { name: "Edit profil", exact: true })
      .click();
    await ownerPage.getByLabel("Akun aktif", { exact: true }).uncheck();
    await ownerPage
      .getByRole("button", { name: "Simpan profil pengguna", exact: true })
      .click();
    await expect(
      ownerPage.getByRole("dialog").getByRole("status"),
    ).toContainText("berhasil disimpan");
    const deniedLogin = await learnerContext.request.post(
      `${baseURL}/api/auth/sign-in/email`,
      { headers: { Origin: baseURL! }, data: { email, password } },
    );
    expect(deniedLogin.status()).toBe(403);
    await ownerPage.getByLabel("Akun aktif", { exact: true }).check();
    await ownerPage
      .getByRole("button", { name: "Simpan profil pengguna", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (
            await db.query('SELECT "isActive" FROM "User" WHERE id=$1', [
              targetId,
            ])
          ).rows[0].isActive,
      )
      .toBe(true);
    await ownerPage.goto(`${baseURL}/admin/administrator`);
    const row = ownerPage.getByRole("row").filter({ hasText: email });
    await row
      .getByRole("button", { name: "Cabut akses admin", exact: true })
      .click();
    await ownerPage
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cabut akses admin", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (await db.query('SELECT role FROM "User" WHERE id=$1', [targetId]))
            .rows[0].role,
      )
      .toBe("USER");

    originalPrice = (
      await db.query("SELECT price FROM \"PremiumPlan\" WHERE id='premium-1'")
    ).rows[0].price;
    await ownerPage.goto(`${baseURL}/admin/harga`);
    const planForm = ownerPage.locator("form").filter({
      has: ownerPage.locator('input[name="planId"][value="premium-1"]'),
    });
    await planForm
      .locator('input[name="price"]')
      .fill(String(originalPrice! + 1000));
    await planForm
      .getByRole("button", { name: "Simpan paket", exact: true })
      .click();
    await expect(planForm.getByRole("status")).toContainText(
      "Paket Premium tersimpan.",
    );
    expect(
      (await db.query("SELECT price FROM \"PremiumPlan\" WHERE id='premium-1'"))
        .rows[0].price,
    ).toBe(originalPrice! + 1000);
  } finally {
    if (originalPrice !== undefined)
      await db.query(
        "UPDATE \"PremiumPlan\" SET price=$1 WHERE id='premium-1'",
        [originalPrice],
      );
    for (const context of contexts) await context.close();
    await db.query('DELETE FROM "Session" WHERE id=ANY($1::text[])', [
      sessionIds,
    ]);
    await db.query('DELETE FROM "User" WHERE id=ANY($1::text[])', [
      [targetId, peerId],
    ]);
    await db.end();
  }
});
