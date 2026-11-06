# Taxedco

MVP Tax Education & Consulting. Next.js App Router dan TypeScript untuk frontend/backend, Prisma 7, PostgreSQL Neon, Better Auth, shadcn/ui Radix, Tailwind CSS 4, dan Cloudinary.

## Menjalankan lokal

Gunakan Node.js 24 LTS. Salin `.env.example` menjadi `.env.local`, isi koneksi Neon dan secret autentikasi, lalu jalankan:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Buka http://localhost:3000. Checkout ini sudah memiliki `.env.local` yang diabaikan Git dan database Neon khusus MVP. Akun demo berada pada `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` dan `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` di file tersebut. Password dibuat acak jika belum diatur; tidak ada password bawaan dalam kode. Setelah mengubah password demo di `.env.local`, jalankan `npm run db:seed` untuk menyinkronkan hash database dan mengakhiri sesi demo lama. Konten, profil, dan progres yang sudah ada tetap dipertahankan.

Untuk membuka dashboard admin, masuk dengan `DEMO_ADMIN_EMAIL` dan `DEMO_ADMIN_PASSWORD`, lalu buka `/admin` atau pilih **Kelola konten** pada menu akun. Akun Google yang mendaftar otomatis memiliki role peserta; akun tersebut tidak otomatis mendapatkan akses admin.

## Alur utama

- Publik: beranda, katalog/filter kategori, detail kelas, artikel, informasi Taxedco, pencarian contoh, dan tema terang/gelap.
- Peserta: daftar/masuk email dan Google, dashboard, pre-test, video, penandaan materi selesai, post-test, profil, dan sertifikat demo.
- Admin: `/admin`, CRUD kelas/modul video/artikel, penyusunan soal dan kunci jawaban, publikasi/draf, serta daftar peserta.
- Penyimpanan: progres, jawaban, nilai, profil dan sertifikat tersimpan di PostgreSQL. Foto/video hasil unggahan memakai Cloudinary; database menyimpan URL.

Pre-test membuka materi tanpa syarat nilai. Post-test hanya dapat dikirim setelah pre-test dan semua materi selesai. Nilai minimal 70 menerbitkan satu sertifikat per pendaftaran. Nilai dihitung di server; kunci jawaban tidak dikirim ke peserta. Sertifikat menyimpan nama/judul/nilai saat pertama terbit dan hanya dapat dibuka pemiliknya. Tombol cetak mendukung simpan PDF melalui browser.

Kelas berpeserta tidak dapat dihapus; gunakan status draf untuk mengarsipkan. Susunan modul dikunci setelah ada peserta. Soal yang telah dikerjakan dikunci agar riwayat nilai tetap konsisten.

## Konfigurasi layanan

Google OAuth memakai aplikasi web dengan origin `http://localhost:3000` dan redirect `http://localhost:3000/api/auth/callback/google`. Isi `AUTH_GOOGLE_ID` dan `AUTH_GOOGLE_SECRET`; restart server jika perubahan environment tidak terbaca. Aplikasi Google masih dalam mode testing. Scopes hanya identitas dasar, email, dan profil. Domain/deployment lain memerlukan origin dan callback tersendiri.

Konfigurasi Cloudinary pada checkout lokal sudah aktif. Saat mengkloning repository, isi `CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@dnfj9dlxr` di `.env.local` untuk mengaktifkan unggahan. Kredensial server tidak memakai awalan `NEXT_PUBLIC_`. Tanpa kredensial valid, kontrol unggah menunjukkan status belum tersedia. Gambar JPG/PNG/WebP maksimal 5 MB; video MP4/WebM maksimal 25 MB. Unggahan gambar/video konten hanya untuk admin, foto profil untuk akun sendiri. File dikirim langsung dari browser ke Cloudinary menggunakan parameter bertanda tangan. Endpoint penyelesaian memverifikasi tiket, pemilik, serta metadata ukuran dan format aktual sebelum mengembalikan URL.

