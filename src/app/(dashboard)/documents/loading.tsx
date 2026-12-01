export default function DocumentsLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <div className="h-7 w-48 animate-pulse rounded bg-muted" />
        <div className="h-4 w-80 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-44 animate-pulse rounded-xl border bg-muted/30" />
      <div className="space-y-3">
        <div className="h-20 animate-pulse rounded-xl border bg-muted/30" />
        <div className="h-20 animate-pulse rounded-xl border bg-muted/30" />
      </div>
    </main>
  );
}
