import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hasCourseAccess } from "@/lib/access";
import { isSameMediaOrigin } from "@/lib/media-ticket";
import { createSnapTransaction, paymentsEnabled } from "@/lib/midtrans";
import {
  consumePaymentSlot,
  paymentJson,
  readPaymentJson,
} from "@/lib/payment-http";

export const runtime = "nodejs";

const checkoutSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("COURSE"), courseId: z.string().min(1).max(100) })
    .strict(),
  z
    .object({ kind: z.literal("PREMIUM"), planId: z.string().min(1).max(100) })
    .strict(),
]);

export async function POST(request: Request) {
  if (
    !isSameMediaOrigin(
      request.headers.get("origin"),
      request.url,
      process.env.BETTER_AUTH_URL,
    )
  )
    return paymentJson({ error: "Permintaan tidak diizinkan." }, 403);
  const user = await getCurrentUser();
  if (!user)
    return paymentJson({ error: "Silakan masuk terlebih dahulu." }, 401);
  if (!paymentsEnabled())
    return paymentJson({ error: "Pembayaran Sandbox belum tersedia." }, 503);
  let input: z.infer<typeof checkoutSchema>;
  try {
    input = checkoutSchema.parse(await readPaymentJson(request));
  } catch {
    return paymentJson({ error: "Pilihan pembelian tidak valid." }, 400);
  }

  try {
    let item: {
      amount: number;
      label: string;
      courseId?: string;
      planId?: string;
      months?: number;
    };
    if (input.kind === "COURSE") {
      const course = await db.course.findUnique({
        where: { id: input.courseId, published: true },
      });
      if (!course) return paymentJson({ error: "Kelas tidak tersedia." }, 404);
      if (await hasCourseAccess(user, course))
        return paymentJson(
          { error: "Anda sudah dapat mengakses kelas ini." },
          409,
        );
      item = { amount: course.price, label: course.title, courseId: course.id };
    } else {
      const plan = await db.premiumPlan.findUnique({
        where: { id: input.planId, active: true },
      });
      if (!plan || ![1, 3, 6, 12].includes(plan.months))
        return paymentJson({ error: "Paket Premium tidak tersedia." }, 404);
      if (user.role === "ADMIN" || user.role === "SUPER_ADMIN")
        return paymentJson(
          { error: "Administrator sudah memiliki akses seluruh materi." },
          409,
        );
      item = {
        amount: plan.price,
        label: plan.name,
        planId: plan.id,
        months: plan.months,
      };
    }
    if (
      !Number.isSafeInteger(item.amount) ||
      item.amount < 1 ||
      item.amount > 100_000_000
    )
      return paymentJson({ error: "Harga pembelian belum tersedia." }, 400);
    if (!(await consumePaymentSlot(user.id, "checkout")))
      return paymentJson(
        {
          error: "Terlalu banyak permintaan. Coba kembali beberapa menit lagi.",
        },
        429,
      );
    const order = await db.order.create({
      data: {
        id: `TXD-${randomUUID()}`,
        userId: user.id,
        kind: input.kind,
        amount: item.amount,
        courseId: item.courseId,
        planId: item.planId,
        months: item.months,
      },
    });
    try {
      const snap = await createSnapTransaction({
        id: order.id,
        amount: order.amount,
        label: item.label,
      });
      await db.order.update({
        where: { id: order.id },
        data: { snapToken: snap.token, snapRedirectUrl: snap.redirectUrl },
      });
      return paymentJson({ orderId: order.id, ...snap });
    } catch {
      await db.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
      return paymentJson(
        { error: "Pembayaran belum dapat dibuat. Silakan coba lagi." },
        503,
      );
    }
  } catch {
    console.error("Checkout unavailable");
    return paymentJson(
      { error: "Pembayaran belum dapat dibuat. Silakan coba lagi." },
      503,
    );
  }
}
