"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="rounded-xl border p-8">
      <h1 className="text-xl font-semibold">Data admin belum dapat dimuat</h1>
      <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
        Periksa koneksi lalu coba kembali. Data yang belum disimpan perlu diisi
        ulang.
      </p>
      <Button onClick={reset} className="mt-6">
        Coba kembali
      </Button>
    </div>
  );
}
