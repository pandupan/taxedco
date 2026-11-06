import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { CourseForm } from "@/components/admin/course-form";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Buat kelas" };

export default async function NewCoursePage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeading
        title="Buat kelas"
        description="Mulai dari informasi utama. Modul dan soal dapat ditambahkan setelah kelas tersimpan."
      >
        <Button asChild variant="outline">
          <Link href="/admin/kelas">Kembali ke daftar</Link>
        </Button>
      </AdminPageHeading>
      <CourseForm />
    </>
  );
}
