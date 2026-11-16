import { cn } from "@/lib/utils/cn";

export type BadgeTone = "neutral" | "violet" | "amber" | "emerald" | "rose" | "sky";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-white/10 bg-white/5 text-slate-300",
  violet: "border-violet-400/30 bg-violet-500/15 text-violet-200",
  amber: "border-amber-400/30 bg-amber-500/15 text-amber-200",
  emerald: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
  rose: "border-rose-400/30 bg-rose-500/15 text-rose-200",
  sky: "border-sky-400/30 bg-sky-500/15 text-sky-200",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
