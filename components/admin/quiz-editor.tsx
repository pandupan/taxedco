"use client";

import { useActionState, useState } from "react";
import { saveQuiz } from "@/lib/actions/admin";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type QuestionValue = {
  id?: string;
  prompt: string;
  options: string[];
  answer: number;
};

type QuizValue = {
  type: "PRE" | "POST";
  questions: QuestionValue[];
  locked: boolean;
};

type EditableQuestion = QuestionValue & { clientKey: string };

function QuizForm({
  courseId,
  type,
  quiz,
}: {
  courseId: string;
  type: "PRE" | "POST";
  quiz?: QuizValue;
}) {
  const [state, action, pending] = useActionState(saveQuiz, null);
  const [questions, setQuestions] = useState<EditableQuestion[]>(() =>
    quiz?.questions.length
      ? quiz.questions.map((question, index) => ({
          ...question,
          clientKey: question.id ?? `question-${index}`,
        }))
      : [
          {
            clientKey: "first-question",
            prompt: "",
            options: ["", "", "", ""],
            answer: 0,
          },
        ],
  );
  const locked = quiz?.locked ?? false;
  const label = type === "PRE" ? "pre-test" : "post-test";

  function updateQuestion(index: number, values: Partial<QuestionValue>) {
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...values } : question,
      ),
    );
  }

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="type" value={type} />
      <input
        type="hidden"
        name="questions"
        value={JSON.stringify(
          questions.map(({ id, prompt, options, answer }) => ({
            id,
            prompt,
            options,
            answer,
          })),
        )}
      />
      {locked && (
        <p className="rounded-lg border bg-muted p-4 text-sm leading-6 text-muted-foreground">
          Tes sudah dikerjakan peserta. Soal dikunci agar riwayat hasil tetap
          sesuai dengan tes yang mereka kerjakan.
        </p>
      )}
      <fieldset disabled={pending || locked} className="space-y-6">
        <legend className="sr-only">Soal {label}</legend>
        {questions.map((question, index) => (
          <section
            key={question.clientKey}
            className="space-y-4 rounded-lg border p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">Soal {index + 1}</h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={questions.length === 1 || locked || pending}
                onClick={() =>
                  setQuestions((current) =>
                    current.filter(
                      (_, questionIndex) => questionIndex !== index,
                    ),
                  )
                }
                aria-label={`Hapus soal ${index + 1}`}
              >
                Hapus soal
              </Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${type}-prompt-${question.clientKey}`}>
                Pertanyaan
              </Label>
              <Textarea
                id={`${type}-prompt-${question.clientKey}`}
                value={question.prompt}
                onChange={(event) =>
                  updateQuestion(index, { prompt: event.target.value })
                }
                required
                rows={3}
                minLength={5}
                maxLength={1000}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="space-y-2">
                  <Label
                    htmlFor={`${type}-option-${question.clientKey}-${optionIndex}`}
                  >
                    Pilihan {String.fromCharCode(65 + optionIndex)}
                  </Label>
                  <Input
                    id={`${type}-option-${question.clientKey}-${optionIndex}`}
                    value={option}
                    required
                    maxLength={500}
                    onChange={(event) =>
                      updateQuestion(index, {
                        options: question.options.map((value, itemIndex) =>
                          itemIndex === optionIndex
                            ? event.target.value
                            : value,
                        ),
                      })
                    }
                  />
                </div>
              ))}
            </div>
            <div className="max-w-xs space-y-2">
              <Label htmlFor={`${type}-answer-${question.clientKey}`}>
                Jawaban yang benar
              </Label>
              <Select
                value={String(question.answer)}
                onValueChange={(value) =>
                  updateQuestion(index, { answer: Number(value) })
                }
                disabled={locked || pending}
              >
                <SelectTrigger
                  id={`${type}-answer-${question.clientKey}`}
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {[0, 1, 2, 3].map((value) => (
                      <SelectItem key={value} value={String(value)}>
                        Pilihan {String.fromCharCode(65 + value)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </section>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={locked || pending || questions.length >= 30}
          onClick={() =>
            setQuestions((current) => [
              ...current,
              {
                clientKey: crypto.randomUUID(),
                prompt: "",
                options: ["", "", "", ""],
                answer: 0,
              },
            ])
          }
        >
          Tambahkan soal
        </Button>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
        <FormFeedback state={state} />
        <Button type="submit" disabled={pending || locked}>
          {pending ? "Menyimpan..." : `Simpan ${label}`}
        </Button>
      </div>
    </form>
  );
}

export function QuizEditor({
  courseId,
  quizzes,
}: {
  courseId: string;
  quizzes: QuizValue[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pre-test & post-test</CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">
          Pre-test memetakan pengetahuan awal. Post-test terbuka setelah seluruh
          modul selesai dan memerlukan nilai minimal 70 untuk memperoleh
          sertifikat.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="PRE" className="gap-6">
          <TabsList>
            <TabsTrigger value="PRE">Pre-test</TabsTrigger>
            <TabsTrigger value="POST">Post-test</TabsTrigger>
          </TabsList>
          {(["PRE", "POST"] as const).map((type) => (
            <TabsContent key={type} value={type}>
              <QuizForm
                courseId={courseId}
                type={type}
                quiz={quizzes.find((quiz) => quiz.type === type)}
              />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
