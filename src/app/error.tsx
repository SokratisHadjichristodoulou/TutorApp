"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-start justify-center px-6 py-16">
      <h1 className="text-display font-bold tracking-[-0.015em]">That didn't load</h1>
      <p className="mt-2 text-lead text-ink-2">
        Nothing was lost. Check your connection and try again.
      </p>
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
