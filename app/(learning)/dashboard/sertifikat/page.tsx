import Link from "next/link";
import { Award, FileCheck2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Sertifikat saya" };

export default async function CertificatesPage() {
  const user = await requireUser();
  const certificates = await db.certificate.findMany({
    where: { enrollment: { userId: user.id } },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Sertifikat saya</h1>
      <p className="mt-3 max-w-xl leading-7 text-muted-foreground">
        Hasil dari setiap langkah belajar Anda. Sertifikat tersedia setelah
        seluruh materi selesai dan post-test lulus.
      </p>
      <p className="mt-4 text-xs font-medium text-primary">
        Sertifikat demo, bukan bukti kompetensi atau sertifikasi profesi.
      </p>
      {certificates.length ? (
        <div className="mt-8 space-y-4">
          {certificates.map((certificate) => (
            <article
              key={certificate.id}
              className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6"
            >
              <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileCheck2 className="size-8" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <Badge variant="secondary" className="mb-2">
                  Selesai
                </Badge>
                <h2 className="text-lg font-semibold">
                  {certificate.courseTitle}
                </h2>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  Diterbitkan{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    dateStyle: "long",
                    timeZone: "Asia/Jakarta",
                  }).format(certificate.issuedAt)}{" "}
                  · Nilai akhir {certificate.score}
                </p>
              </div>
              <Button variant="outline" asChild>
                <Link href={`/dashboard/sertifikat/${certificate.code}`}>
                  Lihat sertifikat
                </Link>
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-border p-8">
          <Award className="mb-4 size-8 text-primary" aria-hidden="true" />
          <h2 className="text-xl font-semibold">
            Sertifikat pertama menanti Anda
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            Selesaikan seluruh materi dan raih nilai post-test minimal 70 untuk
            memperoleh sertifikat demo.
          </p>
          <Button className="mt-5" asChild>
            <Link href="/dashboard/kelas">Buka kelas saya</Link>
          </Button>
        </div>
      )}
    </>
  );
}
