export default function LearningLoading() {
  return (
    <main
      className="container-page py-10"
      role="status"
      aria-label="Memuat kelas"
    >
      <div className="mb-7 h-9 w-2/3 rounded-md bg-muted motion-safe:animate-pulse" />
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="aspect-video rounded-xl bg-muted motion-safe:animate-pulse" />
        <div className="h-96 rounded-xl bg-muted motion-safe:animate-pulse" />
      </div>
      <span className="sr-only">Memuat materi kelas...</span>
    </main>
  );
}
