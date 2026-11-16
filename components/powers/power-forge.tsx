"use client";

import { Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CoCreatorPanel } from "@/components/ai/co-creator-panel";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, ListTextarea, Textarea } from "@/components/ui/form";
import { applyPowerSuggestion, EMPTY_POWER_RULE, type PowerRuleFormValues } from "@/lib/ai/apply";
import { patchJson, postJson } from "@/lib/client/api";
import { describeFormFailure } from "@/lib/client/form-errors";

/**
 * Power System Designer.
 *
 * The required fields (activation, cost, limitations) encode the product's
 * design stance: an ability with no cost and no counter is not a rule, it is a
 * shortcut. The assistant is told the same thing in its prompt.
 */
export function PowerForge({
  universeId,
  aiMode,
  mode,
  powerRuleId,
  initial,
}: {
  universeId: string;
  aiMode: "live" | "demo";
  mode: "create" | "edit";
  powerRuleId?: string;
  initial?: PowerRuleFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<PowerRuleFormValues>(initial ?? EMPTY_POWER_RULE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update<K extends keyof PowerRuleFormValues>(key: K, value: PowerRuleFormValues[K]) {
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
        const created = await postJson<{ powerRule: { id: string } }>("/api/power-rules", {
          universeId,
          ...values,
        });
        router.push(`/universe/${universeId}/powers/${created.powerRule.id}`);
        return;
      }
      await patchJson(`/api/power-rules/${powerRuleId}`, values);
      setSaved("Power rule saved.");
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
            {mode === "create" ? "New power rule" : `${values.name || "Power rule"} details`}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            A good rule says what it does, what it costs, and what stops it.
          </p>
        </div>

        {message ? <Alert tone="error">{message}</Alert> : null}
        {saved ? <Alert tone="success">{saved}</Alert> : null}

        <div className="grid gap-4">
          <Field label="Rule name" htmlFor="power-name" required error={errors.name}>
            <Input
              id="power-name"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="e.g. Echo Cartography"
              maxLength={160}
              required
            />
          </Field>

          <Field label="Description" htmlFor="power-description" required error={errors.description}>
            <Textarea
              id="power-description"
              rows={4}
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={4000}
              required
            />
          </Field>

          <Field
            label="Origin"
            htmlFor="power-origin"
            error={errors.origin}
            hint="Where the ability comes from in-world."
          >
            <Textarea
              id="power-origin"
              rows={3}
              value={values.origin}
              onChange={(event) => update("origin", event.target.value)}
              maxLength={2000}
            />
          </Field>

          <Field
            label="Activation"
            htmlFor="power-activation"
            required
            error={errors.activation}
            hint="The exact condition that triggers it."
          >
            <Textarea
              id="power-activation"
              rows={3}
              value={values.activation}
              onChange={(event) => update("activation", event.target.value)}
              maxLength={2500}
              required
            />
          </Field>

          <Field
            label="Cost"
            htmlFor="power-cost"
            required
            error={errors.cost}
            hint="What using it takes from the user. Costs are what keep a power interesting."
          >
            <Textarea
              id="power-cost"
              rows={3}
              value={values.cost}
              onChange={(event) => update("cost", event.target.value)}
              maxLength={3000}
              required
            />
          </Field>

          <Field
            label="Limitations"
            htmlFor="power-limitations"
            required
            error={errors.limitations}
            hint="Hard boundaries: range, duration, conditions it cannot break."
          >
            <Textarea
              id="power-limitations"
              rows={3}
              value={values.limitations}
              onChange={(event) => update("limitations", event.target.value)}
              maxLength={3000}
              required
            />
          </Field>

          <Field
            label="Counters"
            htmlFor="power-counters"
            error={errors.counters}
            hint="One per line. How characters defend against it."
          >
            <ListTextarea
              id="power-counters"
              rows={4}
              value={values.counters}
              onChange={(event) => update("counters", event.target.value)}
              maxLength={3000}
            />
          </Field>

          <Field
            label="Progression"
            htmlFor="power-progression"
            error={errors.progression}
            hint="How mastery changes over the story."
          >
            <Textarea
              id="power-progression"
              rows={3}
              value={values.progression}
              onChange={(event) => update("progression", event.target.value)}
              maxLength={3000}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
          <Button type="submit" loading={pending}>
            <Save aria-hidden="true" className="h-4 w-4" />
            {mode === "create" ? "Create rule" : "Save changes"}
          </Button>
          <Link href={`/universe/${universeId}/powers`} className={buttonClasses("ghost")}>
            Cancel
          </Link>
        </div>
      </form>

      <div className="space-y-6">
        <CoCreatorPanel
          universeId={universeId}
          task="power"
          aiMode={aiMode}
          availableIntents={["brainstorm", "expand", "alternatives"]}
          requestPlaceholder="e.g. An ability for tracking someone through their recorded memories, with a brutal cost."
          draftLabel="Ability you are developing (optional)"
          draftPlaceholder="Paste an ability description you want the assistant to balance."
          onApply={(item) => setValues((current) => applyPowerSuggestion(item, current))}
        />
        <Alert tone="info" title="Applying a suggestion">
          Applied values land in the form on the left. Check the cost and limitations before saving —
          those are the fields that keep a power system from collapsing.
        </Alert>
      </div>
    </div>
  );
}
