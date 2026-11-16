# AnimeVerse Studio

**Build worlds. Forge characters. Keep your canon.**

An AI-assisted creative workspace for designing **original** anime-inspired
universes. The AI is a collaborator, not the author: it proposes, and the human
creator decides what becomes canon. Nothing the AI produces is ever saved
automatically.

This repository is the **pre-hackathon 50% MVP** for GeNarrative Clash 2026
(theme: *Where GenAI meets human creativity*). It is a complete, runnable,
persistent application — not a prototype or a mockup.

---


## 1. The problem it solves

Building an anime-style universe means holding dozens of interlocking facts in
your head at once: who a character is, what a power costs, how the world rules
interact, and whether the scene you just wrote quietly contradicts page one.
Generic AI chat tools can generate text, but they don't know *your* canon, they
happily contradict it, and they blur the line between a suggestion and a
decision you've made.

AnimeVerse Studio gives an individual creator one workspace where the world's
canon is **structured, saved, and checked** — and where generative AI helps
without ever taking the pen.

## 2. How it supports human creativity

- **The creator is the final authority.** AI output is always badged as a
  suggestion and is never written to the database on its own. Accepting an idea
  takes an explicit click, and even then you review it in the form before saving.
- **A real canon, not a chat log.** Universes, characters, power rules, story
  arcs and canon facts are first-class records you can edit and revisit.
- **A collaborator, not an oracle.** The AI is given only *your* saved canon as
  context, is told to respect it, and must explain the trade-off behind every
  power or plot suggestion.
- **An honest consistency checker.** The Lore Guardian compares new text against
  saved canon and cites the exact facts it used — while stating plainly that it
  is editorial assistance, not an infallible truth detector.
- **Originality by construction.** All sample content is original, and the
  prompts forbid reproducing protected material or imitating a named artist.

## 3. What is implemented in the pre-hackathon 50%

| Area | Status |
| --- | --- |
| Responsive app shell, navigation, dashboard with empty state + demo universe | ✅ |
| Full CRUD for Universe, Character, PowerRule, StoryArc, CanonFact | ✅ persisted to SQLite |
| Universe workspace with Overview / Characters / Power System / Story / Lore Guardian tabs | ✅ |
| AI Co-Creator (universe, character, power system, story arc) with 6 intents | ✅ live model **or** offline demo |
| Lore Guardian v1 — structured consistency check against saved canon | ✅ |
| Demo mode with no API key, deterministic, always labelled | ✅ |
| Server-side Zod validation on every write, plus loading / error / empty states | ✅ |
| Original seed content ("The Clockwork Veil") | ✅ |
| Optional **Adaption** integration — canon → original narrative dataset, and co-creator generation via the same key (through a local Python bridge) | ⚙️ implemented; needs the bridge running (see §12) |
| Unit tests, typecheck, lint, production build | ✅ all green |

## 4. What is reserved for the offline sprint

Deliberately **not** built, and **not** faked with placeholder buttons: image &
portrait generation, storyboard/manga panels, relationship graph, embeddings /
vector search, PDF export, multi-user collaboration, version history &
branching, voice/music, advanced lore analysis, and production hardening.
The full plan, with the exact integration point for each, is in
[`docs/SPRINT_BACKLOG.md`](./docs/SPRINT_BACKLOG.md).

## 5. Tech stack & architecture

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS ·
Lucide React · Prisma 6 + SQLite · Zod · Vitest. AI runs server-side behind a
provider abstraction (Google Gemini preferred, OpenAI as a clean second adapter,
demo mode as the offline fallback). The optional Adaption integration adds a
loopback-only **Python 3 + FastAPI** bridge (`services/adaption/`) because the
Adaption SDK is Python-only — see §12.

A full architecture description lives in
[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), and a codebase-generated
technical report is in [`OUTPUT.md`](./OUTPUT.md).

## 6. Screenshots

> Add screenshots after running the app locally (see §7). Suggested captures:

