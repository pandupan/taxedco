"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function LearningError({ reset }: { reset: () => void }) {
  return (
    <div className="container-page py-12">
      <h1 className="text-2xl font-semibold">
        Ruang belajar belum dapat dimuat
      </h1>
      <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground">
        Terjadi kendala saat mengambil data. Coba muat kembali dalam beberapa
        saat. Progres yang sudah tersimpan tetap berada di akun Anda.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={reset}>Coba lagi</Button>
        <Button variant="outline" asChild>
          <Link href="/kelas">Kembali ke katalog</Link>
        </Button>
      </div>
    </div>
  );
}
