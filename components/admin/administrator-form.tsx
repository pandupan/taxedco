"use client";

import { useActionState, useState, useTransition } from "react";
import { setAdministrator } from "@/lib/actions/users";
import type { ActionState } from "@/lib/action-state";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function AdministratorForm() {
  const [state, action, pending] = useActionState(setAdministrator, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="action" value="promote" />
      <div className="space-y-2">
        <Label htmlFor="administrator-email">Email akun terdaftar</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id="administrator-email"
            name="email"
            type="email"
            required
            maxLength={254}
            placeholder="nama@perusahaan.com"
          />
          <Button type="submit" disabled={pending}>
            {pending ? "Memproses..." : "Jadikan administrator"}
          </Button>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          Pengguna harus sudah memiliki akun Taxedco. Administrator dapat
          mengelola konten, transaksi, harga, dan profil peserta.
        </p>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}

export function DemoteAdministrator({
  email,
  name,
}: {
  email: string;
  name: string;
}) {
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm" disabled={pending}>
            Cabut akses admin
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cabut akses administrator?</AlertDialogTitle>
            <AlertDialogDescription>
              {name} akan menjadi peserta. Akun, kelas, dan riwayat transaksinya
              tetap tersimpan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                startTransition(async () => {
                  const form = new FormData();
                  form.set("email", email);
                  form.set("action", "demote");
                  try {
                    setState(await setAdministrator(null, form));
                  } catch {
                    setState({
                      error: "Perubahan belum tersimpan. Coba kembali.",
                    });
                  }
                })
              }
            >
              Cabut akses admin
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <FormFeedback state={state} />
    </div>
  );
}
