"use client";

import { Plus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { deleteJson, patchJson, postJson } from "@/lib/client/api";
import { describeFormFailure } from "@/lib/client/form-errors";
import { CANON_CATEGORIES, CANON_CATEGORY_LABELS } from "@/lib/validation/studio";

export interface CanonFactView {
  id: string;
  category: string;
  title: string;
  content: string;
  sourceType: string;
  updatedLabel: string;
}

const SOURCE_LABELS: Record<string, string> = {
  seed: "Seed content",
  manual: "Creator-authored",
  ai_suggestion: "AI suggestion (creator-approved)",
};

const SOURCE_TONES: Record<string, BadgeTone> = {
  seed: "sky",
  manual: "neutral",
  ai_suggestion: "violet",
};

/**
 * Canon fact manager.
 *
 * Canon facts are the explicit truths the Lore Guardian checks against, and
 * the only route by which an AI suggestion becomes part of the world — which
 * is why they are labelled with their source.
 */
export function CanonFactManager({
  universeId,
  facts,
}: {
  universeId: string;
  facts: CanonFactView[];
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ category: "other", title: "", content: "", sourceType: "manual" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function reset() {
    setDraft({ category: "other", title: "", content: "", sourceType: "manual" });
    setErrors({});
    setMessage(null);
    setAdding(false);
    setEditingId(null);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setErrors({});
    setMessage(null);
    try {
      await postJson("/api/canon-facts", { universeId, ...draft });
      reset();
      router.refresh();
    } catch (caught) {
      const failure = describeFormFailure(caught);
      setErrors(failure.fields);
      setMessage(failure.message);
    } finally {
      setPending(false);
    }
  }

  async function saveEdit(id: string) {
    setPending(true);
    setErrors({});
    setMessage(null);
    try {
      await patchJson(`/api/canon-facts/${id}`, {
        category: draft.category,
        title: draft.title,
        content: draft.content,
        sourceType: draft.sourceType,
      });
      reset();
      router.refresh();
    } catch (caught) {
      const failure = describeFormFailure(caught);
      setErrors(failure.fields);
      setMessage(failure.message);
    } finally {
      setPending(false);
    }
  }

  async function remove(id: string) {
    await deleteJson(`/api/canon-facts/${id}`);
    if (editingId === id) reset();
    router.refresh();
  }

  const form = (mode: "create" | "edit", id?: string) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (mode === "create") void create(event);
        else if (id) void saveEdit(id);
      }}
      className="space-y-4 rounded-lg border border-white/10 bg-ink-925/60 p-4"
      noValidate
    >
      {message ? <Alert tone="error">{message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor={`fact-category-${mode}-${id ?? "new"}`} error={errors.category}>
          <Select
            id={`fact-category-${mode}-${id ?? "new"}`}
            value={draft.category}
            onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
          >
            {CANON_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CANON_CATEGORY_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Title" htmlFor={`fact-title-${mode}-${id ?? "new"}`} required error={errors.title}>
          <Input
            id={`fact-title-${mode}-${id ?? "new"}`}
            value={draft.title}
            onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
            maxLength={180}
            required
          />
        </Field>
      </div>

      <Field label="Fact" htmlFor={`fact-content-${mode}-${id ?? "new"}`} required error={errors.content}>
        <Textarea
          id={`fact-content-${mode}-${id ?? "new"}`}
          rows={3}
          value={draft.content}
          onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))}
          maxLength={4000}
          required
        />
      </Field>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" loading={pending}>
          <Save aria-hidden="true" className="h-3.5 w-3.5" />
          {mode === "create" ? "Save canon fact" : "Save changes"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={reset} disabled={pending}>
          Cancel
        </Button>
        <span className="text-xs text-slate-500">
          Source: {SOURCE_LABELS[draft.sourceType] ?? draft.sourceType}
        </span>
      </div>
    </form>
  );

  return (
    <section aria-labelledby="canon-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="canon-heading" className="text-base font-semibold text-slate-100">
            Canon facts ({facts.length})
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Explicit truths about this universe. The Lore Guardian checks new writing against these, and
            the AI co-creator treats them as established.
          </p>
        </div>
        {!adding && !editingId ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setDraft({ category: "other", title: "", content: "", sourceType: "manual" });
              setAdding(true);
            }}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Add canon fact
          </Button>
        ) : null}
      </div>

      {adding ? form("create") : null}

      {facts.length === 0 && !adding ? (
        <p className="rounded-lg border border-dashed border-white/10 bg-ink-900/40 px-4 py-6 text-center text-sm text-slate-400">
          No canon facts yet. Add one — or accept a universe idea from the co-creator on the Overview
          tab, which saves it here.
        </p>
      ) : (
        <ul className="space-y-3">
          {facts.map((fact) =>
            editingId === fact.id ? (
              <li key={fact.id}>{form("edit", fact.id)}</li>
            ) : (
              <li key={fact.id} className="rounded-lg border border-white/5 bg-ink-925/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100">{fact.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone="sky">
                        {CANON_CATEGORY_LABELS[
                          fact.category as keyof typeof CANON_CATEGORY_LABELS
                        ] ?? fact.category}
                      </Badge>
                      <Badge tone={SOURCE_TONES[fact.sourceType] ?? "neutral"}>
                        {SOURCE_LABELS[fact.sourceType] ?? fact.sourceType}
                      </Badge>
                      <span className="text-xs text-slate-500">Updated {fact.updatedLabel}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft({
                          category: fact.category,
                          title: fact.title,
                          content: fact.content,
                          sourceType: fact.sourceType,
                        });
                        setEditingId(fact.id);
                        setAdding(false);
                        setErrors({});
                        setMessage(null);
                      }}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-slate-100"
                    >
                      Edit
                    </button>
                    <ConfirmDeleteButton
                      itemLabel={fact.title}
                      title="Delete this canon fact?"
                      description={`"${fact.title}" will no longer be used by the Lore Guardian or the co-creator.`}
                      onConfirm={() => remove(fact.id)}
                    />
                  </div>
                </div>
                <p className="prose-lines mt-3 text-sm text-slate-300">{fact.content}</p>
              </li>
            ),
          )}
        </ul>
      )}

      <p className="text-xs text-slate-500">
        Deleting a fact removes it from future AI context immediately.
      </p>
    </section>
  );
}
