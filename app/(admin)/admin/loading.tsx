export default function AdminLoading() {
  return (
    <div role="status" className="min-h-64 space-y-5 py-8">
      <p className="text-sm text-muted-foreground">Memuat ruang admin...</p>
      <div className="h-8 w-2/3 animate-pulse rounded-md bg-muted" />
      <div className="h-48 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}
