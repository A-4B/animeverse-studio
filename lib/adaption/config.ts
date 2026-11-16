import type { AdaptionPublicStatus } from "@/lib/adaption/types";

/**
 * Server-only configuration for the Adaption integration.
 *
 * Resolves what the Next.js server needs to talk to the Python bridge. The API
 * key itself is never sent anywhere by this process: the bridge reads it from
 * the environment directly, so the credential stays in exactly one place.
 */

export const DEFAULT_ADAPTION_SERVICE_URL = "http://127.0.0.1:8787";
export const DEFAULT_ADAPTION_API_BASE_URL = "https://api.prod.adaptionlabs.ai";
export const DEFAULT_ADAPTION_TIMEOUT_MS = 120_000;
export const ADAPTION_SDK_PACKAGE = "adaption";

/**
 * Extra headroom added on top of the bridge's own SDK timeout, so a slow
 * Adaption call surfaces the bridge's own error (504) instead of the proxy
 * giving up first and swallowing the reason.
 */
export const ADAPTION_PROXY_TIMEOUT_HEADROOM_MS = 20_000;

function readPositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

/** Present only when a credential exists. Never returned to the browser. */
export function getAdaptionApiKey(): string | null {
  const key = process.env.ADAPTION_API_KEY?.trim();
  return key ? key : null;
}

export function getAdaptionServiceUrl(): string {
  return process.env.ADAPTION_SERVICE_URL?.trim() || DEFAULT_ADAPTION_SERVICE_URL;
}

export function getAdaptionApiBaseUrl(): string {
  return process.env.ADAPTION_BASE_URL?.trim() || DEFAULT_ADAPTION_API_BASE_URL;
}

/** Timeout the bridge applies to a single Adaption HTTP call. */
export function getAdaptionTimeoutMs(): number {
  return readPositiveInt(
    process.env.ADAPTION_TIMEOUT_MS,
    DEFAULT_ADAPTION_TIMEOUT_MS,
    5_000,
    900_000,
  );
}

/** Client-safe summary used by the integration status card and the shell badge. */
export function getAdaptionPublicStatus(): AdaptionPublicStatus {
  const configured = getAdaptionApiKey() !== null;

  return {
    configured,
    apiBaseUrl: getAdaptionApiBaseUrl(),
    serviceUrl: getAdaptionServiceUrl(),
    sdkPackage: ADAPTION_SDK_PACKAGE,
    reason: configured
      ? null
      : "ADAPTION_API_KEY is not set, so no dataset job can be submitted to Adaption.",
  };
}
