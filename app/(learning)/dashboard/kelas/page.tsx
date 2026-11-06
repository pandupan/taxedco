import Link from "next/link";
import { BookOpen } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { EnrollmentCard } from "@/components/learning/enrollment-card";

export const metadata = { title: "Kelas saya" };

export default async function MyCoursesPage() {
  const user = await requireUser();
  const enrollments = await db.enrollment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      course: { include: { lessons: { select: { id: true } } } },
      progress: true,
      certificate: true,
    },
  });

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Kelas saya</h1>
      <p className="mt-3 leading-7 text-muted-foreground">
        Semua materi yang sedang Anda pelajari, tersimpan di satu tempat.
      </p>
      {enrollments.length ? (
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {enrollments.map((item) => (
            <EnrollmentCard
              key={item.id}
              course={item.course}
              completed={item.progress.length}
              total={item.course.lessons.length}
              certificateCode={item.certificate?.code}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-border p-8">
          <BookOpen className="mb-4 size-8 text-primary" aria-hidden="true" />
          <h2 className="text-xl font-semibold">
            Belum ada kelas yang diikuti
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Kelas yang Anda ikuti akan muncul di sini beserta progres
            belajarnya.
          </p>
          <Button className="mt-5" asChild>
            <Link href="/kelas">Lihat katalog kelas</Link>
          </Button>
        </div>
      )}
    </>
  );
}
