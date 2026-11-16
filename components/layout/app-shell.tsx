import Link from "next/link";
import { Sparkles } from "lucide-react";

import { NavLink } from "@/components/layout/nav-link";
import { Badge } from "@/components/ui/badge";
import { getAdaptionPublicStatus } from "@/lib/adaption/config";
import { getAiPublicStatus } from "@/lib/ai/config";

/**
 * Application shell: persistent navigation, product identity, and an always
 * visible indicator of whether AI responses are live or locally simulated.
 *
 * The demo-mode banner exists so the prototype can never be mistaken for a
 * live-model demo when no API key is configured.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const status = getAiPublicStatus();
  const adaption = getAdaptionPublicStatus();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600/20 text-violet-300 ring-1 ring-violet-400/30">
              <Sparkles aria-hidden="true" className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              AnimeVerse <span className="text-violet-300">Studio</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1">
            <NavLink href="/" exact>
              Dashboard
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span
              className="hidden sm:inline-flex"
              title={
                adaption.configured
                  ? `Adaption integration configured · ${adaption.apiBaseUrl}`
                  : (adaption.reason ?? "Adaption integration is not configured.")
              }
            >
              <Badge tone={adaption.configured ? "sky" : "neutral"}>
                {adaption.configured ? "Adaption ready" : "Adaption off"}
              </Badge>
            </span>
            <Badge tone={status.mode === "live" ? "emerald" : "amber"}>
              {status.mode === "live" ? `Live AI · ${status.providerLabel}` : "Demo mode"}
            </Badge>
          </div>
        </div>
      </header>

      {status.mode === "demo" ? (
        <div className="border-b border-amber-400/20 bg-amber-500/10">
          <p className="mx-auto w-full max-w-6xl px-4 py-2 text-xs leading-relaxed text-amber-100 sm:px-6">
            <span className="font-semibold">Demo mode — no model is called.</span> All AI suggestions
            come from a local, deterministic sample generator so the app stays fully usable offline.
            Add <code className="rounded bg-black/40 px-1 py-0.5 font-mono">GEMINI_API_KEY</code> or{" "}
            <code className="rounded bg-black/40 px-1 py-0.5 font-mono">OPENAI_API_KEY</code> to your{" "}
            <code className="rounded bg-black/40 px-1 py-0.5 font-mono">.env</code> to switch to live AI.
          </p>
        </div>
      ) : null}

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-white/5">
        <p className="mx-auto w-full max-w-6xl px-4 py-6 text-xs text-slate-500 sm:px-6">
          AnimeVerse Studio · GeNarrative Clash 2026 · original content only. AI proposes, you decide —
          nothing is saved to your canon without an explicit action.
        </p>
      </footer>
    </div>
  );
}
