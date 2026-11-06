import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { ArticleForm } from "@/components/admin/article-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Buat artikel" };

export default async function NewArticlePage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeading
        title="Buat artikel"
        description="Tambahkan bacaan contoh. Teks akan ditampilkan sebagai paragraf biasa tanpa HTML."
      >
        <Button asChild variant="outline">
          <Link href="/admin/artikel">Kembali ke daftar</Link>
        </Button>
      </AdminPageHeading>
      <ArticleForm />
    </>
  );
}
