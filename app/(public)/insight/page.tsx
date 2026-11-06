import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getArticles } from "@/lib/queries";
import { ConsultationSection } from "@/components/site/consultation-section";

export const metadata: Metadata = {
  title: "Insight",
  description:
    "Catatan dan perspektif untuk melengkapi perjalanan belajar perpajakan Anda.",
};

export default async function InsightsPage() {
  const articles = await getArticles();
  return (
    <main id="main-content">
      <section className="border-b bg-muted/40">
        <div className="container-page py-12 md:py-16">
          <p className="mb-3 text-sm font-medium text-primary">
            Catatan & perspektif
          </p>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Bacaan untuk membuka perspektif.
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            Luangkan waktu untuk membaca, menghubungkan gagasan, dan melengkapi
            pemahaman Anda.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            Seluruh artikel adalah materi contoh, bukan rujukan peraturan atau
            nasihat perpajakan.
          </p>
        </div>
      </section>
      <section className="container-page section-space grid items-start gap-12 lg:grid-cols-[1fr_280px]">
        <div className="divide-y">
          {articles.length ? (
            articles.map((article) => (
              <article
                key={article.id}
                className="grid gap-5 py-7 first:pt-0 sm:grid-cols-[220px_1fr]"
              >
                <Link
                  href={`/insight/${article.slug}`}
                  className="relative aspect-[1.5] overflow-hidden rounded-lg bg-muted"
                >
                  <Image
                    src={article.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 220px"
                    className="object-cover"
                  />
                </Link>
                <div className="self-center">
                  <p className="mb-3 text-xs font-medium text-primary">
                    {article.category}{" "}
                    <span className="text-muted-foreground">
                      · Materi contoh
                    </span>
                  </p>
                  <h2 className="text-xl font-semibold leading-snug tracking-tight">
                    <Link
                      href={`/insight/${article.slug}`}
                      className="hover:text-primary"
                    >
                      {article.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {article.excerpt}
                  </p>
                  <Link
                    href={`/insight/${article.slug}`}
                    className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Baca artikel
                  </Link>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-lg border border-dashed p-10">
              <h2 className="font-semibold">Insight sedang disiapkan</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Artikel akan muncul setelah diterbitkan oleh admin.
              </p>
            </div>
          )}
        </div>
        <aside className="rounded-lg border bg-muted/40 p-6">
          <h2 className="text-lg font-semibold">Lanjutkan dengan praktik.</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Ikuti materi video dan latihan untuk menguji pemahaman Anda.
          </p>
          <Link
            href="/kelas"
            className="mt-5 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Lihat katalog kelas
          </Link>
        </aside>
      </section>
      <ConsultationSection />
    </main>
  );
}
