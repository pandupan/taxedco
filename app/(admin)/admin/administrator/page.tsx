import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import {
  isSuperAdmin,
  PRIMARY_SUPER_ADMIN_EMAIL,
  roleLabel,
} from "@/lib/roles";
import { AdminPageHeading } from "@/components/admin/page-heading";
import {
  AdministratorForm,
  DemoteAdministrator,
} from "@/components/admin/administrator-form";
import { UserEditor } from "@/components/admin/user-editor";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Kelola administrator" };

export default async function AdministratorsPage() {
  const user = await requireAdmin();
  if (!isSuperAdmin(user)) redirect("/admin");
  const administrators = await db.user.findMany({
    where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
    orderBy: [{ role: "desc" }, { name: "asc" }],
  });
  return (
    <>
      <AdminPageHeading
        title="Kelola administrator"
        description="Tentukan siapa yang dapat mengelola Taxedco. Hanya super admin yang dapat mengubah peran administrator."
      />
      <Card>
        <CardHeader>
          <CardTitle>Tambahkan administrator</CardTitle>
        </CardHeader>
        <CardContent>
          <AdministratorForm />
        </CardContent>
      </Card>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableCaption className="sr-only">
            Daftar administrator Taxedco
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Administrator</TableHead>
              <TableHead>Peran</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Tindakan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {administrators.map((administrator) => {
              const pinned =
                administrator.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL;
              return (
                <TableRow key={administrator.id}>
                  <TableCell className="min-w-56 whitespace-normal py-5">
                    <p className="font-semibold">{administrator.name}</p>
                    <p className="mt-1 break-all text-xs text-muted-foreground">
                      {administrator.email}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={pinned ? "default" : "secondary"}>
                      {roleLabel(administrator.role)}
                    </Badge>
                    {pinned && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Akun utama
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={administrator.isActive ? "outline" : "secondary"}
                    >
                      {administrator.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <UserEditor user={administrator} pinned={pinned} />
                      {administrator.role === "ADMIN" && !pinned && (
                        <DemoteAdministrator
                          email={administrator.email}
                          name={administrator.name}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
