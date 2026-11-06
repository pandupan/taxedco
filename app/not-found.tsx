import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="container-page flex min-h-[50vh] flex-col items-start justify-center gap-5"
    >
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold">Halaman tidak ditemukan.</h1>
      <p className="text-muted-foreground">
        Kembali ke katalog untuk menemukan materi belajar Anda.
      </p>
      <Button asChild>
        <Link href="/kelas">Lihat katalog kelas</Link>
      </Button>
    </main>
  );
}
