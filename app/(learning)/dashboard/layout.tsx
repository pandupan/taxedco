import Link from "next/link";
import { requireUser } from "@/lib/session";
import { isAdmin } from "@/lib/roles";
import { DashboardNav } from "@/components/learning/dashboard-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="container-page grid gap-8 py-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10 md:py-12">
      <aside className="dashboard-nav min-w-0">
        <div className="mb-6 flex items-center gap-3 px-2">
          <Avatar className="size-11 border border-border">
            <AvatarImage src={user.image ?? undefined} alt={user.name} />
            <AvatarFallback className="bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Ruang belajar Anda
            </p>
          </div>
        </div>
        <DashboardNav />
        <Separator className="my-5 hidden md:block" />
        <div className="hidden space-y-3 px-3 text-sm md:block">
          <Link
            className="block text-muted-foreground hover:text-primary"
            href="/kelas"
          >
            Cari kelas lainnya
          </Link>
          {isAdmin(user) && (
            <Link
              className="block font-medium text-primary hover:underline"
              href="/admin"
            >
              Kelola konten
            </Link>
          )}
        </div>
      </aside>
      <main id="main-content" className="min-w-0">
        {children}
      </main>
    </div>
  );
}
