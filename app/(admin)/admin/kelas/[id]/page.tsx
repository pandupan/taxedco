import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { CourseForm } from "@/components/admin/course-form";
import { LessonManager } from "@/components/admin/lesson-manager";
import { QuizEditor } from "@/components/admin/quiz-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "Edit kelas" };

export default async function EditCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const course = await db.course.findUnique({
    where: { id },
    include: {
      _count: { select: { enrollments: true } },
      lessons: { orderBy: { position: "asc" } },
      quizzes: {
        include: {
          questions: { orderBy: { position: "asc" } },
          _count: { select: { attempts: true } },
        },
      },
    },
  });
  if (!course) notFound();

  const courseValue = {
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    category: course.category,
    level: course.level,
    image: course.image,
    duration: course.duration,
    price: course.price,
    published: course.published,
  };

  const quizzes = course.quizzes.map((quiz) => ({
    type: quiz.type,
    locked: quiz._count.attempts > 0,
    questions: quiz.questions.map((question) => {
      const options = Array.isArray(question.options) ? question.options : [];
      return {
        id: question.id,
        prompt: question.prompt,
        options: Array.from({ length: 4 }, (_, index) =>
          typeof options[index] === "string" ? String(options[index]) : "",
        ),
        answer: question.answer,
      };
    }),
  }));

  return (
    <>
      <AdminPageHeading title="Edit kelas" description={course.title}>
        <div className="flex items-center gap-3">
          <Badge variant={course.published ? "secondary" : "outline"}>
            {course.published ? "Terbit" : "Draf"}
          </Badge>
          <Button asChild>
            <Link href={`/belajar/${course.slug}`}>Buka ruang belajar</Link>
          </Button>
          {course.published && (
            <Button asChild variant="outline">
              <Link href={`/kelas/${course.slug}`}>Lihat kelas</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/admin/kelas">Kembali</Link>
          </Button>
        </div>
      </AdminPageHeading>
      <Tabs defaultValue="info" className="gap-7">
        <TabsList className="max-w-full overflow-x-auto">
          <TabsTrigger value="info">Informasi</TabsTrigger>
          <TabsTrigger value="lessons">Modul video & PDF</TabsTrigger>
          <TabsTrigger value="quizzes">Pre/post-test</TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          <CourseForm course={courseValue} />
        </TabsContent>
        <TabsContent value="lessons">
          <h2 className="sr-only">Kelola modul pembelajaran</h2>
          <LessonManager
            courseId={course.id}
            structureLocked={course._count.enrollments > 0}
            lessons={course.lessons.map((lesson) => ({
              id: lesson.id,
              title: lesson.title,
              description: lesson.description,
              position: lesson.position,
              duration: lesson.duration,
              videoUrl: lesson.videoUrl,
              documentPublicId: lesson.documentPublicId,
              documentName: lesson.documentName,
              used: course._count.enrollments > 0,
            }))}
          />
        </TabsContent>
        <TabsContent value="quizzes">
          <h2 className="sr-only">Kelola evaluasi kelas</h2>
          <QuizEditor courseId={course.id} quizzes={quizzes} />
        </TabsContent>
      </Tabs>
    </>
  );
}
