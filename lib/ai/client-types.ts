import type { AiIntent, AiTask, LoreCheckResult, TaskResultMap } from "@/lib/ai/schemas";
import type { AiMeta } from "@/lib/ai/types";

/**
 * Client-safe descriptions of what the AI routes return.
 *
 * Only types live here (no Prisma, no provider code), so client components can
 * import them without pulling server modules into the browser bundle.
 */

export interface AssistResponse {
  task: AiTask;
  intent: AiIntent;
  data: TaskResultMap[AiTask];
  meta: AiMeta;
}

export interface LoreResponse {
  data: LoreCheckResult;
  meta: AiMeta;
  usedEntries: { id: string; title: string; category: string }[];
}
