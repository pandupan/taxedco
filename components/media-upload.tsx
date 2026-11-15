"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type SignedUpload = {
  uploadUrl: string;
  params: Record<string, string | number | boolean>;
  apiKey: string;
  signature: string;
  ticket: string;
  error?: string;
};

export function MediaUpload({
  kind,
  value,
  onChange,
  onUploaded,
  disabled = false,
}: {
  kind: "avatar" | "image" | "video" | "document";
  value: string;
  onChange: (url: string) => void;
  onUploaded?: (media: {
    publicId?: string;
    originalFilename?: string;
  }) => void;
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
    const maxSize =
      (kind === "video" ? 25 : kind === "document" ? 10 : 5) * 1024 * 1024;
    if (file.size > maxSize) {
      setError(
        kind === "video"
          ? "Video maksimal 25 MB."
          : kind === "document"
            ? "PDF maksimal 10 MB."
            : "Gambar maksimal 5 MB.",
      );
      return;
    }
    const acceptedTypes =
      kind === "document"
        ? ["application/pdf"]
        : kind === "video"
          ? ["video/mp4", "video/webm"]
          : ["image/jpeg", "image/png", "image/webp"];
    if (!file.size || !acceptedTypes.includes(file.type)) {
      setError(
        kind === "document"
          ? "Pilih file PDF yang tidak kosong."
          : kind === "video"
            ? "Pilih video MP4 atau WebM yang tidak kosong."
            : "Pilih gambar JPG, PNG, atau WebP yang tidak kosong.",
      );
      return;
    }
    setPending(true);
    try {
      const signResponse = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sign",
          kind,
          size: file.size,
          contentType: file.type,
        }),
      });
      const signed: SignedUpload = await signResponse.json();
      if (!signResponse.ok)
        throw new Error(signed.error || "Unggahan belum dapat disiapkan.");

      const form = new FormData();
      form.set("file", file);
      for (const [name, value] of Object.entries(signed.params)) {
        form.set(name, String(value));
      }
      form.set("api_key", signed.apiKey);
      form.set("signature", signed.signature);
      const providerResponse = await fetch(signed.uploadUrl, {
        method: "POST",
        body: form,
        credentials: "omit",
      });
      const provider = await providerResponse.json();
      if (!providerResponse.ok || provider.error)
        throw new Error("Unggahan ke penyimpanan gagal. Silakan coba lagi.");

      const response = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete", ticket: signed.ticket }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string")
        throw new Error(data.error || "Unggahan belum berhasil.");
      onChange(data.url);
      onUploaded?.({
        publicId: data.publicId,
        originalFilename: data.originalFilename,
      });
    } catch (error) {
      setError(
        error instanceof TypeError || error instanceof SyntaxError
          ? "Koneksi bermasalah. Silakan coba unggah kembali."
          : error instanceof Error
            ? error.message
            : "Unggahan belum berhasil.",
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
          : kind === "document"
            ? "Unggah modul PDF"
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
            kind === "document"
              ? "application/pdf,.pdf"
              : kind === "video"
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
            ? kind === "document"
              ? "PDF, maksimal 10 MB. Akses mengikuti izin kelas."
              : kind === "video"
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
