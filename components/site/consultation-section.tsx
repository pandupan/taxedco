import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ConsultationSection() {
  return (
    <section id="konsultasi" className="border-t bg-muted/40">
      <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between md:py-12">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">
            Tax Education & Consulting
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">
            Punya kebutuhan pajak yang lebih spesifik?
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Kenali layanan dan saluran konsultasi Taxedco melalui website
            perusahaan.
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0">
          <a
            href="https://taxedco.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Kunjungi Taxedco{" "}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </Button>
      </div>
    </section>
  );
}
