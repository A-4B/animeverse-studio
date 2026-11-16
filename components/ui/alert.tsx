import { AlertTriangle, CheckCircle2, Info, Loader2, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export type AlertTone = "info" | "success" | "warning" | "error";

const TONES: Record<AlertTone, { wrap: string; icon: React.ReactNode }> = {
  info: {
    wrap: "border-sky-400/25 bg-sky-500/10 text-sky-100",
    icon: <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />,
  },
  success: {
    wrap: "border-emerald-400/25 bg-emerald-500/10 text-emerald-100",
    icon: <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />,
  },
  warning: {
    wrap: "border-amber-400/25 bg-amber-500/10 text-amber-100",
    icon: <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />,
  },
  error: {
    wrap: "border-rose-400/30 bg-rose-500/10 text-rose-100",
    icon: <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />,
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  onRetry,
  retryLabel = "Retry",
  className,
}: {
  tone?: AlertTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  const config = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-2.5 rounded-lg border p-3 text-sm", config.wrap, className)}
    >
      {config.icon}
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className={cn("prose-lines", title ? "mt-1" : undefined)}>{children}</div> : null}
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-white/20 px-2.5 py-1 text-xs font-medium hover:bg-white/10"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            {retryLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      aria-hidden="true"
      className={cn("h-4 w-4 animate-spin text-current", className)}
    />
  );
}
