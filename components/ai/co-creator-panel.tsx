"use client";

import {
  Bot,
  Check,
  Clipboard,
  CornerDownLeft,
  Save,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { Alert, Spinner } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { ApiRequestError, postJson } from "@/lib/client/api";
import type { AssistResponse } from "@/lib/ai/client-types";
import {
  itemToPlainText,
  presentCanonNotes,
  presentClarifyingQuestion,
  presentHeadline,
  presentQuestions,
  presentSuggestion,
  type ApplyKind,
  type SuggestionItem,
} from "@/lib/ai/present";
import type { AiIntent, AiTask } from "@/lib/ai/schemas";
import { cn } from "@/lib/utils/cn";

const INTENT_LABELS: Record<AiIntent, string> = {
  brainstorm: "Brainstorm new ideas",
  expand: "Expand what I have",
  alternatives: "Offer alternatives",
  improve: "Improve a draft",
  originality: "Push for more originality",
  outline: "Draft an outline",
};

/** Canon category used when the creator chooses to save a universe idea. */
const CANON_CATEGORY_BY_TASK: Record<AiTask, string> = {
  universe: "world_rule",
  character: "character",
  power: "power",
  story: "story",
};

export interface CoCreatorPanelProps {
  universeId: string;
  task: AiTask;
  aiMode: "live" | "demo";
  defaultIntent?: AiIntent;
  availableIntents?: AiIntent[];
  requestPlaceholder?: string;
  draftLabel?: string;
  draftPlaceholder?: string;
  /** Called when the creator accepts a suggestion into the editor form. */
  onApply?: (item: SuggestionItem, applyKind: ApplyKind) => void;
  /** Called after a suggestion has been persisted as a canon fact. */
  onCanonSaved?: () => void;
}

/**
 * The AI Co-Creator.
 *
 * Product rules encoded here:
 *  - AI output is always labelled as a *suggestion*, never as canon;
 *  - nothing reaches the database until the creator explicitly accepts it;
 *  - every suggestion can be applied to a form, saved as an explicit canon
 *    fact, copied, or dismissed;
 *  - the mode (live vs. simulated) is shown next to the output itself.
 */
export function CoCreatorPanel({
  universeId,
  task,
  aiMode,
  defaultIntent = "brainstorm",
  availableIntents,
  requestPlaceholder = "Describe what you want help with. The more specific, the better.",
  draftLabel = "Draft to work from (optional)",
  draftPlaceholder = "Paste an existing description or passage you want to develop.",
  onApply,
  onCanonSaved,
}: CoCreatorPanelProps) {
  const intents = useMemo(() => availableIntents ?? (Object.keys(INTENT_LABELS) as AiIntent[]), [
    availableIntents,
  ]);

  const [intent, setIntent] = useState<AiIntent>(defaultIntent);
  const [userRequest, setUserRequest] = useState("");
  const [draftText, setDraftText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssistResponse | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [handled, setHandled] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const run = useCallback(async () => {
    setPending(true);
    setError(null);
    setDismissed([]);
    try {
      const response = await postJson<AssistResponse>("/api/ai/assist", {
        universeId,
        task,
        intent,
        userRequest,
        draftText,
      });
      setResult(response);
      setHandled({});
    } catch (caught) {
      setResult(null);
      if (caught instanceof ApiRequestError) {
        setError(caught.firstFieldMessage() ?? caught.message);
      } else {
        setError("The request failed. Retry, or check that the dev server is running.");
      }
    } finally {
      setPending(false);
    }
  }, [draftText, intent, task, universeId, userRequest]);

  const sections = result ? presentSuggestion(result.task, result.data) : [];
  const questions = result ? presentQuestions(result.data) : [];
  const clarifying = result ? presentClarifyingQuestion(result.data) : null;
  const canonNotes = result ? presentCanonNotes(result.data) : null;

  async function saveAsCanon(item: SuggestionItem) {
    try {
      const content = [item.detail, ...item.fields.map((entry) => `${entry.label}: ${entry.value}`)]
        .filter(Boolean)
        .join("\n");
      await postJson("/api/canon-facts", {
        universeId,
        category: CANON_CATEGORY_BY_TASK[task],
        title: item.title,
        content: content || item.title,
        sourceType: "ai_suggestion",
      });
      setHandled((current) => ({ ...current, [item.key]: "Saved to canon" }));
      onCanonSaved?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save that canon fact.");
    }
  }

  async function copy(item: SuggestionItem) {
    try {
      await navigator.clipboard.writeText(itemToPlainText(item));
      setCopiedKey(item.key);
      window.setTimeout(() => setCopiedKey((current) => (current === item.key ? null : current)), 1800);
    } catch {
      setError("Your browser blocked clipboard access. Select the text manually instead.");
    }
  }

  const inputTooLong = userRequest.length > 2000 || draftText.length > 6000;

  return (
    <section aria-labelledby="ai-cocreator-heading" className="studio-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="ai-cocreator-heading" className="flex items-center gap-2 text-base font-semibold">
            <Bot aria-hidden="true" className="h-4 w-4 text-violet-300" />
            AI Co-Creator
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Proposes directions grounded in your saved canon. You decide what becomes real.
          </p>
        </div>
        <Badge tone={aiMode === "live" ? "emerald" : "amber"}>
          {aiMode === "live" ? "Live model" : "Simulated (demo mode)"}
        </Badge>
      </div>

      <div className="mt-4 grid gap-4">
        <Field label="What do you want from the assistant?" htmlFor="ai-intent">
          <Select
            id="ai-intent"
            value={intent}
            onChange={(event) => setIntent(event.target.value as AiIntent)}
            disabled={pending}
          >
            {intents.map((value) => (
              <option key={value} value={value}>
                {INTENT_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Your request"
          htmlFor="ai-request"
          hint={`${userRequest.length}/2000 characters`}
        >
          <Textarea
            id="ai-request"
            rows={3}
            value={userRequest}
            placeholder={requestPlaceholder}
            onChange={(event) => setUserRequest(event.target.value)}
            disabled={pending}
          />
        </Field>

        <Field
          label={draftLabel}
          htmlFor="ai-draft"
          hint={`${draftText.length}/6000 characters`}
        >
          <Textarea
            id="ai-draft"
            rows={4}
            value={draftText}
            placeholder={draftPlaceholder}
            onChange={(event) => setDraftText(event.target.value)}
            disabled={pending}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={run} loading={pending} disabled={inputTooLong}>
            <Sparkles aria-hidden="true" className="h-4 w-4" />
            {result ? "Regenerate suggestion" : "Generate suggestion"}
          </Button>
          {result ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setResult(null);
                setHandled({});
                setDismissed([]);
                setError(null);
              }}
            >
              Clear
            </Button>
          ) : null}
          {inputTooLong ? (
            <span className="text-xs text-rose-300">
              Trim your input to within the character limits above.
            </span>
          ) : null}
        </div>
      </div>

      {error ? (
        <Alert tone="error" className="mt-4" onRetry={run}>
          {error}
        </Alert>
      ) : null}

      {pending && !result ? (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-slate-400">
          <Spinner /> Thinking about your canon…
        </p>
      ) : null}

      {result ? (
        <div className="mt-5 space-y-5 border-t border-white/5 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-200">
              {presentHeadline(result.task, result.data)}
            </h3>
            <p className="text-xs text-slate-500">
              {result.meta.mode === "demo"
                ? "Simulated output · no model was called"
                : `${result.meta.provider} · ${result.meta.model}`}{" "}
              · {result.meta.durationMs}ms
            </p>
          </div>

          {result.meta.note ? (
            <Alert tone={result.meta.mode === "demo" ? "warning" : "info"}>{result.meta.note}</Alert>
          ) : null}

          {sections.map((section) => {
            const visible = section.items.filter((item) => !dismissed.includes(item.key));
            if (visible.length === 0) return null;
            return (
              <div key={section.key}>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {section.label}
                </h4>
                <ul className="grid gap-3 lg:grid-cols-2">
                  {visible.map((item) => (
                    <li key={item.key} className="rounded-xl border border-white/5 bg-ink-925/70 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-100">{item.title}</p>
                        <Badge tone="violet" className="shrink-0">
                          AI suggestion
                        </Badge>
                      </div>

                      {item.detail ? (
                        <p className="prose-lines mt-2 text-sm text-slate-300">{item.detail}</p>
                      ) : null}

                      {item.fields.length > 0 ? (
                        <dl className="mt-3 space-y-2">
                          {item.fields.map((entry) => (
                            <div key={entry.label}>
                              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                {entry.label}
                              </dt>
                              <dd className="prose-lines text-sm text-slate-300">{entry.value}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}

                      {handled[item.key] ? (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
                          <Check aria-hidden="true" className="h-3.5 w-3.5" />
                          {handled[item.key]}
                        </p>
                      ) : null}

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {section.applyKind === "idea" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => saveAsCanon(item)}
                          >
                            <Save aria-hidden="true" className="h-3.5 w-3.5" />
                            {section.applyLabel ?? "Save as canon fact"}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={!onApply}
                            title={onApply ? undefined : "Open this suggestion from the editor form to apply it."}
                            onClick={() => {
                              onApply?.(item, section.applyKind);
                              setHandled((current) => ({
                                ...current,
                                [item.key]: "Applied to the editor form — review before saving",
                              }));
                            }}
                          >
                            <CornerDownLeft aria-hidden="true" className="h-3.5 w-3.5" />
                            {section.applyLabel ?? "Apply to form"}
                          </Button>
                        )}

                        <button
                          type="button"
                          onClick={() => copy(item)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium",
                            "text-slate-300 hover:bg-white/5 hover:text-slate-100",
                          )}
                        >
                          {copiedKey === item.key ? (
                            <>
                              <Check aria-hidden="true" className="h-3.5 w-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Clipboard aria-hidden="true" className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDismissed((current) => [...current, item.key])}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-slate-200"
                        >
                          <X aria-hidden="true" className="h-3.5 w-3.5" /> Dismiss
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          {clarifying ? (
            <Alert tone="info" title="The assistant wants to check something">
              {clarifying}
            </Alert>
          ) : null}

          {questions.length > 0 ? (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Questions worth answering
              </h4>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                {questions.map((question) => (
                  <li key={question} className="flex gap-2">
                    <span aria-hidden="true" className="text-violet-300">
                      •
                    </span>
                    <span>{question}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {canonNotes ? (
            <Alert tone="warning" title="Canon impact">
              {canonNotes}
            </Alert>
          ) : null}

          <p className="flex items-start gap-2 text-xs text-slate-500">
            <TriangleAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Nothing above is saved automatically. Suggestions reach your canon only when you apply or
            save them, and you can edit anything before it is stored.
          </p>
        </div>
      ) : null}

      {!result && !pending && !error ? (
        <p className="mt-4 text-xs text-slate-500">
          Tip: add world rules, characters and power rules first — the assistant uses them as context.
        </p>
      ) : null}

      {aiMode === "demo" ? (
        <p className="mt-4 border-t border-white/5 pt-3 text-xs text-amber-200/80">
          Demo mode: these samples are generated locally from templates seeded by your input. They are
          illustrative, not model output.
        </p>
      ) : null}
    </section>
  );
}
