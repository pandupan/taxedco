"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/lib/action-state";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function DeleteButton({
  action,
  fields,
  title,
  description,
  disabled = false,
}: {
  action: (formData: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  title: string;
  description: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      setError("");
      const form = new FormData();
      for (const [key, value] of Object.entries(fields)) form.set(key, value);
      try {
        const result = await action(form);
        if (result.error) {
          setError(result.error);
          return;
        }
        setOpen(false);
        // shortcut: reload admin data after deletion; use scoped refresh when route cache invalidation is reliable.
        window.location.reload();
      } catch {
        setError(
          "Penghapusan belum berhasil. Muat ulang halaman, lalu coba kembali.",
        );
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" disabled={disabled}>
          Hapus
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={pending}>
            Batal
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={remove}
          >
            {pending ? "Menghapus..." : "Ya, hapus"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
