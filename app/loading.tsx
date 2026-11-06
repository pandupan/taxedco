import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main
      id="main-content"
      className="container-page section-space flex min-h-[50vh] flex-col gap-5"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-48 w-full" />
    </main>
  );
}
