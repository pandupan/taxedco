INSERT INTO "PremiumPlan" ("id", "name", "months", "price", "updatedAt") VALUES
('premium-1', 'Premium 1 bulan', 1, 99000, CURRENT_TIMESTAMP),
('premium-3', 'Premium 3 bulan', 3, 249000, CURRENT_TIMESTAMP),
('premium-6', 'Premium 6 bulan', 6, 449000, CURRENT_TIMESTAMP),
('premium-12', 'Premium 12 bulan', 12, 799000, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

UPDATE "User" SET "role" = 'SUPER_ADMIN'
WHERE lower("email") = 'pangestup60@gmail.com' AND "emailVerified" = true;

UPDATE "User" SET "name" = 'Administrator Taxedco'
WHERE "email" = 'admin@taxedco.test' AND "name" = 'Administrator Demo';
UPDATE "User" SET "name" = 'Peserta Taxedco'
WHERE "email" = 'peserta@taxedco.test' AND "name" = 'Peserta Demo';

UPDATE "Course" SET "price" = 149000
WHERE "slug" IN ('pph-21-untuk-pemula', 'memahami-ppn', 'pajak-untuk-umkm') AND "price" = 0;

UPDATE "Course" SET "description" = CASE "slug"
WHEN 'dasar-perpajakan' THEN 'Bangun fondasi perpajakan melalui pengenalan istilah, pencatatan, dan penelusuran dokumen transaksi. Ikuti materi secara berurutan dan ukur pemahaman Anda melalui pre-test serta post-test.'
WHEN 'pph-21-untuk-pemula' THEN 'Kenali konsep pajak penghasilan dan komponen dokumen yang berkaitan dengan penghasilan karyawan. Susun pemahaman dasar sebelum melanjutkan ke latihan administrasi yang lebih mendalam.'
WHEN 'memahami-ppn' THEN 'Pelajari hubungan transaksi bisnis, faktur, dan alur administrasi PPN. Materi berfokus pada cara membaca dan menata dokumen agar pembelajaran perpajakan lebih terarah.'
WHEN 'pajak-untuk-umkm' THEN 'Mulai pencatatan usaha dengan memisahkan dokumen pribadi dan bisnis, mengenali bukti transaksi, serta membangun arsip yang mudah ditelusuri kembali.'
ELSE "description" END
WHERE "description" LIKE 'Lorem ipsum%' AND "slug" IN ('dasar-perpajakan', 'pph-21-untuk-pemula', 'memahami-ppn', 'pajak-untuk-umkm');

UPDATE "Lesson" SET "description" = "title" || '. Pelajari materi, catat istilah yang perlu ditinjau, dan hubungkan dengan dokumen transaksi yang Anda temui dalam aktivitas kerja.'
WHERE "description" LIKE 'Lorem ipsum%' AND "courseId" IN
(SELECT "id" FROM "Course" WHERE "slug" IN ('dasar-perpajakan', 'pph-21-untuk-pemula', 'memahami-ppn', 'pajak-untuk-umkm'));

UPDATE "Article" SET
"excerpt" = 'Bangun kebiasaan belajar dan pencatatan yang membantu Anda memahami perpajakan secara bertahap.',
"content" = E'Pemahaman yang terarah dimulai dari kebiasaan kecil. Sisihkan waktu untuk membaca materi, menuliskan istilah yang belum dipahami, dan merangkum hubungan antardokumen.\n\nSimpan bukti transaksi secara teratur. Gunakan nama berkas yang konsisten dan pisahkan dokumen berdasarkan periode serta kebutuhan usaha agar mudah ditelusuri kembali.\n\nSaat mengikuti kelas, kerjakan pre-test sebagai titik awal. Pelajari materi secara berurutan, tinjau catatan Anda, lalu gunakan post-test untuk melihat bagian yang masih perlu dipelajari.'
WHERE "excerpt" LIKE 'Artikel contoh Taxedco.%' AND "slug" IN ('menyusun-dokumen-usaha', 'mengenal-catatan-keuangan', 'ritme-belajar-perpajakan');

UPDATE "QuizQuestion" SET "prompt" = 'Apa fungsi post-test pada kelas ini?'
WHERE "prompt" = 'Apa fungsi post-test pada kelas contoh ini?';
