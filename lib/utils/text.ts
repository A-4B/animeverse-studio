/**
 * List-like fields (strengths, weaknesses, abilities, counters, ...) are stored
 * as newline-separated text. These helpers keep the (de)serialisation in one
 * place so both the UI and the AI context builder agree on the format.
 */

export function toLines(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/\r?\n|;\s*/)
    .map((line) => line.replace(/^[-*•\d.\s]+/, "").trim())
    .filter((line) => line.length > 0);
}

export function fromLines(lines: string[]): string {
  return lines.map((line) => line.trim()).filter(Boolean).join("\n");
}

export function truncate(value: string, max: number): string {
  const clean = value.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/**
 * Collapses a long free-text block down to a budget, keeping whole lines
 * where possible. Used to keep prompts inside a predictable size.
 */
export function compactBlock(value: string | null | undefined, max: number): string {
  if (!value) return "";
  const clean = value.trim();
  if (clean.length <= max) return clean;

  const lines = toLines(clean);
  const kept: string[] = [];
  let used = 0;
  for (const line of lines) {
    if (used + line.length + 1 > max) break;
    kept.push(line);
    used += line.length + 1;
  }

  if (kept.length > 0) return kept.join("\n");
  return truncate(clean, max);
}

export function countWords(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}
