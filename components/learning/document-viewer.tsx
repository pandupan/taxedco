"use client";

import { useEffect, useState } from "react";
import { FileText, ExternalLink, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function DocumentViewer({
  lessonId,
  name,
}: {
  lessonId: string;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [documentUrl, setDocumentUrl] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const url = `/api/lessons/${encodeURIComponent(lessonId)}/document`;
  useEffect(() => {
    if (!open) return;
    const abort = new AbortController();
    fetch(`${url}?resolve=1`, { signal: abort.signal, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || typeof data.url !== "string")
          throw new Error(data.error || "Modul belum dapat dibuka.");
        return data.url as string;
      })
      .then(setDocumentUrl)
      .catch((cause) => {
        if (!abort.signal.aborted)
          setError(
            cause instanceof Error && !(cause instanceof TypeError)
              ? cause.message
              : "Koneksi bermasalah. Silakan coba lagi.",
          );
      });
    return () => abort.abort();
  }, [open, attempt, url]);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setDocumentUrl("");
        setError("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <FileText className="size-4" aria-hidden="true" />
          Baca modul PDF
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[90dvh] max-w-[calc(100%-1rem)] flex-col gap-3 p-4 sm:max-w-5xl sm:p-6">
        <DialogHeader className="pr-7 text-left">
          <DialogTitle className="truncate">{name}</DialogTitle>
          <DialogDescription>
            Modul pendamping materi pembelajaran.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-md border p-6">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setError("");
                setAttempt((value) => value + 1);
              }}
            >
              Coba kembali
            </Button>
          </div>
        ) : documentUrl ? (
          <iframe
            src={documentUrl}
            title={`Modul PDF: ${name}`}
            className="min-h-0 w-full flex-1 rounded-md border bg-muted"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            role="status"
            className="flex min-h-0 flex-1 items-center justify-center gap-3 rounded-md border text-sm text-muted-foreground"
          >
            <LoaderCircle
              className="size-5 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Menyiapkan modul PDF...
          </div>
        )}
        <p className="text-xs leading-5 text-muted-foreground">
          Jika penampil PDF tidak didukung perangkat Anda, buka modul pada tab
          baru.
        </p>
        <Button asChild variant="outline" className="self-start">
          <a href={url} target="_blank" rel="noopener noreferrer">
            Buka PDF di tab baru{" "}
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
