"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ChatSessionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-foreground">
        Unable to load conversation
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {error.message || "Something went wrong while loading this chat session."}
      </p>
      <Button type="button" onClick={reset} className="mt-5">
        Try again
      </Button>
    </main>
  );
}
