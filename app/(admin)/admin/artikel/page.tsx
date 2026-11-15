import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteArticle } from "@/lib/actions/admin";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { DeleteButton } from "@/components/admin/delete-button";
import {
  TableFilters,
  TablePagination,
} from "@/components/admin/table-controls";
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

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin();
  const search = await searchParams;
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 100) : "";
  const status = ["published", "draft"].includes(search.status ?? "")
    ? search.status!
    : "all";
  const where = {
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { category: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(status !== "all" ? { published: status === "published" } : {}),
  };
  const total = await db.article.count({ where });
  const requested = Number(search.page);
  const page = Math.min(
    Math.max(1, Math.ceil(total / 20)),
    Number.isSafeInteger(requested) && requested > 0 ? requested : 1,
  );
  const articles = await db.article.findMany({
    where,
    take: 20,
    skip: (page - 1) * 20,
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
      <TableFilters
        action="/admin/artikel"
        query={q}
        placeholder="Judul artikel atau kategori"
        filters={[
          {
            name: "status",
            label: "Publikasi",
            value: status,
            options: [
              { value: "all", label: "Semua status" },
              { value: "published", label: "Terbit" },
              { value: "draft", label: "Draf" },
            ],
          },
        ]}
      />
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
          <h2 className="text-lg font-semibold">
            {q || status !== "all"
              ? "Tidak ada artikel yang cocok"
              : "Belum ada artikel"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Siapkan bacaan pertama untuk menemani pembelajaran peserta.
          </p>
          <Button asChild className="mt-5">
            <Link href="/admin/artikel/baru">Buat artikel pertama</Link>
          </Button>
        </div>
      )}
      <TablePagination
        page={page}
        total={total}
        path="/admin/artikel"
        query={{ q, status }}
      />
    </>
  );
}
