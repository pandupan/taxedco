"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveArticle } from "@/lib/actions/admin";
import { MediaUpload } from "@/components/media-upload";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ArticleValue = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  image: string;
  category: string;
  published: boolean;
};

export function ArticleForm({ article }: { article?: ArticleValue }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveArticle, null);
  const [image, setImage] = useState(
    article?.image ?? "/assets/images/article-finance.webp",
  );
  const [values, setValues] = useState({
    title: article?.title ?? "",
    slug: article?.slug ?? "",
    category: article?.category ?? "Edukasi",
    excerpt: article?.excerpt ?? "",
    content: article?.content ?? "",
    published: article?.published ?? false,
  });

  useEffect(() => {
    if (state?.id && !article) router.replace(`/admin/artikel/${state.id}`);
  }, [state?.id, article, router]);

  return (
    <form action={action} className="space-y-6">
      {article && <input type="hidden" name="id" value={article.id} />}
      <Card>
        <CardHeader>
          <CardTitle>Isi artikel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="article-title">Judul artikel</Label>
            <Input
              id="article-title"
              name="title"
              value={values.title}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
              minLength={5}
              maxLength={160}
              required
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="article-slug">Alamat artikel</Label>
              <Input
                id="article-slug"
                name="slug"
                value={values.slug}
                onChange={(event) =>
                  setValues({ ...values, slug: event.target.value })
                }
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                minLength={3}
                maxLength={100}
                required
                placeholder="panduan-belajar-pajak"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="article-category">Kategori</Label>
              <Input
                id="article-category"
                name="category"
                value={values.category}
                onChange={(event) =>
                  setValues({ ...values, category: event.target.value })
                }
                minLength={2}
                maxLength={80}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="article-excerpt">Ringkasan</Label>
            <Textarea
              id="article-excerpt"
              name="excerpt"
              value={values.excerpt}
              onChange={(event) =>
                setValues({ ...values, excerpt: event.target.value })
              }
              rows={3}
              minLength={10}
              maxLength={500}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="article-content">Konten artikel</Label>
            <Textarea
              id="article-content"
              name="content"
              value={values.content}
              onChange={(event) =>
                setValues({ ...values, content: event.target.value })
              }
              rows={14}
              minLength={20}
              maxLength={100000}
              required
              aria-describedby="article-content-help"
            />
            <p
              id="article-content-help"
              className="text-xs text-muted-foreground"
            >
              Teks biasa. Pisahkan paragraf dengan baris kosong.
            </p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sampul & publikasi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="article-image">Alamat gambar sampul</Label>
            <Input
              id="article-image"
              name="image"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              required
            />
          </div>
          <MediaUpload
            kind="image"
            value={image}
            onChange={setImage}
            disabled={pending}
          />
          <div className="flex items-start gap-3 rounded-lg border p-4">
            <Checkbox
              id="article-published"
              name="published"
              checked={values.published}
              onCheckedChange={(checked) =>
                setValues({ ...values, published: checked === true })
              }
            />
            <div className="space-y-1">
              <Label htmlFor="article-published">Publikasikan artikel</Label>
              <p className="text-xs leading-5 text-muted-foreground">
                Artikel terbit tampil di halaman Insight. Draf hanya dapat
                dilihat admin.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FormFeedback state={state} />
        <Button type="submit" disabled={pending}>
          {pending
            ? "Menyimpan..."
            : article
              ? "Simpan perubahan artikel"
              : "Buat artikel"}
        </Button>
      </div>
    </form>
  );
}
