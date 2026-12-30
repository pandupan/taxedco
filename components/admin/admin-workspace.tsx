"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowLeft,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { AdminNav } from "@/components/admin/admin-nav";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type WorkspaceUser = {
  name: string;
  email: string;
  image: string | null;
  role: string;
};
const sections: Record<string, string> = {
  kelas: "Kelas & materi",
  artikel: "Artikel",
  peserta: "Pengguna",
  administrator: "Administrator",
  transaksi: "Transaksi",
  harga: "Harga & Premium",
};

export function AdminWorkspace({
  user,
  children,
}: {
  user: WorkspaceUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const superAdmin = user.role === "SUPER_ADMIN";
  const section = sections[pathname.split("/")[2]] ?? "Ringkasan";

  async function logout() {
    setSigningOut(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError("Belum berhasil keluar. Coba kembali.");
        return;
      }
      router.push("/masuk");
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Coba kembali.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-muted/25 transition-[width] motion-reduce:transition-none lg:flex",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <Link
          href="/admin"
          aria-label="Taxedco admin"
          className={cn(
            "flex h-[72px] shrink-0 items-center border-b px-6",
            collapsed && "justify-center px-2",
          )}
        >
          {collapsed ? (
            <BrandLogo
              variant="mark"
              surface="auto"
              className="size-8"
              alt=""
            />
          ) : (
            <>
              <BrandLogo
                variant="full"
                surface="auto"
                className="h-7 w-auto"
                alt=""
              />
              <span className="ml-2 rounded border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                admin
              </span>
            </>
          )}
        </Link>
        <div className="flex-1 overflow-y-auto px-3 py-6">
          <AdminNav superAdmin={superAdmin} collapsed={collapsed} />
        </div>
        <div className="border-t p-3">
          <Button
            asChild
            variant="ghost"
            className={cn(
              "w-full justify-start gap-3 text-muted-foreground",
              collapsed && "justify-center px-2",
            )}
          >
            <Link href="/" aria-label="Kembali ke website">
              <ArrowLeft className="size-4" aria-hidden="true" />
              {!collapsed && "Kembali ke website"}
            </Link>
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex"
              aria-label={collapsed ? "Perluas sidebar" : "Ringkas sidebar"}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-[18px]" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-[18px]" aria-hidden="true" />
              )}
            </Button>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Buka navigasi admin"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle className="flex items-center">
                    <BrandLogo
                      variant="full"
                      surface="auto"
                      className="h-7 w-auto"
                      alt=""
                    />
                    <span className="sr-only">taxedco.</span>
                  </SheetTitle>
                  <SheetDescription>Pengelolaan pembelajaran</SheetDescription>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto px-4">
                  <AdminNav
                    superAdmin={superAdmin}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
                <Button asChild variant="ghost" className="m-4 justify-start">
                  <Link href="/" onClick={() => setMobileOpen(false)}>
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Kembali ke website
                  </Link>
                </Button>
              </SheetContent>
            </Sheet>
            <p className="truncate text-sm">
              <span className="hidden text-muted-foreground sm:inline">
                Workspace <span className="mx-2 text-border">/</span>
              </span>
              <span className="font-medium">{section}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Ganti tema terang atau gelap"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              <Moon className="size-[18px] dark:hidden" aria-hidden="true" />
              <Sun
                className="hidden size-[18px] dark:block"
                aria-hidden="true"
              />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="gap-2 px-1.5"
                  aria-label="Buka menu akun admin"
                >
                  <Avatar className="size-8">
                    <AvatarImage src={user.image ?? undefined} alt="" />
                    <AvatarFallback className="bg-primary/10 text-xs text-primary">
                      {user.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-36 truncate text-sm sm:block">
                    {user.name}
                  </span>
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="px-2 py-2">
                  <p className="text-sm font-semibold">
                    {superAdmin ? "Super admin" : "Administrator"}
                  </p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profil">
                    <Settings aria-hidden="true" />
                    Profil saya
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">Dashboard belajar</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={signingOut}
                  onSelect={(event) => {
                    event.preventDefault();
                    void logout();
                  }}
                >
                  <LogOut aria-hidden="true" />
                  {signingOut ? "Sedang keluar..." : "Keluar"}
                </DropdownMenuItem>
                {error && (
                  <p
                    role="alert"
                    className="px-2 py-2 text-xs text-destructive"
                  >
                    {error}
                  </p>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main
          id="main-content"
          className="min-w-0 flex-1 space-y-7 p-4 sm:p-6 lg:p-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
