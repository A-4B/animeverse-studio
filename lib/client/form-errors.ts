import { ApiRequestError } from "@/lib/client/api";

/**
 * Normalises an API failure into "one message for the banner" plus
 * "one message per field", so forms can highlight the exact inputs the server
 * rejected instead of showing a single opaque error.
 */
export function describeFormFailure(error: unknown): {
  message: string;
  fields: Record<string, string>;
} {
  if (error instanceof ApiRequestError) {
    const fields: Record<string, string> = {};
    for (const [key, messages] of Object.entries(error.details ?? {})) {
      const first = messages?.[0];
      if (first) fields[key] = first;
    }
    if (error.status === 0) {
      return {
        message: "Could not reach the server. Check that `npm run dev` is running and retry.",
        fields,
      };
    }
    return { message: error.firstFieldMessage() ?? error.message, fields };
  }
  return {
    message: error instanceof Error ? error.message : "Something went wrong. Please retry.",
    fields: {},
  };
}
