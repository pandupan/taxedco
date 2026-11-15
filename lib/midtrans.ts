import "server-only";
import { after as afterResponse } from "next/server";
import { db } from "@/lib/db";
import { addCalendarMonths } from "@/lib/access-rules";
import {
  enqueuePaymentEmail,
  retryPendingEmailsForUser,
} from "@/lib/email-notifications";
import {
  midtransStatusSchema,
  nextPaymentStatus,
  sandboxPaymentConfigured,
  verifiedPaymentStatus,
} from "@/lib/midtrans-rules";

const SNAP_URL = "https://app.sandbox.midtrans.com/snap/v1/transactions";
const STATUS_URL = "https://api.sandbox.midtrans.com/v2";

function authorization() {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!sandboxPaymentConfigured(key, process.env.MIDTRANS_IS_PRODUCTION))
    throw new Error("Pembayaran Sandbox belum tersedia.");
  return `Basic ${Buffer.from(`${key}:`).toString("base64")}`;
}

export function paymentsEnabled() {
  return sandboxPaymentConfigured(
    process.env.MIDTRANS_SERVER_KEY,
    process.env.MIDTRANS_IS_PRODUCTION,
  );
}

export async function createSnapTransaction(order: {
  id: string;
  amount: number;
  label: string;
}) {
  const origin = process.env.BETTER_AUTH_URL;
  if (!origin) throw new Error("Alamat pembayaran belum tersedia.");
  const response = await fetch(SNAP_URL, {
    method: "POST",
    headers: {
      Authorization: authorization(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      transaction_details: { order_id: order.id, gross_amount: order.amount },
      item_details: [
        {
          id: order.id,
          price: order.amount,
          quantity: 1,
          name: order.label.slice(0, 50),
        },
      ],
      credit_card: { secure: true },
      callbacks: {
        finish: new URL(`/dashboard/transaksi?order=${order.id}`, origin).href,
      },
      expiry: { unit: "hours", duration: 24 },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Layanan pembayaran belum dapat diakses.");
  const value = (await response.json()) as {
    token?: unknown;
    redirect_url?: unknown;
  };
  if (
    typeof value.token !== "string" ||
    value.token.length > 200 ||
    typeof value.redirect_url !== "string"
  )
    throw new Error("Respons pembayaran tidak valid.");
  const redirect = new URL(value.redirect_url);
  if (redirect.origin !== "https://app.sandbox.midtrans.com")
    throw new Error("Alamat pembayaran tidak valid.");
  return { token: value.token, redirectUrl: redirect.href };
}

async function getMidtransStatus(orderId: string) {
  const response = await fetch(
    `${STATUS_URL}/${encodeURIComponent(orderId)}/status`,
    {
      headers: { Authorization: authorization(), Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  const value: unknown = await response.json();
  // A Snap order has no Core status until the customer selects a payment method.
  if (
    value &&
    typeof value === "object" &&
    "status_code" in value &&
    value.status_code === "404"
  )
    return null;
  if (!response.ok) throw new Error("Status pembayaran belum dapat diperiksa.");
  return midtransStatusSchema.parse(value);
}

export async function reconcileOrder(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  const provider = await getMidtransStatus(order.id);
  if (!provider) return order;
  const incoming = verifiedPaymentStatus(provider, order.id, order.amount);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const updated = await db.$transaction(
        async (tx) => {
          // Serialize every order of this user so simultaneous renewals cannot overlap.
          await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${order.userId} FOR UPDATE`;
          const current = await tx.order.findUniqueOrThrow({
            where: { id: order.id },
            include: { grant: true },
          });
          const status = nextPaymentStatus(current.status, incoming);
          const now = new Date();
          if (status === "PAID" && !current.grant) {
            if (current.kind === "COURSE" && current.courseId) {
              await tx.accessGrant.create({
                data: {
                  userId: current.userId,
                  courseId: current.courseId,
                  orderId: current.id,
                  startsAt: now,
                },
              });
              await tx.enrollment.upsert({
                where: {
                  userId_courseId: {
                    userId: current.userId,
                    courseId: current.courseId,
                  },
                },
                create: { userId: current.userId, courseId: current.courseId },
                update: {},
              });
            } else if (current.kind === "PREMIUM" && current.months) {
              const latest = await tx.accessGrant.aggregate({
                where: {
                  userId: current.userId,
                  courseId: null,
                  revokedAt: null,
                  expiresAt: { gt: now },
                },
                _max: { expiresAt: true },
              });
              const startsAt = latest._max.expiresAt ?? now;
              await tx.accessGrant.create({
                data: {
                  userId: current.userId,
                  orderId: current.id,
                  startsAt,
                  expiresAt: addCalendarMonths(startsAt, current.months),
                },
              });
            } else {
              throw new Error("Isi pesanan tidak valid.");
            }
          }
          if (
            ["REFUNDED", "CANCELLED"].includes(status) &&
            current.grant &&
            !current.grant.revokedAt
          )
            await tx.accessGrant.update({
              where: { id: current.grant.id },
              data: { revokedAt: now },
            });
          const updatedOrder = await tx.order.update({
            where: { id: current.id },
            data: {
              status,
              transactionId: provider.transaction_id,
              paymentType: provider.payment_type ?? null,
              paidAt: current.paidAt ?? (status === "PAID" ? now : null),
            },
          });
          if (status === "PAID" && !current.grant)
            await enqueuePaymentEmail(tx, current.id);
          return updatedOrder;
        },
        { isolationLevel: "Serializable", timeout: 10000 },
      );
      if (updated.status === "PAID")
        afterResponse(() => retryPendingEmailsForUser(updated.userId));
      return updated;
    } catch (error) {
      if (
        attempt < 2 &&
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2034"
      )
        continue;
      throw error;
    }
  }
  throw new Error("Status pembayaran belum tersimpan.");
}
