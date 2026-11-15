import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getPremiumExpiry } from "@/lib/access";
import { isAdmin } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { CheckoutButton } from "@/components/payments/checkout-button";

export const metadata: Metadata = { title: "Premium" };

export default async function PremiumPage() {
  const [plans, user] = await Promise.all([
    db.premiumPlan.findMany({
      where: { active: true },
      orderBy: { months: "asc" },
    }),
    getCurrentUser(),
  ]);
  const expiry = user ? await getPremiumExpiry(user.id) : null;
  const currency = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });
  return (
    <main id="main-content" className="container-page py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="mb-3 text-sm font-medium text-primary">Taxedco Premium</p>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Satu paket, seluruh ruang belajar.
        </h1>
        <p className="mt-5 leading-8 text-muted-foreground">
          Pelajari seluruh kelas yang diterbitkan selama masa aktif Premium.
          Pilih durasi yang sesuai dengan rencana belajar Anda.
        </p>
      </div>
      {expiry && (
        <p className="mt-6 rounded-lg border bg-primary/5 p-4 text-sm">
          Premium Anda aktif hingga{" "}
          <strong>
            {new Intl.DateTimeFormat("id-ID", {
              dateStyle: "long",
              timeZone: "Asia/Jakarta",
            }).format(expiry)}
          </strong>
          . Pembelian berikutnya memperpanjang masa aktif dari tanggal berakhir
          paket Anda.
        </p>
      )}
      {user && isAdmin(user) ? (
        <div className="mt-8 rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Akses administrator aktif</h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Administrator dapat membuka seluruh materi tanpa membeli paket.
          </p>
          <Button asChild className="mt-5">
            <Link href="/kelas">Buka katalog kelas</Link>
          </Button>
        </div>
      ) : plans.length ? (
        <section className="mt-10" aria-label="Pilihan paket Premium">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className="flex flex-col rounded-xl border bg-card p-6"
              >
                <h2 className="text-lg font-semibold">{plan.name}</h2>
                <p className="mt-5 text-3xl font-semibold tabular-nums tracking-tight">
                  {currency.format(plan.price)}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Akses selama {plan.months} bulan
                </p>
                <ul className="my-7 flex-1 space-y-3 text-sm leading-6">
                  {[
                    "Seluruh kelas yang diterbitkan",
                    "Video dan modul tersedia",
                    "Pre-test dan post-test",
                    "Progres dan sertifikat tersimpan",
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check
                        className="mt-1 size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
                <CheckoutButton purchase={{ kind: "PREMIUM", planId: plan.id }}>
                  Pilih {plan.months} bulan
                </CheckoutButton>
              </article>
            ))}
          </div>
          <p className="mt-5 text-xs leading-6 text-muted-foreground">
            Pembayaran menggunakan Midtrans Sandbox. Transaksi bersifat uji coba
            dan tidak memotong dana nyata.
          </p>
        </section>
      ) : (
        <p className="mt-10 rounded-lg border border-dashed p-8 text-muted-foreground">
          Paket Premium sedang disiapkan. Anda tetap dapat memilih kelas dari
          katalog.
        </p>
      )}
      <section className="mt-12 grid gap-5 border-t pt-8 md:grid-cols-2">
        <div>
          <h2 className="font-semibold">Ingin fokus pada satu kelas?</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Anda juga dapat membeli kelas secara terpisah. Kelas yang dibeli
            tetap dapat diakses ketika Premium berakhir.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/kelas">Pilih kelas</Link>
          </Button>
        </div>
        <div>
          <h2 className="font-semibold">Progres tetap bersama Anda</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Ketika masa aktif habis, materi berbayar kembali terkunci. Progres
            dan sertifikat tetap tersimpan pada akun dan dapat dilanjutkan
            setelah akses aktif kembali.
          </p>
        </div>
      </section>
    </main>
  );
}
