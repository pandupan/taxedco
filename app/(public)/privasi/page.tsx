import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pemberitahuan privasi" };

export default function PrivacyPage() {
  return (
    <main id="main-content" className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight">
          Pemberitahuan privasi
        </h1>
        <p className="mt-5 leading-8 text-muted-foreground">
          Taxedco menggunakan data akun untuk menjalankan pembelajaran,
          menyimpan pencapaian, dan mengelola akses kelas Anda.
        </p>
        <div className="mt-9 space-y-8 leading-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Data yang digunakan
            </h2>
            <p>
              Data meliputi nama, email, biodata yang Anda isi, foto profil,
              progres materi, jawaban dan hasil tes, sertifikat, serta catatan
              pesanan dan status pembayaran. Isian profil digunakan untuk
              identitas dalam kegiatan belajar.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Login dan penyimpanan
            </h2>
            <p>
              Data akun serta kegiatan belajar disimpan pada database aplikasi.
              Media unggahan diproses melalui Cloudinary. Jika Anda memilih
              login Google, nama, email, dan foto profil digunakan sesuai izin
              yang Anda berikan. Video YouTube menggunakan pemutar YouTube.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Pembayaran
            </h2>
            <p>
              Nama, email, nomor telepon jika tersedia, dan rincian pesanan
              dapat dikirim ke Midtrans untuk menyiapkan pembayaran. Aplikasi
              menyimpan status transaksi untuk mengaktifkan akses. Jangan
              memasukkan kartu atau data pembayaran nyata pada checkout Sandbox.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Pengaturan akun
            </h2>
            <p>
              Anda dapat memperbarui biodata dan foto melalui{" "}
              <Link
                href="/dashboard/profil"
                className="font-medium text-primary underline underline-offset-4"
              >
                pengaturan profil
              </Link>
              . Administrator mengelola akun, akses, dan konten untuk mendukung
              kegiatan belajar. Hindari mengunggah NPWP, dokumen pajak pribadi,
              atau informasi sensitif yang tidak diperlukan untuk pembelajaran.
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
