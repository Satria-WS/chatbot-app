export default function ChatSessionLoading() {
  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col md:flex-row">
      <div className="h-44 border-b bg-muted/20 md:h-auto md:w-72 md:border-r md:border-b-0 animate-pulse" />
      <div className="flex flex-1 flex-col justify-between p-6">
        <div className="h-10 w-64 animate-pulse rounded bg-muted" />
        <div className="space-y-4">
          <div className="ml-auto h-14 w-2/3 animate-pulse rounded-2xl bg-muted" />
          <div className="h-24 w-3/4 animate-pulse rounded-2xl bg-muted" />
        </div>
        <div className="h-14 w-full animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}
