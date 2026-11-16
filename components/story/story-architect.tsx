"use client";

import { Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CoCreatorPanel } from "@/components/ai/co-creator-panel";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { applyStorySuggestion, EMPTY_STORY_ARC, type StoryArcFormValues } from "@/lib/ai/apply";
import { patchJson, postJson } from "@/lib/client/api";
import { describeFormFailure } from "@/lib/client/form-errors";

/**
 * Story Architect.
 *
 * Arcs are ordered, so the workspace can present them as a sequence. Leaving
 * "Order" blank or 0 appends the arc to the end of the existing run.
 */
export function StoryArchitect({
  universeId,
  aiMode,
  mode,
  arcId,
  initial,
}: {
  universeId: string;
  aiMode: "live" | "demo";
  mode: "create" | "edit";
  arcId?: string;
  initial?: StoryArcFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<StoryArcFormValues>(initial ?? EMPTY_STORY_ARC);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof StoryArcFormValues>(key: K, value: StoryArcFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function payload() {
    const order = values.order.trim() === "" ? 0 : Number(values.order);
    return {
      title: values.title,
      summary: values.summary,
      centralConflict: values.centralConflict,
      turningPoint: values.turningPoint,
      endingHook: values.endingHook,
      order: Number.isFinite(order) ? order : 0,
    };
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    setSaved(null);
    setErrors({});
    try {
      if (mode === "create") {
        const created = await postJson<{ storyArc: { id: string } }>("/api/story-arcs", {
          universeId,
          ...payload(),
        });
        router.push(`/universe/${universeId}/story/${created.storyArc.id}`);
        return;
      }
      await patchJson(`/api/story-arcs/${arcId}`, payload());
      setSaved("Story arc saved.");
      router.refresh();
    } catch (caught) {
      const failure = describeFormFailure(caught);
      setErrors(failure.fields);
      setMessage(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <form onSubmit={submit} className="studio-card space-y-5 p-5" noValidate>
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {mode === "create" ? "New story arc" : `${values.title || "Story arc"} details`}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            An arc needs a conflict and a turn. The ending hook is what pulls the reader into the next
            one.
          </p>
        </div>

        {message ? <Alert tone="error">{message}</Alert> : null}
        {saved ? <Alert tone="success">{saved}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
          <Field label="Arc title" htmlFor="arc-title" required error={errors.title}>
            <Input
              id="arc-title"
              value={values.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="e.g. The Tithe Comes Due"
              maxLength={180}
              required
            />
          </Field>

          <Field label="Order" htmlFor="arc-order" error={errors.order} hint="0 = append last.">
            <Input
              id="arc-order"
              type="number"
              min={0}
              max={999}
              value={values.order}
              onChange={(event) => update("order", event.target.value)}
            />
          </Field>
        </div>

        <Field label="Summary" htmlFor="arc-summary" required error={errors.summary}>
          <Textarea
            id="arc-summary"
            rows={5}
            value={values.summary}
            onChange={(event) => update("summary", event.target.value)}
            maxLength={5000}
            required
          />
        </Field>

        <Field label="Central conflict" htmlFor="arc-conflict" error={errors.centralConflict}>
          <Textarea
            id="arc-conflict"
            rows={3}
            value={values.centralConflict}
            onChange={(event) => update("centralConflict", event.target.value)}
            maxLength={3000}
          />
        </Field>

        <Field
          label="Turning point"
          htmlFor="arc-turn"
          error={errors.turningPoint}
          hint="The moment the arc cannot go back to how it started."
        >
          <Textarea
            id="arc-turn"
            rows={3}
            value={values.turningPoint}
            onChange={(event) => update("turningPoint", event.target.value)}
            maxLength={3000}
          />
        </Field>

        <Field label="Ending hook" htmlFor="arc-hook" error={errors.endingHook}>
          <Textarea
            id="arc-hook"
            rows={3}
            value={values.endingHook}
            onChange={(event) => update("endingHook", event.target.value)}
            maxLength={3000}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
          <Button type="submit" loading={pending}>
            <Save aria-hidden="true" className="h-4 w-4" />
            {mode === "create" ? "Create arc" : "Save changes"}
          </Button>
          <Link href={`/universe/${universeId}/story`} className={buttonClasses("ghost")}>
            Cancel
          </Link>
        </div>
      </form>

      <div className="space-y-6">
        <CoCreatorPanel
          universeId={universeId}
          task="story"
          aiMode={aiMode}
          defaultIntent="outline"
          availableIntents={["outline", "brainstorm", "alternatives", "expand"]}
          requestPlaceholder="e.g. Outline three arcs that escalate the memory tax from personal to city-wide."
          draftLabel="Arc idea you are developing (optional)"
          draftPlaceholder="Paste a rough arc, premise or scene beat to develop."
          onApply={(item) => setValues((current) => applyStorySuggestion(item, current))}
        />
        <Alert tone="info" title="Applying a suggestion">
          Applied arcs fill the form on the left. Arcs are created one at a time so you stay in control
          of the sequence.
        </Alert>
      </div>
    </div>
  );
}
