import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticle } from "@/lib/queries";
import { Button } from "@/components/ui/button";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  return { title: article?.title ?? "Artikel tidak ditemukan" };
}

export default async function ArticlePage({ params }: PageProps) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();

  return (
    <main id="main-content" className="container-page py-10 md:py-14">
      <article className="mx-auto max-w-3xl">
        <Link
          href="/insight"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Kembali ke insight
        </Link>
        <p className="mb-4 mt-8 text-sm font-medium text-primary">
          {article.category}{" "}
          <span className="text-muted-foreground">· Materi contoh</span>
        </p>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          {article.title}
        </h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          {article.excerpt}
        </p>
        <div className="relative my-8 aspect-[1.8] overflow-hidden rounded-lg bg-muted">
          <Image
            src={article.image}
            alt={`Ilustrasi bisnis untuk artikel ${article.title}`}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
        <div className="space-y-6 text-base leading-8 text-muted-foreground">
          {article.content
            .split(/\n\s*\n/)
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
        </div>
        <div className="mt-10 rounded-lg border bg-muted/40 p-5 text-sm leading-7 text-muted-foreground">
          <p className="font-semibold text-foreground">Catatan konten MVP</p>
          <p className="mt-2">
            Artikel ini menggunakan narasi contoh untuk menguji tampilan.
            Gunakan sumber resmi dan konsultasi profesional untuk keputusan
            perpajakan.
          </p>
        </div>
        <div className="mt-8">
          <Button asChild variant="outline">
            <Link href="/kelas">Lanjut ke katalog kelas</Link>
          </Button>
        </div>
      </article>
    </main>
  );
}
