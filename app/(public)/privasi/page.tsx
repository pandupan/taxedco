import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pemberitahuan privasi MVP" };

export default function PrivacyPage() {
  return (
    <main id="main-content" className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="mb-3 text-sm font-medium text-primary">
          Dokumen sementara untuk pengujian
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Pemberitahuan privasi MVP
        </h1>
        <p className="mt-5 leading-8 text-muted-foreground">
          Portal ini masih dalam tahap pengembangan. Pemberitahuan ini
          menjelaskan penggunaan data pada versi MVP dan belum menggantikan
          kebijakan privasi operasional yang telah ditinjau.
        </p>
        <div className="mt-9 space-y-8 leading-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Data yang digunakan
            </h2>
            <p>
              Aplikasi menggunakan nama, email, data profil yang Anda isi, foto
              profil jika diunggah, progres modul, hasil tes, dan data
              sertifikat. Data tersebut dipakai untuk menjalankan akun serta
              menyimpan kegiatan belajar Anda.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Penyimpanan dan layanan terkait
            </h2>
            <p>
              Data aplikasi disimpan pada PostgreSQL Neon. Jika dikonfigurasi,
              media unggahan diproses melalui Cloudinary, login Google
              menggunakan layanan Google, dan video YouTube ditampilkan melalui
              pemutar YouTube. Layanan tersebut memiliki kebijakan privasi
              masing-masing.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Gunakan data uji
            </h2>
            <p>
              Selama pengujian, hindari memasukkan NPWP, dokumen pajak, data
              finansial, atau informasi sensitif lainnya. Pengaturan profil
              hanya meminta biodata umum untuk kebutuhan belajar.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Pertanyaan mengenai data
            </h2>
            <p>
              Koordinasikan permintaan perubahan atau penghapusan data dengan
              pengelola proyek melalui saluran perusahaan di{" "}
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
