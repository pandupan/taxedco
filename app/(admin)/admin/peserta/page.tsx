import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Peserta pembelajaran" };

export default async function AdminParticipantsPage() {
  await requireAdmin();
  const [participants, total] = await Promise.all([
    db.user.findMany({
      where: { role: "USER" },
      take: 100,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        company: true,
        createdAt: true,
        _count: { select: { enrollments: true } },
      },
    }),
    db.user.count({ where: { role: "USER" } }),
  ]);

  return (
    <>
      <AdminPageHeading
        title="Peserta pembelajaran"
        description="Lihat akun peserta dan jumlah kelas yang mereka ikuti. Data ini hanya tersedia untuk admin."
      />
      {participants.length ? (
        <>
          <div className="overflow-hidden rounded-xl border">
            <Table>
              <TableCaption className="sr-only">
                Akun peserta yang terdaftar
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Perusahaan</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead>Bergabung</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((participant) => (
                  <TableRow key={participant.id}>
                    <TableCell className="min-w-52 whitespace-normal py-5">
                      <p className="font-semibold">{participant.name}</p>
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        {participant.email}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-52 whitespace-normal text-sm text-muted-foreground">
                      {participant.company || "Belum diisi"}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {participant._count.enrollments}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {participant.createdAt.toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground">
            Menampilkan {participants.length} dari {total} akun peserta terbaru.
          </p>
        </>
      ) : (
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          Belum ada akun peserta. Akun baru akan muncul setelah pendaftaran.
        </p>
      )}
    </>
  );
}
