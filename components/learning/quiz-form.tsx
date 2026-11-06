"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList } from "lucide-react";
import { submitQuiz } from "@/lib/actions/learning";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type Question = { id: string; prompt: string; options: string[] };

export function QuizForm({
  quizId,
  type,
  questions,
  nextHref,
}: {
  quizId: string;
  type: "PRE" | "POST";
  questions: Question[];
  nextHref: string;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [state, formAction, pending] = useActionState(submitQuiz, null);
  const router = useRouter();
  const complete = questions.every(
    (question) => answers[question.id] !== undefined,
  );

  useEffect(() => {
    if (state?.score !== undefined) router.refresh();
  }, [state, router]);

  if (state?.score !== undefined) {
    return (
      <section
        className="rounded-xl border border-border bg-card p-6 sm:p-8"
        aria-live="polite"
      >
        <CheckCircle2 className="mb-5 size-9 text-primary" aria-hidden="true" />
        <h2 className="text-2xl font-semibold">
          {type === "PRE"
            ? "Pre-test selesai"
            : state.passed
              ? "Selamat, Anda lulus!"
              : "Coba sekali lagi"}
        </h2>
        <p className="mt-4 text-4xl font-semibold tabular-nums">
          {state.score}
          <span className="text-lg font-normal text-muted-foreground">
            {" "}
            / 100
          </span>
        </p>
        <p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">
          {type === "PRE"
            ? "Hasil awal Anda sudah tersimpan. Sekarang, pelajari setiap materi sesuai urutan dan ritme Anda."
            : state.passed
              ? "Seluruh materi dan evaluasi sudah selesai. Sertifikat demo Anda dapat dibuka dari dashboard."
              : "Nilai kelulusan adalah 70. Buka kembali materi yang perlu diulang, lalu kerjakan post-test lagi."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {type === "PRE" ? (
            <Button asChild>
              <Link href={nextHref}>Mulai materi</Link>
            </Button>
          ) : state.passed ? (
            <Button asChild>
              <Link href="/dashboard/sertifikat">Buka sertifikat saya</Link>
            </Button>
          ) : (
            <Button
              onClick={() => {
                setAnswers({});
                router.refresh();
                window.location.reload();
              }}
            >
              Ulangi post-test
            </Button>
          )}
          {type === "POST" && (
            <Button variant="outline" asChild>
              <Link href={nextHref}>Kembali ke materi</Link>
            </Button>
          )}
        </div>
      </section>
    );
  }

  if (!questions.length) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8">
        <ClipboardList
          className="mb-4 size-8 text-muted-foreground"
          aria-hidden="true"
        />
        <h2 className="text-xl font-semibold">Soal sedang disiapkan</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Evaluasi kelas ini belum tersedia. Silakan kembali setelah materi
          diperbarui.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="quizId" value={quizId} />
      <input type="hidden" name="answers" value={JSON.stringify(answers)} />
      {questions.map((question, questionIndex) => (
        <fieldset
          key={question.id}
          disabled={pending}
          className="rounded-xl border border-border bg-card p-5 sm:p-6"
        >
          <legend className="sr-only">Soal {questionIndex + 1}</legend>
          <p
            id={`question-${question.id}`}
            className="mb-5 text-base leading-7 font-medium"
          >
            <span className="mr-2 text-primary">{questionIndex + 1}.</span>
            {question.prompt}
          </p>
          <RadioGroup
            aria-labelledby={`question-${question.id}`}
            required
            value={answers[question.id]?.toString() ?? ""}
            onValueChange={(value) =>
              setAnswers((current) => ({
                ...current,
                [question.id]: Number(value),
              }))
            }
            className="gap-3"
          >
            {question.options.map((option, index) => (
              <Label
                key={index}
                htmlFor={`${question.id}-${index}`}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border px-4 py-3 text-sm leading-6 font-normal transition-colors hover:bg-muted has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
              >
                <RadioGroupItem
                  value={index.toString()}
                  id={`${question.id}-${index}`}
                />
                <span>{option}</span>
              </Label>
            ))}
          </RadioGroup>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Button type="submit" disabled={pending || !complete}>
          {pending
            ? "Memeriksa jawaban..."
            : `Kirim ${type === "PRE" ? "pre-test" : "post-test"}`}
        </Button>
        <p className="text-xs text-muted-foreground">
          {Object.keys(answers).length} dari {questions.length} soal dijawab
        </p>
      </div>
      {state?.error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {state.error}
        </p>
      )}
    </form>
  );
}
