"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { gradeQuiz, canTakePostTest } from "@/lib/learning-rules";
import { actionError } from "@/lib/action-state";
import { idSchema } from "@/lib/validation";
import { hasCourseAccess } from "@/lib/access";
import { canAccessCourse } from "@/lib/access-rules";

export async function enroll(courseId: string): Promise<void> {
  const user = await requireUser();
  const course = await db.course.findUnique({
    where: { id: idSchema.parse(courseId) },
  });
  if (!course) throw new Error("Kelas tidak tersedia.");
  if (!(await hasCourseAccess(user, course)))
    redirect(`/kelas/${course.slug}?akses=terkunci`);
  await db.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId } },
    create: { userId: user.id, courseId },
    update: {},
  });
  revalidatePath("/dashboard");
  redirect(`/belajar/${course.slug}`);
}

export async function completeLesson(
  courseId: string,
  lessonId: string,
): Promise<void> {
  const user = await requireUser();
  idSchema.parse(courseId);
  idSchema.parse(lessonId);
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
    include: {
      course: {
        select: { id: true, slug: true, price: true, published: true },
      },
      attempts: { include: { quiz: { select: { type: true } } } },
    },
  });
  const lesson = await db.lesson.findFirst({
    where: { id: lessonId, courseId },
  });
  if (!enrollment || !lesson)
    throw new Error("Materi tidak tersedia untuk akun ini.");
  if (!(await hasCourseAccess(user, enrollment.course)))
    redirect(`/kelas/${enrollment.course.slug}?akses=terkunci`);
  if (
    !["ADMIN", "SUPER_ADMIN"].includes(user.role) &&
    !enrollment.attempts.some((attempt) => attempt.quiz.type === "PRE")
  ) {
    redirect(`/belajar/${enrollment.course.slug}?tes=pre`);
  }
  await db.lessonProgress.upsert({
    where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId } },
    create: { enrollmentId: enrollment.id, lessonId },
    update: {},
  });
  revalidatePath(`/belajar/${enrollment.course.slug}`);
  revalidatePath("/dashboard", "layout");
}

type QuizState = { error?: string; score?: number; passed?: boolean };

export async function submitQuiz(
  _previous: QuizState | null,
  formData: FormData,
): Promise<QuizState> {
  const user = await requireUser();
  const parsedId = idSchema.safeParse(formData.get("quizId"));
  if (!parsedId.success) return { error: "Tes tidak valid." };
  let answers: Record<string, number>;
  try {
    answers = z
      .record(z.string(), z.number().int())
      .parse(JSON.parse(String(formData.get("answers"))));
  } catch {
    return { error: "Periksa kembali jawaban tes Anda." };
  }
  try {
    const result = await db.$transaction(
      async (tx) => {
        const quiz = await tx.quiz.findUnique({
          where: { id: parsedId.data },
          include: { questions: true, course: { include: { lessons: true } } },
        });
        if (!quiz) return { error: "Tes tidak ditemukan." };
        const currentUser = await tx.user.findUnique({
          where: { id: user.id },
          select: { id: true, role: true, isActive: true },
        });
        if (!currentUser || !currentUser.isActive)
          return { error: "Akun ini tidak dapat mengikuti tes." };
        const grants = await tx.accessGrant.findMany({
          where: {
            userId: user.id,
            revokedAt: null,
            OR: [{ courseId: quiz.courseId }, { courseId: null }],
          },
          select: {
            courseId: true,
            startsAt: true,
            expiresAt: true,
            revokedAt: true,
          },
        });
        if (!canAccessCourse(currentUser, quiz.course, grants))
          return {
            error:
              "Akses kelas telah berakhir. Beli kelas atau aktifkan Premium untuk melanjutkan.",
          };
        const enrollment = await tx.enrollment.findUnique({
          where: {
            userId_courseId: { userId: user.id, courseId: quiz.courseId },
          },
          include: {
            progress: true,
            attempts: { include: { quiz: { select: { type: true } } } },
          },
        });
        if (!enrollment)
          return { error: "Daftar kelas sebelum mengikuti tes." };
        const hasPreTest = enrollment.attempts.some(
          (attempt) => attempt.quiz.type === "PRE",
        );
        if (
          quiz.type === "POST" &&
          !canTakePostTest(
            hasPreTest,
            quiz.course.lessons.map((l) => l.id),
            enrollment.progress.map((p) => p.lessonId),
          )
        ) {
          return {
            error: "Selesaikan pre-test dan seluruh materi sebelum post-test.",
          };
        }
        let grade: { score: number; passed: boolean };
        try {
          grade = gradeQuiz(quiz.questions, answers);
        } catch (error) {
          return {
            error:
              error instanceof Error ? error.message : "Jawaban tidak valid.",
          };
        }
        await tx.quizAttempt.create({
          data: {
            enrollmentId: enrollment.id,
            quizId: quiz.id,
            answers,
            ...grade,
          },
        });
        if (quiz.type === "POST" && grade.passed) {
          await tx.enrollment.update({
            where: { id: enrollment.id },
            data: { completedAt: enrollment.completedAt ?? new Date() },
          });
          await tx.certificate.upsert({
            where: { enrollmentId: enrollment.id },
            create: {
              enrollmentId: enrollment.id,
              code: `TXD-${randomBytes(8).toString("hex").toUpperCase()}`,
              learnerName: user.name,
              courseTitle: quiz.course.title,
              score: grade.score,
            },
            update: {},
          });
        }
        return grade;
      },
      { isolationLevel: "Serializable" },
    );
    revalidatePath("/belajar", "layout");
    revalidatePath("/dashboard", "layout");
    return result;
  } catch (error) {
    return actionError(error);
  }
}
