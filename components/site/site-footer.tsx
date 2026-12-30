import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="bg-[var(--footer-background)] text-[var(--footer-foreground)]">
      <div className="container-page grid gap-8 py-12 md:grid-cols-[1fr_auto] md:gap-16">
        <div>
          <Link href="/" aria-label="Taxedco, beranda" className="inline-block">
            <BrandLogo
              variant="full"
              surface="dark"
              className="h-9 w-auto"
              alt=""
            />
          </Link>
          <p className="mt-2 text-xs font-medium">Tax Education & Consulting</p>
          <p className="mt-5 max-w-md text-sm leading-7 opacity-80">
            Ruang belajar untuk memahami perpajakan dan membangun langkah
            profesional Anda.
          </p>
        </div>
        <nav
          aria-label="Navigasi footer"
          className="flex flex-wrap gap-x-12 gap-y-6 text-sm"
        >
          <div className="flex flex-col gap-3">
            <p className="mb-1 font-semibold">Ruang belajar</p>
            <Link href="/kelas" className="opacity-80 hover:underline">
              Katalog kelas
            </Link>
            <Link href="/insight" className="opacity-80 hover:underline">
              Insight
            </Link>
            <Link href="/dashboard" className="opacity-80 hover:underline">
              Dashboard saya
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <p className="mb-1 font-semibold">Taxedco</p>
            <Link href="/tentang" className="opacity-80 hover:underline">
              Tentang kami
            </Link>
            <Link href="/premium" className="opacity-80 hover:underline">
              Paket Premium
            </Link>
            <Link
              href="/dashboard/profil"
              className="opacity-80 hover:underline"
            >
              Pengaturan akun
            </Link>
          </div>
        </nav>
      </div>
      <div className="container-page flex flex-wrap items-center justify-between gap-4 border-t border-white/15 py-5 text-xs opacity-75">
        <p>© {new Date().getFullYear()} Taxedco. Tax Education & Consulting.</p>
        <div className="flex gap-5">
          <Link href="/privasi" className="hover:underline">
            Privasi
          </Link>
          <Link href="/ketentuan" className="hover:underline">
            Ketentuan penggunaan
          </Link>
        </div>
      </div>
    </footer>
  );
}
