import { afterEach, describe, expect, it, vi } from "vitest";

import {
  checkAdaptionServiceHealth,
  getAdaptionDatasetStatus,
  inventAdaptionDataset,
  listAdaptionDatasets,
} from "@/lib/adaption/client";
import { AdaptionError } from "@/lib/adaption/errors";

/**
 * The bridge is an external boundary, so these tests pin the contract that
 * matters most: a failure is reported as a failure. Nothing here returns
 * invented rows when the bridge is down, unconfigured, or erroring.
 */

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("inventAdaptionDataset", () => {
  it("forwards the brief to the bridge and maps the response", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      jsonResponse({
        estimate: false,
        id: "ds_123",
        name: "The Clockwork Veil narrative dataset",
        training_type: "instruction_dataset",
        domains: ["creative_writing"],
        subdomains: ["narrative"],
        rows: 25,
        status: "running",
        created_at: "2026-11-13T10:00:00Z",
        estimated_credits: 12.5,
        available_credits: 900,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await inventAdaptionDataset({
      name: "The Clockwork Veil narrative dataset",
      datasetPrompt: "A long enough dataset brief for the test payload.",
      rows: 25,
      trainingType: "instruction_dataset",
      estimate: false,
    });

    expect(result.id).toBe("ds_123");
    expect(result.rows).toBe(25);
    expect(result.status).toBe("running");
    expect(result.estimatedCredits).toBe(12.5);
    expect(result.availableCredits).toBe(900);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/datasets/invent");
    expect(init.method).toBe("POST");
    const sent = JSON.parse(String(init.body));
    expect(sent.dataset_prompt).toBe("A long enough dataset brief for the test payload.");
    expect(sent.rows).toBe(25);
    expect(sent.training_type).toBe("instruction_dataset");
  });

  it("reports a missing credential instead of returning a dataset", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: "ADAPTION_API_KEY is not set, so no Adaption request can be made.",
            kind: "not_configured",
            detail: "Add ADAPTION_API_KEY to the repo .env file.",
          },
          503,
        ),
      ),
    );

    await expect(
      inventAdaptionDataset({
        name: "Dataset",
        datasetPrompt: "A long enough dataset brief for the test payload.",
        rows: 5,
        trainingType: "instruction_dataset",
        estimate: false,
      }),
    ).rejects.toMatchObject({
      name: "AdaptionError",
      kind: "not_configured",
      status: 503,
    });
  });

  it("reports an unreachable bridge as a service error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );

    const error = await inventAdaptionDataset({
      name: "Dataset",
      datasetPrompt: "A long enough dataset brief for the test payload.",
      rows: 5,
      trainingType: "instruction_dataset",
      estimate: false,
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AdaptionError);
    expect((error as AdaptionError).kind).toBe("service_unavailable");
    expect((error as AdaptionError).detail).toContain("adaption:serve");
  });
});

describe("checkAdaptionServiceHealth", () => {
  it("never throws when the bridge is not running", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );

    const health = await checkAdaptionServiceHealth();
    expect(health.reachable).toBe(false);
    expect(health.configured).toBe(false);
    expect(health.detail).toBeTruthy();
  });

  it("reports configuration from the bridge health payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          ok: true,
          configured: true,
          baseUrl: "https://api.prod.adaptionlabs.ai",
          sdkPackage: "adaption",
          sdkVersion: "0.19.0",
          sdkImportError: null,
          detail: null,
        }),
      ),
    );

    const health = await checkAdaptionServiceHealth();
    expect(health.reachable).toBe(true);
    expect(health.configured).toBe(true);
    expect(health.sdkVersion).toBe("0.19.0");
  });
});

describe("getAdaptionDatasetStatus", () => {
  it("maps progress and error data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          dataset_id: "ds_123",
          status: "failed",
          row_count: 25,
          progress: { percent: 40, processed_rows: 10, total_rows: 25 },
          error_data: { message: "Upstream generation failed.", code: "E0100", level: "error" },
        }),
      ),
    );

    const status = await getAdaptionDatasetStatus("ds_123");
    expect(status.datasetId).toBe("ds_123");
    expect(status.status).toBe("failed");
    expect(status.rowCount).toBe(25);
    expect(status.progress).toEqual({ percent: 40, processedRows: 10, totalRows: 25 });
    expect(status.error).toEqual({
      message: "Upstream generation failed.",
      code: "E0100",
      level: "error",
    });
  });

  it("returns null progress and error when the payload omits them", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ dataset_id: "ds_1", status: "running" })),
    );

    const status = await getAdaptionDatasetStatus("ds_1");
    expect(status.progress).toBeNull();
    expect(status.error).toBeNull();
    expect(status.rowCount).toBeNull();
  });
});

describe("listAdaptionDatasets", () => {
  it("maps the cursor page returned by the bridge", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          datasets: [
            {
              dataset_id: "ds_1",
              name: "First",
              status: "succeeded",
              row_count: 10,
              created_at: "2026-11-13T10:00:00Z",
            },
          ],
          nextCursor: "cursor_2",
        }),
      ),
    );

    const list = await listAdaptionDatasets({ limit: 20 });
    expect(list.datasets).toHaveLength(1);
    expect(list.datasets[0]?.datasetId).toBe("ds_1");
    expect(list.datasets[0]?.status).toBe("succeeded");
    expect(list.nextCursor).toBe("cursor_2");
  });

  it("tolerates an empty page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ datasets: [], nextCursor: null })));
    const list = await listAdaptionDatasets({});
    expect(list.datasets).toEqual([]);
  });
});
