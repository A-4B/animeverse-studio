"use client";

import { Database, Download, Gauge, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";

import { Alert, Spinner } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, FieldList } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type {
  AdaptionCanonBrief,
  AdaptionDatasetResponse,
  AdaptionDatasetStatus,
  AdaptionDatasetStatusValue,
  AdaptionDownloadFormat,
  AdaptionInventResult,
  AdaptionPublicStatus,
  AdaptionServiceHealth,
  AdaptionTrainingType,
} from "@/lib/adaption/types";
import { ADAPTION_DOWNLOAD_FORMATS, ADAPTION_TRAINING_TYPES } from "@/lib/adaption/types";
import { ApiRequestError, apiRequest, postJson } from "@/lib/client/api";

const STATUS_LABELS: Record<AdaptionDatasetStatusValue, string> = {
  pending: "Queued",
  running: "Running",
  awaiting_input: "Awaiting input",
  succeeded: "Completed",
  failed: "Failed",
};

const STATUS_TONES: Record<AdaptionDatasetStatusValue, BadgeTone> = {
  pending: "sky",
  running: "amber",
  awaiting_input: "violet",
  succeeded: "emerald",
  failed: "rose",
};

const TRAINING_TYPE_LABELS: Record<string, string> = {
  instruction_dataset: "Instruction dataset (prompt/completion pairs)",
  preference_pairs: "Preference pairs (chosen/rejected)",
};

const TERMINAL_STATUSES: AdaptionDatasetStatusValue[] = ["succeeded", "failed"];

interface JobState {
  id: string;
  name: string;
  rows: number | null;
  status: AdaptionDatasetStatusValue | null;
}

/**
 * Adaption integration panel.
 *
 * Workflow: review the canon-grounded brief → price it → generate → track →
 * download. Every number and status on this screen comes from Adaption itself;
 * nothing is estimated or fabricated locally. If the bridge is down, or the API
 * key is missing, or Adaption rejects the request, the creator is told exactly
 * that instead of seeing invented sample rows.
 */