Video contoh dari tautan pengguna diunduh sekali ke `public/assets/videos/learning-demo.mp4` dan dipakai semua modul. Metadata terverifikasi: H.264/AAC, 854×480, sekitar 5 menit, 6,4 MB. Foto bisnis serta sumbernya berada di `public/assets/`. Gunakan materi milik/lisensi Taxedco sebelum merilis untuk umum.

## Struktur

```text
app/(public)       Portal dan katalog
app/(auth)         Masuk dan daftar
app/(learning)     Dashboard, profil, kelas, sertifikat
app/(admin)        Pengelolaan konten dan peserta
app/api            Better Auth dan unggahan Cloudinary
components/ui      Sumber komponen shadcn/ui
lib/actions        Mutasi server dengan pemeriksaan akses
lib/session.ts     Pengguna aktif dan pemeriksaan role tersimpan
lib/queries.ts     Query konten publik tanpa kunci jawaban
lib/validation.ts  Validasi input dan batas URL media
prisma             Schema, migration, seed idempoten
tests              Unit rules dan alur browser nyata
DESIGN.md          Identitas, token, komposisi, dan alasan desain
```

## Hosting Vercel

Target produksi: `https://taxedco.vercel.app`, Node.js 24 dan region Singapore (`sin1`) dekat Neon. Root directory repository adalah `./`, framework Next.js, install/build menggunakan default npm dan `npm run build`. Jangan menjalankan seed lokal sebagai bagian build produksi.

Environment produksi yang diperlukan: `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, dan `CLOUDINARY_URL`. Atur semuanya hanya untuk Production. Gunakan branch/database dan secret autentikasi terpisah dari lokal. Google OAuth memerlukan origin produksi dan callback `/api/auth/callback/google` pada domain tersebut.

Kredensial produksi disimpan operator di `.env.production.local` yang diabaikan Git. Password demo produksi kuat dan berbeda; nilai lokal di `.env.local` tidak berubah. `DEMO_*` tidak diperlukan sebagai environment runtime Vercel.

Unggahan tidak mengirim berkas melalui Vercel Function. Aplikasi meminta tanda tangan dengan JSON kecil, browser mengirim file langsung ke Cloudinary tanpa cookie aplikasi, lalu server memverifikasi metadata. Tiket dibatasi 10 menit dan terikat pengguna/jenis/publicID. Format, ukuran, otorisasi serta batas permintaan tetap diperiksa; batas file 5 MiB gambar dan 25 MiB video.

## Pemeriksaan

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

E2E memakai Microsoft Edge yang terpasang, satu worker, dan database lokal yang dikonfigurasi. Browser/server tidak dimock. Fixture tes memakai nama/alamat `qa-*` atau `e2e-*` dalam domain `.test`. Tes unggahan memakai Cloudinary sungguhan jika kredensial tersedia, lalu membersihkan aset uji miliknya; tanpa kredensial tes tersebut ditandai skipped. Jangan arahkan tes ke database produksi. Saat menjalankan beberapa proses Playwright bersamaan, beri `--output` berbeda. Ringkasan bukti dan batas verifikasi ada di `docs/QA.md`; hasil sementara/screenshot berada di `.local/qa` yang tidak masuk Git.

## Batas tahap pertama

Konten/soal/sertifikat adalah contoh. Pencarian hanya memfilter saran lokal, belum mengindeks peraturan. Durasi kelas adalah metadata contoh; materi selesai ditandai peserta, bukan pelacakan waktu tonton. Email/password belum mencakup verifikasi email atau pemulihan kata sandi. Pembayaran, forum, sertifikasi profesi, dan publikasi produksi berada di luar milestone ini. Halaman privasi/ketentuan merupakan informasi MVP, perlu ditinjau sebelum peluncuran publik. Metadata situs memakai `noindex` selama tahap lokal.

Panduan resmi yang digunakan: [Next.js](https://nextjs.org/docs/app), [shadcn/ui](https://ui.shadcn.com/docs), [Prisma](https://www.prisma.io/docs/orm), [Neon](https://neon.com/docs), [Better Auth](https://www.better-auth.com/docs), [Cloudinary](https://cloudinary.com/documentation), serta contoh kode Context7 dan dokumentasi Next.js yang dibundel dalam dependensi.
