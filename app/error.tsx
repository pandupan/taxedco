"use client";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main
      id="main-content"
      className="container-page flex min-h-[50vh] flex-col items-start justify-center gap-5"
    >
      <p className="text-sm text-muted-foreground">Ada kendala sementara</p>
      <h1 className="text-3xl font-semibold">Halaman belum dapat dimuat.</h1>
      <p className="max-w-xl text-muted-foreground">
        Perubahan terakhir mungkin belum tersimpan. Periksa koneksi Anda, lalu
        coba muat kembali.
      </p>
      <Button onClick={reset}>Coba kembali</Button>
    </main>
  );
}
