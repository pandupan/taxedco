"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/kelas", label: "Kelas & materi" },
  { href: "/admin/artikel", label: "Artikel" },
  { href: "/admin/peserta", label: "Peserta" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi admin"
      className="flex gap-1 overflow-x-auto pb-1 lg:flex-col"
    >
      {items.map(({ href, label }) => {
        const active =
          href === "/admin" ? pathname === href : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:bg-muted",
              active
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-muted-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
