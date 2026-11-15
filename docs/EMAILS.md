# Email transaksional Taxedco

Dua email memakai layout biru Taxedco, HTML berbasis tabel untuk klien email, versi teks, CTA akun, dan tema terang/gelap. Tidak ada gambar, font, atau script eksternal. Data nama, produk, dan pesanan di-escape sebelum dimasukkan ke HTML.

## Pemicu

- **Sambutan:** setelah akun baru dibuat, pesan disimpan. Pengiriman dimulai setelah sesi login pertama berhasil dibuat, sehingga email tidak bergantung pada kecepatan respons Resend.
- **Pembayaran:** pesan dibuat bersama transaksi database ketika pembayaran terkonfirmasi dan hak akses pertama diberikan. Pengiriman dilakukan setelah transaksi selesai. Pesanan menunggu/gagal/refund tidak membuat konfirmasi lunas.
- Pembayaran saat ini memakai Midtrans Sandbox. Subjek dan isi email menyatakan transaksi uji serta tidak mengklaim adanya pembayaran uang nyata.

## Konfigurasi sementara

```dotenv
RESEND_API_KEY="isi-di-environment-privat"
RESEND_FROM_EMAIL="Taxedco <onboarding@resend.dev>"
RESEND_TEST_RECIPIENT="email-pemilik-akun-resend"
```

Simpan sebagai Production Secret pada proyek Vercel Taxedco. Jangan memakai awalan `NEXT_PUBLIC_` atau memasukkan API key ke Git.

Mode pengirim `resend.dev` dibatasi ke `RESEND_TEST_RECIPIENT`. Pesan untuk alamat lain tidak dialihkan ke pemilik akun; pesan tetap disimpan dengan status kegagalan yang menjelaskan pembatasan pengujian. Alamat `.test`, `.invalid`, `.example`, dan `.localhost` tidak dikirimi email untuk menghindari bounce dari fixture pengembangan.

Untuk pengiriman umum, verifikasi domain sendiri di Resend lalu ganti `RESEND_FROM_EMAIL`, misalnya `Taxedco <notifikasi@mail.taxedco.com>`. Hosting website tetap dapat berada di Vercel. DNS dapat dikelola oleh penyedia mana pun yang mengelola domain tersebut.

## Penyimpanan dan pengulangan

`EmailNotification` menyimpan snapshot penerima, isi, status, percobaan, dan ID provider. Kunci unik per akun/pesanan mencegah pembuatan pesan ganda. Lease pengiriman mencegah dua request mengirim pesan yang sama bersamaan; Resend juga menerima Idempotency-Key untuk request tersebut. Status `SENT` berarti API menerima email, bukan jaminan email masuk inbox.

Kegagalan provider tidak menggagalkan pendaftaran atau membatalkan hak akses yang sudah aktif. Antrean gagal memakai backoff dan dicoba lagi pada login atau pemeriksaan status pembayaran berikutnya. Belum ada worker terjadwal untuk akun yang tidak beraktivitas; tambahkan worker jika memerlukan SLA pengiriman ulang tanpa aktivitas pengguna.

## Pratinjau dan pemeriksaan

```sh
npm run email:preview
npm test
npm run typecheck
npm run lint
npm run build
```

Pratinjau HTML, teks dan data tersimpan pada `.local/email-previews/`, diabaikan Git. Script pratinjau tidak mengirim email. Enam render desktop/seluler/gelap tidak mengalami overflow. Tes memeriksa escaping, URL aman, tanggal WIB, nominal, perpanjangan Premium, penerima uji, dan backoff.

Verifikasi lokal terhadap API pendaftaran serta antrean membuktikan akun berhasil dibuat, pesan terdeduplikasi, pengiriman bersamaan hanya satu percobaan, dan hak akses pembayaran tetap tersimpan saat Resend menolak pengirim yang belum terverifikasi. Dua pratinjau yang diizinkan pengguna diterima API Resend; status inbox tidak diperiksa karena API key hanya memiliki izin pengiriman.

Rujukan: [Resend Send Email](https://resend.com/docs/api-reference/emails/send-email), [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys), [pengiriman dari Vercel](https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel).
