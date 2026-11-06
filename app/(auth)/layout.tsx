import Image from "next/image";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main
      id="main-content"
      className="container-page grid min-h-[75vh] items-center gap-12 py-12 lg:grid-cols-[1fr_1fr] lg:gap-24"
    >
      <aside className="hidden flex-col gap-7 lg:flex">
        <p className="text-sm font-semibold text-primary">
          Tax Education & Consulting
        </p>
        <p className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
          Satu langkah kecil.
          <br />
          Pemahaman yang lebih baik.
        </p>
        <p className="max-w-md leading-7 text-muted-foreground">
          Ruang untuk belajar, menguji pemahaman, dan melanjutkan perjalanan
          profesional Anda.
        </p>
        <Image
          src="/assets/images/hero-business.webp"
          width={720}
          height={480}
          alt="Foto ilustrasi diskusi tim dalam ruang kerja"
          className="aspect-[3/2] w-full rounded-2xl object-cover"
          priority
        />
        <p className="text-xs text-muted-foreground">
          MVP dengan konten pembelajaran contoh.
        </p>
      </aside>
      <div className="mx-auto w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground sm:p-9">
        {children}
      </div>
    </main>
  );
}
