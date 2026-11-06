import { Skeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <main
      id="main-content"
      className="container-page py-12"
      aria-label="Memuat konten"
      aria-busy="true"
    >
      <p role="status" className="mb-6 text-sm text-muted-foreground">
        Menyiapkan konten untuk Anda...
      </p>
      <Skeleton className="h-10 w-3/4 max-w-xl" />
      <Skeleton className="mb-10 mt-4 h-5 w-2/3 max-w-md" />
      <div className="grid gap-6 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="aspect-[1.3] rounded-lg" />
        ))}
      </div>
    </main>
  );
}
