"use client";

import { useEffect } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** Root error boundary: an unexpected server/render failure never blanks the app. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[studio] render error", error);
  }, [error]);

  return (
    <div className="space-y-4">
      <Alert tone="error" title="Something broke while rendering this screen">
        {error.message || "An unexpected error occurred."}
      </Alert>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
