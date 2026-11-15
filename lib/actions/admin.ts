"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { type ActionState, actionError } from "@/lib/action-state";
import {
  courseSchema,
  lessonSchema,
  articleSchema,
  quizQuestionSchema,
  idSchema,
  validationMessage,
} from "@/lib/validation";

function refreshContent() {
  revalidatePath("/", "layout");
}

export async function saveCourse(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = courseSchema.safeParse({
    ...Object.fromEntries(formData),
    published:
      formData.get("published") === "on" ||
      formData.get("published") === "true",
  });
  if (!parsed.success) return { error: validationMessage(parsed.error) };
  const id = String(formData.get("id") || "");
  try {
    if (parsed.data.published) {
      const existing = id
        ? await db.course.findUnique({
            where: { id },
            include: {
              lessons: true,
              quizzes: { include: { _count: { select: { questions: true } } } },
            },
          })
        : null;
      if (
        !existing?.lessons.length ||
        !["PRE", "POST"].every((type) =>
          existing.quizzes.some(
            (quiz) => quiz.type === type && quiz._count.questions > 0,
          ),
        )
      ) {
        return {
          error:
            "Simpan sebagai draf dahulu. Tambahkan modul, pre-test, dan post-test sebelum menerbitkan kelas.",
        };
      }
    }
    const course = id
      ? await db.course.update({
          where: { id: idSchema.parse(id) },
          data: parsed.data,
        })
      : await db.course.create({ data: parsed.data });
    refreshContent();
    return { success: "Kelas berhasil disimpan.", id: course.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteCourse(formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const id = idSchema.parse(formData.get("id"));
    const course = await db.course.findUnique({
      where: { id },
      include: { _count: { select: { enrollments: true, orders: true } } },
    });
    if (course && (course._count.enrollments || course._count.orders))
      return {
        error:
          "Kelas yang memiliki peserta atau transaksi tidak dapat dihapus. Arsipkan melalui status draf.",
      };
    if (course) await db.course.delete({ where: { id } });
    return { success: "Kelas berhasil dihapus." };
  } catch (error) {
    return actionError(error);
  }
}

export async function saveLesson(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = lessonSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: validationMessage(parsed.error) };
  const id = String(formData.get("id") || "");
  try {
    const course = await db.course.findUnique({
      where: { id: parsed.data.courseId },
      include: { _count: { select: { enrollments: true } } },
    });
    if (!course) return { error: "Kelas tidak ditemukan." };
    if (!id && course._count.enrollments)
      return {
        error:
          "Kelas sudah memiliki peserta. Buat kelas baru untuk menambah susunan modul.",
      };
    if (
      id &&
      !(await db.lesson.findFirst({ where: { id, courseId: course.id } }))
    )
      return { error: "Modul tidak ditemukan pada kelas ini." };
    const duplicate = await db.lesson.findFirst({
      where: {
        courseId: course.id,
        position: parsed.data.position,
        ...(id ? { id: { not: id } } : {}),
      },
    });
    if (duplicate) return { error: "Urutan modul sudah digunakan." };
    const lesson = id
      ? await db.lesson.update({ where: { id }, data: parsed.data })
      : await db.lesson.create({ data: parsed.data });
    refreshContent();
    return { success: "Modul berhasil disimpan.", id: lesson.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteLesson(formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const id = idSchema.parse(formData.get("id"));
    const result = await db.$transaction(async (tx) => {
      const lesson = await tx.lesson.findUnique({
        where: { id },
        include: {
          course: { include: { _count: { select: { enrollments: true } } } },
        },
      });
      if (!lesson) return { success: "Modul sudah dihapus." };
      if (lesson.course._count.enrollments)
        return { error: "Modul pada kelas berpeserta tidak dapat dihapus." };
      await tx.lesson.delete({ where: { id } });
      if (
        lesson.course.published &&
        !(await tx.lesson.count({ where: { courseId: lesson.courseId } }))
      ) {
        await tx.course.update({
          where: { id: lesson.courseId },
          data: { published: false },
        });
      }
      return { success: "Modul berhasil dihapus." };
    });
    return result;
  } catch (error) {
    return actionError(error);
  }
}

export async function saveQuiz(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const input = z.object({
    courseId: idSchema,
    type: z.enum(["PRE", "POST"]),
    questions: z.array(quizQuestionSchema).min(1).max(30),
  });
  let rawQuestions: unknown;
  try {
    rawQuestions = JSON.parse(String(formData.get("questions")));
  } catch {
    return { error: "Format pertanyaan tidak valid." };
  }
  const parsed = input.safeParse({
    courseId: formData.get("courseId"),
    type: formData.get("type"),
    questions: rawQuestions,
  });
  if (!parsed.success) return { error: validationMessage(parsed.error) };
  try {
    const result = await db.$transaction(
      async (tx) => {
        const quiz = await tx.quiz.upsert({
          where: {
            courseId_type: {
              courseId: parsed.data.courseId,
              type: parsed.data.type,
            },
          },
          create: { courseId: parsed.data.courseId, type: parsed.data.type },
          update: {},
        });
        if (await tx.quizAttempt.count({ where: { quizId: quiz.id } }))
          return {
            error:
              "Tes sudah dikerjakan peserta. Pertanyaan dikunci untuk menjaga riwayat nilai.",
          };
        await tx.quizQuestion.deleteMany({ where: { quizId: quiz.id } });
        await tx.quizQuestion.createMany({
          data: parsed.data.questions.map(
            ({ prompt, options, answer }, position) => ({
              quizId: quiz.id,
              prompt,
              options,
              answer,
              position: position + 1,
            }),
          ),
        });
        return { success: "Pertanyaan tes berhasil disimpan.", id: quiz.id };
      },
      { isolationLevel: "Serializable" },
    );
    refreshContent();
    return result;
  } catch (error) {
    return actionError(error);
  }
}

export async function saveArticle(
  _previous: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = articleSchema.safeParse({
    ...Object.fromEntries(formData),
    published:
      formData.get("published") === "on" ||
      formData.get("published") === "true",
  });
  if (!parsed.success) return { error: validationMessage(parsed.error) };
  const id = String(formData.get("id") || "");
  try {
    const article = id
      ? await db.article.update({
          where: { id: idSchema.parse(id) },
          data: parsed.data,
        })
      : await db.article.create({ data: parsed.data });
    refreshContent();
    return { success: "Artikel berhasil disimpan.", id: article.id };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteArticle(formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    await db.article.deleteMany({
      where: { id: idSchema.parse(formData.get("id")) },
    });
    return { success: "Artikel berhasil dihapus." };
  } catch (error) {
    return actionError(error);
  }
}
