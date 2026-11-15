import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getPremiumExpiry } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { OrderCard } from "@/components/payments/order-card";

export const metadata = { title: "Transaksi saya" };

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const user = await requireUser();
  const requestedOrder = (await searchParams).order;
  const [orders, expiry] = await Promise.all([
    db.order.findMany({
      where: { userId: user.id },
      include: {
        course: { select: { id: true, slug: true, title: true } },
        plan: { select: { name: true } },
        grant: { select: { expiresAt: true, revokedAt: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    getPremiumExpiry(user.id),
  ]);
  const selectedOrder =
    requestedOrder && orders.find((order) => order.id === requestedOrder);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Transaksi saya</h1>
      <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
        Pantau 50 pembelian terbaru dan lanjutkan pembayaran yang belum selesai.
        Akses aktif setelah pembayaran dikonfirmasi.
      </p>
      {expiry && (
        <p className="mt-5 rounded-lg border bg-primary/5 p-4 text-sm">
          Premium aktif hingga{" "}
          <strong>
            {new Intl.DateTimeFormat("id-ID", {
              dateStyle: "long",
              timeZone: "Asia/Jakarta",
            }).format(expiry)}
          </strong>
          .
        </p>
      )}
      {selectedOrder && (
        <p
          role="status"
          className="mt-5 rounded-lg border p-4 text-sm leading-7"
        >
          Anda kembali dari pembayaran. Jika akses belum aktif, pilih “Periksa
          status” pada pesanan di bawah.
        </p>
      )}
      <p className="mt-5 text-xs leading-6 text-muted-foreground">
        Midtrans Sandbox: riwayat ini berisi transaksi uji coba, tanpa
        pembayaran dana nyata.
      </p>
      {orders.length ? (
        <div className="mt-7 space-y-5">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed p-8">
          <h2 className="text-lg font-semibold">Belum ada transaksi</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Pilih kelas atau paket Premium untuk memperluas materi yang dapat
            Anda pelajari.
          </p>
          <Button asChild className="mt-5">
            <Link href="/kelas">Lihat kelas</Link>
          </Button>
        </div>
      )}
    </>
  );
}
