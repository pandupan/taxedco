export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Memuat dashboard" className="space-y-6">
      <div className="h-9 w-2/3 rounded-md bg-muted motion-safe:animate-pulse" />
      <div className="h-5 w-full max-w-md rounded-md bg-muted motion-safe:animate-pulse" />
      <div className="h-28 rounded-xl bg-muted motion-safe:animate-pulse" />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="h-72 rounded-xl bg-muted motion-safe:animate-pulse" />
        <div className="h-72 rounded-xl bg-muted motion-safe:animate-pulse" />
      </div>
      <span className="sr-only">Memuat dashboard...</span>
    </div>
  );
}
