import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CreditCard, FileText, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Ringkasan admin" };
const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default async function AdminPage() {
  await requireAdmin();
  const [
    courses,
    published,
    lessons,
    learners,
    activeLearners,
    enrollments,
    paid,
    pending,
    recentEnrollments,
    recentOrders,
  ] = await Promise.all([
    db.course.count(),
    db.course.count({ where: { published: true } }),
    db.lesson.count(),
    db.user.count({ where: { role: "USER" } }),
    db.user.count({ where: { role: "USER", isActive: true } }),
    db.enrollment.count(),
    db.order.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
      _count: true,
    }),
    db.order.count({ where: { status: "PENDING" } }),
    db.enrollment.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
    }),
    db.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true } },
        course: { select: { title: true } },
        plan: { select: { name: true } },
      },
    }),
  ]);

  const stats = [
    {
      label: "Kelas",
      value: courses,
      detail: `${published} terbit · ${lessons} modul`,
      icon: BookOpen,
    },
    {
      label: "Peserta",
      value: learners,
      detail: `${activeLearners} akun aktif`,
      icon: Users,
    },
    {
      label: "Pendaftaran kelas",
      value: enrollments,
      detail: "Seluruh aktivitas belajar",
      icon: FileText,
    },
    {
      label: "Pembayaran Sandbox",
      value: currency.format(paid._sum.amount ?? 0),
      detail: `${paid._count} dibayar · ${pending} menunggu`,
      icon: CreditCard,
    },
  ];

  return (
    <>
      <AdminPageHeading
        title="Ringkasan pembelajaran"
        description="Pantau aktivitas belajar, kelola konten, dan tinjau pembayaran dalam satu workspace."
      >
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/artikel/baru">Tulis artikel</Link>
          </Button>
          <Button asChild>
            <Link href="/admin/kelas/baru">Buat kelas</Link>
          </Button>
        </div>
      </AdminPageHeading>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
              <Icon
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardHeader>
            <CardContent>
              <p className="break-words text-2xl font-semibold tracking-tight tabular-nums xl:text-3xl">
                {value}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="min-w-0 overflow-hidden rounded-lg border">
          <div className="flex items-center justify-between gap-4 border-b px-5 py-5">
            <h2 className="font-semibold">Pendaftaran terakhir</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/peserta">Kelola pengguna</Link>
            </Button>
          </div>
          <Table>
            <TableCaption className="sr-only">
              Pendaftaran kelas terbaru
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Peserta</TableHead>
                <TableHead>Kelas</TableHead>
                <TableHead className="pr-5">Bergabung</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentEnrollments.length ? (
                recentEnrollments.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="min-w-44 whitespace-normal py-5 pl-5">
                      <p className="font-medium">{entry.user.name}</p>
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        {entry.user.email}
                      </p>
                    </TableCell>
                    <TableCell className="min-w-40 max-w-64 whitespace-normal text-sm">
                      {entry.course.title}
                    </TableCell>
                    <TableCell className="pr-5 text-xs text-muted-foreground">
                      {entry.createdAt.toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                      })}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="px-5 py-12 text-center text-sm text-muted-foreground"
                  >
                    Belum ada pendaftaran kelas.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </section>
        <section className="min-w-0 rounded-lg border">
          <div className="flex items-center justify-between gap-4 border-b px-5 py-5">
            <h2 className="font-semibold">Transaksi terbaru</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/transaksi">Lihat transaksi</Link>
            </Button>
          </div>
          {recentOrders.length ? (
            <ul className="divide-y">
              {recentOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex items-start justify-between gap-4 px-5 py-5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{order.user.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {order.kind === "COURSE"
                        ? order.course?.title
                        : order.plan?.name}
                    </p>
                    <p className="mt-2 text-sm font-semibold tabular-nums">
                      {currency.format(order.amount)}
                    </p>
                  </div>
                  <Badge
                    variant={order.status === "PAID" ? "default" : "outline"}
                  >
                    {order.status === "PAID"
                      ? "Dibayar"
                      : order.status === "PENDING"
                        ? "Menunggu"
                        : order.status === "REFUNDED"
                          ? "Dikembalikan"
                          : order.status === "EXPIRED"
                            ? "Kedaluwarsa"
                            : order.status === "CANCELLED"
                              ? "Dibatalkan"
                              : "Gagal"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-12 text-center text-sm text-muted-foreground">
              Belum ada transaksi. Pesanan kelas dan Premium akan tercatat di
              sini.
            </p>
          )}
          <p className="border-t px-5 py-4 text-xs leading-5 text-muted-foreground">
            Midtrans Sandbox digunakan untuk menguji pembayaran tanpa penarikan
            dana nyata.
          </p>
        </section>
      </div>
    </>
  );
}
