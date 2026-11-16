"use client";

import { useRouter } from "next/navigation";

import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { deleteJson } from "@/lib/client/api";

/**
 * Client wrapper around the confirm dialog.
 *
 * Exists so server components can offer a delete action without shipping a
 * whole interactive list to the browser: only this button is client-side.
 */
export function DeleteAction({
  endpoint,
  itemLabel,
  title,
  description,
  redirectTo,
  triggerLabel,
  size,
}: {
  endpoint: string;
  itemLabel: string;
  title?: string;
  description?: string;
  /** Navigate here after a successful delete instead of refreshing in place. */
  redirectTo?: string;
  triggerLabel?: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();

  async function remove() {
    await deleteJson(endpoint);
    if (redirectTo) {
      router.push(redirectTo);
    } else {
      router.refresh();
    }
  }

  return (
    <ConfirmDeleteButton
      onConfirm={remove}
      itemLabel={itemLabel}
      title={title}
      description={description}
      triggerLabel={triggerLabel}
      size={size}
    />
  );
}
