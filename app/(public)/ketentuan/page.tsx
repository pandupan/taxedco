import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Ketentuan penggunaan" };

export default function TermsPage() {
  return (
    <main id="main-content" className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight">
          Ketentuan penggunaan
        </h1>
        <p className="mt-5 leading-8 text-muted-foreground">
          Ketentuan ini menjelaskan penggunaan akun, akses kelas, dan kegiatan
          belajar pada Taxedco.
        </p>
        <div className="mt-9 space-y-8 leading-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Akun dan kegiatan belajar
            </h2>
            <p>
              Gunakan akun Anda sendiri dan jaga kerahasiaan kredensial.
              Progres, hasil tes, dan sertifikat tersimpan pada akun yang
              digunakan. Lengkapi nama dengan benar sebelum menyelesaikan kelas.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Akses kelas dan Premium
            </h2>
            <p>
              Pembelian satu kelas memberikan akses ke kelas tersebut. Premium
              memberikan akses ke seluruh kelas yang diterbitkan selama masa
              aktif paket. Setelah Premium berakhir, progres tetap tersimpan dan
              kelas yang telah dibeli secara terpisah tetap dapat diakses.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Pembayaran
            </h2>
            <p>
              Harga ditampilkan sebelum checkout. Akses diaktifkan setelah
              status pembayaran dikonfirmasi oleh penyedia pembayaran. Checkout
              saat ini menggunakan Midtrans Sandbox untuk transaksi uji; gunakan
              hanya metode dan data pengujian yang ditampilkan pada halaman
              pembayaran.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Materi dan sertifikat
            </h2>
            <p>
              Materi disediakan untuk pembelajaran dan tidak menggantikan
              nasihat profesional atas keadaan perpajakan tertentu. Sertifikat
              mencatat penyelesaian materi dan evaluasi dalam kelas Taxedco.
              Sertifikat penyelesaian bukan izin praktik atau sertifikasi
              profesi.
            </p>
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Penggunaan media
            </h2>
            <p>
              Gunakan materi untuk kebutuhan belajar pribadi. Hormati hak cipta
              pemilik media dan jangan membagikan akses akun atau
              mendistribusikan kembali materi tanpa izin.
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
