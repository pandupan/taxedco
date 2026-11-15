import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ConsultationSection() {
  return (
    <section className="border-t bg-muted/40">
      <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between md:py-12">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">
            Tax Education & Consulting
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">
            Lebih banyak ruang untuk belajar.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Akses seluruh kelas dengan Premium, atau pilih satu kelas yang
            sesuai dengan kebutuhan Anda.
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <Link href="/premium">Lihat paket Premium</Link>
        </Button>
      </div>
    </section>
  );
}
