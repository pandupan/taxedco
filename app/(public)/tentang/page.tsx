import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ConsultationSection } from "@/components/site/consultation-section";

export const metadata: Metadata = {
  title: "Tentang Taxedco",
  description:
    "Kenali Taxedco Learning, ruang pembelajaran dari Tax Education & Consulting.",
};

export default function AboutPage() {
  return (
    <main id="main-content">
      <section className="container-page grid items-center gap-10 py-12 md:grid-cols-2 md:py-16 lg:gap-16">
        <div>
          <p className="mb-4 text-sm font-medium text-primary">
            Tentang Taxedco Learning
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
            Pemahaman yang tumbuh bersama Anda.
          </h1>
          <p className="mt-6 leading-8 text-muted-foreground">
            Taxedco adalah Tax Education & Consulting. Portal pembelajaran ini
            dikembangkan sebagai ruang untuk mengikuti kelas perpajakan,
            berlatih, dan menyimpan perjalanan belajar.
          </p>
          <p className="mt-4 leading-8 text-muted-foreground">
            Versi MVP ini menghadirkan alur dari pre-test, video modul, hingga
            post-test dan sertifikat contoh. Konten akan dikembangkan dan
            ditinjau sebelum digunakan sebagai materi pembelajaran resmi.
          </p>
          <Button asChild className="mt-7">
            <Link href="/kelas">Lihat ruang belajar</Link>
          </Button>
        </div>
        <div className="relative aspect-[1.2] overflow-hidden rounded-lg bg-muted">
          <Image
            src="/assets/images/course-business.webp"
            alt="Suasana kerja profesional saat meninjau kebutuhan bisnis"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </section>
      <section className="border-y bg-muted/40">
        <div className="container-page grid gap-8 py-12 md:grid-cols-[1fr_1.4fr] md:gap-16">
          <h2 className="max-w-sm text-2xl font-semibold leading-tight tracking-tight">
            Satu tempat untuk mengikuti proses belajar.
          </h2>
          <div className="space-y-5 leading-8 text-muted-foreground">
            <p>
              Peserta dapat memilih kelas, menonton materi, dan mengevaluasi
              pemahaman. Dashboard menyimpan progres serta hasil latihan
              sehingga pembelajaran dapat dilanjutkan kembali.
            </p>
            <p>
              Admin mengelola kelas, materi video, dan artikel. Pengaturan
              profil membantu peserta melengkapi identitas yang digunakan pada
              sertifikat belajar.
            </p>
            <p className="text-sm">
              Untuk informasi perusahaan dan layanan konsultasi, kunjungi{" "}
              <a
                href="https://taxedco.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                website Taxedco
              </a>
              .
            </p>
          </div>
        </div>
      </section>
      <ConsultationSection />
    </main>
  );
}
