import { z } from "zod";

export const CATEGORIES = [
  "Dasar Perpajakan",
  "Pajak Penghasilan",
  "PPN",
  "Pajak Bisnis",
] as const;
export const idSchema = z.string().min(1).max(100);
export const slugSchema = z
  .string()
  .min(3)
  .max(100)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Gunakan huruf kecil, angka, dan tanda hubung untuk alamat.",
  );

export function validMediaUrl(value: string, kind: "image" | "video") {
  if (kind === "image" && /^\/assets\/images\/[a-z0-9-]+\.webp$/.test(value))
    return true;
  if (kind === "video" && value === "/assets/videos/learning-demo.mp4")
    return true;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    if (url.hostname === "res.cloudinary.com") {
      return url.pathname.startsWith(
        `/dnfj9dlxr/${kind === "image" ? "image" : "video"}/upload/`,
      );
    }
    return (
      kind === "video" &&
      [
        "youtube.com",
        "www.youtube.com",
        "youtu.be",
        "www.youtube-nocookie.com",
      ].includes(url.hostname)
    );
  } catch {
    return false;
  }
}

export const imageSchema = z
  .string()
  .min(1)
  .max(2000)
  .refine(
    (url) => validMediaUrl(url, "image"),
    "Gunakan gambar aset Taxedco atau hasil unggahan Cloudinary.",
  );
export const videoSchema = z
  .string()
  .min(1)
  .max(2000)
  .refine(
    (url) => validMediaUrl(url, "video"),
    "Gunakan tautan YouTube, video contoh, atau hasil unggahan Cloudinary.",
  );

export const courseSchema = z.object({
  title: z.string().trim().min(5).max(160),
  slug: slugSchema,
  description: z.string().trim().min(20).max(10000),
  category: z.enum(CATEGORIES),
  level: z.literal("Perunggu"),
  image: imageSchema,
  duration: z.coerce.number().int().min(1).max(6000),
  published: z.boolean(),
});

export const lessonSchema = z.object({
  courseId: idSchema,
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(10000),
  position: z.coerce.number().int().min(1).max(1000),
  duration: z.coerce.number().int().min(1).max(1000),
  videoUrl: videoSchema,
});

export const articleSchema = z.object({
  title: z.string().trim().min(5).max(160),
  slug: slugSchema,
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(20).max(100000),
  image: imageSchema,
  category: z.string().trim().min(2).max(80),
  published: z.boolean(),
});

export const quizQuestionSchema = z.object({
  id: idSchema.optional(),
  prompt: z.string().trim().min(5).max(1000),
  options: z.array(z.string().trim().min(1).max(500)).length(4),
  answer: z.number().int().min(0).max(3),
});

export function validationMessage(error: z.ZodError) {
  return error.issues[0]?.message ?? "Periksa kembali isian formulir.";
}
