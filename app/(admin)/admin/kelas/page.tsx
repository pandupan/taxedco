import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteCourse } from "@/lib/actions/admin";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { DeleteButton } from "@/components/admin/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Kelola kelas" };

export default async function AdminCoursesPage() {
  await requireAdmin();
  const courses = await db.course.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { lessons: true, enrollments: true } } },
  });

  return (
    <>
      <AdminPageHeading
        title="Kelas & materi"
        description="Atur informasi kelas, video pembelajaran, dan evaluasi peserta."
      >
        <Button asChild>
          <Link href="/admin/kelas/baru">Buat kelas</Link>
        </Button>
      </AdminPageHeading>
      {courses.length ? (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableCaption className="sr-only">
              Daftar kelas yang dapat dikelola admin
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Kelas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Modul</TableHead>
                <TableHead>Peserta</TableHead>
                <TableHead className="text-right">Tindakan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((course) => (
                <TableRow key={course.id}>
                  <TableCell className="min-w-56 whitespace-normal py-5">
                    <Link
                      href={`/admin/kelas/${course.id}`}
                      className="font-semibold hover:text-primary hover:underline"
                    >
                      {course.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {course.category} · {course.level}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={course.published ? "secondary" : "outline"}>
                      {course.published ? "Terbit" : "Draf"}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {course._count.lessons}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {course._count.enrollments}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/admin/kelas/${course.id}`}>Edit</Link>
                      </Button>
                      <DeleteButton
                        action={deleteCourse}
                        fields={{ id: course.id }}
                        title="Hapus kelas ini?"
                        description="Kelas beserta modul dan soal akan dihapus. Kelas yang telah diikuti peserta perlu diarsipkan melalui pengaturan publikasi."
                        disabled={course._count.enrollments > 0}
                      />
                    </div>
                    {course._count.enrollments > 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Ada peserta: arsipkan lewat Edit.
                      </p>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">Belum ada kelas</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Buat kelas pertama, lalu tambahkan modul video dan evaluasinya.
          </p>
          <Button asChild className="mt-5">
            <Link href="/admin/kelas/baru">Buat kelas pertama</Link>
          </Button>
        </div>
      )}
    </>
  );
}
