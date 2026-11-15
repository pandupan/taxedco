# Pengelolaan Taxedco

Masuk memakai Google dengan `pangestup60@gmail.com` untuk mengakses super admin. Identitas email harus terverifikasi oleh Google. Buka **Kelola konten** dari menu akun atau langsung ke `/admin`.

## Menu admin

| Menu                 | Penggunaan                                                                       |
| -------------------- | -------------------------------------------------------------------------------- |
| Ringkasan            | Jumlah konten, peserta, dan transaksi dari database.                             |
| Kelas & materi       | Harga per kelas, publikasi/draf, video, PDF opsional, pre-test dan post-test.    |
| Artikel              | Membuat dan memperbarui bacaan.                                                  |
| Pengguna             | Mencari akun, menyunting profil/foto, dan mengaktifkan atau menonaktifkan akses. |
| Transaksi            | Memfilter pesanan dan menyinkronkan status dengan Midtrans.                      |
| Harga & Premium      | Harga serta penawaran paket 1, 3, 6, atau 12 bulan.                              |
| Kelola administrator | Khusus super admin: promosi/demosi berdasarkan email akun terdaftar.             |

Pengguna perlu mendaftar dahulu sebelum diangkat menjadi administrator. Perubahan peran mengakhiri sesi akun tersebut. Admin biasa tidak dapat menyunting administrator lain. Super admin utama tidak dapat dinonaktifkan atau diturunkan.

## Akses belajar

- Kelas dengan harga Rp0 dapat diikuti tanpa pembelian.
- Pembelian kelas membuka kelas tersebut tanpa masa kedaluwarsa.
- Premium membuka seluruh kelas terbit sampai akhir paket. Perpanjangan ditambahkan setelah masa aktif yang tersisa.
- Setelah Premium berakhir, kelas berbayar terkunci. Progres dan sertifikat tetap tersimpan; kelas yang dibeli tetap dapat diakses.
- Admin dan super admin dapat meninjau semua kelas, termasuk draf, tanpa membeli atau mengikuti pre-test.

## Lampiran PDF

Unggah PDF pada tab **Modul video & PDF**, lalu simpan modul. Video boleh dikosongkan jika modul memiliki PDF. Tombol pembaca PDF hanya tampil ketika ada lampiran. Untuk peserta, akses dokumen mengikuti hak akses kelas dan penyelesaian pre-test. File disimpan sebagai aset authenticated Cloudinary dengan tautan sementara, bukan URL PDF publik.

## Pembayaran Sandbox

Website online tetap memakai **Midtrans Sandbox**, sehingga belum menerima pembayaran uang nyata. Gunakan simulator yang ditautkan oleh [panduan resmi Midtrans](https://docs.midtrans.com/docs/testing-payment-on-sandbox).

Harga ditetapkan server dari database. Materi baru dibuka setelah status dari API Midtrans mengonfirmasi pembayaran. Callback browser saja tidak dapat mengaktifkan akses. Tanda tangan dan nominal notifikasi diverifikasi, notifikasi berulang tidak menggandakan akses, dan refund/pembatalan yang terkonfirmasi mencabut hak akses terkait.

Peserta melihat status pada `/dashboard/transaksi`. Admin memantau seluruh pesanan melalui `/admin/transaksi`. Jika status belum berubah, tombol pemeriksaan status akan mengambil kondisi terbaru langsung dari Midtrans.
