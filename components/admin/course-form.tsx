"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveCourse } from "@/lib/actions/admin";
import { MediaUpload } from "@/components/media-upload";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type CourseValue = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  level: string;
  image: string;
  duration: number;
  price: number;
  published: boolean;
};

const categories = [
  "Dasar Perpajakan",
  "Pajak Penghasilan",
  "PPN",
  "Pajak Bisnis",
];

export function CourseForm({ course }: { course?: CourseValue }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveCourse, null);
  const [image, setImage] = useState(
    course?.image ?? "/assets/images/course-tax.webp",
  );
  const [values, setValues] = useState({
    title: course?.title ?? "",
    slug: course?.slug ?? "",
    description: course?.description ?? "",
    category: course?.category ?? categories[0],
    duration: String(course?.duration ?? 60),
    price: String(course?.price ?? 0),
    published: course?.published ?? false,
  });

  useEffect(() => {
    if (state?.id && !course) router.replace(`/admin/kelas/${state.id}`);
  }, [state?.id, course, router]);

  return (
    <form action={action} className="space-y-6">
      {course && <input type="hidden" name="id" value={course.id} />}
      <input type="hidden" name="level" value="Perunggu" />
      <Card>
        <CardHeader>
          <CardTitle>Informasi kelas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="course-title">Judul kelas</Label>
            <Input
              id="course-title"
              name="title"
              value={values.title}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
              required
              minLength={5}
              maxLength={160}
              placeholder="Contoh: Dasar Perpajakan untuk Pemula"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="course-slug">Alamat kelas</Label>
            <Input
              id="course-slug"
              name="slug"
              value={values.slug}
              onChange={(event) =>
                setValues({ ...values, slug: event.target.value })
              }
              required
              minLength={3}
              maxLength={100}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              placeholder="dasar-perpajakan"
              aria-describedby="course-slug-help"
            />
            <p id="course-slug-help" className="text-xs text-muted-foreground">
              Huruf kecil, angka, dan tanda hubung. Digunakan pada
              /kelas/alamat-kelas.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="course-description">Deskripsi</Label>
            <Textarea
              id="course-description"
              name="description"
              value={values.description}
              onChange={(event) =>
                setValues({ ...values, description: event.target.value })
              }
              required
              rows={5}
              minLength={20}
              maxLength={10000}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="course-category">Kategori</Label>
              <Select
                name="category"
                value={values.category}
                onValueChange={(category) => setValues({ ...values, category })}
              >
                <SelectTrigger id="course-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="course-duration">Durasi total (menit)</Label>
              <Input
                id="course-duration"
                name="duration"
                type="number"
                min={1}
                max={6000}
                value={values.duration}
                onChange={(event) =>
                  setValues({ ...values, duration: event.target.value })
                }
                required
              />
            </div>
          </div>
          <div className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
            Tingkat pembelajaran:{" "}
            <span className="font-medium text-foreground">Perunggu</span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="course-price">Harga kelas (Rp)</Label>
            <Input
              id="course-price"
              name="price"
              type="number"
              min={0}
              max={100000000}
              step={1}
              required
              value={values.price}
              onChange={(event) =>
                setValues({ ...values, price: event.target.value })
              }
              aria-describedby="course-price-help"
            />
            <p id="course-price-help" className="text-xs text-muted-foreground">
              Isi 0 untuk kelas gratis. Pembelian kelas memberi akses tanpa
              batas waktu; pelanggan Premium aktif juga dapat mengaksesnya.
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
            <Label htmlFor="course-image">Alamat gambar sampul</Label>
            <Input
              id="course-image"
              name="image"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              required
              placeholder="/assets/images/course-tax.webp"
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
              id="course-published"
              name="published"
              checked={values.published}
              onCheckedChange={(checked) =>
                setValues({ ...values, published: checked === true })
              }
            />
            <div className="space-y-1">
              <Label htmlFor="course-published">Publikasikan kelas</Label>
              <p className="text-xs leading-5 text-muted-foreground">
                Kelas terbit muncul di katalog. Matikan untuk mengarsipkan tanpa
                menghapus progres peserta.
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
            : course
              ? "Simpan perubahan kelas"
              : "Buat kelas"}
        </Button>
      </div>
      {!course && (
        <p className="text-xs leading-5 text-muted-foreground">
          Simpan kelas terlebih dahulu, lalu tambahkan modul video dan soal
          pre-test/post-test.
        </p>
      )}
    </form>
  );
}
