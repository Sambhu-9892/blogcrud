"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin error", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-xl border bg-card px-6 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-destructive">Dashboard error</p>
      <h1 className="mt-3 font-editorial text-3xl font-semibold">Something did not load.</h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        The dashboard encountered an error. Your saved posts are safe. Try again or return to the overview.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="outline" onClick={() => { window.location.reload(); }}>Back to overview</Button>
      </div>
    </div>
  );
}