export function AdaptionPanel({
  universeId,
  brief,
  status,
  service,
}: {
  universeId: string;
  brief: AdaptionCanonBrief;
  status: AdaptionPublicStatus;
  service: AdaptionServiceHealth;
}) {
  const [name, setName] = useState(brief.suggestedName);
  const [prompt, setPrompt] = useState(brief.prompt);
  const [rowsText, setRowsText] = useState("25");
  const [trainingType, setTrainingType] = useState<AdaptionTrainingType>(ADAPTION_TRAINING_TYPES[0]);

  const [estimating, setEstimating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [checking, setChecking] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [downloading, setDownloading] = useState<AdaptionDownloadFormat | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<AdaptionInventResult | null>(null);
  const [job, setJob] = useState<JobState | null>(null);
  const [datasetStatus, setDatasetStatus] = useState<AdaptionDatasetStatus | null>(null);

  const rows = Number.parseInt(rowsText, 10);
  const rowsValid = Number.isFinite(rows) && rows >= 5 && rows <= 5000;
  const nameValid = name.trim().length >= 3;
  const promptValid = prompt.trim().length >= 80 && prompt.trim().length <= 12000;
  const formValid = rowsValid && nameValid && promptValid;
  const busy = estimating || generating || checking || waiting;
  const canSubmit = formValid && !busy && status.configured && service.reachable;
  const canDownload = datasetStatus?.status === "succeeded";

  function reportError(caught: unknown, fallback: string) {
    setNotice(null);
    if (caught instanceof ApiRequestError) {
      setError(caught.firstFieldMessage() ?? caught.message);
    } else {
      setError(fallback);
    }
  }

  function requestBody(estimateMode: boolean) {
    return {
      universeId,
      name: name.trim(),
      datasetPrompt: prompt.trim(),
      rows,
      trainingType,
      estimate: estimateMode,
    };
  }

  async function submit(estimateMode: boolean) {
    setError(null);
    setNotice(null);
    if (estimateMode) setEstimating(true);
    else setGenerating(true);

    try {
      const response = await postJson<AdaptionDatasetResponse>("/api/adaption/datasets", {
        ...requestBody(estimateMode),
        idempotencyKey: `${universeId}-${Date.now()}-${estimateMode ? "estimate" : "generate"}`,
      });

      if (response.result.estimate) {
        setEstimate(response.result);
        setNotice("Adaption priced this request. No rows were generated.");
        return;
      }

      setEstimate(null);
      const id = response.result.id;
      if (!id) {
        // A non-estimate response without an id means Adaption did not start a
        // job; say so rather than pretending one is running.
        setError(
          "Adaption accepted the request but returned no dataset id, so there is nothing to track.",
        );
        return;
      }

      setJob({ id, name: response.result.name, rows: response.result.rows, status: response.result.status });
      setDatasetStatus(null);
      setNotice("Adaption accepted the job and is generating rows.");
    } catch (caught) {
      reportError(caught, "The Adaption request failed. Check the bridge service and retry.");
    } finally {
      setEstimating(false);
      setGenerating(false);
    }
  }

  async function checkStatus() {
    if (!job) return;
    setError(null);
    setChecking(true);
    try {
      const response = await apiRequest<{ status: AdaptionDatasetStatus }>(
        `/api/adaption/datasets/${encodeURIComponent(job.id)}`,
      );
      setDatasetStatus(response.status);
    } catch (caught) {
      reportError(caught, "Could not read the dataset status.");
    } finally {
      setChecking(false);
    }
  }

  async function waitForCompletion() {
    if (!job) return;
    setError(null);
    setWaiting(true);
    try {
      const response = await postJson<{ status: AdaptionDatasetStatus }>(
        `/api/adaption/datasets/${encodeURIComponent(job.id)}/wait`,
        { timeoutSeconds: 120 },
      );
      setDatasetStatus(response.status);
      if (!TERMINAL_STATUSES.includes(response.status.status)) {
        setNotice("Adaption is still working on this dataset. Check again in a moment.");
      } else {
        setNotice(null);
      }
    } catch (caught) {
      reportError(caught, "The Adaption call timed out or failed. The job may still be running.");
    } finally {
      setWaiting(false);
    }
  }

  async function download(format: AdaptionDownloadFormat) {
    if (!job) return;
    setError(null);
    setDownloading(format);
    try {
      const response = await fetch(
        `/api/adaption/datasets/${encodeURIComponent(job.id)}/download?format=${format}`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new ApiRequestError(
          body?.error ?? `Adaption refused the download (HTTP ${response.status}).`,
          response.status,
        );
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `adaption-${job.id}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice(`Downloaded the dataset as ${format.toUpperCase()}.`);
    } catch (caught) {
      reportError(caught, "The dataset download failed.");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-6">
      <Alert
        tone={status.configured && service.reachable ? "info" : "warning"}
        title={status.configured && service.reachable ? "Adaption is reachable" : "Adaption is not ready"}
      >
        {status.configured && service.reachable ? (
          <p>
            The bridge service is running and an API key is configured, so dataset jobs are submitted
            to <span className="font-mono">{status.apiBaseUrl}</span>.
          </p>
        ) : (
          <ul className="space-y-1">
            {!service.reachable ? (
              <li>
                The bridge service is not reachable at{" "}
                <span className="font-mono">{status.serviceUrl}</span>. Start it with{" "}
                <code className="rounded bg-black/40 px-1 py-0.5 font-mono">
                  npm run adaption:serve
                </code>
                . {service.detail ?? ""}
              </li>
            ) : null}
            {!status.configured ? (
              <li>
                {status.reason} Add it to your{" "}
                <code className="rounded bg-black/40 px-1 py-0.5 font-mono">.env</code> and restart the
                bridge.
              </li>
            ) : null}
            <li>Until both conditions hold, Adaption actions are disabled — nothing is simulated.</li>
          </ul>
        )}
      </Alert>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Card>
          <CardHeader
            title="Dataset brief"
            description="Adaption generates rows from this brief. It is built from your saved canon, and you can edit it before submitting."
          />

          <div className="space-y-4">
            <Field
              label="Dataset name"
              htmlFor="adaption-name"
              required
              error={!nameValid && name.length > 0 ? "Use at least 3 characters." : undefined}
              hint="A label for this dataset in your Adaption project."
            >
              <Input
                id="adaption-name"
                value={name}
                maxLength={120}
                disabled={busy}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>

            <Field
              label="Dataset details"
              htmlFor="adaption-prompt"
              required
              hint={`${prompt.trim().length}/12000 characters (minimum 80). Generated from ${brief.counts.characters} characters, ${brief.counts.powerRules} power rules, ${brief.counts.storyArcs} arcs and ${brief.counts.canonFacts} canon facts.`}
              error={!promptValid && prompt.length > 0 ? "Use between 80 and 12000 characters." : undefined}
            >
              <Textarea
                id="adaption-prompt"
                rows={16}
                value={prompt}
                maxLength={12000}
                disabled={busy}
                onChange={(event) => setPrompt(event.target.value)}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Rows"
                htmlFor="adaption-rows"
                required
                hint="Between 5 and 5000 rows."
                error={!rowsValid && rowsText.length > 0 ? "Enter a whole number from 5 to 5000." : undefined}
              >
                <Input
                  id="adaption-rows"
                  type="number"
                  min={5}
                  max={5000}
                  value={rowsText}
                  disabled={busy}
                  onChange={(event) => setRowsText(event.target.value)}
                />
              </Field>

              <Field label="Dataset shape" htmlFor="adaption-training-type">
                <Select
                  id="adaption-training-type"
                  value={trainingType}
                  disabled={busy}
                  onChange={(event) =>
                    setTrainingType(event.target.value as (typeof ADAPTION_TRAINING_TYPES)[number])
                  }
                >
                  {ADAPTION_TRAINING_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {TRAINING_TYPE_LABELS[value] ?? value}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => submit(true)}
                loading={estimating}
                disabled={!canSubmit}
              >
                <Gauge aria-hidden="true" className="h-4 w-4" />
                Estimate cost
              </Button>
              <Button
                type="button"
                onClick={() => submit(false)}
                loading={generating}
                disabled={!canSubmit}
              >
                <Sparkles aria-hidden="true" className="h-4 w-4" />
                Generate dataset
              </Button>
            </div>

            {error ? (
              <Alert tone="error" onRetry={() => submit(false)}>
                {error}
              </Alert>
            ) : null}
            {notice ? <Alert tone="info">{notice}</Alert> : null}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Adaption status" description="Live configuration of the integration." />
            <FieldList
              items={[
                {
                  label: "API key",
                  value: status.configured ? "Configured" : "Not configured",
                },
                { label: "Bridge service", value: service.reachable ? "Reachable" : "Not reachable" },
                {
                  label: "SDK",
                  value: service.sdkVersion
                    ? `${status.sdkPackage} ${service.sdkVersion}`
                    : `${status.sdkPackage} (version unknown)`,
                },
                { label: "Adaption API", value: <span className="font-mono text-xs">{status.apiBaseUrl}</span> },
              ]}
            />
          </Card>

          <Card>
            <CardHeader title="Cost estimate" description="Adaption prices the request without generating rows." />
            {estimate ? (
              <FieldList
                items={[
                  { label: "Requested rows", value: estimate.rows ?? rows },
                  {
                    label: "Estimated credits",
                    value: estimate.estimatedCredits ?? "Not reported",
                  },
                  {
                    label: "Available credits",
                    value: estimate.availableCredits ?? "Not reported",
                  },
                  {
                    label: "Domains",
                    value: estimate.domains.length > 0 ? estimate.domains.join(", ") : "Inferred from the brief",
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-slate-400">
                No estimate yet. Pricing is indicative and billed on the post-expansion row count.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Dataset job"
              description="Submitted to Adaption. Progress is reported by the Adaption API."
              action={
                job ? (
                  <Badge tone={datasetStatus ? STATUS_TONES[datasetStatus.status] : "neutral"}>
                    {datasetStatus ? STATUS_LABELS[datasetStatus.status] : job.status ? STATUS_LABELS[job.status] : "Submitted"}
                  </Badge>
                ) : null
              }
            />

            {job ? (
              <div className="space-y-4">
                <FieldList
                  items={[
                    { label: "Dataset id", value: <span className="font-mono text-xs">{job.id}</span> },
                    { label: "Name", value: job.name },
                    { label: "Requested rows", value: job.rows ?? rows },
                    { label: "Rows reported", value: datasetStatus?.rowCount ?? "Not reported yet" },
                  ]}
                />

                {datasetStatus?.progress ? (
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        {datasetStatus.progress.percent ?? 0}%
                        {datasetStatus.progress.processedRows !== null
                          ? ` · ${datasetStatus.progress.processedRows}/${datasetStatus.progress.totalRows ?? "?"} rows`
                          : ""}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-[width]"
                        style={{ width: `${Math.min(Math.max(datasetStatus.progress.percent ?? 0, 0), 100)}%` }}
                      />
                    </div>
                  </div>
                ) : null}

                {datasetStatus?.error ? (
                  <Alert tone="error" title="Adaption reported a failure">
                    {datasetStatus.error.message}
                    {datasetStatus.error.code ? ` (${datasetStatus.error.code})` : ""}
                  </Alert>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={checkStatus}
                    loading={checking}
                    disabled={waiting}
                  >
                    <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                    Check status
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={waitForCompletion}
                    loading={waiting}
                    disabled={checking || canDownload}
                  >
                    Wait until finished
                  </Button>
                </div>

                {canDownload ? (
                  <div className="space-y-2 border-t border-white/5 pt-4">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      <Database aria-hidden="true" className="h-3.5 w-3.5" />
                      Download rows
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ADAPTION_DOWNLOAD_FORMATS.map((format) => (
                        <Button
                          key={format}
                          type="button"
                          size="sm"
                          variant={format === "jsonl" ? "primary" : "secondary"}
                          onClick={() => download(format)}
                          loading={downloading === format}
                          disabled={downloading !== null && downloading !== format}
                        >
                          <Download aria-hidden="true" className="h-3.5 w-3.5" />
                          {format.toUpperCase()}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                No dataset submitted yet. Generating will create a real Adaption job — the rows are
                produced by Adaption, not by this app.
              </p>
            )}
          </Card>

          {waiting ? (
            <div role="status" className="studio-card flex items-center gap-3 p-4 text-sm text-slate-400">
              <Spinner />
              Waiting for Adaption to finish this dataset…
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
