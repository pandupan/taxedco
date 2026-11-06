import Link from "next/link";
import { notFound } from "next/navigation";
import { Award } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { PrintButton } from "@/components/learning/print-button";
import styles from "@/components/learning/certificate.module.css";

export const metadata = { title: "Sertifikat penyelesaian" };

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const user = await requireUser();
  const { code } = await params;
  const certificate = await db.certificate.findFirst({
    where: { code, enrollment: { userId: user.id } },
  });
  if (!certificate) notFound();

  return (
    <>
      <div className="certificate-tools mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/dashboard/sertifikat"
          className="text-sm font-medium text-primary hover:underline"
        >
          Kembali ke sertifikat saya
        </Link>
        <PrintButton />
      </div>
      <article className={styles.paper}>
        <div className="text-3xl font-bold tracking-tight">
          taxedco<span className="text-primary">.</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Tax Education & Consulting
        </p>
        <div className="mx-auto mt-8 flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <Award className="size-8" aria-hidden="true" />
        </div>
        <h1 className="mt-6 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          Sertifikat Penyelesaian
        </h1>
        <p className="mt-2 text-xs font-semibold tracking-wider text-primary">
          SERTIFIKAT DEMO
        </p>
        <p className="mt-8 text-sm text-muted-foreground">Diberikan kepada</p>
        <p
          data-learner
          className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          {certificate.learnerName}
        </p>
        <p className="mt-6 text-sm leading-7 text-muted-foreground">
          Atas penyelesaian seluruh materi dan post-test pada kelas
        </p>
        <h2 className="mx-auto mt-2 max-w-lg text-xl leading-8 font-semibold">
          {certificate.courseTitle}
        </h2>
        <div className="mx-auto mt-8 flex max-w-md flex-wrap justify-center gap-x-10 gap-y-3 border-t border-border pt-5 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Nilai post-test</p>
            <p className="mt-1 font-semibold">{certificate.score} / 100</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Tanggal terbit</p>
            <p className="mt-1 font-semibold">
              {new Intl.DateTimeFormat("id-ID", {
                dateStyle: "long",
                timeZone: "Asia/Jakarta",
              }).format(certificate.issuedAt)}
            </p>
          </div>
        </div>
        <p className="mt-8 break-all text-xs text-muted-foreground">
          Nomor {certificate.code}
        </p>
        <p className="mx-auto mt-4 max-w-md text-xs leading-5 text-muted-foreground">
          Dokumen contoh untuk demonstrasi platform Taxedco. Bukan bukti
          kompetensi, lisensi, atau sertifikasi profesi perpajakan.
        </p>
      </article>
    </>
  );
}
