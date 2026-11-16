"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * Accessible confirmation dialog for destructive actions.
 * Focus is moved into the dialog, Escape closes it, and the confirm button is
 * never the default action.
 */
export function ConfirmDeleteButton({
  onConfirm,
  itemLabel,
  title = "Delete this item?",
  description,
  size = "sm",
  triggerLabel,
  className,
}: {
  onConfirm: () => Promise<void>;
  itemLabel: string;
  title?: string;
  description?: string;
  size?: "sm" | "md";
  triggerLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function handleConfirm() {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete this item.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="danger"
        size={size}
        className={className}
        onClick={() => setOpen(true)}
        aria-label={`Delete ${itemLabel}`}
      >
        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
        {triggerLabel}
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            className={cn("studio-card w-full max-w-md animate-fade-in p-5")}
          >
            <h2 id={headingId} className="text-base font-semibold text-slate-100">
              {title}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {description ?? `"${itemLabel}" and everything linked to it will be permanently removed.`}
            </p>

            {error ? (
              <Alert tone="error" className="mt-3">
                {error}
              </Alert>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <Button
                autoFocus
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="button" variant="danger" loading={pending} onClick={handleConfirm}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
