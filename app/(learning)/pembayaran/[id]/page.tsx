import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { isAdmin } from "@/lib/roles";
import { OrderCard } from "@/components/payments/order-card";

export const metadata = {
  title: "Detail pesanan",
  robots: { index: false, follow: false },
};

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const order = await db.order.findFirst({
    where: {
      id: (await params).id,
      ...(isAdmin(user) ? {} : { userId: user.id }),
    },
    include: {
      course: { select: { id: true, slug: true, title: true } },
      plan: { select: { name: true } },
      grant: { select: { expiresAt: true, revokedAt: true } },
    },
  });
  if (!order) notFound();
  return (
    <main id="main-content" className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/transaksi"
          className="text-sm font-medium text-primary hover:underline"
        >
          Kembali ke transaksi saya
        </Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">
          Detail pesanan
        </h1>
        <p className="mb-7 mt-3 text-sm leading-7 text-muted-foreground">
          Pembayaran menggunakan Midtrans Sandbox. Gunakan data uji pembayaran.
          Status dari penyedia pembayaran menentukan aktivasi akses belajar.
        </p>
        <OrderCard order={order} />
      </div>
    </main>
  );
}
