"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function MediaUpload({
  kind,
  value,
  onChange,
  disabled = false,
}: {
  kind: "avatar" | "image" | "video";
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/media", { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { enabled: boolean }) => setEnabled(data.enabled))
      .catch(() => {
        if (!abort.signal.aborted) setEnabled(false);
      });
    return () => abort.abort();
  }, []);

  async function upload(file: File | undefined) {
    if (!file) return;
    setError("");
    const maxSize = (kind === "video" ? 25 : 5) * 1024 * 1024;
    if (file.size > maxSize) {
      setError(
        kind === "video" ? "Video maksimal 25 MB." : "Gambar maksimal 5 MB.",
      );
      return;
    }
    setPending(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("kind", kind);
      const response = await fetch("/api/media", {
        method: "POST",
        body: form,
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string")
        throw new Error(data.error || "Unggahan belum berhasil.");
      onChange(data.url);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unggahan belum berhasil.",
      );
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {kind === "avatar"
          ? "Unggah foto profil"
          : kind === "video"
            ? "Unggah video"
            : "Unggah gambar"}
      </FieldLabel>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          ref={inputRef}
          id={id}
          type="file"
          className="max-w-sm"
          accept={
            kind === "video"
              ? "video/mp4,video/webm"
              : "image/jpeg,image/png,image/webp"
          }
          disabled={disabled || !enabled || pending}
          onChange={(event) => upload(event.target.files?.[0])}
        />
        {pending && (
          <span
            role="status"
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Mengunggah...
          </span>
        )}
        {value && kind === "avatar" && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled || pending}
            onClick={() => onChange("")}
          >
            Hapus foto
          </Button>
        )}
      </div>
      <FieldDescription>
        {enabled === null
          ? "Memeriksa ketersediaan unggahan..."
          : enabled
            ? kind === "video"
              ? "MP4/WebM, maksimal 25 MB."
              : "JPG, PNG, atau WebP. Maksimal 5 MB."
            : "Unggahan belum tersedia. Penyimpanan perlu disiapkan oleh administrator."}
      </FieldDescription>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </Field>
  );
}
