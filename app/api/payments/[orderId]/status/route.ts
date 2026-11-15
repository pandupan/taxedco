import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { isSameMediaOrigin } from "@/lib/media-ticket";
import { reconcileOrder } from "@/lib/midtrans";
import { consumePaymentSlot, paymentJson } from "@/lib/payment-http";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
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
  const { orderId } = await params;
  if (orderId.length > 100)
    return paymentJson({ error: "Pesanan tidak ditemukan." }, 404);
  try {
    const order = await db.order.findUnique({ where: { id: orderId } });
    if (
      !order ||
      (order.userId !== user.id &&
        !["ADMIN", "SUPER_ADMIN"].includes(user.role))
    )
      return paymentJson({ error: "Pesanan tidak ditemukan." }, 404);
    if (!(await consumePaymentSlot(user.id, "status")))
      return paymentJson(
        { error: "Tunggu sebentar sebelum memeriksa kembali." },
        429,
      );
    const result = await reconcileOrder(order.id);
    const [course, grant] = await Promise.all([
      order.courseId
        ? db.course.findUnique({
            where: { id: order.courseId },
            select: { slug: true },
          })
        : null,
      db.accessGrant.findUnique({
        where: { orderId: order.id },
        select: { expiresAt: true },
      }),
    ]);
    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin");
    revalidatePath("/admin/transaksi");
    revalidatePath("/belajar", "layout");
    return paymentJson({
      id: order.id,
      status: result.status,
      courseSlug: course?.slug,
      expiresAt: grant?.expiresAt,
    });
  } catch {
    console.error("Payment status unavailable");
    return paymentJson(
      { error: "Status pembayaran belum dapat diperiksa. Silakan coba lagi." },
      503,
    );
  }
}
