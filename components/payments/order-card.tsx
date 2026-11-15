import Link from "next/link";
import { enroll } from "@/lib/actions/learning";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckPaymentButton } from "@/components/payments/order-actions";

type OrderSummary = {
  id: string;
  amount: number;
  kind: string;
  status: string;
  months: number | null;
  createdAt: Date;
  snapRedirectUrl: string | null;
  course: { id: string; slug: string; title: string } | null;
  plan: { name: string } | null;
  grant: { expiresAt: Date | null; revokedAt: Date | null } | null;
};

const labels: Record<string, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Lunas",
  FAILED: "Gagal",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
  REFUNDED: "Dikembalikan",
};

export function OrderCard({ order }: { order: OrderSummary }) {
  const validSnap = order.snapRedirectUrl?.startsWith(
    "https://app.sandbox.midtrans.com/",
  );
  return (
    <article className="rounded-xl border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Badge variant={order.status === "PAID" ? "default" : "secondary"}>
            {labels[order.status] || order.status}
          </Badge>
          <h2 className="mt-3 text-lg font-semibold">
            {order.course?.title ||
              order.plan?.name ||
              (order.kind === "PREMIUM"
                ? `Premium ${order.months} bulan`
                : "Pembelian kelas")}
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            {new Intl.DateTimeFormat("id-ID", {
              dateStyle: "long",
              timeZone: "Asia/Jakarta",
            }).format(order.createdAt)}
          </p>
          <p className="mt-1 break-all text-xs leading-6 text-muted-foreground">
            Nomor pesanan: {order.id}
          </p>
        </div>
        <p className="text-lg font-semibold tabular-nums">
          {new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
          }).format(order.amount)}
        </p>
      </div>
      {order.status === "PAID" && !order.grant?.revokedAt && (
        <p className="mt-4 text-sm text-muted-foreground">
          {order.grant?.expiresAt
            ? `Akses Premium hingga ${new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(order.grant.expiresAt)}.`
            : "Akses kelas telah aktif."}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-start gap-3 border-t pt-5">
        {order.status === "PENDING" && validSnap && (
          <Button asChild size="sm">
            <a href={order.snapRedirectUrl!}>Lanjutkan pembayaran Sandbox</a>
          </Button>
        )}
        {order.status === "PAID" &&
          !order.grant?.revokedAt &&
          (order.course ? (
            <form action={enroll.bind(null, order.course.id)}>
              <Button size="sm" type="submit">
                Mulai belajar
              </Button>
            </form>
          ) : (
            <Button asChild size="sm">
              <Link href="/kelas">Pilih kelas Premium</Link>
            </Button>
          ))}
        <CheckPaymentButton orderId={order.id} />
        <Button asChild variant="ghost" size="sm">
          <Link href={`/pembayaran/${encodeURIComponent(order.id)}`}>
            Detail pesanan
          </Link>
        </Button>
      </div>
    </article>
  );
}