| # | Screen | File to add |
| --- | --- | --- |
| 1 | Dashboard with the seeded universe and empty state | `docs/screenshots/01-dashboard.png` |
| 2 | Universe workspace overview with tabs | `docs/screenshots/02-workspace.png` |
| 3 | Character Forge with the AI Co-Creator panel | `docs/screenshots/03-character-forge.png` |
| 4 | Power System editor showing cost & limitations | `docs/screenshots/04-power-system.png` |
| 5 | Story Architect with ordered arcs | `docs/screenshots/05-story.png` |
| 6 | Lore Guardian flagging a contradiction | `docs/screenshots/06-lore-guardian.png` |
| 7 | Demo-mode banner + "AI suggestion" labels | `docs/screenshots/07-demo-mode.png` |

Run `npm run dev`, visit each route, and capture at desktop and mobile widths.

## 7. Prerequisites & exact local setup

Requires **Node.js ≥ 20** (built and verified on Node 24) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux

# 3. Generate the Prisma client, apply migrations and seed the demo universe
npm run setup

# 4. Start the app
npm run dev
```

Open <http://localhost:3000>.

## 8. Database setup

The MVP uses SQLite at `prisma/dev.db` (path from `DATABASE_URL`).

| Command | Purpose |
| --- | --- |
| `npm run db:generate` | Regenerate the Prisma client. |
| `npm run db:migrate` | Create/apply a dev migration. |
| `npm run db:deploy` | Apply committed migrations (used by `setup`). |
| `npm run db:seed` | Reset and recreate the demo universe (idempotent). |
| `npm run db:reset` | Drop, re-migrate and re-seed. |
| `npm run db:studio` | Browse the data in Prisma Studio. |

## 9. Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | SQLite database path (relative to `./prisma`). |
| `AI_PROVIDER` | `auto` | `auto` \| `gemini` \| `openai` \| `adaption` \| `demo`. |
| `GEMINI_API_KEY` | — | Google Gemini key. `GOOGLE_API_KEY` is accepted as an alias. |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model id. |
| `OPENAI_API_KEY` | — | OpenAI key. |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model id. |
| `AI_TIMEOUT_MS` | `30000` | Hard timeout for one model call. Raise it (~`120000`) when using Adaption, which generates through the local bridge. |
| `AI_MAX_INPUT_CHARS` | `4000` | Max creator-supplied free text per field. |
| `ADAPTION_API_KEY` | — | Adaption key. Selects Adaption as the AI provider **and** is the credential the Python bridge uses for dataset jobs (read by the bridge only). |
| `ADAPTION_MODEL` | `auto` | Adaption model id. Prefer a **non-reasoning** model (e.g. `deepseek-v4-flash`); `auto` picks your account's first model, which may be a reasoning model that returns empty output. |
| `ADAPTION_BASE_URL` | `https://api.prod.adaptionlabs.ai` | Override the Adaption API host. |
| `ADAPTION_SERVICE_URL` | `http://127.0.0.1:8787` | Where the Next.js server reaches the local bridge. |
| `ADAPTION_TIMEOUT_MS` | `120000` | Bridge timeout for a single Adaption call. |
| `ADAPTION_MAX_RETRIES` | `2` | Bridge retries on transient failures. |
| `ADAPTION_SERVICE_HOST` / `_PORT` | `127.0.0.1` / `8787` | Bridge bind address (loopback by default). |

Never commit real keys — `.env` is git-ignored, `.env.example` is the template.

## 10. Running in demo mode

With an empty `.env`, the app runs in **demo mode automatically**. Every AI
surface produces deterministic, locally generated, clearly-labelled sample
content, and the Lore Guardian runs a real offline rule-based check. A banner in
the header states the current mode at all times, and each AI response carries a
**"Simulated output · no model was called"** line. You can also force it with
`AI_PROVIDER="demo"`.

## 11. Configuring the live AI provider

Add one key to `.env` and restart — `AI_PROVIDER="auto"` resolves
Gemini → OpenAI → Adaption → demo:

```dotenv
GEMINI_API_KEY="your-key-here"     # from https://aistudio.google.com/app/apikey
```

or

```dotenv
OPENAI_API_KEY="your-key-here"     # from https://platform.openai.com/api-keys
```

or, to drive story generation and idea-founding through the competition's
Adaption stack (see §12 for the bridge it needs):

