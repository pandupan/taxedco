import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Ketentuan penggunaan MVP" };

export default function TermsPage() {
  return (
    <main id="main-content" className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="mb-3 text-sm font-medium text-primary">
          Dokumen sementara untuk pengujian
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Ketentuan penggunaan MVP
        </h1>
        <p className="mt-5 leading-8 text-muted-foreground">
          Taxedco Learning versi ini dibuat untuk mencoba alur pembelajaran.
          Dokumen ini adalah draf penggunaan MVP dan memerlukan peninjauan
          sebelum peluncuran operasional.
        </p>
        <div className="mt-9 space-y-8 leading-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Materi contoh
            </h2>
            <p>
              Kelas, artikel, soal latihan, dan narasi pada portal ini adalah
              konten contoh. Konten tidak dimaksudkan sebagai nasihat perpajakan
              atau pengganti sumber peraturan resmi.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Akun dan kegiatan belajar
            </h2>
            <p>
              Gunakan akun Anda sendiri untuk mengikuti kelas. Simpan kredensial
              dengan baik dan gunakan data uji selama pengembangan. Progres
              serta hasil tes tersimpan pada akun yang digunakan.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Sertifikat contoh
            </h2>
            <p>
              Sertifikat diterbitkan oleh aplikasi setelah syarat pembelajaran
              terpenuhi. Sertifikat MVP hanya membuktikan penyelesaian alur uji,
              bukan sertifikasi profesi, izin praktik, atau bukti kompetensi
              resmi.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Media dan pengembangan
            </h2>
            <p>
              Media contoh mengikuti sumber dan hak penggunaannya masing-masing.
              Fitur serta konten dapat diperbarui selama tahap pengembangan.
              Informasi layanan perusahaan tersedia di{" "}
              <a
                href="https://taxedco.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                website Taxedco
              </a>
              .
            </p>
          </section>
        </div>
        <Link
          href="/"
          className="mt-10 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
