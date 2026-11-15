"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  LayoutDashboard,
  UserRound,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/dashboard/kelas", label: "Kelas saya", icon: BookOpen },
  { href: "/dashboard/sertifikat", label: "Sertifikat", icon: Award },
  { href: "/dashboard/transaksi", label: "Transaksi saya", icon: Receipt },
  { href: "/dashboard/profil", label: "Profil saya", icon: UserRound },
];

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Dashboard peserta"
      className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/dashboard" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted active:scale-[0.99]",
              active ? "bg-primary/10 text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
