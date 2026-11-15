import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { paymentsEnabled, reconcileOrder } from "@/lib/midtrans";
import {
  midtransNotificationSchema,
  verifyMidtransSignature,
} from "@/lib/midtrans-rules";
import { paymentJson, readPaymentJson } from "@/lib/payment-http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!paymentsEnabled())
    return paymentJson({ error: "Pembayaran belum tersedia." }, 503);
  let input;
  try {
    input = midtransNotificationSchema.parse(await readPaymentJson(request));
  } catch {
    return paymentJson({ error: "Notifikasi tidak valid." }, 400);
  }
  if (!verifyMidtransSignature(input, process.env.MIDTRANS_SERVER_KEY!))
    return paymentJson({ error: "Notifikasi tidak valid." }, 403);
  try {
    const order = await db.order.findUnique({
      where: { id: input.order_id },
      select: { id: true, amount: true },
    });
    if (!order) return paymentJson({ error: "Pesanan tidak ditemukan." }, 404);
    if (Number(input.gross_amount) !== order.amount)
      return paymentJson({ error: "Nilai transaksi tidak sesuai." }, 400);
    await reconcileOrder(order.id);
    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin");
    revalidatePath("/admin/transaksi");
    revalidatePath("/belajar", "layout");
    return paymentJson({ received: true });
  } catch {
    console.error("Payment notification unavailable");
    return paymentJson(
      { error: "Notifikasi belum diproses. Silakan coba lagi." },
      503,
    );
  }
}
