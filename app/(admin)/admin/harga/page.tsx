import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { AdminPageHeading } from "@/components/admin/page-heading";
import { PlanForm } from "@/components/admin/plan-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Harga & Premium" };

export default async function PricingPage() {
  await requireAdmin();
  const plans = await db.premiumPlan.findMany({ orderBy: { months: "asc" } });
  return (
    <>
      <AdminPageHeading
        title="Harga & Premium"
        description="Atur paket akses seluruh materi. Perubahan harga berlaku untuk pesanan baru; nilai pesanan yang sudah dibuat tetap tersimpan."
      />
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-muted/30 px-5 py-4">
        <div>
          <h2 className="font-semibold">Harga pembelian per kelas</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Atur di informasi masing-masing kelas. Harga 0 berarti gratis.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/kelas">Kelola harga kelas</Link>
        </Button>
      </div>
      {plans.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <Card key={plan.id}>
              <CardHeader>
                <p className="text-xs font-medium text-primary">
                  Akses seluruh kelas
                </p>
                <CardTitle>{plan.months} bulan</CardTitle>
              </CardHeader>
              <CardContent>
                <PlanForm plan={plan} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-8 text-sm text-muted-foreground">
          Paket Premium belum tersedia. Jalankan inisialisasi paket sebelum
          membuka penjualan.
        </p>
      )}
      <p className="text-sm leading-6 text-muted-foreground">
        Premium diperpanjang dari akhir periode aktif. Ketika masa akses habis,
        materi berbayar kembali terkunci; progres belajar tetap tersimpan.
        Pembelian per kelas berlaku tanpa batas waktu.
      </p>
    </>
  );
}
