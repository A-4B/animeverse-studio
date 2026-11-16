import { describe, expect, it } from "vitest";

import { AdaptionError, adaptionErrorKindFromBridge, isAdaptionError } from "@/lib/adaption/errors";

describe("AdaptionError", () => {
  it("derives a status from the error kind", () => {
    expect(new AdaptionError("x", "not_configured").status).toBe(503);
    expect(new AdaptionError("x", "service_unavailable").status).toBe(503);
    expect(new AdaptionError("x", "timeout").status).toBe(504);
    expect(new AdaptionError("x", "upstream_error").status).toBe(502);
    expect(new AdaptionError("x", "rate_limited").status).toBe(429);
    expect(new AdaptionError("x", "not_found").status).toBe(404);
    expect(new AdaptionError("x", "invalid_request").status).toBe(400);
  });

  it("lets an explicit status win over the kind default", () => {
    expect(new AdaptionError("x", "invalid_request", { status: 422 }).status).toBe(422);
  });

  it("keeps the optional upstream detail", () => {
    const error = new AdaptionError("nope", "upstream_error", { detail: "401 unauthorized" });
    expect(error.detail).toBe("401 unauthorized");
    expect(error.detail).not.toBeNull();
  });

  it("defaults detail to null when not provided", () => {
    expect(new AdaptionError("nope", "timeout").detail).toBeNull();
  });

  it("is identifiable at runtime", () => {
    expect(isAdaptionError(new AdaptionError("x", "timeout"))).toBe(true);
    expect(isAdaptionError(new Error("x"))).toBe(false);
  });
});

describe("adaptionErrorKindFromBridge", () => {
  it("maps every bridge kind onto the client vocabulary", () => {
    expect(adaptionErrorKindFromBridge("not_configured")).toBe("not_configured");
    expect(adaptionErrorKindFromBridge("sdk_missing")).toBe("service_unavailable");
    expect(adaptionErrorKindFromBridge("timeout")).toBe("timeout");
    expect(adaptionErrorKindFromBridge("network_error")).toBe("upstream_error");
    expect(adaptionErrorKindFromBridge("authentication_failed")).toBe("upstream_error");
    expect(adaptionErrorKindFromBridge("permission_denied")).toBe("upstream_error");
    expect(adaptionErrorKindFromBridge("conflict")).toBe("upstream_error");
    expect(adaptionErrorKindFromBridge("rate_limited")).toBe("rate_limited");
    expect(adaptionErrorKindFromBridge("not_found")).toBe("not_found");
    expect(adaptionErrorKindFromBridge("invalid_request")).toBe("invalid_request");
  });

  it("falls back to a generic upstream error for unknown or missing kinds", () => {
    expect(adaptionErrorKindFromBridge(undefined)).toBe("upstream_error");
    expect(adaptionErrorKindFromBridge("something_new")).toBe("upstream_error");
  });
});
