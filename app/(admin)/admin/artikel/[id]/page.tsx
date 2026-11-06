import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { ArticleForm } from "@/components/admin/article-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Edit artikel" };

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const article = await db.article.findUnique({ where: { id } });
  if (!article) notFound();

  return (
    <>
      <AdminPageHeading title="Edit artikel" description={article.title}>
        <div className="flex gap-3">
          {article.published && (
            <Button asChild variant="outline">
              <Link href={`/insight/${article.slug}`}>Lihat artikel</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/admin/artikel">Kembali</Link>
          </Button>
        </div>
      </AdminPageHeading>
      <ArticleForm
        article={{
          id: article.id,
          slug: article.slug,
          title: article.title,
          excerpt: article.excerpt,
          content: article.content,
          image: article.image,
          category: article.category,
          published: article.published,
        }}
      />
    </>
  );
}
