import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import {
  isSuperAdmin,
  PRIMARY_SUPER_ADMIN_EMAIL,
  roleLabel,
} from "@/lib/roles";
import { AdminPageHeading } from "@/components/admin/page-heading";
import {
  TableFilters,
  TablePagination,
} from "@/components/admin/table-controls";
import { UserEditor } from "@/components/admin/user-editor";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Kelola pengguna" };
type Search = { q?: string; role?: string; status?: string; page?: string };

export default async function AdminParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const user = await requireAdmin();
  const search = await searchParams;
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 100) : "";
  const role = ["USER", "ADMIN", "SUPER_ADMIN"].includes(search.role ?? "")
    ? search.role!
    : "all";
  const status = ["active", "inactive"].includes(search.status ?? "")
    ? search.status!
    : "all";
  const where = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { company: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(role !== "all" ? { role } : {}),
    ...(status !== "all" ? { isActive: status === "active" } : {}),
  };
  const total = await db.user.count({ where });
  const requested = Number(search.page);
  const page = Math.min(
    Math.max(1, Math.ceil(total / 20)),
    Number.isSafeInteger(requested) && requested > 0 ? requested : 1,
  );
  const now = new Date();
  const participants = await db.user.findMany({
    where,
    take: 20,
    skip: (page - 1) * 20,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { enrollments: true } },
      accessGrants: {
        where: {
          courseId: null,
          revokedAt: null,
          startsAt: { lte: now },
          expiresAt: { gt: now },
        },
        orderBy: { expiresAt: "desc" },
        take: 1,
      },
    },
  });
  return (
    <>
      <AdminPageHeading
        title="Kelola pengguna"
        description="Cari akun, perbarui profil, dan kelola status akses. Riwayat belajar serta transaksi pengguna tetap tersimpan."
      />
      <TableFilters
        action="/admin/peserta"
        query={q}
        placeholder="Nama, email, atau perusahaan"
        filters={[
          {
            name: "role",
            label: "Peran",
            value: role,
            options: [
              { value: "all", label: "Semua peran" },
              { value: "USER", label: "Peserta" },
              { value: "ADMIN", label: "Administrator" },
              { value: "SUPER_ADMIN", label: "Super admin" },
            ],
          },
          {
            name: "status",
            label: "Status akun",
            value: status,
            options: [
              { value: "all", label: "Semua status" },
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Nonaktif" },
            ],
          },
        ]}
      />
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableCaption className="sr-only">Akun pengguna Taxedco</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Pengguna</TableHead>
              <TableHead className="hidden md:table-cell">
                Peran & akses
              </TableHead>
              <TableHead className="hidden lg:table-cell">Perusahaan</TableHead>
              <TableHead className="hidden lg:table-cell">Kelas</TableHead>
              <TableHead className="hidden md:table-cell">Status</TableHead>
              <TableHead className="text-right">Tindakan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {participants.length ? (
              participants.map((participant) => {
                const pinned =
                  participant.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL;
                const canEdit =
                  isSuperAdmin(user) ||
                  (participant.role === "USER" && !pinned);
                const premiumUntil = participant.accessGrants[0]?.expiresAt;
                return (
                  <TableRow key={participant.id}>
                    <TableCell className="whitespace-normal py-5 md:min-w-60">
                      <div className="flex items-center gap-3">
                        <Avatar className="hidden size-9 shrink-0 sm:flex">
                          <AvatarImage
                            src={participant.image ?? undefined}
                            alt=""
                          />
                          <AvatarFallback className="bg-primary/10 text-xs text-primary">
                            {participant.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="break-words font-semibold">
                            {participant.name}
                          </p>
                          <p className="mt-1 break-all text-xs text-muted-foreground">
                            {participant.email}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5 md:hidden">
                            <Badge variant="secondary">
                              {roleLabel(participant.role)}
                            </Badge>
                            <Badge variant="outline">
                              {participant.isActive ? "Aktif" : "Nonaktif"}
                            </Badge>
                          </div>
                          {premiumUntil && (
                            <p className="mt-2 text-xs text-primary md:hidden">
                              Premium sampai{" "}
                              {premiumUntil.toLocaleDateString("id-ID")}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden min-w-40 whitespace-normal md:table-cell">
                      <Badge variant="secondary">
                        {roleLabel(participant.role)}
                      </Badge>
                      {premiumUntil && (
                        <p className="mt-2 text-xs text-primary">
                          Premium sampai{" "}
                          {premiumUntil.toLocaleDateString("id-ID")}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="hidden max-w-52 whitespace-normal text-sm text-muted-foreground lg:table-cell">
                      {participant.company || "Belum diisi"}
                    </TableCell>
                    <TableCell className="hidden tabular-nums lg:table-cell">
                      {participant._count.enrollments}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge
                        variant={participant.isActive ? "outline" : "secondary"}
                      >
                        {participant.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit ? (
                        <UserEditor user={participant} pinned={pinned} />
                      ) : (
                        <span className="block max-w-24 whitespace-normal text-xs text-muted-foreground">
                          Khusus super admin
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-12 text-center text-muted-foreground"
                >
                  Tidak ada pengguna yang cocok. Ubah kata kunci atau filter.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <TablePagination
        page={page}
        total={total}
        path="/admin/peserta"
        query={{ q, role, status }}
      />
    </>
  );
}
