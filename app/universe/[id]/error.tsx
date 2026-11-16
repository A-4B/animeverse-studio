"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function UniverseError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4">
      <Alert tone="error" title="This workspace could not be loaded">
        {error.message || "An unexpected error occurred while reading this universe."}
      </Alert>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
