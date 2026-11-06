"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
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

type HeaderUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
};

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/kelas", label: "Kelas belajar" },
  { href: "/insight", label: "Insight" },
  { href: "/tentang", label: "Tentang Taxedco" },
];

const searchSuggestions = [
  {
    title: "Kenali dasar perpajakan",
    description: "Kelas Perunggu · Pajak Dasar",
    type: "Kelas",
    href: "/kelas?kategori=Dasar%20Perpajakan",
  },
  {
    title: "Pajak penghasilan dalam praktik",
    description: "Kelas Perunggu · PPh",
    type: "Kelas",
    href: "/kelas?kategori=Pajak%20Penghasilan",
  },
  {
    title: "Memahami pajak pertambahan nilai",
    description: "Kelas Perunggu · PPN",
    type: "Kelas",
    href: "/kelas?kategori=PPN",
  },
  {
    title: "Catatan dan perspektif perpajakan",
    description: "Bacaan pilihan · Materi contoh",
    type: "Insight",
    href: "/insight",
  },
  {
    title: "Tentang Taxedco Learning",
    description: "Tax Education & Consulting",
    type: "Halaman",
    href: "/tentang",
  },
];

export function SiteHeader({ user }: { user: HeaderUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [category, setCategory] = useState("Semua");
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  async function logout() {
    setSigningOut(true);
    setLogoutError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setLogoutError("Belum berhasil keluar. Silakan coba lagi.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setLogoutError("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setSigningOut(false);
    }
  }

  function isActive(href: string) {
    return pathname === href || (href !== "/" && pathname.startsWith(href));
  }

  return (
    <>
      <header className="relative z-30 border-b bg-background">
        <div className="bg-[var(--footer-background)] text-[var(--footer-foreground)]">
          <div className="container-page flex items-center justify-between gap-4 py-2 text-[11px] sm:text-xs">
            <p>Tax Education & Consulting</p>
            <p className="hidden opacity-85 sm:block">
              Pemahaman yang tumbuh bersama Anda.
            </p>
            <a
              href="https://taxedco.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 underline-offset-4 hover:underline"
            >
              Website perusahaan{" "}
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="container-page flex h-20 items-center justify-between gap-5">
          <Link href="/" aria-label="Taxedco, beranda" className="shrink-0">
            <span className="block text-[30px] font-bold leading-none tracking-tight text-primary">
              taxedco<span className="text-foreground">.</span>
            </span>
            <span className="mt-1.5 block text-[9px] font-semibold tracking-[.1em] text-muted-foreground">
              EDUCATION & CONSULTING
            </span>
          </Link>
          <nav
            aria-label="Navigasi utama"
            className="hidden h-full items-center gap-6 text-sm lg:flex"
          >
            {navigation.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`relative flex h-full items-center font-medium transition-colors hover:text-primary ${isActive(link.href) ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-primary" : "text-muted-foreground"}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              aria-label="Buka pencarian"
              onClick={() => setSearchOpen(true)}
              className="hidden gap-2 text-muted-foreground md:flex"
            >
              <Search className="size-4" aria-hidden="true" />
              <span className="hidden xl:inline">Cari topik...</span>
              <kbd className="hidden rounded border px-1.5 py-0.5 text-[10px] xl:inline">
                Ctrl K
              </kbd>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Buka pencarian"
              className="md:hidden"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="size-5" aria-hidden="true" />
            </Button>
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
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="gap-2 px-1.5"
                    aria-label="Buka menu akun"
                  >
                    <Avatar className="size-8">
                      <AvatarImage src={user.image ?? undefined} alt="" />
                      <AvatarFallback className="bg-primary/10 text-xs text-primary">
                        {user.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown
                      className="hidden size-3.5 text-muted-foreground sm:block"
                      aria-hidden="true"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <div className="px-2 py-2">
                    <p className="truncate text-sm font-semibold">
                      {user.name}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard">
                      <LayoutDashboard aria-hidden="true" />
                      Dashboard belajar
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/profil">
                      <Settings aria-hidden="true" />
                      Pengaturan profil
                    </Link>
                  </DropdownMenuItem>
                  {user.role === "ADMIN" && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin">
                        <BookOpen aria-hidden="true" />
                        Kelola konten
                      </Link>
                    </DropdownMenuItem>
                  )}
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
                  {logoutError && (
                    <p
                      role="alert"
                      className="px-2 py-2 text-xs text-destructive"
                    >
                      {logoutError}
                    </p>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild className="hidden sm:inline-flex">
                <Link href="/masuk">
                  Masuk <span className="hidden xl:inline">akun</span>
                </Link>
              </Button>
            )}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Buka navigasi"
                  className="lg:hidden"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80">
                <SheetHeader>
                  <SheetTitle>taxedco.</SheetTitle>
                  <SheetDescription>
                    Ruang belajar perpajakan Anda.
                  </SheetDescription>
                </SheetHeader>
                <nav
                  aria-label="Navigasi seluler"
                  className="flex flex-col gap-2 px-4"
                >
                  {navigation.map((link) => (
                    <Button
                      key={link.href}
                      asChild
                      variant={isActive(link.href) ? "secondary" : "ghost"}
                      className="justify-start"
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMobileOpen(false)}
                      >
                        {link.label}
                      </Link>
                    </Button>
                  ))}
                  <Button asChild className="mt-4">
                    <Link
                      href={user ? "/dashboard" : "/masuk"}
                      onClick={() => setMobileOpen(false)}
                    >
                      {user ? "Dashboard belajar" : "Masuk akun"}
                    </Link>
                  </Button>
                  {!user && (
                    <Button asChild variant="outline">
                      <Link href="/daftar" onClick={() => setMobileOpen(false)}>
                        Buat akun belajar
                      </Link>
                    </Button>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="px-6 pb-4 pt-6 text-left">
            <DialogTitle>Temukan topik belajar Anda</DialogTitle>
            <DialogDescription>
              Pencarian contoh dari konten MVP. Indeks peraturan belum tersedia.
            </DialogDescription>
          </DialogHeader>
          <Command className="rounded-none">
            <label
              htmlFor="site-search"
              className="px-5 pb-2 text-sm font-medium"
            >
              Cari kelas, insight, atau halaman
            </label>
            <CommandInput
              id="site-search"
              placeholder="Ketik topik atau kata kunci..."
            />
            <div className="flex gap-2 overflow-x-auto border-b px-4 py-3">
              {["Semua", "Kelas", "Insight", "Halaman"].map((item) => (
                <Button
                  key={item}
                  variant={category === item ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className="shrink-0"
                >
                  {item}
                </Button>
              ))}
            </div>
            <CommandList className="max-h-80">
              <CommandEmpty>
                Belum ada contoh yang cocok. Coba kata “pajak” atau “kelas”.
              </CommandEmpty>
              <CommandGroup heading="Saran konten">
                {searchSuggestions
                  .filter(
                    (item) => category === "Semua" || item.type === category,
                  )
                  .map((item) => (
                    <CommandItem
                      key={item.title}
                      value={`${item.title} ${item.description}`}
                      onSelect={() => {
                        setSearchOpen(false);
                        router.push(item.href);
                      }}
                      className="gap-4 px-3 py-4"
                    >
                      {item.type === "Kelas" ? (
                        <BookOpen
                          className="size-5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileText
                          className="size-5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
          <div className="border-t bg-muted/50 px-5 py-3 text-xs text-muted-foreground">
            ↑ ↓ pilih <span className="mx-3">Enter buka</span> Esc tutup
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
