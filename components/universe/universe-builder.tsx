"use client";

import { Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CoCreatorPanel } from "@/components/ai/co-creator-panel";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, ListTextarea, Select, Textarea } from "@/components/ui/form";
import { patchJson, postJson } from "@/lib/client/api";
import { describeFormFailure } from "@/lib/client/form-errors";
import { UNIVERSE_STATUSES, UNIVERSE_STATUS_LABELS } from "@/lib/validation/studio";

export interface UniverseFormValues {
  title: string;
  logline: string;
  genre: string;
  tone: string;
  status: string;
  premise: string;
  centralConflict: string;
  worldRules: string;
  history: string;
}

export const EMPTY_UNIVERSE: UniverseFormValues = {
  title: "",
  logline: "",
  genre: "",
  tone: "",
  status: "draft",
  premise: "",
  centralConflict: "",
  worldRules: "",
  history: "",
};

/**
 * Universe Builder.
 *
 * Create mode is deliberately form-only: AI assistance needs a saved universe
 * to ground its suggestions, so the creator is sent to the workspace (where the
 * co-creator lives) once the universe exists. Edit mode keeps the same form and
 * adds the assistant alongside it.
 */
export function UniverseBuilder({
  mode,
  aiMode,
  universeId,
  initial,
}: {
  mode: "create" | "edit";
  aiMode: "live" | "demo";
  universeId?: string;
  initial?: UniverseFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<UniverseFormValues>(initial ?? EMPTY_UNIVERSE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof UniverseFormValues>(key: K, value: UniverseFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    setSaved(null);
    setErrors({});
    try {
      if (mode === "create") {
        const created = await postJson<{ universe: { id: string } }>("/api/universes", values);
        router.push(`/universe/${created.universe.id}`);
        return;
      }
      await patchJson(`/api/universes/${universeId}`, values);
      setSaved("Universe saved.");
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
    <div className={mode === "edit" ? "grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""}>
      <form onSubmit={submit} className="studio-card space-y-5 p-5" noValidate>
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {mode === "create" ? "Start a new universe" : "Universe details"}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            The foundation every other part of the workspace builds on: premise, world rules and
            history.
          </p>
        </div>

        {message ? <Alert tone="error">{message}</Alert> : null}
        {saved ? <Alert tone="success">{saved}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="universe-title" required error={errors.title} className="sm:col-span-2">
            <Input
              id="universe-title"
              value={values.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="e.g. The Clockwork Veil"
              maxLength={140}
              required
            />
          </Field>

          <Field
            label="Logline"
            htmlFor="universe-logline"
            required
            error={errors.logline}
            hint="One or two sentences a reader could put on a poster."
            className="sm:col-span-2"
          >
            <Textarea
              id="universe-logline"
              rows={2}
              value={values.logline}
              onChange={(event) => update("logline", event.target.value)}
              maxLength={400}
              required
            />
          </Field>

          <Field label="Genre" htmlFor="universe-genre" required error={errors.genre}>
            <Input
              id="universe-genre"
              value={values.genre}
              onChange={(event) => update("genre", event.target.value)}
              placeholder="e.g. Industrial fantasy mystery"
              maxLength={120}
              required
            />
          </Field>

          <Field label="Tone" htmlFor="universe-tone" required error={errors.tone}>
            <Input
              id="universe-tone"
              value={values.tone}
              onChange={(event) => update("tone", event.target.value)}
              placeholder="e.g. Melancholic, hopeful, tense"
              maxLength={120}
              required
            />
          </Field>

          <Field label="Status" htmlFor="universe-status" error={errors.status}>
            <Select
              id="universe-status"
              value={values.status}
              onChange={(event) => update("status", event.target.value)}
            >
              {UNIVERSE_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {UNIVERSE_STATUS_LABELS[value]}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Premise"
            htmlFor="universe-premise"
            required
            error={errors.premise}
            className="sm:col-span-2"
          >
            <Textarea
              id="universe-premise"
              rows={5}
              value={values.premise}
              onChange={(event) => update("premise", event.target.value)}
              maxLength={5000}
              required
            />
          </Field>

          <Field
            label="Central conflict"
            htmlFor="universe-conflict"
            error={errors.centralConflict}
            hint="The pressure that keeps the story moving."
            className="sm:col-span-2"
          >
            <Textarea
              id="universe-conflict"
              rows={3}
              value={values.centralConflict}
              onChange={(event) => update("centralConflict", event.target.value)}
              maxLength={2500}
            />
          </Field>

          <Field
            label="World rules"
            htmlFor="universe-world-rules"
            required
            error={errors.worldRules}
            hint="One rule per line. These are the hard constraints the assistant must respect."
            className="sm:col-span-2"
          >
            <ListTextarea
              id="universe-world-rules"
              rows={6}
              value={values.worldRules}
              onChange={(event) => update("worldRules", event.target.value)}
              maxLength={8000}
              required
            />
          </Field>

          <Field
            label="History"
            htmlFor="universe-history"
            error={errors.history}
            hint="Optional background the story rests on."
            className="sm:col-span-2"
          >
            <Textarea
              id="universe-history"
              rows={5}
              value={values.history}
              onChange={(event) => update("history", event.target.value)}
              maxLength={8000}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
          <Button type="submit" loading={pending}>
            <Save aria-hidden="true" className="h-4 w-4" />
            {mode === "create" ? "Create universe" : "Save changes"}
          </Button>
          <Link
            href={mode === "create" ? "/" : `/universe/${universeId}`}
            className={buttonClasses("ghost")}
          >
            Cancel
          </Link>
          {mode === "create" ? (
            <p className="text-xs text-slate-500">
              You will land in the workspace, where AI co-creation becomes available.
            </p>
          ) : null}
        </div>
      </form>

      {mode === "edit" && universeId ? (
        <div className="space-y-6">
          <CoCreatorPanel
            universeId={universeId}
            task="universe"
            aiMode={aiMode}
            availableIntents={["brainstorm", "expand", "alternatives", "originality"]}
            requestPlaceholder="e.g. Give me three directions this world could take if the memory economy collapsed."
            draftLabel="Existing direction to develop (optional)"
            draftPlaceholder="Paste a premise or world rule you want the assistant to extend."
            onCanonSaved={() => router.refresh()}
          />
          <Alert tone="info" title="How suggestions become canon">
            Universe ideas are saved as canon facts only when you press “Save as canon fact”. They then
            feed back into every future AI request as established world truth.
          </Alert>
        </div>
      ) : null}
    </div>
  );
}
