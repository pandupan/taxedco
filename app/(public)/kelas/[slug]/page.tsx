import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock3,
  FileQuestion,
  PlayCircle,
} from "lucide-react";
import { getCourse } from "@/lib/queries";
import { enroll } from "@/lib/actions/learning";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EnrollButton } from "@/components/site/enroll-button";
import { getCurrentUser } from "@/lib/session";
import { hasCourseAccess } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/payments/checkout-button";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ akses?: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const course = await getCourse((await params).slug);
  return { title: course?.title ?? "Kelas tidak ditemukan" };
}

export default async function CourseDetailPage({
  params,
  searchParams,
}: PageProps) {
  const course = await getCourse((await params).slug);
  if (!course) notFound();
  const user = await getCurrentUser();
  const accessible = user
    ? await hasCourseAccess(user, course)
    : course.price === 0;
  const accessExpired = (await searchParams).akses === "berakhir";

  return (
    <main id="main-content" className="pb-16">
      <section className="border-b bg-muted/40">
        <div className="container-page py-9 md:py-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap gap-2 text-sm text-muted-foreground"
          >
            <Link href="/kelas" className="hover:text-primary hover:underline">
              Katalog kelas
            </Link>
            <span aria-hidden="true">/</span>
            <span>{course.category}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="secondary" className="rounded-sm">
              {course.level}
            </Badge>
          </div>
          <h1 className="mt-5 max-w-3xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
            {course.title}
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-muted-foreground">
            {course.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-5 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <BookOpen className="size-4" aria-hidden="true" />
              {course.lessons.length} modul belajar
            </span>
            <span className="flex items-center gap-2">
              <Clock3 className="size-4" aria-hidden="true" />
              {course.duration} menit
            </span>
            <span className="flex items-center gap-2">
              <Award className="size-4" aria-hidden="true" />
              Sertifikat penyelesaian
            </span>
          </div>
        </div>
      </section>
      <div className="container-page grid items-start gap-9 pt-10 lg:grid-cols-[1fr_350px] lg:gap-14">
        <div>
          <div className="relative mb-9 aspect-video overflow-hidden rounded-lg bg-muted">
            <Image
              src={course.image}
              alt={`Ilustrasi bisnis untuk kelas ${course.title}`}
              fill
              sizes="(max-width: 1024px) 100vw, 65vw"
              className="object-cover"
            />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Rangkaian pembelajaran
          </h2>
          <p className="mb-6 mt-3 text-sm leading-6 text-muted-foreground">
            Mulai dengan pre-test, lanjutkan seluruh modul, lalu ukur pemahaman
            melalui post-test.
          </p>
          <div className="overflow-hidden rounded-lg border">
            <div className="flex gap-4 bg-muted/40 px-5 py-5">
              <FileQuestion
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold">Pre-test</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Kenali pemahaman awal sebelum belajar.
                </p>
              </div>
            </div>
            <ol className="divide-y border-y">
              {course.lessons.map((lesson, index) => (
                <li
                  key={lesson.id}
                  className="flex items-center gap-4 px-5 py-5"
                >
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <PlayCircle
                    className="size-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="flex-1 text-sm font-medium">{lesson.title}</h3>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {lesson.duration} menit
                  </span>
                </li>
              ))}
            </ol>
            <div className="flex gap-4 bg-muted/40 px-5 py-5">
              <Award
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold">
                  Post-test & sertifikat
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Selesaikan materi dan capai nilai kelulusan.
                </p>
              </div>
            </div>
          </div>
        </div>
        <Card className="gap-0 py-0 shadow-none lg:sticky lg:top-6">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold">
              {course.price
                ? new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }).format(course.price)
                : "Kelas gratis"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {accessible
                ? "Tambahkan kelas ini ke dashboard Anda dan lanjutkan pembelajaran."
                : "Beli kelas ini untuk akses tanpa batas waktu, atau gunakan Premium untuk seluruh kelas."}
            </p>
            {accessExpired && (
              <p
                role="status"
                className="mt-4 rounded-md border p-3 text-sm leading-6"
              >
                Akses Premium untuk kelas ini telah berakhir. Progres Anda tetap
                tersimpan. Beli kelas atau aktifkan Premium untuk melanjutkan.
              </p>
            )}
            <ul className="my-6 space-y-4 text-sm">
              {[
                "Materi pembelajaran per modul",
                "Pre-test dan post-test",
                "Progres tersimpan di akun",
                "Sertifikat setelah lulus",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <CheckCircle2
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
            {accessible ? (
              <form action={enroll.bind(null, course.id)}>
                <EnrollButton />
              </form>
            ) : (
              <div className="space-y-3">
                <CheckoutButton
                  purchase={{ kind: "COURSE", courseId: course.id }}
                >
                  Beli kelas ini
                </CheckoutButton>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/premium">Lihat paket Premium</Link>
                </Button>
              </div>
            )}
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              {course.price && !accessible
                ? "Pembayaran menggunakan Midtrans Sandbox untuk transaksi uji. Akses aktif setelah pembayaran terkonfirmasi."
                : "Progres dan hasil pembelajaran tersimpan pada akun Anda."}
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
