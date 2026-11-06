import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Play } from "lucide-react";
import { getArticles, getCourses } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/course-card";
import { ConsultationSection } from "@/components/site/consultation-section";

const learningSteps = [
  {
    title: "Kenali pemahaman awal",
    description: "Kerjakan pre-test sebelum membuka rangkaian materi.",
  },
  {
    title: "Belajar sesuai ritme Anda",
    description:
      "Ikuti video per modul dan tandai materi yang telah dipelajari.",
  },
  {
    title: "Catat pencapaian belajar",
    description: "Selesaikan post-test untuk memperoleh sertifikat contoh.",
  },
];

export default async function Home() {
  const [courses, articles] = await Promise.all([getCourses(), getArticles()]);

  return (
    <main id="main-content">
      <section className="border-b bg-muted/40">
        <div className="container-page grid items-center gap-10 py-12 md:grid-cols-[1.05fr_1fr] md:gap-14 md:py-16 lg:py-20">
          <div>
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-primary">
              <span className="h-px w-7 bg-primary" />
              Ruang belajar perpajakan
            </p>
            <h1 className="max-w-xl text-balance text-4xl font-semibold leading-[1.15] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              Pajak lebih jelas.
              <br />
              <span className="text-primary">Langkah Anda lebih pasti.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground md:text-lg">
              Bangun pemahaman pajak, satu materi pada satu waktu. Belajar lewat
              video, ukur pemahaman, dan simpan pencapaian Anda.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/kelas">
                  Temukan kelas Anda{" "}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/tentang">Kenali Taxedco</Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <CheckCircle2
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Belajar sesuai waktu Anda
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Pre-test dan post-test
              </span>
            </div>
          </div>
          <div className="relative pb-6 pr-0 sm:pr-5">
            <div className="relative aspect-[1.12] overflow-hidden rounded-xl bg-muted">
              <Image
                src="/assets/images/hero-business.webp"
                alt="Profesional berdiskusi dan mempelajari dokumen bisnis bersama"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-6 pb-16 pt-20 text-white">
                <p className="text-sm">Taxedco Learning</p>
                <p className="mt-1 text-xl font-medium">
                  Pemahaman hari ini.
                  <br />
                  Bekal untuk langkah berikutnya.
                </p>
              </div>
            </div>
            <div className="absolute bottom-0 right-0 flex max-w-[90%] items-center gap-4 rounded-lg border bg-card px-5 py-4 shadow-sm sm:min-w-72">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Play className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">Dari video ke pemahaman</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Materi, latihan, dan sertifikat belajar
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-b">
        <div className="container-page flex flex-wrap items-center gap-x-7 gap-y-3 py-5 text-sm">
          <span className="font-semibold">Mulai dari topik Anda</span>
          {["Dasar Perpajakan", "Pajak Penghasilan", "PPN", "Pajak Bisnis"].map(
            (category) => (
              <Link
                key={category}
                href={`/kelas?kategori=${encodeURIComponent(category)}`}
                className="text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {category}
              </Link>
            ),
          )}
        </div>
      </div>

      <section className="container-page section-space">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">
              Taxedco Academy
            </p>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Bekal pajak, mulai dari dasar.
            </h2>
            <p className="mt-3 max-w-xl leading-7 text-muted-foreground">
              Pilih materi yang dekat dengan kebutuhan Anda. Seluruh kelas
              berikut berisi materi contoh untuk mencoba alur belajar.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/kelas">
              Lihat semua kelas{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
        {courses.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.slice(0, 3).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed px-6 py-12 text-center">
            <BookOpen
              className="mx-auto mb-3 size-7 text-muted-foreground"
              aria-hidden="true"
            />
            <h3 className="font-semibold">Kelas sedang disiapkan</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Materi akan tampil setelah diterbitkan oleh admin.
            </p>
          </div>
        )}
      </section>

      <section className="border-y bg-muted/40">
        <div className="container-page grid gap-10 py-12 md:grid-cols-[.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="mb-3 text-sm font-medium text-primary">
              Belajar dengan arah
            </p>
            <h2 className="max-w-sm text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
              Bukan sekadar menonton.
              <br />
              Pahami, lalu terapkan.
            </h2>
            <p className="mt-4 max-w-md leading-7 text-muted-foreground">
              Alur sederhana untuk melihat titik awal, mengikuti materi, dan
              mengukur perkembangan belajar Anda.
            </p>
          </div>
          <ol className="divide-y border-y">
            {learningSteps.map((step, index) => (
              <li key={step.title} className="flex gap-5 py-5">
                <span className="pt-1 text-sm font-semibold tabular-nums text-primary">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page section-space grid gap-10 lg:grid-cols-[1fr_320px] lg:gap-14">
        <div>
          <div className="mb-7 flex items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-medium text-primary">
                Catatan & perspektif
              </p>
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Bacaan untuk jeda belajar.
              </h2>
            </div>
            <Link
              href="/insight"
              className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Semua insight
            </Link>
          </div>
          {articles.length ? (
            <div className="divide-y">
              {articles.slice(0, 3).map((article) => (
                <article
                  key={article.id}
                  className="group grid grid-cols-[100px_1fr] gap-5 py-5 first:pt-0 sm:grid-cols-[170px_1fr]"
                >
                  <Link
                    href={`/insight/${article.slug}`}
                    className="relative aspect-[1.4] overflow-hidden rounded-md bg-muted"
                  >
                    <Image
                      src={article.image}
                      alt=""
                      fill
                      sizes="170px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </Link>
                  <div className="self-center">
                    <p className="mb-2 text-xs font-medium text-primary">
                      {article.category}{" "}
                      <span className="font-normal text-muted-foreground">
                        · Materi contoh
                      </span>
                    </p>
                    <h3 className="text-base font-semibold leading-snug sm:text-lg">
                      <Link
                        href={`/insight/${article.slug}`}
                        className="hover:text-primary"
                      >
                        {article.title}
                      </Link>
                    </h3>
                    <p className="mt-2 hidden line-clamp-2 text-sm leading-6 text-muted-foreground sm:block">
                      {article.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border p-8 text-muted-foreground">
              Insight akan tersedia setelah diterbitkan.
            </p>
          )}
        </div>
        <aside className="self-start rounded-lg bg-primary p-7 text-primary-foreground">
          <BookOpen className="mb-7 size-7" aria-hidden="true" />
          <h2 className="text-xl font-semibold leading-snug">
            Ruang untuk
            <br />
            terus bertumbuh.
          </h2>
          <p className="mt-4 text-sm leading-7 opacity-90">
            Simpan progres kelas dan pencapaian Anda dalam satu dashboard
            belajar.
          </p>
          <Button asChild variant="secondary" className="mt-7 w-full">
            <Link href="/daftar">Buat akun belajar</Link>
          </Button>
          <p className="mt-4 text-xs leading-5 opacity-80">
            Versi MVP dengan konten dan sertifikat contoh.
          </p>
        </aside>
      </section>
      <ConsultationSection />
    </main>
  );
}
