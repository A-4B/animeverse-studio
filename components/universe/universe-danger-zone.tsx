"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { deleteJson } from "@/lib/client/api";

/** Destructive action for the active universe, kept apart from safe editing. */
export function UniverseDangerZone({
  universeId,
  universeTitle,
}: {
  universeId: string;
  universeTitle: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setError(null);
    try {
      await deleteJson(`/api/universes/${universeId}`);
      router.push("/");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not delete this universe.";
      setError(message);
      throw caught;
    }
  }

  return (
    <section className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-5">
      <h2 className="text-base font-semibold text-rose-100">Danger zone</h2>
      <p className="mt-1 text-sm text-rose-200/80">
        Deleting this universe also removes its characters, power rules, story arcs and canon facts.
      </p>
      {error ? (
        <Alert tone="error" className="mt-3">
          {error}
        </Alert>
      ) : null}
      <div className="mt-4">
        <ConfirmDeleteButton
          itemLabel={universeTitle}
          title="Delete this universe?"
          description="Every character, power rule, story arc and canon fact in this universe will be permanently removed. This cannot be undone."
          onConfirm={remove}
          triggerLabel="Delete universe"
          size="md"
        />
      </div>
    </section>
  );
}
