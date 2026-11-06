import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteArticle } from "@/lib/actions/admin";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { DeleteButton } from "@/components/admin/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Kelola artikel" };

export default async function AdminArticlesPage() {
  await requireAdmin();
  const articles = await db.article.findMany({
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <AdminPageHeading
        title="Artikel edukasi"
        description="Kelola bacaan yang tampil di halaman Insight Taxedco."
      >
        <Button asChild>
          <Link href="/admin/artikel/baru">Buat artikel</Link>
        </Button>
      </AdminPageHeading>
      {articles.length ? (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableCaption className="sr-only">
              Daftar artikel edukasi
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Artikel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Diperbarui</TableHead>
                <TableHead className="text-right">Tindakan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {articles.map((article) => (
                <TableRow key={article.id}>
                  <TableCell className="min-w-56 whitespace-normal py-5">
                    <Link
                      href={`/admin/artikel/${article.id}`}
                      className="font-semibold hover:text-primary hover:underline"
                    >
                      {article.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {article.category}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={article.published ? "secondary" : "outline"}
                    >
                      {article.published ? "Terbit" : "Draf"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {article.updatedAt.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/admin/artikel/${article.id}`}>Edit</Link>
                      </Button>
                      <DeleteButton
                        action={deleteArticle}
                        fields={{ id: article.id }}
                        title="Hapus artikel ini?"
                        description="Artikel akan dihapus dari database dan tidak lagi tersedia di halaman Insight."
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">Belum ada artikel</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Siapkan bacaan pertama untuk menemani pembelajaran peserta.
          </p>
          <Button asChild className="mt-5">
            <Link href="/admin/artikel/baru">Buat artikel pertama</Link>
          </Button>
        </div>
      )}
    </>
  );
}
