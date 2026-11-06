import { config } from "dotenv";
import { appendFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../generated/prisma/client";

config({ path: ".env.local", quiet: true });
const db = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
});
const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Materi ini merupakan konten contoh untuk demonstrasi alur pembelajaran Taxedco.";
const videoUrl = "/assets/videos/learning-demo.mp4";

const courses = [
  {
    slug: "dasar-perpajakan",
    title: "Dasar Perpajakan untuk Langkah Pertama Anda",
    category: "Dasar Perpajakan",
    image: "/assets/images/course-tax.webp",
    duration: 45,
    lessons: [
      "Mengenal perpajakan dan istilah dasarnya",
      "Menyiapkan dokumen dan pencatatan",
      "Latihan: membaca contoh transaksi",
    ],
  },
  {
    slug: "pph-21-untuk-pemula",
    title: "Mengenal PPh 21 dari Dasar",
    category: "Pajak Penghasilan",
    image: "/assets/images/course-income.webp",
    duration: 48,
    lessons: [
      "Gambaran umum pajak penghasilan",
      "Mengenal komponen penghasilan",
      "Latihan: mengelompokkan dokumen",
    ],
  },
  {
    slug: "memahami-ppn",
    title: "Memahami PPN dalam Aktivitas Bisnis",
    category: "PPN",
    image: "/assets/images/course-vat.webp",
    duration: 42,
    lessons: [
      "Mengenal transaksi dan faktur",
      "Alur administrasi dalam bisnis",
      "Latihan: meninjau dokumen contoh",
    ],
  },
  {
    slug: "pajak-untuk-umkm",
    title: "Pencatatan dan Pajak untuk Usaha Anda",
    category: "Pajak Bisnis",
    image: "/assets/images/course-business.webp",
    duration: 51,
    lessons: [
      "Pencatatan sederhana untuk usaha",
      "Memisahkan dokumen pribadi dan usaha",
      "Latihan: merapikan arsip transaksi",
    ],
  },
];

const questions = [
  {
    prompt:
      "Pada alur belajar Taxedco, langkah awal setelah mendaftar kelas adalah?",
    options: [
      "Mencetak sertifikat",
      "Mengerjakan pre-test",
      "Melewati seluruh modul",
      "Menutup kelas",
    ],
    answer: 1,
  },
  {
    prompt: "Dalam latihan pencatatan, mana yang termasuk dokumen transaksi?",
    options: [
      "Halaman kosong",
      "Bukti pembelian",
      "Wallpaper komputer",
      "Daftar musik",
    ],
    answer: 1,
  },
  {
    prompt: "Apa tujuan menyimpan dokumen latihan secara teratur?",
    options: [
      "Menambah duplikasi",
      "Memudahkan penelusuran",
      "Menghilangkan informasi",
      "Mengubah seluruh tanggal",
    ],
    answer: 1,
  },
  {
    prompt: "Kapan peserta dapat membuka post-test di Taxedco?",
    options: [
      "Sebelum mendaftar",
      "Setelah pre-test dan semua materi selesai",
      "Tanpa membuka kelas",
      "Hanya setelah keluar akun",
    ],
    answer: 1,
  },
  {
    prompt: "Apa fungsi post-test pada kelas contoh ini?",
    options: [
      "Mengganti identitas peserta",
      "Mengukur pemahaman setelah belajar",
      "Mengunggah foto profil",
      "Menghapus riwayat kelas",
    ],
    answer: 1,
  },
];

async function seedDemoAccount(
  prefix: "USER" | "ADMIN",
  name: string,
  fallbackEmail: string,
) {
  const emailKey = `DEMO_${prefix}_EMAIL`;
  const passwordKey = `DEMO_${prefix}_PASSWORD`;
  const email = process.env[emailKey] || fallbackEmail;
  const password =
    process.env[passwordKey] || randomBytes(18).toString("base64url");
  if (!process.env[emailKey] || !process.env[passwordKey]) {
    await appendFile(
      ".env.local",
      `\n${emailKey}=${email}\n${passwordKey}=${password}\n`,
    );
  }
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== prefix)
      throw new Error("Email demo sudah digunakan oleh role lain.");
    const account = await db.account.findFirst({
      where: { userId: existing.id, providerId: "credential" },
    });
    if (!account?.password)
      throw new Error("Akun demo harus memakai login email/password.");
    if (!(await verifyPassword({ hash: account.password, password }))) {
      const hashed = await hashPassword(password);
      await db.$transaction([
        db.account.update({
          where: { id: account.id },
          data: { password: hashed },
        }),
        db.session.deleteMany({ where: { userId: existing.id } }),
      ]);
    }
    return;
  }
  const id = randomUUID();
  await db.user.create({
    data: {
      id,
      name,
      email,
      emailVerified: true,
      role: prefix === "ADMIN" ? "ADMIN" : "USER",
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
}

async function main() {
  for (const { lessons, ...course } of courses) {
    const exists = await db.course.findUnique({ where: { slug: course.slug } });
    if (exists) continue;
    await db.course.create({
      data: {
        ...course,
        description: lorem,
        level: "Perunggu",
        published: true,
        lessons: {
          create: lessons.map((title, i) => ({
            title,
            description: lorem,
            position: i + 1,
            duration: course.duration / 3,
            videoUrl,
          })),
        },
        quizzes: {
          create: (["PRE", "POST"] as const).map((type) => ({
            type,
            questions: {
              create: questions.map((question, i) => ({
                ...question,
                position: i + 1,
              })),
            },
          })),
        },
      },
    });
  }
  const articles = [
    {
      slug: "menyusun-dokumen-usaha",
      title: "Mulai dari yang rapi: menyusun dokumen usaha",
      image: "/assets/images/article-planning.webp",
      category: "Pajak Bisnis",
    },
    {
      slug: "mengenal-catatan-keuangan",
      title: "Mengenal catatan keuangan sebelum belajar pajak",
      image: "/assets/images/article-finance.webp",
      category: "Dasar Perpajakan",
    },
    {
      slug: "ritme-belajar-perpajakan",
      title: "Menemukan ritme belajar perpajakan Anda",
      image: "/assets/images/course-income.webp",
      category: "Edukasi",
    },
  ];
  for (const article of articles) {
    await db.article.upsert({
      where: { slug: article.slug },
      update: {},
      create: {
        ...article,
        excerpt:
          "Artikel contoh Taxedco. Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
        content: `${lorem}\n\n${lorem}\n\n${lorem}`,
        published: true,
      },
    });
  }
  await seedDemoAccount("ADMIN", "Administrator Demo", "admin@taxedco.test");
  await seedDemoAccount("USER", "Peserta Demo", "peserta@taxedco.test");
  console.log(
    "Seed complete: 4 example courses, 3 articles, and 2 demo accounts. Local credentials are in .env.local.",
  );
}

main()
  .catch((error) => {
    console.error(
      "Seed failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
