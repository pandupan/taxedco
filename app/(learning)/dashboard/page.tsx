import Link from "next/link";
import { Award, BookOpen, CheckCircle2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { EnrollmentCard } from "@/components/learning/enrollment-card";

export const metadata = { title: "Dashboard belajar" };

export default async function DashboardPage() {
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
  const certificateCount = enrollments.filter(
    (item) => item.certificate,
  ).length;
  const completedCount = enrollments.filter((item) => item.completedAt).length;
  const active = enrollments.filter((item) => !item.certificate).slice(0, 2);
  const metrics = [
    { label: "Kelas diikuti", value: enrollments.length, icon: BookOpen },
    { label: "Kelas selesai", value: completedCount, icon: CheckCircle2 },
    { label: "Sertifikat diperoleh", value: certificateCount, icon: Award },
  ];

  return (
    <>
      <p className="mb-2 text-sm font-medium text-primary">Dashboard peserta</p>
      <h1 className="text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
        Selamat belajar, {user.name.split(" ")[0]}.
      </h1>
      <p className="mt-3 max-w-xl leading-7 text-muted-foreground">
        Lanjutkan dari langkah terakhir Anda. Satu materi hari ini, pemahaman
        yang lebih baik esok hari.
      </p>
      <div className="mt-8 grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 p-5 md:p-6">
            <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-3xl font-semibold tabular-nums">{value}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {label}
              </p>
            </div>
          </div>
        ))}
      </div>
      <section className="mt-10" aria-labelledby="continue-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="continue-heading" className="text-xl font-semibold">
            Lanjutkan perjalanan Anda
          </h2>
          <Link
            href="/dashboard/kelas"
            className="text-sm font-medium text-primary hover:underline"
          >
            Semua kelas saya
          </Link>
        </div>
        {active.length ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {active.map((item) => (
              <EnrollmentCard
                key={item.id}
                course={item.course}
                completed={item.progress.length}
                total={item.course.lessons.length}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-muted/40 px-6 py-10">
            <BookOpen className="mb-4 size-7 text-primary" aria-hidden="true" />
            <h3 className="text-lg font-semibold">
              {enrollments.length
                ? "Semua kelas Anda telah selesai"
                : "Perjalanan belajar Anda dimulai di sini"}
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Pilih kelas perpajakan, ikuti pre-test, pelajari materinya, lalu
              ukur pemahaman Anda melalui post-test.
            </p>
            <Button className="mt-5" asChild>
              <Link href="/kelas">Pilih kelas pertama</Link>
            </Button>
          </div>
        )}
      </section>
      <div className="mt-8 border-t border-border pt-6 text-xs leading-6 text-muted-foreground">
        Anda berada di versi MVP. Materi dan sertifikat pada platform ini
        merupakan contoh untuk demonstrasi.
      </div>
    </>
  );
}
