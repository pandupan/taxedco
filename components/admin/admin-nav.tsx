"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  FileText,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  {
    href: "/admin",
    label: "Ringkasan",
    icon: LayoutDashboard,
    group: "Workspace",
  },
  {
    href: "/admin/kelas",
    label: "Kelas & materi",
    icon: BookOpen,
    group: "Konten",
  },
  { href: "/admin/artikel", label: "Artikel", icon: FileText, group: "Konten" },
  {
    href: "/admin/peserta",
    label: "Pengguna",
    icon: Users,
    group: "Pengelolaan",
  },
  {
    href: "/admin/transaksi",
    label: "Transaksi",
    icon: CreditCard,
    group: "Pengelolaan",
  },
  {
    href: "/admin/harga",
    label: "Harga & Premium",
    icon: Settings2,
    group: "Pengelolaan",
  },
  {
    href: "/admin/administrator",
    label: "Administrator",
    icon: ShieldCheck,
    group: "Pengelolaan",
    superOnly: true,
  },
];

export function AdminNav({
  superAdmin = false,
  collapsed = false,
  onNavigate,
}: {
  superAdmin?: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const visibleItems = items.filter((item) => !item.superOnly || superAdmin);

  return (
    <nav aria-label="Navigasi admin" className="space-y-5">
      {["Workspace", "Konten", "Pengelolaan"].map((group) => (
        <div key={group} className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">
              {group}
            </p>
          )}
          {visibleItems
            .filter((item) => item.group === group)
            .map(({ href, label, icon: Icon }) => {
              const active =
                href === "/admin"
                  ? pathname === href
                  : pathname.startsWith(href);

              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  aria-label={collapsed ? label : undefined}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-2",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{label}</span>}
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}