```dotenv
ADAPTION_API_KEY="your-key-here"   # from https://adaptionlabs.ai/app/settings?tab=api_keys
```

Force a provider with `AI_PROVIDER="gemini"`, `"openai"` or `"adaption"`. Keys
are read **only** on the server; the browser never receives them.

## 12. Optional: the Adaption integration

AnimeVerse Studio can compile a universe's **saved canon** into an original
narrative dataset brief and submit it to [Adaption](https://adaptionlabs.ai)
(the competition-mandated technology, whose SDK is Python-only). The feature is
**optional and off by default**: with no credential, the Adaption tab, the API
routes and the shell badge all stay visible but disabled, and nothing is
simulated.

**How it works.** A loopback-only Python FastAPI bridge (`services/adaption/`)
is the *only* process that imports the `adaption` SDK and the *only* place the
`ADAPTION_API_KEY` is read. The Next.js server talks to the bridge over
`http://127.0.0.1:8787`; the browser only ever talks to `/api/adaption/**`.

**Adaption also powers the co-creator.** The same key can serve the core
creative workflow: with `ADAPTION_API_KEY` set and the bridge running, the AI
Co-Creator (universe / character / power / story ideas) and the live Lore
Guardian generate through the bridge instead of Gemini or OpenAI. Select it with
`AI_PROVIDER="adaption"` or let `auto` fall through to it. The key still never
reaches the browser — `lib/ai/providers/adaption.ts` speaks only to the loopback
bridge, exactly like the dataset path.

**Pick a non-reasoning model.** `ADAPTION_MODEL` controls which Adaption model
answers. Reasoning models (e.g. `glm-5.3-flash`, which `auto` resolves to first
on some accounts) can spend the whole output budget on hidden reasoning and
return an empty, `incomplete` response — which surfaces as a generation failure,
not a slow answer. `deepseek-v4-flash` is verified working; the other
non-reasoning models on the account (`gemma-4-26b-a4b-it`, `gemma-4-31b-it`,
`qwen3.8-27b`) also complete. The bridge reads `ADAPTION_MODEL` from the same
`.env` as the web app, so the choice still applies if the web process asks for a
model without naming one (restart the bridge to pick up a change).

**Workflow (in the app):** open a universe → **Adaption** tab → review the
canon-grounded brief → **Estimate** (credits) → **Generate** → poll / wait →
**Download** (JSONL · CSV · JSON · Parquet).

**To enable it:**

```bash
# 1. Install the bridge's Python dependencies
python -m pip install -r services/adaption/requirements.txt   # or: npm run adaption:install

# 2. Add your key to .env
#    ADAPTION_API_KEY="..."

# 3. Run the bridge (terminal 1) and the app (terminal 2)
npm run adaption:serve
npm run dev
```

Requires Python 3.9+ and network access to the Adaption API. Server-side only —
the key is never sent to the browser (see §9).

> **Status: text generation live-verified; dataset job pending.** With a real
> `ADAPTION_API_KEY` and the bridge running, the co-creator / text-generation
> path was confirmed live (`POST /responses` → `{"text":"PONG","model":
> "glm-5.3-flash","status":"completed"}`; `GET /health` → `configured:true`,
> `sdkVersion 0.19.0`). The failure paths are exercised too (missing key → `503
> not_configured`; bridge down → `503 service_unavailable`; invalid input →
> `400`). Still not executed here: an end-to-end `datasets.invent` job — see
> [`OUTPUT.md`](./OUTPUT.md) §14.7 for the exact remaining steps.

## 13. Known limitations

- **Single-user, local-first.** There is no authentication or ownership; anyone
  with the running instance can edit any universe. This is intentional for the
  MVP. (The schema already models a `universeId` on every child, which is where
  per-universe access control would attach.)
- **Keyword retrieval, not RAG.** The Lore Guardian v1 uses transparent
  keyword-overlap scoring, not embeddings or a vector store. Advanced retrieval
  is a documented, isolated upgrade (`lib/ai/retrieval.ts`).
- **The Lore Guardian is heuristic.** In live mode it is an LLM comparison; in
  demo mode it is a deterministic keyword/negation/quantity/entity analyser. It
  finds wording-level conflicts and cannot judge subtle thematic contradictions.
- **List fields are newline-separated text,** not JSON arrays, for SQLite
  portability to PostgreSQL.
- **No storyboard/image/export/collaboration features** — see §4.
- **The Adaption integration needs its own Python runtime.** The bridge
  (`services/adaption/`) must be installed and running, and a key supplied, for
  dataset generation **and** for co-creator / Lore Guardian generation through
  Adaption. With the bridge down, Adaption calls fail closed (`503`) rather than
  silently falling back (see §12).
- **Demo content is intentionally obvious sample material.** It is labelled as
  such everywhere and is never presented as a live model response.

## 14. Team contributions

> Fill in before submission — do not invent names.

| Member | Role | Areas |
| --- | --- | --- |
| _(name)_ | _(role)_ | _(e.g. data layer + API)_ |
| _(name)_ | _(role)_ | _(e.g. UI + design system)_ |
| _(name)_ | _(role)_ | _(e.g. AI service + prompts)_ |

## 15. Originality note

Every piece of content in this repository — including the seed universe, its
characters, and the demo-mode samples — was written for this project. It uses
broad genre conventions only; no characters, names, designs, dialogue, settings
or plotlines are taken from any existing anime, manga, game or novel, and the
prompts explicitly forbid imitating a named living artist or a specific
franchise's visual style.

## 16. npm scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on :3000. |
| `npm run build` | Production build (also type-checks and lints). |
| `npm run start` | Serve the production build. |
| `npm run lint` | ESLint (`next/core-web-vitals` + `next/typescript`). |
| `npm run typecheck` | `tsc --noEmit` under `strict` mode. |
| `npm run test` | Vitest unit suite (`tests/**/*.test.ts`). |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run setup` | `prisma generate` → `migrate deploy` → `db seed`. |
| `npm run verify` | typecheck + test + build — the one-command gate. |
| `npm run adaption:install` | Install the Python bridge's dependencies (`pip install -r services/adaption/requirements.txt`). |
| `npm run adaption:serve` | Start the Adaption bridge on `127.0.0.1:8787`. |

## 17. Screens & project structure

| Route | Screen |
| --- | --- |
| `/` | Dashboard — empty state or your universes, with "New universe". |
| `/universes/new` | Create a universe (form only — AI needs a saved universe to ground its suggestions, so the co-creator lives in the workspace/edit screens). |
| `/universe/[id]` | Workspace **Overview** — counts and world foundation. |
| `/universe/[id]/edit` | Edit universe + danger-zone delete. |
| `/universe/[id]/characters` (+ `/new`, `/[characterId]`, `/edit`) | Character Forge. |
| `/universe/[id]/powers` (+ `/new`, `/[ruleId]`, `/edit`) | Power System editor. |
| `/universe/[id]/story` (+ `/new`, `/[arcId]`, `/edit`) | Story Architect (ordered arcs). |
| `/universe/[id]/lore` | Lore Guardian + Canon Fact manager. |
| `/universe/[id]/adaption` | Adaption — canon-grounded dataset brief, estimate / generate / track / download (needs the bridge + key; see §12). |

```
app/                 Next.js App Router — pages, workspace routes, API routes
components/          UI primitives + feature components (client & server)
  adaption/          the Adaption dataset panel
lib/
  ai/                provider abstraction, prompts, schemas, retrieval, demo, service
  adaption/          server-only bridge client, config, brief renderer, errors
  api/               shared HTTP helpers (envelope + error mapping)
  client/            browser-side fetch helpers
  db/                Prisma client, read queries, guards
  utils/             text, hash, format, cn
  validation/        Zod schemas (the server-side write boundary)
services/adaption/   optional Python FastAPI bridge over the Adaption SDK
prisma/              schema, migrations, seed
tests/               Vitest unit tests
docs/                architecture, backlog, demo script
```

Deeper explanation: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).
Guided walkthrough: [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md).

## 18. Verification

```bash
npm run verify   # typecheck + unit tests + production build
```

All three pass on a clean checkout after `npm run setup`.
#   a n i m e v e r s e - s t u d i o 
 
 
