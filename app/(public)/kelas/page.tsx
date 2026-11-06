import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getCourses } from "@/lib/queries";
import { CourseCard } from "@/components/course-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Katalog kelas",
  description:
    "Temukan kelas perpajakan Taxedco dengan video, pre-test, post-test, dan sertifikat belajar.",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const [{ kategori }, courses] = await Promise.all([
    searchParams,
    getCourses(),
  ]);
  const categories = Array.from(
    new Set(courses.map((course) => course.category)),
  );
  const filteredCourses = kategori
    ? courses.filter((course) => course.category === kategori)
    : courses;

  return (
    <main id="main-content">
      <section className="border-b bg-muted/40">
        <div className="container-page py-12 md:py-16">
          <p className="mb-3 text-sm font-medium text-primary">
            Taxedco Academy
          </p>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Pilih langkah belajar Anda.
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            Dari konsep dasar hingga kebutuhan bisnis. Ikuti video, kerjakan
            latihan, dan lihat perkembangan pemahaman Anda.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            Materi dan sertifikat pada versi MVP ini adalah contoh untuk
            pengujian.
          </p>
        </div>
      </section>
      <section className="container-page section-space">
        <nav
          aria-label="Filter kategori kelas"
          className="mb-8 flex flex-wrap gap-2"
        >
          <Button asChild variant={!kategori ? "default" : "outline"}>
            <Link href="/kelas" aria-current={!kategori ? "page" : undefined}>
              Semua kelas
            </Link>
          </Button>
          {categories.map((category) => (
            <Button
              key={category}
              asChild
              variant={kategori === category ? "default" : "outline"}
            >
              <Link
                href={`/kelas?kategori=${encodeURIComponent(category)}`}
                aria-current={kategori === category ? "page" : undefined}
              >
                {category}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">
            {kategori || "Semua topik belajar"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {filteredCourses.length} kelas tersedia
          </p>
        </div>
        {filteredCourses.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed px-6 py-16 text-center">
            <BookOpen
              className="mx-auto mb-4 size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <h3 className="text-lg font-semibold">
              Belum ada kelas di topik ini
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Coba pilih topik lain atau lihat seluruh kelas.
            </p>
            <Button asChild variant="outline" className="mt-6">
              <Link href="/kelas">Tampilkan semua kelas</Link>
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
