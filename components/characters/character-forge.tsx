"use client";

import { Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CoCreatorPanel } from "@/components/ai/co-creator-panel";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, ListTextarea, Textarea } from "@/components/ui/form";
import {
  applyCharacterSuggestion,
  EMPTY_CHARACTER,
  type CharacterFormValues,
} from "@/lib/ai/apply";
import { patchJson, postJson } from "@/lib/client/api";
import { describeFormFailure } from "@/lib/client/form-errors";

/**
 * Character Forge.
 *
 * Form and co-creator live side by side so a suggested concept can be applied
 * to the fields, reviewed, edited and only then saved. Character creation is
 * never automatic.
 */
export function CharacterForge({
  universeId,
  aiMode,
  mode,
  characterId,
  initial,
}: {
  universeId: string;
  aiMode: "live" | "demo";
  mode: "create" | "edit";
  characterId?: string;
  initial?: CharacterFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<CharacterFormValues>(initial ?? EMPTY_CHARACTER);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof CharacterFormValues>(key: K, value: CharacterFormValues[K]) {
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
        const created = await postJson<{ character: { id: string } }>("/api/characters", {
          universeId,
          ...values,
        });
        router.push(`/universe/${universeId}/characters/${created.character.id}`);
        return;
      }
      await patchJson(`/api/characters/${characterId}`, values);
      setSaved("Character saved.");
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
            {mode === "create" ? "New character" : `${values.name || "Character"} details`}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Motivation, goal and flaw are what make a character drive a plot instead of following one.
          </p>
        </div>

        {message ? <Alert tone="error">{message}</Alert> : null}
        {saved ? <Alert tone="success">{saved}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="character-name" required error={errors.name}>
            <Input
              id="character-name"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              maxLength={140}
              required
            />
          </Field>

          <Field label="Role" htmlFor="character-role" required error={errors.role}>
            <Input
              id="character-role"
              value={values.role}
              onChange={(event) => update("role", event.target.value)}
              placeholder="e.g. Reluctant cartographer, rival enforcer"
              maxLength={200}
              required
            />
          </Field>

          <Field label="Age" htmlFor="character-age" error={errors.age} hint="Free text: 17, mid-40s, unknown.">
            <Input
              id="character-age"
              value={values.age}
              onChange={(event) => update("age", event.target.value)}
              maxLength={60}
            />
          </Field>

          <Field
            label="Fear or flaw"
            htmlFor="character-flaw"
            error={errors.fearOrFlaw}
            hint="What can be used against them."
          >
            <Input
              id="character-flaw"
              value={values.fearOrFlaw}
              onChange={(event) => update("fearOrFlaw", event.target.value)}
              maxLength={2000}
            />
          </Field>

          <Field
            label="Personality"
            htmlFor="character-personality"
            required
            error={errors.personality}
            className="sm:col-span-2"
          >
            <Textarea
              id="character-personality"
              rows={3}
              value={values.personality}
              onChange={(event) => update("personality", event.target.value)}
              maxLength={3000}
              required
            />
          </Field>

          <Field label="Motivation" htmlFor="character-motivation" required error={errors.motivation}>
            <Textarea
              id="character-motivation"
              rows={3}
              value={values.motivation}
              onChange={(event) => update("motivation", event.target.value)}
              maxLength={2000}
              required
            />
          </Field>

          <Field label="Goal" htmlFor="character-goal" required error={errors.goal}>
            <Textarea
              id="character-goal"
              rows={3}
              value={values.goal}
              onChange={(event) => update("goal", event.target.value)}
              maxLength={2000}
              required
            />
          </Field>

          <Field
            label="Strengths"
            htmlFor="character-strengths"
            error={errors.strengths}
            hint="One per line."
          >
            <ListTextarea
              id="character-strengths"
              rows={4}
              value={values.strengths}
              onChange={(event) => update("strengths", event.target.value)}
              maxLength={3000}
            />
          </Field>

          <Field
            label="Weaknesses"
            htmlFor="character-weaknesses"
            error={errors.weaknesses}
            hint="One per line."
          >
            <ListTextarea
              id="character-weaknesses"
              rows={4}
              value={values.weaknesses}
              onChange={(event) => update("weaknesses", event.target.value)}
              maxLength={3000}
            />
          </Field>

          <Field
            label="Abilities"
            htmlFor="character-abilities"
            error={errors.abilities}
            hint="One per line. Link these to power rules for consistency."
          >
            <ListTextarea
              id="character-abilities"
              rows={4}
              value={values.abilities}
              onChange={(event) => update("abilities", event.target.value)}
              maxLength={4000}
            />
          </Field>

          <Field
            label="Relationships"
            htmlFor="character-relationships"
            error={errors.relationships}
            hint="One per line, e.g. 'Sable Rooke — former mentor, now enemy'."
          >
            <ListTextarea
              id="character-relationships"
              rows={4}
              value={values.relationships}
              onChange={(event) => update("relationships", event.target.value)}
              maxLength={4000}
            />
          </Field>

          <Field
            label="Backstory"
            htmlFor="character-backstory"
            error={errors.backstory}
            className="sm:col-span-2"
          >
            <Textarea
              id="character-backstory"
              rows={5}
              value={values.backstory}
              onChange={(event) => update("backstory", event.target.value)}
              maxLength={8000}
            />
          </Field>

          <Field
            label="Creator notes"
            htmlFor="character-notes"
            error={errors.creatorNotes}
            hint="Private notes — included in AI context as canon."
            className="sm:col-span-2"
          >
            <Textarea
              id="character-notes"
              rows={3}
              value={values.creatorNotes}
              onChange={(event) => update("creatorNotes", event.target.value)}
              maxLength={3000}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
          <Button type="submit" loading={pending}>
            <Save aria-hidden="true" className="h-4 w-4" />
            {mode === "create" ? "Create character" : "Save changes"}
          </Button>
          <Link href={`/universe/${universeId}/characters`} className={buttonClasses("ghost")}>
            Cancel
          </Link>
        </div>
      </form>

      <div className="space-y-6">
        <CoCreatorPanel
          universeId={universeId}
          task="character"
          aiMode={aiMode}
          availableIntents={["brainstorm", "expand", "alternatives"]}
          requestPlaceholder="e.g. A rival who enforces the memory tax but privately hides her own debt."
          draftLabel="Character you are developing (optional)"
          draftPlaceholder="Paste a description you want the assistant to deepen."
          onApply={(item) => setValues((current) => applyCharacterSuggestion(item, current))}
        />
        <Alert tone="info" title="Applying a suggestion">
          “Apply to form” fills the fields on the left. Review and edit them, then press{" "}
          {mode === "create" ? "Create character" : "Save changes"} to make it canon.
        </Alert>
      </div>
    </div>
  );
}
