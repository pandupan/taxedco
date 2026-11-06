import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Ringkasan admin" };

export default async function AdminPage() {
  await requireAdmin();
  const [
    courses,
    published,
    lessons,
    learners,
    enrollments,
    recentEnrollments,
  ] = await Promise.all([
    db.course.count(),
    db.course.count({ where: { published: true } }),
    db.lesson.count(),
    db.user.count({ where: { role: "USER" } }),
    db.enrollment.count(),
    db.enrollment.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
    }),
  ]);

  return (
    <>
      <AdminPageHeading
        title="Ringkasan pembelajaran"
        description="Pantau konten dan aktivitas peserta dari database MVP."
      >
        <Button asChild>
          <Link href="/admin/kelas/baru">Buat kelas</Link>
        </Button>
      </AdminPageHeading>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Kelas",
            value: courses,
            detail: `${published} dipublikasikan`,
          },
          {
            label: "Video & materi",
            value: lessons,
            detail: "Dalam seluruh kelas",
          },
          {
            label: "Peserta",
            value: learners,
            detail: "Akun dengan peran peserta",
          },
          {
            label: "Pendaftaran kelas",
            value: enrollments,
            detail: "Termasuk kelas yang selesai",
          },
        ].map((item) => (
          <Card key={item.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">
                {item.value}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {item.detail}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-xl border">
          <div className="flex items-center justify-between gap-4 border-b px-6 py-5">
            <h2 className="font-semibold">Pendaftaran terakhir</h2>
            <Link
              href="/admin/peserta"
              className="text-sm font-medium text-primary hover:underline"
            >
              Lihat peserta
            </Link>
          </div>
          {recentEnrollments.length ? (
            <ul className="divide-y">
              {recentEnrollments.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-5"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{entry.user.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {entry.course.title}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {entry.createdAt.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-6 py-10 text-sm text-muted-foreground">
              Belum ada pendaftaran. Peserta akan muncul setelah bergabung
              dengan kelas.
            </p>
          )}
        </section>
        <section className="rounded-xl bg-muted p-6">
          <h2 className="font-semibold">Konten tahap pertama</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Materi, soal, dan sertifikat pada MVP ini adalah contoh. Tinjau
            sebelum digunakan sebagai materi pembelajaran resmi.
          </p>
          <div className="mt-6 flex flex-col items-start gap-3">
            <Link
              href="/admin/kelas"
              className="text-sm font-medium text-primary hover:underline"
            >
              Kelola kelas & tes
            </Link>
            <Link
              href="/admin/artikel"
              className="text-sm font-medium text-primary hover:underline"
            >
              Tulis artikel edukasi
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
