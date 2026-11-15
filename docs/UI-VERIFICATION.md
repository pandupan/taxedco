# Verifikasi antarmuka dan akses

Tanggal pemeriksaan: 15 November 2026. Ruang lingkup: workspace admin, pengguna/peran, Premium, pembayaran Sandbox, PDF, dan pembersihan narasi publik.

## Bukti perilaku

Regresi lokal mencakup 24 kasus E2E. Sebanyak 21 kasus nonpenyedia lulus dalam suite serial. Tiga kasus penyedia media kemudian lulus dalam pengujian terarah setelah fixture alamat IP pengujian diperbaiki agar tidak mengubah CORS Cloudinary dan selector editor diperbarui. Tidak ada respons jaringan yang dipalsukan. Tes aturan/parser: 23 lulus. TypeScript, ESLint, dan build Next.js lulus.

| Interaksi          | Hasil yang diamati                                                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Sidebar admin      | Terpisah dari header/footer publik; ringkas/perluas dan menu seluler bekerja.                                                                 |
| Tema               | Terang/gelap berganti, tersimpan setelah muat ulang, dan tabel tetap terbaca.                                                                 |
| Filter pengguna    | Pencarian, filter, hasil kosong, dan navigasi halaman memakai query server.                                                                   |
| Profil pengguna    | Perubahan tersimpan di database; akun nonaktif ditolak saat masuk.                                                                            |
| Peran              | Super admin dapat promosi/demosi; sesi target berakhir; manipulasi ID oleh admin biasa ditolak.                                               |
| Akun pemilik       | Peran tidak dapat diturunkan atau dinonaktifkan. Email tanpa verifikasi tidak dapat mengambil peran pemilik.                                  |
| Harga              | Perubahan paket tersimpan; checkout memakai nominal database walaupun browser mengirim nominal lain.                                          |
| Checkout           | Pesanan asli Sandbox dibuat; pesanan menunggu tidak memberikan akses.                                                                         |
| Notifikasi         | Tanda tangan palsu ditolak; status, nominal, mata uang, dan fraud diperiksa dari provider.                                                    |
| Masa berlaku       | Premium aktif membuka kelas, akses masa depan/kedaluwarsa/tercabut ditolak, progres tetap tersimpan.                                          |
| Pembelian kelas    | Tetap membuka kelas yang dibeli setelah Premium berakhir; tidak membuka kelas lain.                                                           |
| PDF                | Unggahan asli, metadata tersimpan, pre-test diwajibkan, dialog terbuka/tertutup, unduhan sah 200 dengan isi PDF; URL unsigned ditolak 401.    |
| Gambar/video       | Unggahan asli ke Cloudinary, URL tersimpan setelah muat ulang, video melewati batas ukuran body Function tanpa memproksi file melalui Vercel. |
| Belajar/sertifikat | Pre-test, video, progres, post-test, sertifikat pemilik, PDF satu halaman, keluar/masuk dan isolasi akun lulus.                               |
| Publik             | Navigasi, kategori kelas gratis/berbayar, artikel, pencarian, hasil kosong, shortcut, Escape, dan menu seluler lulus.                         |

Artefak lokal berada di `.local/test-results-paid-release`, `.local/test-results-provider-final`, dan `.local/test-results-admin-upload-final`. Trace/screenshot bersifat privat dan tidak dimasukkan Git.

## Gerbang antislop

Design Read: portal belajar profesional dengan biru Taxedco, ENERGY 2/RHYTHM 3/MOTION 1. Workspace admin: ENERGY 1/RHYTHM 1/MOTION 1 untuk pemindaian data dan pekerjaan berulang.

| Aturan                       | Status dan bukti                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| R-02                         | PASS: copy baru memakai kalimat biasa tanpa em dash.                                                                                            |
| R-03                         | PASS: smoke seluler dan public breakpoint checks tidak menemukan overflow halaman. Tabel memiliki area gulir sendiri.                           |
| R-17, R-18, R-36, R-38       | PASS: tidak ada testimonial atau statistik rekaan; ringkasan admin berasal dari query database; pembayaran diberi konteks Sandbox.              |
| R-23, R-24                   | PASS: identitas dan navigasi mengikuti permintaan; tidak menambah aset orang/logo atau tautan kosong.                                           |
| R-25                         | PASS: komponen baru memakai pasangan token foreground/background yang sudah diverifikasi, tanpa palet teks baru.                                |
| R-26                         | PASS: tindakan pada matriks di atas terhubung ke navigasi, dialog, mutasi, unggahan, atau pembayaran nyata Sandbox.                             |
| R-27                         | PASS: hasil kosong, pending, kesalahan validasi, kesalahan unggahan, dan akses ditolak diamati.                                                 |
| R-28                         | PASS: tidak menambahkan FAQ pengisi.                                                                                                            |
| R-32, R-39                   | PASS: kontrol native/shadcn berlabel, fokus terlihat, shortcut dan Escape bekerja; dialog mempunyai judul.                                      |
| R-33                         | PASS: fitur ditulis pada sumber proyek; formatter hanya merapikan kode.                                                                         |
| R-34, R-35                   | PASS: kedua tema dan tampilan seluler diuji pada aplikasi berjalan; build berhasil.                                                             |
| R-37                         | PASS: arah desain tercatat sebelum implementasi dan mengikuti referensi workspace yang diminta.                                                 |
| R-40                         | PASS: gambar mempertahankan dimensi/aspect ratio dan font menggunakan mekanisme Next.js yang ada; tanpa script checkout yang memblokir render.  |
| R-01, R-07, R-10, R-13, R-22 | PASS: tidak menambahkan gradient/glow, grid dekoratif, glassmorphism, atau ilustrasi pengisi.                                                   |
| R-04, R-06                   | PASS: ikon menunjukkan tindakan nyata; Jakarta Sans dipertahankan untuk kesinambungan identitas dan keterbacaan.                                |
| R-08, R-09, R-12             | PASS: panah untuk navigasi, badge untuk status aktual, bayangan hanya pada lapisan dialog/menu.                                                 |
| R-14, R-19                   | PASS: kartu paket membandingkan durasi/harga yang sama; gerak terbatas pada umpan balik kontrol dan mengikuti preferensi reduced motion.        |
| Liveliness                   | PASS: fokus layar berada pada judul/tabel/formulir, biru menandai aksi utama, sidebar terkelompok dan tipografi Taxedco menjadi motif berulang. |
| C-1 sampai C-5               | PASS: komposisi mengikuti pekerjaan operator; perilaku dan data diverifikasi pada matriks interaksi, bukan klaim pemasaran.                     |
| R-05, R-11, R-15, R-16       | PASS: workspace berbasis data, radius konsisten, CTA menyebut tindakan, tanpa buzzword.                                                         |
| R-20, R-21, R-29, R-30, R-31 | PASS: referensi struktur diminta pengguna; palet/brand Taxedco tetap dipakai, tema dapat dipilih, alasan desain tercatat di DESIGN.md.          |

Pemeriksaan ini tidak mengklaim sertifikasi WCAG formal, keamanan independen, atau integrasi pembayaran uang nyata.
