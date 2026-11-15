"use client";

import { useActionState, useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { deleteLesson, saveLesson } from "@/lib/actions/admin";
import { MediaUpload } from "@/components/media-upload";
import { DeleteButton } from "@/components/admin/delete-button";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type LessonValue = {
  id: string;
  title: string;
  description: string;
  position: number;
  duration: number;
  videoUrl: string;
  documentPublicId: string | null;
  documentName: string | null;
  used?: boolean;
};

function LessonForm({
  courseId,
  lesson,
  nextPosition,
  onCreated,
}: {
  courseId: string;
  lesson?: LessonValue;
  nextPosition: number;
  onCreated: (id: string) => void;
}) {
  const [state, action, pending] = useActionState(saveLesson, null);
  const [videoUrl, setVideoUrl] = useState(lesson?.videoUrl ?? "");
  const [documentPublicId, setDocumentPublicId] = useState(
    lesson?.documentPublicId ?? "",
  );
  const [documentName, setDocumentName] = useState(lesson?.documentName ?? "");
  const [values, setValues] = useState({
    title: lesson?.title ?? "",
    description: lesson?.description ?? "",
    position: String(lesson?.position ?? nextPosition),
    duration: String(lesson?.duration ?? 15),
  });
  const fieldId = lesson?.id ?? "new";
  const formId = `lesson-form-${courseId}-${fieldId}`;

  useEffect(() => {
    if (state?.id && !lesson) onCreated(state.id);
  }, [state?.id, lesson, onCreated]);

  return (
    <div className="space-y-5">
      <form id={formId} action={action} className="space-y-5">
        <input type="hidden" name="courseId" value={courseId} />
        <input type="hidden" name="documentPublicId" value={documentPublicId} />
        <input type="hidden" name="documentName" value={documentName} />
        {lesson && <input type="hidden" name="id" value={lesson.id} />}
        <div className="space-y-2">
          <Label htmlFor={`lesson-title-${fieldId}`}>Judul modul</Label>
          <Input
            id={`lesson-title-${fieldId}`}
            name="title"
            value={values.title}
            onChange={(event) =>
              setValues({ ...values, title: event.target.value })
            }
            required
            minLength={3}
            maxLength={160}
            placeholder="Pengantar dan tujuan pembelajaran"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`lesson-description-${fieldId}`}>
            Ringkasan materi
          </Label>
          <Textarea
            id={`lesson-description-${fieldId}`}
            name="description"
            value={values.description}
            onChange={(event) =>
              setValues({ ...values, description: event.target.value })
            }
            rows={4}
            required
            minLength={5}
            maxLength={10000}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`lesson-position-${fieldId}`}>Urutan modul</Label>
            <Input
              id={`lesson-position-${fieldId}`}
              name="position"
              type="number"
              min={1}
              max={1000}
              value={values.position}
              onChange={(event) =>
                setValues({ ...values, position: event.target.value })
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`lesson-duration-${fieldId}`}>Durasi (menit)</Label>
            <Input
              id={`lesson-duration-${fieldId}`}
              name="duration"
              type="number"
              min={1}
              max={1000}
              value={values.duration}
              onChange={(event) =>
                setValues({ ...values, duration: event.target.value })
              }
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`lesson-video-${fieldId}`}>
            Alamat video (opsional)
          </Label>
          <Input
            id={`lesson-video-${fieldId}`}
            name="videoUrl"
            value={videoUrl}
            onChange={(event) => setVideoUrl(event.target.value)}
            aria-describedby={`lesson-video-help-${fieldId}`}
          />
          <p
            id={`lesson-video-help-${fieldId}`}
            className="text-xs leading-5 text-muted-foreground"
          >
            Gunakan tautan YouTube, video Cloudinary, atau video lokal pada
            folder aset.
          </p>
        </div>
        <MediaUpload
          kind="video"
          value={videoUrl}
          onChange={setVideoUrl}
          disabled={pending}
        />
        <div className="space-y-4 rounded-lg border p-4">
          <div>
            <h3 className="text-sm font-semibold">Modul PDF (opsional)</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Lampirkan bahan bacaan untuk ditampilkan di ruang belajar. Isi
              setidaknya video atau PDF pada setiap modul.
            </p>
          </div>
          {documentPublicId && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-muted p-3">
              <p className="flex min-w-0 items-center gap-2 text-sm">
                <FileText
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="break-all">
                  {documentName || "Modul PDF terlampir"}
                </span>
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => {
                  setDocumentPublicId("");
                  setDocumentName("");
                }}
              >
                Lepas PDF
              </Button>
            </div>
          )}
          <MediaUpload
            kind="document"
            value={documentPublicId}
            onChange={setDocumentPublicId}
            onUploaded={(asset) =>
              setDocumentName(
                asset.originalFilename || "Modul pembelajaran.pdf",
              )
            }
            disabled={pending}
          />
        </div>
        <FormFeedback state={state} />
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        {lesson ? (
          <div className="flex flex-wrap items-center gap-2">
            <DeleteButton
              action={deleteLesson}
              fields={{ id: lesson.id, courseId }}
              title="Hapus modul ini?"
              description="Modul akan dihapus dari kelas. Modul yang telah dikerjakan peserta tidak dapat dihapus."
              disabled={lesson.used}
            />
            {lesson.used && (
              <p className="text-xs text-muted-foreground">
                Kelas sudah diikuti peserta.
              </p>
            )}
          </div>
        ) : (
          <span />
        )}
        <Button type="submit" form={formId} disabled={pending}>
          {pending
            ? "Menyimpan..."
            : lesson
              ? "Simpan modul"
              : "Tambahkan modul"}
        </Button>
      </div>
    </div>
  );
}

