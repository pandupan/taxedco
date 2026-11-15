import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import {
  TableFilters,
  TablePagination,
} from "@/components/admin/table-controls";
import { CheckPaymentButton } from "@/components/payments/order-actions";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Transaksi pembayaran" };
const statuses: Record<string, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Dibayar",
  FAILED: "Gagal",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
  REFUNDED: "Dikembalikan",
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin();
  const search = await searchParams;
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 100) : "";
  const status = Object.hasOwn(statuses, search.status ?? "")
    ? search.status!
    : "all";
  const where = {
    ...(status !== "all" ? { status } : {}),
    ...(q
      ? {
          OR: [
            { id: { contains: q, mode: "insensitive" as const } },
            { user: { email: { contains: q, mode: "insensitive" as const } } },
            { user: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };
  const total = await db.order.count({ where });
  const requested = Number(search.page);
  const page = Math.min(
    Math.max(1, Math.ceil(total / 20)),
    Number.isSafeInteger(requested) && requested > 0 ? requested : 1,
  );
  const orders = await db.order.findMany({
    where,
    take: 20,
    skip: (page - 1) * 20,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      course: { select: { title: true } },
      plan: { select: { name: true } },
      grant: true,
    },
  });
  const currency = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });
  return (
    <>
      <AdminPageHeading
        title="Transaksi pembayaran"
        description="Pantau pembayaran kelas dan Premium. Akses hanya diaktifkan setelah status diverifikasi dari Midtrans."
      />
      <p className="rounded-md border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
        Midtrans Sandbox aktif. Transaksi pada lingkungan ini merupakan
        pembayaran uji dan tidak menarik dana nyata.
      </p>
      <TableFilters
        action="/admin/transaksi"
        query={q}
        placeholder="ID transaksi, nama, atau email"
        filters={[
          {
            name: "status",
            label: "Status pembayaran",
            value: status,
            options: [
              { value: "all", label: "Semua status" },
              ...Object.entries(statuses).map(([value, label]) => ({
                value,
                label,
              })),
            ],
          },
        ]}
      />
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableCaption className="sr-only">
            Pesanan dan status pembayaran Midtrans
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Transaksi</TableHead>
              <TableHead>Pengguna</TableHead>
              <TableHead>Produk</TableHead>
              <TableHead>Nominal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Tindakan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length ? (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="max-w-56 whitespace-normal py-5">
                    <p className="break-all text-xs font-medium">{order.id}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {order.createdAt.toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </TableCell>
                  <TableCell className="min-w-48 whitespace-normal">
                    <p className="text-sm font-medium">{order.user.name}</p>
                    <p className="mt-1 break-all text-xs text-muted-foreground">
                      {order.user.email}
                    </p>
                  </TableCell>
                  <TableCell className="min-w-48 max-w-64 whitespace-normal">
                    <p className="text-sm font-medium">
                      {order.kind === "COURSE"
                        ? order.course?.title || "Kelas"
                        : order.plan?.name || `Premium ${order.months} bulan`}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {order.kind === "COURSE"
                        ? "Pembelian kelas"
                        : "Langganan Premium"}
                    </p>
                    {order.grant?.expiresAt && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Akses sampai{" "}
                        {order.grant.expiresAt.toLocaleDateString("id-ID")}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="font-medium tabular-nums">
                    {currency.format(order.amount)}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <Badge
                      variant={order.status === "PAID" ? "default" : "outline"}
                    >
                      {statuses[order.status] || order.status}
                    </Badge>
                    {order.paymentType && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {order.paymentType.replaceAll("_", " ")}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <CheckPaymentButton orderId={order.id} />
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-12 text-center text-muted-foreground"
                >
                  Belum ada transaksi yang cocok dengan filter ini.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <TablePagination
        page={page}
        total={total}
        path="/admin/transaksi"
        query={{ q, status }}
      />
    </>
  );
}
