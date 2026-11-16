"use client";

import { ScanSearch, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { Alert, Spinner } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { ApiRequestError, postJson } from "@/lib/client/api";
import type { LoreResponse } from "@/lib/ai/client-types";
import { LORE_ISSUE_TYPE_LABELS, LORE_STATUS_LABELS, type LoreIssue } from "@/lib/ai/schemas";
import { CANON_CATEGORIES, CANON_CATEGORY_LABELS } from "@/lib/validation/studio";

const STATUS_TONES: Record<string, BadgeTone> = {
  no_conflict: "emerald",
  potential_contradiction: "amber",
  insufficient_canon: "sky",
};

const ISSUE_TONES: Record<LoreIssue["type"], BadgeTone> = {
  direct_contradiction: "rose",
  possible_tension: "amber",
  not_established: "sky",
};

const CONFIDENCE_LABELS: Record<LoreIssue["confidence"], string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

/**
 * Lore Guardian v1.
 *
 * Paste prose and it is compared against the saved canon. In live mode the
 * model sees only the canon entries relevant to the passage (keyword retrieval,
 * not embeddings). In demo mode a local deterministic analyser runs instead —
 * and says so.
 */
export function LoreGuardian({
  universeId,
  aiMode,
}: {
  universeId: string;
  aiMode: "live" | "demo";
}) {
  const [proposedText, setProposedText] = useState("");
  const [category, setCategory] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LoreResponse | null>(null);

  async function run() {
    setPending(true);
    setError(null);
    try {
      const response = await postJson<LoreResponse>("/api/ai/lore-check", {
        universeId,
        proposedText,
        ...(category ? { category } : {}),
      });
      setResult(response);
    } catch (caught) {
      setResult(null);
      if (caught instanceof ApiRequestError) {
        setError(caught.firstFieldMessage() ?? caught.message);
      } else {
        setError("The check failed. Retry, or check that the dev server is running.");
      }
    } finally {
      setPending(false);
    }
  }

  const tooShort = proposedText.trim().length < 20;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section aria-labelledby="lore-input-heading" className="studio-card space-y-4 p-5">
        <div>
          <h2 id="lore-input-heading" className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-violet-300" />
            Check a passage
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Paste new writing — a scene, a character beat, a rule change — and see whether it holds up
            against what you have already established.
          </p>
        </div>

        <Field
          label="Proposed passage"
          htmlFor="lore-text"
          hint={`${proposedText.trim().length}/6000 characters (minimum 20)`}
        >
          <Textarea
            id="lore-text"
            rows={10}
            value={proposedText}
            onChange={(event) => setProposedText(event.target.value)}
            placeholder="Paste the passage you want checked…"
            maxLength={6000}
            disabled={pending}
          />
        </Field>

        <Field
          label="Mainly concerns (optional)"
          htmlFor="lore-category"
          hint="Helps focus the check on one part of your canon."
        >
          <Select
            id="lore-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            disabled={pending}
          >
            <option value="">All canon</option>
            {CANON_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CANON_CATEGORY_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={run} loading={pending} disabled={tooShort}>
            <ScanSearch aria-hidden="true" className="h-4 w-4" />
            Run consistency check
          </Button>
          {result ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setResult(null);
                setError(null);
              }}
            >
              Clear result
            </Button>
          ) : null}
          {tooShort && proposedText.length > 0 ? (
            <span className="text-xs text-rose-300">
              Add at least 20 characters so there is something to analyse.
            </span>
          ) : null}
        </div>

        {error ? (
          <Alert tone="error" onRetry={run}>
            {error}
          </Alert>
        ) : null}
      </section>

      <section aria-labelledby="lore-result-heading" className="space-y-4">
        <h2 id="lore-result-heading" className="sr-only">
          Consistency findings
        </h2>

        {pending ? (
          <div
            role="status"
            className="studio-card flex items-center gap-3 p-5 text-sm text-slate-400"
          >
            <Spinner />
            Comparing your passage against the saved canon…
          </div>
        ) : null}

        {!result && !pending ? (
          <div className="studio-card p-5 text-sm text-slate-400">
            <p className="font-medium text-slate-200">No check run yet</p>
            <p className="mt-1.5">
              Findings appear here as structured issues: what you wrote, which canon fact it touches,
              why it matters, and a suggested fix. The Guardian flags; you decide.
            </p>
          </div>
        ) : null}

        {result ? (
          <div className="space-y-4">
            <div className="studio-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={STATUS_TONES[result.data.status] ?? "neutral"}>
                  {LORE_STATUS_LABELS[result.data.status]}
                </Badge>
                <span className="text-xs text-slate-500">
                  {result.meta.mode === "demo"
                    ? "Local analysis · no model was called"
                    : `${result.meta.provider} · ${result.meta.model}`}{" "}
                  · {result.meta.durationMs}ms
                </span>
              </div>

              {result.data.summary ? (
                <p className="prose-lines mt-3 text-sm text-slate-300">{result.data.summary}</p>
              ) : null}

              {result.meta.note ? (
                <p className="mt-3 text-xs text-slate-500">{result.meta.note}</p>
              ) : null}
            </div>

            {result.data.issues.length > 0 ? (
              <ul className="space-y-3">
                {result.data.issues.map((issue, index) => (
                  <li key={`${issue.type}-${index}`} className="studio-card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={ISSUE_TONES[issue.type] ?? "neutral"}>
                        {LORE_ISSUE_TYPE_LABELS[issue.type]}
                      </Badge>
                      <span className="text-xs text-slate-500">{CONFIDENCE_LABELS[issue.confidence]}</span>
                    </div>

                    {issue.proposedDetail ? (
                      <p className="prose-lines mt-3 text-sm text-slate-200">
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          In your passage:{" "}
                        </span>
                        {issue.proposedDetail}
                      </p>
                    ) : null}

                    {issue.canonFact ? (
                      <p className="prose-lines mt-2 text-sm text-slate-300">
                        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Against canon:{" "}
                        </span>
                        {issue.canonFact}
                      </p>
                    ) : null}

                    {issue.explanation ? (
                      <p className="prose-lines mt-2 text-sm text-slate-400">{issue.explanation}</p>
                    ) : null}

                    {issue.suggestion ? (
                      <p className="mt-3 rounded-lg border border-violet-400/20 bg-violet-500/10 p-3 text-sm text-violet-100">
                        <span className="font-medium">Suggestion: </span>
                        {issue.suggestion}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <Alert tone="success" title="No conflicts detected">
                Nothing in this passage contradicts the canon currently saved. That is not a promise of
                correctness — it means no rule, fact or ability you have recorded was violated.
              </Alert>
            )}

            {result.data.questionsForCreator.length > 0 ? (
              <div className="studio-card p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Questions to resolve
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                  {result.data.questionsForCreator.map((question) => (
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

            <div className="studio-card p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Canon entries consulted ({result.usedEntries.length})
              </h3>
              {result.usedEntries.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  No saved canon entries matched this passage, so the check had little to work with.
                </p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {result.usedEntries.map((entry) => (
                    <li key={entry.id}>
                      <Badge tone="neutral">{entry.title}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {aiMode === "demo" ? (
              <p className="text-xs text-amber-200/80">
                Demo mode: this analysis uses deterministic keyword, negation, quantity and entity
                checks over your saved canon. It is a real check, but a limited one.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
