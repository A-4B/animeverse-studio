import { Spinner } from "@/components/ui/alert";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/50 px-4 py-6 text-sm text-slate-400"
    >
      <Spinner />
      Loading your studio…
    </div>
  );
}