export function LessonManager({
  courseId,
  lessons,
  structureLocked,
}: {
  courseId: string;
  lessons: LessonValue[];
  structureLocked: boolean;
}) {
  const [active, setActive] = useState(lessons[0]?.id ?? "new");
  const nextPosition =
    Math.max(0, ...lessons.map((lesson) => lesson.position)) + 1;
  const activeTab =
    active === "new" || lessons.some((lesson) => lesson.id === active)
      ? active
      : (lessons[0]?.id ?? "new");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Modul pembelajaran</CardTitle>
        <p className="text-sm leading-6 text-muted-foreground">
          Susun urutan materi, video, dan berkas PDF untuk setiap modul.
        </p>
      </CardHeader>
      <CardContent>
        {structureLocked && (
          <p className="mb-5 rounded-lg bg-muted p-4 text-sm leading-6 text-muted-foreground">
            Kelas sudah memiliki peserta. Judul, ringkasan, video, dan PDF tetap
            dapat diperbarui; susunan modul tidak dapat ditambah atau dihapus.
          </p>
        )}
        <Tabs value={activeTab} onValueChange={setActive} className="gap-6">
          <div className="overflow-x-auto pb-1">
            <TabsList className="w-max">
              {lessons.map((lesson) => (
                <TabsTrigger key={lesson.id} value={lesson.id}>
                  {lesson.position}. {lesson.title}
                </TabsTrigger>
              ))}
              <TabsTrigger value="new" disabled={structureLocked}>
                + Modul baru
              </TabsTrigger>
            </TabsList>
          </div>
          {lessons.map((lesson) => (
            <TabsContent key={lesson.id} value={lesson.id}>
              <LessonForm
                courseId={courseId}
                lesson={lesson}
                nextPosition={nextPosition}
                onCreated={setActive}
              />
            </TabsContent>
          ))}
          {!structureLocked && (
            <TabsContent value="new">
              <LessonForm
                courseId={courseId}
                nextPosition={nextPosition}
                onCreated={setActive}
              />
            </TabsContent>
          )}
        </Tabs>
      </CardContent>
    </Card>
  );
}
