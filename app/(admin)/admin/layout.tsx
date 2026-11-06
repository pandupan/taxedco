import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10 lg:py-12">
      <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
        <div className="px-4">
          <p className="text-lg font-semibold tracking-tight">Ruang admin</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Kelola pengalaman belajar Taxedco.
          </p>
        </div>
        <AdminNav />
        <div className="hidden border-t px-4 pt-5 lg:block">
          <Link
            href="/kelas"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Lihat katalog publik
          </Link>
        </div>
      </aside>
      <main id="main-content" className="min-w-0 space-y-8">
        {children}
      </main>
    </div>
  );
}
