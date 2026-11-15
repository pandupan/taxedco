import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  LockKeyhole,
  PlayCircle,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { hasCourseAccess } from "@/lib/access";
import { isAdmin } from "@/lib/roles";
import { completeLesson, enroll } from "@/lib/actions/learning";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { QuizForm } from "@/components/learning/quiz-form";
import { VideoPlayer } from "@/components/learning/video-player";
import { DocumentViewer } from "@/components/learning/document-viewer";
import { cn } from "@/lib/utils";

export const metadata = { title: "Ruang belajar" };

const courseContents = {
  lessons: { orderBy: { position: "asc" as const } },
  quizzes: {
    select: {
      id: true,
      type: true,
      questions: {
        select: { id: true, prompt: true, options: true },
        orderBy: { position: "asc" as const },
      },
    },
  },
};

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ materi?: string; tes?: string }>;
};

export default async function LearningPage({
  params,
  searchParams,
}: PageProps) {
  const user = await requireUser();
  const { slug } = await params;
  const query = await searchParams;
  const enrollment = await db.enrollment.findFirst({
    where: {
      userId: user.id,
      course: { slug, ...(isAdmin(user) ? {} : { published: true }) },
    },
    include: {
      course: {
        include: courseContents,
      },
      progress: { select: { lessonId: true } },
      attempts: {
        include: { quiz: { select: { type: true } } },
        orderBy: { createdAt: "desc" },
      },
      certificate: true,
    },
  });
  const previewCourse =
    !enrollment && isAdmin(user)
      ? await db.course.findUnique({ where: { slug }, include: courseContents })
      : null;
  if (!enrollment && !previewCourse) {
    const course = await db.course.findUnique({
      where: { slug },
      select: { published: true },
    });
    if (!course?.published) notFound();
    redirect(`/kelas/${slug}`);
  }

  const course = enrollment?.course ?? previewCourse;
  if (!course) notFound();
  const preview = !enrollment;
  if (!(await hasCourseAccess(user, course)))
    redirect(`/kelas/${slug}?akses=berakhir`);
  const completedIds = new Set(
    enrollment?.progress.map((item) => item.lessonId) ?? [],
  );
  const hasPreTest = enrollment?.attempts.some(
    (attempt) => attempt.quiz.type === "PRE",
  );
  const allLessonsDone =
    course.lessons.length > 0 &&
    course.lessons.every((lesson) => completedIds.has(lesson.id));
  const percentage = course.lessons.length
    ? Math.round((completedIds.size / course.lessons.length) * 100)
    : 0;
  const currentLesson =
    course.lessons.find((lesson) => lesson.id === query.materi) ??
    course.lessons.find((lesson) => !completedIds.has(lesson.id)) ??
    course.lessons[0];
  const testType =
    (!hasPreTest && !isAdmin(user)) || query.tes === "pre"
      ? "PRE"
      : query.tes === "post"
        ? "POST"
        : null;
  const quiz = testType
    ? course.quizzes.find((item) => item.type === testType)
    : null;
  const postLocked = testType === "POST" && !allLessonsDone && !isAdmin(user);
  const lessonHref = (id: string) => `/belajar/${course.slug}?materi=${id}`;
  const preHref = `/belajar/${course.slug}?tes=pre`;
  const postHref = `/belajar/${course.slug}?tes=post`;

  return (
    <main id="main-content" className="container-page py-7 md:py-10">
      <Link
        href="/dashboard/kelas"
        className="text-sm font-medium text-muted-foreground hover:text-primary"
      >
        Kembali ke kelas saya
      </Link>
      {preview && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-primary/5 p-4">
          <p className="max-w-xl text-sm leading-7">
            Pratinjau administrator. Seluruh materi dapat dibuka. Aktifkan
            progres jika ingin mengerjakan evaluasi dan menyimpan pencapaian
            pada akun Anda.
          </p>
          <form action={enroll.bind(null, course.id)}>
            <Button type="submit" variant="outline">
              Aktifkan progres kelas
            </Button>
          </form>
        </div>
      )}
      <div className="mt-5 mb-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="mb-3 flex items-center gap-3">
            <Badge variant="secondary">{course.level}</Badge>
          </div>
          <h1 className="max-w-3xl text-2xl leading-tight font-semibold tracking-tight md:text-3xl">
            {course.title}
          </h1>
        </div>
        <div className="min-w-48">
          <p className="mb-2 flex justify-between gap-8 text-xs text-muted-foreground">
            <span>Progres materi</span>
            <span className="font-medium text-foreground">{percentage}%</span>
          </p>
          <Progress
            value={percentage}
            aria-label={`${percentage}% materi selesai`}
            className="h-1.5"
          />
        </div>
      </div>
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="min-w-0">
          {postLocked ? (
            <div className="rounded-xl border border-border bg-card p-8">
              <LockKeyhole
                className="mb-5 size-8 text-primary"
                aria-hidden="true"
              />
              <h2 className="text-2xl font-semibold">
                Selesaikan materi terlebih dahulu
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
                Post-test terbuka setelah semua materi ditandai selesai. Progres
                belajar Anda tersimpan secara otomatis saat menandai materi.
              </p>
              {currentLesson && (
                <Button className="mt-6" asChild>
                  <Link href={lessonHref(currentLesson.id)}>
                    Lanjutkan materi
                  </Link>
                </Button>
              )}
            </div>
          ) : testType ? (
            <section>
              <div className="mb-6">
                <h2 className="text-2xl font-semibold">
                  {testType === "PRE"
                    ? "Pre-test: titik awal Anda"
                    : "Post-test: ukur pemahaman Anda"}
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {testType === "PRE"
                    ? "Jawab pertanyaan berikut sebelum mulai belajar. Pre-test tidak memiliki batas nilai kelulusan."
                    : "Pilih satu jawaban untuk setiap soal. Nilai minimal kelulusan adalah 70 dan Anda dapat mencoba kembali."}
                </p>
              </div>
              {quiz && preview ? (
                <ol className="space-y-5">
                  {quiz.questions.map((question, index) => (
                    <li key={question.id} className="rounded-lg border p-5">
                      <h3 className="font-medium">
                        {index + 1}. {question.prompt}
                      </h3>
                      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        {Array.isArray(question.options) &&
                          question.options
                            .filter(
                              (item): item is string =>
                                typeof item === "string",
                            )
                            .map((option, optionIndex) => (
                              <li key={optionIndex}>
                                {String.fromCharCode(65 + optionIndex)}.{" "}
                                {option}
                              </li>
                            ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              ) : quiz ? (
                <QuizForm
                  key={quiz.id}
                  quizId={quiz.id}
                  type={testType}
                  questions={quiz.questions.map((question) => ({
                    id: question.id,
                    prompt: question.prompt,
                    options: Array.isArray(question.options)
                      ? question.options.filter(
                          (option): option is string =>
                            typeof option === "string",
                        )
                      : [],
                  }))}
                  nextHref={
                    course.lessons[0]
                      ? lessonHref(course.lessons[0].id)
                      : `/kelas/${course.slug}`
                  }
                />
              ) : (
                <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                  Evaluasi sedang disiapkan untuk kelas ini.
                </p>
              )}
            </section>
          ) : currentLesson ? (
            <section>
              {currentLesson.videoUrl && (
                <VideoPlayer
                  url={currentLesson.videoUrl}
                  title={currentLesson.title}
                />
              )}
              <div className="mt-6 flex flex-wrap items-start justify-between gap-5">
                <div>
                  <p className="mb-2 text-xs font-medium text-primary">
                    Materi{" "}
                    {course.lessons.findIndex(
                      (lesson) => lesson.id === currentLesson.id,
                    ) + 1}{" "}
                    dari {course.lessons.length}
                  </p>
                  <h2 className="text-xl leading-8 font-semibold md:text-2xl">
                    {currentLesson.title}
                  </h2>
                  <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    {currentLesson.duration} menit
                  </p>
                </div>
                {!preview && (
                  <form
                    action={completeLesson.bind(
                      null,
                      course.id,
                      currentLesson.id,
                    )}
                  >
                    <Button
                      type="submit"
                      variant={
                        completedIds.has(currentLesson.id)
                          ? "outline"
                          : "default"
                      }
                      disabled={completedIds.has(currentLesson.id)}
                    >
                      <Check className="size-4" aria-hidden="true" />
                      {completedIds.has(currentLesson.id)
                        ? "Materi selesai"
                        : "Tandai selesai"}
                    </Button>
                  </form>
                )}
              </div>
              {currentLesson.documentPublicId && (
                <div className="mt-5 rounded-lg border bg-card p-5">
                  <h3 className="mb-2 text-sm font-semibold">
                    Modul pembelajaran
                  </h3>
                  <p className="mb-4 text-sm text-muted-foreground">
                    Baca dokumen pendamping untuk memperdalam materi ini.
                  </p>
                  <DocumentViewer
                    lessonId={currentLesson.id}
                    name={currentLesson.documentName || currentLesson.title}
                  />
                </div>
              )}
              <div className="mt-6 border-t border-border pt-6">
                <h3 className="mb-3 text-sm font-semibold">Tentang materi</h3>
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                  {currentLesson.description}
                </p>
                <p className="mt-5 text-xs leading-6 text-muted-foreground">
                  Klik “Tandai selesai” setelah mempelajari materi untuk
                  menyimpan progres Anda.
                </p>
              </div>
              {allLessonsDone && (
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-primary/5 p-5">
                  <div>
                    <h3 className="font-semibold">
                      Semua materi telah selesai
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Saatnya mengukur pemahaman Anda.
                    </p>
                  </div>
                  <Button asChild>
                    <Link href={postHref}>Kerjakan post-test</Link>
                  </Button>
                </div>
              )}
            </section>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-8">
              <h2 className="text-xl font-semibold">Materi sedang disiapkan</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                Materi pembelajaran akan muncul di sini setelah dipublikasikan.
              </p>
            </div>
          )}
        </div>
        <aside
          className="overflow-hidden rounded-xl border border-border bg-card lg:sticky lg:top-24"
          aria-label="Kurikulum kelas"
        >
          <div className="border-b border-border p-5">
            <h2 className="font-semibold">Daftar pembelajaran</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              {completedIds.size} dari {course.lessons.length} materi selesai
            </p>
          </div>
          <ol className="divide-y divide-border">
            <li>
              <Link
                href={preHref}
                aria-current={testType === "PRE" ? "page" : undefined}
                className={cn(
                  "flex min-h-16 items-center gap-3 px-5 py-4 text-sm transition-colors hover:bg-muted",
                  testType === "PRE" && "bg-primary/5 text-primary",
                )}
              >
                <ClipboardList className="size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 font-medium">Pre-test</span>
                {hasPreTest && (
                  <CheckCircle2
                    className="size-4 text-primary"
                    aria-label="Selesai"
                  />
                )}
              </Link>
            </li>
            {course.lessons.map((lesson, index) => (
              <li key={lesson.id}>
                {hasPreTest || isAdmin(user) ? (
                  <Link
                    href={lessonHref(lesson.id)}
                    aria-current={
                      !testType && currentLesson?.id === lesson.id
                        ? "page"
                        : undefined
                    }
                    className={cn(
                      "flex min-h-18 items-start gap-3 px-5 py-4 text-sm transition-colors hover:bg-muted",
                      !testType &&
                        currentLesson?.id === lesson.id &&
                        "bg-primary/5 text-primary",
                    )}
                  >
                    <span className="mt-0.5 shrink-0">
                      {completedIds.has(lesson.id) ? (
                        <CheckCircle2
                          className="size-4 text-primary"
                          aria-label="Selesai"
                        />
                      ) : (
                        <PlayCircle className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block leading-6 font-medium">
                        {index + 1}. {lesson.title}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {lesson.duration} menit
                      </span>
                    </span>
                  </Link>
                ) : (
                  <div className="flex min-h-18 items-start gap-3 px-5 py-4 text-sm text-muted-foreground">
                    <LockKeyhole
                      className="mt-1 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block leading-6">
                        {index + 1}. {lesson.title}
                      </span>
                      <span className="mt-1 block text-xs">
                        Selesaikan pre-test
                      </span>
                    </span>
                  </div>
                )}
              </li>
            ))}
            <li>
              {(allLessonsDone && hasPreTest) || isAdmin(user) ? (
                <Link
                  href={postHref}
                  aria-current={testType === "POST" ? "page" : undefined}
                  className={cn(
                    "flex min-h-16 items-center gap-3 px-5 py-4 text-sm font-medium hover:bg-muted",
                    testType === "POST" && "bg-primary/5 text-primary",
                  )}
                >
                  <ClipboardList className="size-4" aria-hidden="true" />
                  Post-test
                </Link>
              ) : (
                <div className="flex min-h-16 items-center gap-3 px-5 py-4 text-sm text-muted-foreground">
                  <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Post-test
                    <span className="mt-1 block text-xs">
                      Terbuka setelah seluruh materi selesai
                    </span>
                  </span>
                </div>
              )}
            </li>
          </ol>
          {enrollment?.certificate && (
            <div className="border-t border-border bg-primary/5 p-5">
              <Link
                href={`/dashboard/sertifikat/${enrollment.certificate.code}`}
                className="flex items-center gap-3 text-sm font-semibold text-primary hover:underline"
              >
                <Award className="size-5" aria-hidden="true" />
                Lihat sertifikat Anda
              </Link>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
