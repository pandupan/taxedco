import assert from "node:assert/strict";
import test from "node:test";
import { renderWelcomeEmail, renderPaymentEmail } from "../lib/email-templates";
import {
  isDeliverableEmail,
  emailRetryAt,
  validEmailSender,
  isAllowedTestRecipient,
} from "../lib/email-delivery-rules";

const appUrl = "https://taxedco.vercel.app";
const when = new Date("2026-11-15T03:30:00Z");
const payment = {
  name: "Pandu",
  appUrl,
  orderId: "TXD-preview-001",
  productName: "Premium 1 bulan",
  kind: "PREMIUM" as const,
  amount: 99000,
  paidAt: when,
  accessStartsAt: when,
  accessExpiresAt: new Date("2026-12-15T03:30:00Z"),
};

test("welcome escapes hostile names and links to real account pages", () => {
  const email = renderWelcomeEmail({
    name: '<img src=x onerror="alert(1)">&',
    appUrl,
    createdAt: when,
  });
  assert.ok(!email.html.includes("<img src=x"));
  assert.ok(
    email.html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;"),
  );
  assert.match(email.html, /https:\/\/taxedco\.vercel\.app\/dashboard/);
  assert.match(email.text, /https:\/\/taxedco\.vercel\.app\/dashboard\/profil/);
  assert.ok(!/MVP|demo|prototipe/i.test(email.html));
  assert.match(email.html, /lang="id"/);
  assert.match(email.html, /max-width:600px/);
  assert.match(email.html, /prefers-color-scheme:dark/);
});

test("payment receipt carries amount, expiry, real timezone and honest Sandbox context", () => {
  const email = renderPaymentEmail(payment);
  assert.match(email.subject, /Sandbox/);
  assert.match(email.text, /99\.000/);
  assert.match(email.text, /15 Desember 2026/);
  assert.match(email.text, /10\.30 WIB/);
  assert.match(email.html, /tidak memotong dana nyata/);
  assert.match(email.html, /TXD-preview-001/);
  assert.match(email.html, /\/pembayaran\/TXD-preview-001/);
});

test("purchased class is permanent and renewal is scheduled after the current access", () => {
  const course = renderPaymentEmail({
    ...payment,
    kind: "COURSE",
    courseSlug: 'modul"><script>alert(1)</script>',
    productName: "Kelas <script>alert(1)</script>",
  });
  assert.match(course.text, /Tanpa batas waktu/);
  assert.ok(!course.html.includes("<script>"));
  assert.match(course.html, /Kelas &lt;script&gt;/);
  assert.match(course.html, /modul%22%3E%3Cscript%3E/);
  const renewal = renderPaymentEmail({
    ...payment,
    accessStartsAt: new Date("2026-12-15T03:30:00Z"),
    accessExpiresAt: new Date("2027-01-15T03:30:00Z"),
  });
  assert.match(renewal.text, /Mulai 15 Desember 2026, hingga 15 Januari 2027/);
  assert.match(
    renewal.html,
    /setelah masa aktif Premium yang sekarang berakhir/,
  );
});

test("email content rejects unsafe app origins and invalid payment values", () => {
  for (const origin of [
    "javascript:alert(1)",
    "http://public.example.com",
    "https://name:secret@example.com",
  ])
    assert.throws(() =>
      renderWelcomeEmail({ name: "Pandu", appUrl: origin, createdAt: when }),
    );
  for (const amount of [-1, NaN, 12.5])
    assert.throws(() => renderPaymentEmail({ ...payment, amount }));
  assert.doesNotThrow(() =>
    renderWelcomeEmail({
      name: "Pandu",
      appUrl: "http://localhost:3000",
      createdAt: when,
    }),
  );
});

test("recipients and senders cannot inject headers or bounce against reserved test domains", () => {
  for (const email of [
    "demo@taxedco.test",
    "demo@example.invalid",
    "person@example.example",
    "x\r\nBcc:other@gmail.com",
    "not-an-email",
  ])
    assert.equal(isDeliverableEmail(email), false);
  assert.equal(isDeliverableEmail("pangestup60@gmail.com"), true);
  assert.equal(isDeliverableEmail("delivered+taxedco@resend.dev"), true);
  assert.equal(
    validEmailSender("Taxedco <notifikasi@mail.taxedco.com>"),
    "Taxedco <notifikasi@mail.taxedco.com>",
  );
  assert.equal(
    validEmailSender(
      "Taxedco\r\nBcc:other@gmail.com <notifikasi@mail.taxedco.com>",
    ),
    null,
  );
});

test("delivery retries back off without an unbounded delay", () => {
  assert.equal(emailRetryAt(when, 1).getTime() - when.getTime(), 60000);
  assert.equal(emailRetryAt(when, 3).getTime() - when.getTime(), 240000);
  assert.equal(emailRetryAt(when, 100).getTime() - when.getTime(), 6 * 3600000);
});

test("Resend testing never forwards another user's email to the account owner", () => {
  assert.equal(
    isAllowedTestRecipient(
      "pangestup60@gmail.com",
      "Taxedco <onboarding@resend.dev>",
      "pangestup60@gmail.com",
    ),
    true,
  );
  assert.equal(
    isAllowedTestRecipient(
      "customer@gmail.com",
      "Taxedco <onboarding@resend.dev>",
      "pangestup60@gmail.com",
    ),
    false,
  );
  assert.equal(
    isAllowedTestRecipient(
      "customer@gmail.com",
      "Taxedco <onboarding@resend.dev>",
      undefined,
    ),
    false,
  );
  assert.equal(
    isAllowedTestRecipient(
      "customer@gmail.com",
      "Taxedco <notifikasi@mail.taxedco.com>",
      "pangestup60@gmail.com",
    ),
    true,
  );
});
