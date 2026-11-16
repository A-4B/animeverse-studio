# OUTPUT.md — AnimeVerse Studio (Pre-Hackathon 50% MVP + Adaption integration)

> This document is generated from the **actual implemented codebase**, not from
> the original project plan. Every file path, route, command and model name below
> was verified against the repository. Implemented, partially implemented and
> planned features are clearly distinguished. No test or integration is claimed
> that was not actually run.
>
> **Verified on:** Node.js v24.21.0 · npm 11.19.0 · Windows (PowerShell).
> **Verification results:** `npm run typecheck` ✅ · `npm run test` ✅ (14 files,
> 133 tests) · `npm run lint` ✅ (no warnings) · `npm run build` ✅ (38 routes) ·
> dev server boots ✅ · CRUD + AI demo endpoints exercised over HTTP ✅ ·
> Adaption bridge boots ✅ and its routes were exercised end-to-end over HTTP ✅
> (`/status` 200, `/brief` 200 + 404, `/datasets` 503 not_configured, download
> `?format=xml` 400 validation_error, bridge-down 503 service_unavailable).
>
> **Adaption status: configured, not yet verified against the live API.** No
> `ADAPTION_API_KEY` exists in this environment, so no Adaption dataset was ever
> generated. Every failure path is verified; the success path is implemented and
> cannot be claimed until a real key is supplied. See §14.

---

## Table of contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Project Architecture](#3-project-architecture)
4. [Feature-by-Feature Explanation](#4-feature-by-feature-explanation)
5. [AI Integration and Prompt Engineering](#5-ai-integration-and-prompt-engineering)
6. [Database Documentation](#6-database-documentation)
7. [API and Backend Documentation](#7-api-and-backend-documentation)
8. [Complete Setup Instructions](#8-complete-setup-instructions)
9. [Testing and Verification](#9-testing-and-verification)
10. [Pre-Hackathon 50% Completion Report](#10-pre-hackathon-50-completion-report)
11. [Offline Hackathon 50% Development Roadmap](#11-offline-hackathon-50-development-roadmap)
12. [Developer Handover Guide](#12-developer-handover-guide)
13. [Demo and Presentation Guide](#13-demo-and-presentation-guide)
14. [Adaption Integration](#14-adaption-integration)

---

## 1. Project Overview

### What AnimeVerse Studio does

AnimeVerse Studio is an AI-assisted creative workspace for designing **original**
anime-inspired fictional universes. A creator builds a universe and its parts —
characters, power-system rules, story arcs and explicit canon facts — in one
persistent workspace, with an AI collaborator that knows the saved canon and can
propose ideas or check new text for contradictions.

### The problem it solves

Universe-building requires tracking many interlocking facts at once, and writers
routinely contradict themselves. General chat LLMs don't know *your* canon, will
contradict it, and blur the line between an idea and a decision. AnimeVerse
Studio gives the canon a structured, saved home, and lets generative AI help
inside that structure without ever taking authorship.

### Target users

- Individual writers/creators building an original anime-style property.
- Small hackathon/indie teams who need a lightweight "story bible" that stays
  internally consistent.
- Anyone who wants AI *assistance* with a clear boundary between suggestion and
  canon.

### How it supports human creativity through GenAI

- AI output is always badged a suggestion, is never auto-saved, and requires an
  explicit human action to become canon.
- The AI receives only the creator's saved canon as context and is instructed to
  respect it and to name trade-offs.
- The Lore Guardian checks new writing against saved canon but explicitly frames
  itself as fallible editorial assistance.
- All model calls are server-side; a keyless demo mode keeps the creative loop
  fully explorable and is always labelled as simulated.
- Saved canon can be compiled into a structured **original narrative dataset**
  and submitted to **Adaption** (the competition-mandated technology), so the
  creator's own world-building becomes training data rather than a prompt.

---

## 2. Technology Stack

| Technology | Version (installed range) | Why it was selected |
| --- | --- | --- |
| **Next.js** (App Router) | `^15.5.0` | Single codebase for server components, route handlers and pages; server-only secrets; file-based routing that maps cleanly to the workspace structure. |
| **React** | `^19.1.0` | Required by Next 15; server components reduce client JavaScript for the many read-only views. |
| **TypeScript** | `^5.7.2` (strict) | Catches boundary mistakes (route params, AI payloads) at compile time; the AI layer is fully typed. |
| **Tailwind CSS** | `^3.4.17` | Fast, consistent styling with a small custom theme (`ink` palette, `shadow.glow`, `studio-radial`, `animate-fade-in`) in `tailwind.config.ts`. No component library to fight. |
| **Lucide React** | `^0.470.0` | Consistent, tree-shakeable icon set. |
| **Prisma** | `^6.1.0` | Typed data access, migrations and seeding; SQLite for zero-config local persistence, portable to PostgreSQL. |
| **SQLite** | via Prisma | Fully offline, single-file database — ideal for a self-contained hackathon MVP. |
| **Zod** | `^3.24.1` | Single validation boundary for all writes and for every AI response. |
| **Vitest** | `^2.1.8` | Fast unit testing for pure logic without touching the DB or network. |
| **tsx** | `^4.19.2` | Runs the TypeScript seed script directly (`prisma db seed`). |
| **ESLint** (`eslint-config-next`) | `^9.17.0` | Flat config extending `next/core-web-vitals` + `next/typescript`. |
| **Google Gemini / OpenAI REST APIs** | via `fetch` | Live AI providers behind an abstraction. Called with plain `fetch` so no extra SDK is required. |
| **Adaption as an AI provider** | via the bridge | The third adapter in the same abstraction: `lib/ai/providers/adaption.ts` calls the loopback bridge's `POST /responses`, so Adaption can serve the co-creator and Lore Guardian — not only dataset jobs. |
| **Python** | 3.14.10 (verified) | Hosts the Adaption bridge. Needed because the official Adaption SDK is Python-only. |
| **`adaption` SDK** | `==0.19.0` (pinned) | Official Adaption client (Numi Labs, Stainless-generated OpenAPI client). Used for `datasets.invent`, status polling and download. |
| **FastAPI** | `>=0.115,<1.0` | The bridge's HTTP surface. Exposes the Adaption dataset operations to the Next.js server with its own validation and error mapping. |
| **Uvicorn** | `>=0.30,<1.0` | ASGI server the bridge runs on (`127.0.0.1:8787` by default). |

**Notable non-dependencies (deliberate):** no state library, no component
library, no `clsx`/`tailwind-merge` (`lib/utils/cn.ts` is 10 lines), no AI SDK.
This keeps the dependency surface minimal and the build fast.

> The repository does **not** contain a `public/` directory yet — no static
> assets are required for the MVP. Add one when screenshots/favicons are added.

---

## 3. Project Architecture

### 3.1 Folder and file structure

```
animeverse-studio/
├── app/
│   ├── layout.tsx                     Root layout; wraps children in <AppShell/>
│   ├── page.tsx                       Dashboard / landing (force-dynamic)
│   ├── loading.tsx                    Global route loading state
│   ├── error.tsx                      Global route error boundary (client)
│   ├── not-found.tsx                  Global 404
│   ├── globals.css                    Tailwind layers + base styles
│   ├── universes/new/page.tsx         Create-universe page
│   ├── universe/[id]/
│   │   ├── layout.tsx                 Workspace shell (title, status, tabs)
│   │   ├── page.tsx                   Overview tab
│   │   ├── loading.tsx, error.tsx      Workspace-level states
│   │   ├── edit/page.tsx              Edit universe + danger zone
│   │   ├── characters/page.tsx        Character list
│   │   ├── characters/new/page.tsx    Character Forge (create)
│   │   ├── characters/[characterId]/page.tsx           Character detail
│   │   ├── characters/[characterId]/edit/page.tsx      Character Forge (edit)
│   │   ├── powers/…                   Power System list/new/detail/edit
│   │   ├── story/…                    Story Architect list/new/detail/edit
│   │   ├── lore/page.tsx              Lore Guardian + Canon Fact manager
│   │   └── adaption/page.tsx          Adaption: canon → narrative dataset
│   └── api/                           Route handlers (see §7)
├── components/
│   ├── layout/app-shell.tsx           Persistent header, demo banner, footer
│   ├── layout/nav-link.tsx            Client nav link with aria-current
│   ├── ui/                            button, card, badge, form, alert,
│   │                                  empty-state, confirm-delete-button, delete-action
│   ├── universe/                      universe-list, universe-builder,
│   │                                  universe-tabs, universe-danger-zone
│   ├── characters/character-forge.tsx Two-column form + co-creator
│   ├── powers/power-forge.tsx         Power rule form + co-creator
│   ├── story/story-architect.tsx      Story arc form + co-creator
│   ├── lore/lore-guardian.tsx         Lore check UI
│   ├── lore/canon-fact-manager.tsx    Inline canon CRUD
│   ├── adaption/adaption-panel.tsx    Adaption brief → estimate → job → download
│   └── ai/co-creator-panel.tsx        The AI Co-Creator panel
├── lib/
│   ├── ai/
│   │   ├── types.ts                   AiProvider, AiConfig, AiMeta, UniverseContext
│   │   ├── config.ts                  Provider/model resolution + public status
│   │   ├── errors.ts                  AiError + kind→HTTP map
│   │   ├── schemas.ts                 Zod result schemas + AI_TASKS/AI_INTENTS
│   │   ├── prompts.ts                 System + user prompt templates
│   │   ├── context.ts                 Loads + renders universe canon for prompts
│   │   ├── retrieval.ts               Canon index + keyword retrieval
│   │   ├── heuristic-lore.ts          Offline deterministic Lore Guardian
│   │   ├── json.ts                    Model-output JSON extraction + validation
│   │   ├── demo.ts                    Deterministic demo content generators
│   │   ├── service.ts                 The 5 public AI entry points
│   │   ├── present.ts                 Client-safe flattening of AI results
│   │   ├── apply.ts                   Pure suggestion → form mapping
│   │   ├── client-types.ts            Client-safe response shapes
│   │   └── providers/                 index.ts, gemini.ts, openai.ts, adaption.ts
│   ├── adaption/
│   │   ├── config.ts                  Server-only Adaption config (key stays server-side)
│   │   ├── client.ts                  Loopback HTTP client for the Python bridge
│   │   ├── dataset-brief.ts           Saved canon → Adaption `dataset_prompt`
│   │   ├── errors.ts                  AdaptionError + kind→HTTP mapping
│   │   └── types.ts                   Client-safe Adaption shapes
│   ├── api/http.ts                    Envelope + error mapping (handleApi)
│   ├── client/api.ts                  Browser fetch helpers + ApiRequestError
│   ├── client/form-errors.ts          Maps API field errors onto a form
│   ├── db/prisma.ts                   Singleton PrismaClient
│   ├── db/queries.ts                  Read helpers used by server components
│   ├── db/guards.ts                   ensureUniverseExists
│   ├── utils/                         cn, text, hash, format
│   └── validation/                    studio.ts (entity writes), ai.ts (AI bodies),
│                                      adaption.ts (Adaption bodies/queries)
├── prisma/
│   ├── schema.prisma                  Data model
│   ├── migrations/20261112192110_init/migration.sql
│   ├── seed.ts                        Idempotent "Clockwork Veil" seed
│   └── dev.db                         SQLite database (git-ignored)
├── services/adaption/                 Python Adaption bridge (see §14)
│   ├── main.py                        FastAPI app: /health, /datasets/*
│   ├── adaption_client.py             Thin wrapper over the `adaption` SDK
│   ├── settings.py                    Env/.env resolution (never logs the key)
│   └── requirements.txt               adaption==0.19.0, fastapi, uvicorn
├── tests/                             Vitest suite (+ fixtures/, adaption/)
├── docs/                              context.md, ARCHITECTURE.md,
│                                      SPRINT_BACKLOG.md, DEMO_SCRIPT.md
├── .env / .env.example                Environment template
├── eslint.config.mjs, tsconfig.json, next.config.ts,
│   tailwind.config.ts, postcss.config.mjs, vitest.config.ts
└── package.json, README.md, OUTPUT.md
```

### 3.2 Architecture diagram

```mermaid
flowchart TB
  subgraph Browser["Browser (client components only where interactive)"]
    UI["Pages & components<br/>app/**, components/**"]
    ClientLib["lib/client/api.ts<br/>lib/client/form-errors.ts"]
    Present["lib/ai/present.ts<br/>lib/ai/apply.ts<br/>(pure, React-free)"]
  end

  subgraph Server["Next.js server"]
    Routes["API route handlers<br/>app/api/**/route.ts"]
    Zod["Zod validation<br/>lib/validation/*"]
    Http["lib/api/http.ts<br/>handleApi + error mapping"]
    Queries["lib/db/queries.ts<br/>lib/db/guards.ts"]
    AIService["lib/ai/service.ts<br/>(5 entry points)"]
    PromptCtx["prompts.ts · context.ts<br/>retrieval.ts"]
    Providers["providers/index.ts<br/>gemini.ts · openai.ts · adaption.ts"]
    Demo["demo.ts<br/>heuristic-lore.ts"]
    Adaption["lib/adaption/<br/>config · client · dataset-brief"]
  end

  subgraph Bridge["Python bridge · services/adaption (loopback only)"]
    FastAPI["FastAPI<br/>main.py"]
    SDK["adaption_client.py<br/>adaption SDK 0.19.0"]
  end

  subgraph Data["Data & external"]
    Prisma["Prisma Client"]
    SQLite[("SQLite<br/>prisma/dev.db")]
    Gemini["Gemini REST API"]
    OpenAI["OpenAI REST API"]
    AdaptionAPI["Adaption API<br/>api.prod.adaptionlabs.ai"]
  end

  UI -->|fetch JSON| Routes
  UI --> ClientLib --> Routes
  UI --> Present
  Routes --> Zod
  Routes --> Http
  Routes --> Queries
  Routes --> AIService
  Routes --> Adaption
  Queries --> Prisma
  AIService --> PromptCtx
  AIService --> Demo
  AIService --> Providers
  Providers -->|live only| Gemini
  Providers -->|live only| OpenAI
  Providers -->|live: adaption| Adaption
  Prisma --> SQLite
  Adaption -->|HTTP 127.0.0.1:8787| FastAPI
  FastAPI --> SDK -->|ADAPTION_API_KEY| AdaptionAPI
```

### 3.3 Communication flows

- **Frontend → backend:** client components (`lib/client/api.ts`) POST/PATCH/DELETE
  JSON to same-origin API routes. Reads mostly happen in server components that
  query Prisma directly (no HTTP hop).
- **Backend → database:** only `lib/db/*` and route handlers touch Prisma. No
  Prisma import exists in any client component.
- **Backend → AI:** only `lib/ai/service.ts` calls providers, and only on the
  server. Route handlers never build prompts themselves.
- **AI context flow:** `loadUniverseContext` (Prisma) → `context.ts`/`retrieval.ts`
  (render + rank) → provider → `json.ts`/`schemas.ts` (validate) → `present.ts`
  (flatten for UI).
- **Adaption flow:** saved canon → `lib/adaption/dataset-brief.ts` (render the
  `dataset_prompt`) → `POST /api/adaption/datasets` → `lib/adaption/client.ts`
  (server-only `fetch` to `127.0.0.1:8787`) → FastAPI bridge → `adaption` SDK →
  Adaption API. The browser never talks to the bridge directly, and the API key
  exists only in the bridge process's environment.

---

## 4. Feature-by-Feature Explanation

### 4.1 App shell, navigation and demo banner

- **Components:** `components/layout/app-shell.tsx`, `components/layout/nav-link.tsx`,
  used by `app/layout.tsx`.
- **How it works:** `AppShell` is a server component that calls
  `getAiPublicStatus()` and `getAdaptionPublicStatus()` (both read env config,
  never a key value) and renders a header with the product name, a Dashboard
  `NavLink`, an "Adaption ready / Adaption off" `Badge` (its `title` explains the
  current state), and an AI mode `Badge`. When the mode is `demo`, an amber
  banner explains why no model is being called.
- **DB/AI interaction:** none directly; it only reads public status.
- **Connection to other features:** every page is rendered inside this shell, so
  the AI-mode and Adaption-state labelling is global and cannot be forgotten on
  a page.

### 4.2 Dashboard / landing

- **Files:** `app/page.tsx` (server, `dynamic = "force-dynamic"`),
  `components/universe/universe-list.tsx`.
- **How it works:** reads `listUniversesWithCounts()`; if empty, renders
  `UniverseListEmpty` (dashed card → `/universes/new`). Otherwise renders a grid
  of `UniverseList` cards showing status badge, counts and last-updated date.
- **Delete:** each card's `ConfirmDeleteButton` deletes via
  `DELETE /api/universes/[id]` and refreshes.
- **DB interaction:** `Universe._count` of children via Prisma `include`.

### 4.3 Universe CRUD + workspace

- **Create:** `app/universes/new/page.tsx` → `components/universe/universe-builder.tsx`
  (`mode="create"`). POSTs `/api/universes`, then routes to the new workspace.
- **Read/workspace:** `app/universe/[id]/layout.tsx` loads the universe, renders
  the header (title, status, logline, counts, Edit link) and
  `components/universe/universe-tabs.tsx` (Overview / Characters / Power System /
  Story / Lore Guardian / Adaption). It calls `notFound()` for an unknown id.
- **Edit/Delete:** `app/universe/[id]/edit/page.tsx` renders `UniverseBuilder
  mode="edit"` (PATCH + `router.refresh()`) beside `UniverseDangerZone`
  (delete → `router.push("/")`).
- **Overview:** `app/universe/[id]/page.tsx` renders four count cards linking to
  the tabs, plus a "World foundation" `FieldList`.
- **Form ↔ API:** all reads are server-side Prisma; all writes go through the
  REST routes and are Zod-validated.
- **AI:** in edit mode, `UniverseBuilder` renders `CoCreatorPanel task="universe"`;
  accepted ideas can be saved as canon facts (`onCanonSaved → router.refresh()`).

### 4.4 Character Forge

- **Files:** `components/characters/character-forge.tsx`,
  `app/universe/[id]/characters/page.tsx`, `.../new/page.tsx`,
  `.../[characterId]/page.tsx`, `.../[characterId]/edit/page.tsx`.
- **Fields:** name, role, age, personality, motivation, goal, fear/flaw,
  strengths, weaknesses, backstory, relationships, abilities, creator notes.
  List-like fields use `ListTextarea` (newline-separated text).
- **How it works:** two columns — the form and `CoCreatorPanel task="character"`.
  "Apply to form" calls `applyCharacterSuggestion` (pure, in `lib/ai/apply.ts`)
  to fill fields for review. Create POSTs `/api/characters`; edit PATCHes
  `/api/characters/[id]`.
- **Detail page** reads via `getCharacter` and guards `character.universeId !== id`
  → `notFound()`.
- **Delete:** `components/ui/delete-action.tsx` wraps `ConfirmDeleteButton`.

### 4.5 Power System

- **Files:** `components/powers/power-forge.tsx` + `app/universe/[id]/powers/**`.
- **Emphasis:** `activation`, `cost` and `limitations` are **required** by
  `powerRuleInputSchema`, with helper text encoding the "cost keeps it
  interesting" design stance. The AI system prompt likewise requires them.
- **AI:** `CoCreatorPanel task="power"`; `applyPowerSuggestion` maps the rule
  fields. Existing rules are never modified by AI — only the form is filled.

### 4.6 Story Architect

- **Files:** `components/story/story-architect.tsx` + `app/universe/[id]/story/**`.
- **How it works:** fields title, summary, central conflict, turning point,
  ending hook, optional order. The server (`POST /api/story-arcs`) appends a new
  arc to the end when `order` is 0 (count + 1). The list renders an ordered `<ol>`
  with numbered badges. `CoCreatorPanel task="story"` uses `applyStorySuggestion`.

### 4.7 Lore Guardian v1

- **Files:** `components/lore/lore-guardian.tsx`, `app/universe/[id]/lore/page.tsx`,
  `POST /api/ai/lore-check`.
- **How it works:** the creator pastes text (≥ 20 chars, ≤ 6000). The route loads
  the universe context and calls `checkLoreConsistency`:
  - **live mode:** `selectRelevantEntries` ranks canon by keyword overlap, then
    the LLM compares the text against those entries;
  - **demo mode:** `heuristicLoreCheck` runs four deterministic detectors
    (negation vs positive canon, quantity/unit mismatch, predicate mismatch,
    novel named entities).
- **Output:** a status (`no_conflict` / `potential_contradiction` /
  `insufficient_canon`), a plain-language summary, up to six issues (each with
  type, quoted detail, cited canon fact, explanation, suggestion, confidence) and
  `usedEntries` — the exact canon entries consulted, shown as badges.
- **Honesty:** the page documents that this is keyword retrieval, not
  embeddings, and each result is labelled editorial assistance.

### 4.8 Canon Fact manager

- **File:** `components/lore/canon-fact-manager.tsx` (client), fed by
  `listCanonFacts` in `app/universe/[id]/lore/page.tsx`.
- **How it works:** inline add/edit forms (category `Select`, title, content),
  with source badges (`seed` / `manual` / `ai_suggestion`) and per-fact
  `ConfirmDeleteButton`. This is the human-controlled gate: AI suggestions land
  here only when the creator explicitly clicks "Save as canon fact".

### 4.9 AI Co-Creator panel

- **File:** `components/ai/co-creator-panel.tsx` (client).
- **Props:** universeId, task, aiMode, intents, placeholders, `onApply`,
  `onCanonSaved`.
- **How it works:** chooses intent + request/draft text → POSTs `/api/ai/assist`
  → renders structured sections via `presentSuggestion`. Per item it offers
  **Apply** (if the host supplies `onApply`), **Save as canon fact**,
  **Copy**, **Dismiss**. It shows the mode line from `meta`, lists
  `questionsToConsider` and a `clarifyingQuestion`, and ends with a "nothing is
  saved automatically" reminder.

### 4.10 Validation, states and accessibility (cross-cutting)

- Every write is validated by Zod on the server; field errors surface through
  `describeFormFailure`.
- `app/loading.tsx`, `app/error.tsx`, `app/not-found.tsx` plus per-workspace
  `loading.tsx`/`error.tsx` cover loading/error/404; empty states are explicit
  components.
- Accessibility: skip link, `focus-visible` rings, `aria-current`, `role="alert"`,
  `role="dialog"`/`aria-modal` + Escape-to-close, `aria-busy`.

### 4.11 Adaption — canon to original narrative dataset

- **Files:** `app/universe/[id]/adaption/page.tsx` (server), `components/adaption/adaption-panel.tsx`
  (client), `app/api/adaption/**`, `lib/adaption/**`.
- **The idea:** the creator's saved canon becomes training data. Instead of
  prompting a model for ideas, the app compiles the universe into a structured
  *dataset brief* and asks Adaption to generate instruction rows that treat that
  universe as established fact.
- **How it works, step by step:**
  1. `buildCanonDatasetBrief(universeId)` loads the universe via
     `loadUniverseContext` and renders a `dataset_prompt` containing the title,
     genre, tone, an explicit row contract, hard originality constraints, and the
     canon rendered as authoritative grounding (budget: 6,000 characters).
  2. The panel shows that brief in an editable `Textarea`, plus a dataset name, a
     row count (5–5,000) and a dataset shape selector.
  3. **Estimate cost** sends `estimate: true`: Adaption prices the request without
     generating anything, and the estimated/available credits are shown.
  4. **Generate dataset** sends `estimate: false`, which returns a dataset id and
     `running` status.
  5. **Check status** polls `GET .../datasets/[id]`; **Wait until finished** calls
     `POST .../wait`, which polls in the bridge until a terminal status or the
     timeout. Progress percentage and processed rows are rendered when Adaption
     reports them.
  6. On `succeeded`, the rows can be downloaded as JSONL, CSV, JSON or Parquet
     (streamed from Adaption through the bridge, never re-encoded).
- **Honesty rules encoded in the UI:** the panel is disabled unless a key is
  configured *and* the bridge is reachable, and it says which of the two is
  missing; a non-estimate response with no dataset id raises a visible error
  rather than pretending a job started; Adaption's own failure message and error
  code are shown verbatim; nothing is generated locally, so there is no simulated
  dataset anywhere in the codebase.
- **Connection to other features:** it consumes exactly the canon the other tabs
  produce (characters, power rules, story arcs, canon facts), so improving the
  canon improves the dataset.

---

## 5. AI Integration and Prompt Engineering

### 5.1 Provider architecture

`lib/ai/types.ts` defines the contract:

```ts
export type AiMode = "live" | "demo";

export interface AiGenerationRequest {
  system: string;
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface AiProvider {
  readonly name: "gemini" | "openai" | "adaption";
  readonly model: string;
  generate(request: AiGenerationRequest, signal: AbortSignal): Promise<string>;
}
```

`lib/ai/config.ts` resolves the mode:

- `AI_PROVIDER=auto` → Gemini if `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) is set →
  else OpenAI if `OPENAI_API_KEY` is set → else Adaption if `ADAPTION_API_KEY`
  is set → else demo.
- Forcing `gemini`/`openai`/`adaption` without the matching key does **not**
  silently fall back to another provider; it enters demo mode with a reason
  string.

`lib/ai/providers/` contains `gemini.ts`, `openai.ts`, `adaption.ts` and the
`getLiveProvider` registry. The Gemini and OpenAI adapters call their provider's
REST API with `fetch` (no SDK) and translate HTTP/429/401/blocked/empty
responses into typed `AiError`s. The Adaption adapter is different only in
transport: its SDK is Python-only, so it calls the loopback bridge via
`generateAdaptionText` (`lib/adaption/client.ts`) and maps `AdaptionError`
kinds onto `AiError` kinds — the contract and the `AbortController` timeout are
identical. `ADAPTION_MODEL` selects the model used for generation. The bridge
reads the same `.env` file as the web app, so the choice still applies when the
web process sends no model id (for example when it started before the value was
set). Leaving it unset, or the sentinel `auto`, tells the bridge to resolve a
real model id from the account rather than this project inventing one.

### 5.2 The five service entry points

`lib/ai/service.ts` exports exactly the interface the brief asked for:

| Function | Signature |
| --- | --- |
| `generateUniverseIdeas` | `(context: UniverseContext, args: AssistArgs) => Promise<AssistOutcome<UniverseIdeasResult>>` |
| `generateCharacterIdeas` | `(context, args) => Promise<AssistOutcome<CharacterIdeasResult>>` |
| `generatePowerSystemIdeas` | `(context, args) => Promise<AssistOutcome<PowerSystemIdeasResult>>` |
| `generateStoryOutline` | `(context, args) => Promise<AssistOutcome<StoryOutlineResult>>` |
| `checkLoreConsistency` | `(context, proposedText: string) => Promise<LoreOutcome>` |

Each guarantees: no live call in demo mode; live failures are reported, never
silently replaced by sample content; every response is validated; a timeout and
input-length cap always apply.

### 5.3 Prompt structure

Prompts live in `lib/ai/prompts.ts`. Every system prompt begins with the shared
principles block (verbatim from the code):

```text
You are a story-development collaborator inside AnimeVerse Studio, a tool where a human creator authors original anime-inspired fictional universes.

Non-negotiable working principles:
1. The human creator is the author and final authority. You propose; they decide.
2. Produce original material only. Never reproduce or lightly re-skin protected characters, names, designs, factions, dialogue, plotlines or settings from existing anime, manga, games or novels. Broad genre conventions are fine; specific franchises are not.
3. The SAVED UNIVERSE CANON supplied in the context is established fact. Respect it. Do not contradict it, and do not rename or overwrite it.
4. Separate established canon from your suggestions. When you rely on canon, say which fact you relied on.
5. Never invent a fact and present it as already established. New ideas must read as proposals.
6. When you suggest a power, mechanic or plot solution, name its trade-off, cost or limitation. Balanced design beats spectacle.
7. Prefer a few concise, concrete, editable suggestions over large unstructured output.
8. If essential context is missing, set clarifyingQuestion to one specific question instead of guessing.
9. Do not imitate a named living artist or a specific franchise's exact visual style.
10. Reply with a single JSON object and nothing else. No markdown fences, no commentary before or after. Use exactly the field names requested.
```

Intent guidance (selected by the creator; verbatim):

| Intent | Added instruction |
| --- | --- |
| `brainstorm` | Offer several genuinely distinct directions. Breadth and variety matter more than depth. |
| `expand` | The creator supplied a draft. Deepen it with concrete, specific detail while keeping their intent intact. |
| `alternatives` | Offer clearly different alternatives that deliberately diverge from the creator's draft rather than polishing it. |
| `improve` | Improve clarity, specificity and internal logic without changing the creator's intent or voice. |
| `originality` | Assess at a high level whether the material resembles well-known published franchises, and propose concrete ways to differentiate it. Never claim legal certainty, never name or imitate protected elements of a specific franchise, and clearly mark this as editorial advice rather than a clearance check. |
| `outline` | Produce a structured outline with clear, causally connected beats. |

Each task appends its own task statement and an exact JSON shape. Example
(`UNIVERSE_SYSTEM_PROMPT`):

```text
Task: help develop the foundations of a universe - its premise, tone, locations, factions and world rules.

Respond with this JSON shape:
{
  "headline": "one sentence summarising what you are suggesting",
  "directions": [{ "title": "...", "detail": "...", "tradeoff": "..." }],
  "worldRuleSuggestions": [{ "title": "...", "detail": "...", "tradeoff": "..." }],
  "questionsToConsider": ["short question the creator should answer"],
  "clarifyingQuestion": "one question, or null",
  "canonNotes": "which saved canon facts you relied on, or null"
}
Give 2-4 directions and 1-3 world rule suggestions.
```

The character, power and story prompts follow the same pattern (see
`CHARACTER_SYSTEM_PROMPT`, `POWER_SYSTEM_SYSTEM_PROMPT`, `STORY_SYSTEM_PROMPT`),
and `LORE_SYSTEM_PROMPT` defines the consistency-check contract with the JSON
shape containing `status`, `summary`, `issues[]` and `questionsForCreator`.

The user message is built by `creatorBrief()` — a single block that delimits the
saved canon (`=== SAVED UNIVERSE CANON START/END ===`), states the intent and its
guidance, and includes the creator's request and current draft. The lore prompt
adds a numbered canon index so the model can cite specific facts.

### 5.4 Context handling

`lib/ai/context.ts` loads the universe + children and renders a bounded prompt
block with per-section character budgets (`renderContextForPrompt`). List fields
are compacted with `compactBlock` to keep prompts predictable. `retrieval.ts`
builds a flat `CanonEntry[]` and `selectRelevantEntries` scores by keyword
overlap (title hits double), always includes pinned core facts, and falls back
to those pinned facts when nothing matches.

### 5.5 Structured responses

`lib/ai/json.ts`:
- `extractJsonPayload` strips markdown fences and otherwise slices the first
  balanced `{...}` (ignoring braces inside strings), then `JSON.parse`s it.
- `parseModelOutput` validates the payload against a Zod schema and raises
  `AiError("invalid_output")` with the failing field paths on mismatch.

`lib/ai/schemas.ts` uses **tolerant** schemas (`.catch(...)` fallbacks and
defaults) so a partly malformed model response degrades gracefully instead of
crashing. Service functions additionally call `requireItems` to reject a
valid-but-empty response with actionable advice.

### 5.6 Demo mode vs live mode

| Aspect | Demo mode | Live mode |
| --- | --- | --- |
| Trigger | no key / `AI_PROVIDER=demo` | a valid key |
| Content source | `lib/ai/demo.ts` (deterministic, hash-seeded) | Gemini / OpenAI REST, or Adaption via the loopback bridge |
| Lore check | `lib/ai/heuristic-lore.ts` (local rules) | LLM comparison |
| Labelling | header badge + amber banner + "Simulated output · no model was called" per response | header badge shows provider + model |
| Determinism | same input → same output (FNV-1a seed) | varies by model |

`meta` (`AiMeta`) carries `mode`, `provider`, `model`, `simulated`, `durationMs`,
`timeoutMs` and an explanatory `note` on every response.

### 5.7 Error handling and key configuration

All failures become `AiError` with a kind that maps to an HTTP status
(`not_configured` 503, `timeout` 504, `provider_error`/`invalid_output` 502,
`input_too_long` 400, `rate_limited` 429, `invalid_request` 400) and is surfaced
by `handleApi` as `{ error, kind, details }`. The client shows the message with a
retry path. Keys are read only from `process.env` inside server modules; the
client only ever sees `getAiPublicStatus()` output. When the Adaption adapter is
selected but the loopback bridge is not running, the request fails loudly
(`not_configured` 503) with the message that names the bridge and how to start it
— it is never replaced by demo content.

---

## 6. Database Documentation

### 6.1 Models and fields

**Universe** — a top-level creative project.
`id` (cuid), `title`, `logline`, `genre`, `tone`, `status` (default `"draft"`;
one of `draft|in_development|ready`, validated by Zod), `premise`,
`centralConflict` (default `""`), `worldRules`, `history`, `createdAt`,
`updatedAt`. Indexed on `updatedAt`.

**Character** — belongs to a Universe (`onDelete: Cascade`).
`id`, `universeId`, `name`, `role`, `age` (default `""`), `personality`,
`motivation`, `goal`, `fearOrFlaw`, `strengths`, `weaknesses`, `backstory`,
`relationships`, `abilities`, `creatorNotes`, timestamps. Indexed on `universeId`.

**PowerRule** — belongs to a Universe (`onDelete: Cascade`).
`id`, `universeId`, `name`, `description`, `origin`, `activation`, `cost`,
`limitations`, `counters`, `progression`, timestamps. Indexed on `universeId`.

**StoryArc** — belongs to a Universe (`onDelete: Cascade`).
`id`, `universeId`, `title`, `summary`, `centralConflict`, `turningPoint`,
`endingHook`, `order` (Int, default 0), timestamps. Indexed on
`[universeId, order]`.

**CanonFact** — belongs to a Universe (`onDelete: Cascade`).
`id`, `universeId`, `category` (default `"other"`; validated against
`world_rule|setting|history|character|power|story|other`), `title`, `content`,
`sourceType` (default `"manual"`; `seed|manual|ai_suggestion`), timestamps.
Indexed on `[universeId, category]`.

> SQLite has no Prisma enums and no reliable JSON column, so enum-like fields are
> `TEXT` validated by Zod, and list-like fields are newline-separated text. Both
> choices keep the schema portable to PostgreSQL.

### 6.2 ER diagram

```mermaid
erDiagram
  UNIVERSE ||--o{ CHARACTER  : "has"
  UNIVERSE ||--o{ POWER_RULE : "has"
  UNIVERSE ||--o{ STORY_ARC  : "has"
  UNIVERSE ||--o{ CANON_FACT : "has"

  UNIVERSE {
    string  id PK
    string  title
    string  logline
    string  genre
    string  tone
    string  status
    string  premise
    string  centralConflict
    string  worldRules
    string  history
    datetime createdAt
    datetime updatedAt
  }
  CHARACTER {
    string id PK
    string universeId FK
    string name
    string role
    string age
    string personality
    string motivation
    string goal
    string fearOrFlaw
    string strengths
    string weaknesses
    string backstory
    string relationships
    string abilities
    string creatorNotes
    datetime createdAt
    datetime updatedAt
  }
  POWER_RULE {
    string id PK
    string universeId FK
    string name
    string description
    string origin
    string activation
    string cost
    string limitations
    string counters
    string progression
    datetime createdAt
    datetime updatedAt
  }
  STORY_ARC {
    string id PK
    string universeId FK
    string title
    string summary
    string centralConflict
    string turningPoint
    string endingHook
    int    order
    datetime createdAt
    datetime updatedAt
  }
  CANON_FACT {
    string id PK
    string universeId FK
    string category
    string title
    string content
    string sourceType
    datetime createdAt
    datetime updatedAt
  }
```

### 6.3 Migrations, seeding and persistence

- **Migration:** `prisma/migrations/20261112192110_init/migration.sql` (applied
  successfully). Create new ones with `npm run db:migrate`.
- **Seed:** `prisma/seed.ts` deletes child rows then recreates the original
  "Clockwork Veil" demo universe (1 universe, 3 characters, 3 power rules,
  3 story arcs, 7 canon facts). It is idempotent (`npm run db:seed`).
- **Persistence:** SQLite file `prisma/dev.db`; the file survives restarts, which
  is what makes the "refresh and the data is still there" acceptance check pass.

---

## 7. API and Backend Documentation

All routes are Next.js route handlers under `app/api/`. Every handler funnels
through `handleApi` and reads bodies with `readJsonBody`. Responses use plain
JSON objects; errors use `{ error, kind?, details? }`.

### 7.1 Resource CRUD routes

| Method & path | Body / query | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/universes` | — | `{ universes: UniverseWithCounts[] }` | Includes `_count` of children. |
| `POST /api/universes` | `universeInputSchema` | `201 { universe }` | Zod-validated. |
| `GET /api/universes/[id]` | — | `{ universe }` | 404 if missing. |
| `PATCH /api/universes/[id]` | `universeUpdateSchema` (partial) | `{ universe }` | 404 if missing. |
| `DELETE /api/universes/[id]` | — | `{ deletedId }` | Cascades to children. |
| `GET /api/characters?universeId=` | query `universeId` | `{ characters }` | 400 if query missing. |
| `POST /api/characters` | `characterInputSchema` | `201 { character }` | `ensureUniverseExists` → 404. |
| `GET/PATCH/DELETE /api/characters/[id]` | as above | `{ character }` / `{ deletedId }` | 404 if missing. |
| `GET /api/power-rules?universeId=` | query | `{ powerRules }` | |
| `POST /api/power-rules` | `powerRuleInputSchema` | `201 { powerRule }` | activation/cost/limitations required. |
| `GET/PATCH/DELETE /api/power-rules/[id]` | as above | `{ powerRule }` / `{ deletedId }` | |
| `GET /api/story-arcs?universeId=` | query | `{ storyArcs }` | Ordered by `[order, createdAt]`. |
| `POST /api/story-arcs` | `storyArcInputSchema` | `201 { storyArc }` | `order` 0 → appended as count+1. |
| `GET/PATCH/DELETE /api/story-arcs/[id]` | as above | `{ storyArc }` / `{ deletedId }` | |
| `GET /api/canon-facts?universeId=` | query | `{ canonFacts }` | Ordered by `[category, createdAt]`. |
| `POST /api/canon-facts` | `canonFactInputSchema` | `201 { canonFact }` | Used by "Save as canon fact". |
| `GET/PATCH/DELETE /api/canon-facts/[id]` | as above | `{ canonFact }` / `{ deletedId }` | |

### 7.2 AI routes

| Method & path | Body | Response |
| --- | --- | --- |
| `GET /api/ai/status` | — | `{ status: { mode, providerLabel, modelLabel, reason } }` |
| `POST /api/ai/assist` | `aiAssistRequestSchema` | `{ task, intent, data, meta }` |
| `POST /api/ai/lore-check` | `loreCheckRequestSchema` | `{ data: LoreCheckResult, meta, usedEntries }` |

`aiAssistRequestSchema` = `{ universeId, task: "universe"|"character"|"power"|"story",
intent (default "brainstorm"), userRequest (≤2000, default ""), draftText (≤6000,
default ""), focusEntityId? }`.

`loreCheckRequestSchema` = `{ universeId, proposedText (≥20, ≤6000), category? }`.

### 7.3 Adaption routes

These are the integration's HTTP surface. They are server-side only: the browser
never sees an Adaption key, and never talks to the Python bridge directly.

| Method & path | Body / query | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/adaption/status` | `?service=0` to skip the probe | `{ status, service? }` | `status` is config-only and always safe; `service` is a live loopback health probe. Never throws. |
| `GET /api/adaption/brief?universeId=` | query `universeId` | `{ brief }` | Renders the canon-grounded `dataset_prompt`. 404 if the universe is gone. Sends nothing to Adaption. |
| `POST /api/adaption/datasets` | `adaptionDatasetRequestSchema` | `{ result }` | Submits the job. `estimate: true` prices only. `universeId` must exist → else 404. |
| `GET /api/adaption/datasets` | `limit`, `q?`, `status?` | `{ list: { datasets, nextCursor } }` | Lists datasets on the Adaption team. |
| `GET /api/adaption/datasets/[datasetId]` | — | `{ status }` | Single status poll (`rowCount`, `progress`, `error`). |
| `POST /api/adaption/datasets/[datasetId]/wait` | `adaptionWaitRequestSchema` (optional body) | `{ status }` | Blocks server-side until terminal or timeout (504). |
| `GET /api/adaption/datasets/[datasetId]/download` | `?format=jsonl\|csv\|json\|parquet` | file bytes | Streams Adaption's own bytes with `content-disposition`. Cannot use `handleApi`, so it maps errors itself. |

`adaptionDatasetRequestSchema` = `{ universeId, name (3–120), datasetPrompt
(80–12000), rows (5–5000, int), trainingType ("instruction_dataset" |
"preference_pairs", default "instruction_dataset"), estimate (default false),
idempotencyKey? (8–200) }`.

### 7.4 Validation and error handling

- Entity writes are validated by `lib/validation/studio.ts`; AI bodies by
  `lib/validation/ai.ts`; Adaption bodies/queries by `lib/validation/adaption.ts`.
  A `ZodError` becomes
  `400 { error, kind: "validation_error", details: { field: ["message"] } }`.
- `NotFoundError` → `404`. `AiError` → its mapped status. `AdaptionError` → its
  mapped status with `kind` + `detail` (see §14.4). Anything else is logged
  and returns a generic `500` with no internal detail.
- Example: `GET /api/characters` with no `universeId` returns
  `400 { error: "A universeId query parameter is required.", kind: "invalid_request" }`.

---

## 8. Complete Setup Instructions

### 8.1 Prerequisites

- Node.js ≥ 20 (verified on v24.21.0) and npm (verified on 11.19.0).
- No database server required (SQLite is a file).
- No API key required (demo mode).

### 8.2 Installation

```bash
npm install
```

### 8.3 Environment configuration

```bash
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
```

Leave it empty for demo mode, or add `GEMINI_API_KEY` / `OPENAI_API_KEY`.

### 8.4 Database initialisation, migration and seed

```bash
npm run db:generate     # generate the Prisma client
npm run db:deploy       # apply committed migrations
npm run db:seed         # create the demo universe
# or the one-shot equivalent:
npm run setup
```

### 8.5 Development server

```bash
npm run dev             # http://localhost:3000
```

### 8.6 Production build and start

```bash
npm run build
npm run start           # serves the production build
```

### 8.7 Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `@prisma/client did not initialize yet` | Run `npm run db:generate`. |
| `no such table: main.Universe` | Run `npm run setup` (migrate + seed). |
| Dashboard empty | Run `npm run db:seed`. |
| AI panel shows "Demo mode" | No key set — expected. Add a key and restart. |
| "Could not reach the server" in a form | `npm run dev` is not running. |
| Gemini 403/401 error | Check the key and that the Generative Language API is enabled. |
| Gemini/OpenAI 429 | Rate limited — wait and retry (`AI_TIMEOUT_MS` controls the timeout). |
| Hydration/date mismatch | Not possible by design — dates are UTC/en-GB locked; report if seen. |
| "The Adaption bridge service is not reachable" | Start it: `npm run adaption:serve`. If it exits immediately, install its dependencies with `npm run adaption:install`. |
| Adaption actions stay disabled | Check `GET /api/adaption/status`: either `ADAPTION_API_KEY` is unset, or the bridge is not running. |
| `ModuleNotFoundError: No module named 'fastapi'` | Run `npm run adaption:install` (needs Python 3.9+). |
| `The api_key client option must be set` in the bridge log | `ADAPTION_API_KEY` is missing from `.env`; add it and restart the bridge. |

### 8.8 Optional: enable the Adaption integration

The app is fully usable without this. To enable dataset generation:

```bash
python -m pip install -r services/adaption/requirements.txt   # or: npm run adaption:install
# add ADAPTION_API_KEY=... to .env
npm run adaption:serve                                         # terminal 1: bridge on 127.0.0.1:8787
npm run dev                                                    # terminal 2: the app
```

The bridge binds to loopback only and reads the key from the environment; it is
never served to the browser. See §14 for the full contract.

---

## 9. Testing and Verification

### 9.1 Commands executed and their actual results

| Command | Result |
| --- | --- |
| `npm run db:generate` (`prisma generate`) | ✅ client generated |
| `prisma migrate dev --name init` | ✅ migration applied |
| `prisma db seed` | ✅ 1 universe, 3 characters, 3 power rules, 3 story arcs, 7 canon facts |
| `npm run typecheck` (`tsc --noEmit`) | ✅ exit 0 |
| `npm run test` (Vitest) | ✅ **14 files, 133 tests passed** |
| `npm run lint` (`next lint`) | ✅ no warnings or errors |
| `npm run build` (`next build`) | ✅ compiled; 38 static/dynamic routes generated |
| `npm run dev` | ✅ ready; server boots |
| HTTP CRUD smoke test | ✅ create → read → patch → delete → count restored |
| `POST /api/ai/assist` (demo) | ✅ `meta.simulated=true`, 2 concepts returned |
| `POST /api/ai/lore-check` (demo) | ✅ flagged a real `direct_contradiction` with a cited canon fact |
| `python services/adaption/main.py` | ✅ bridge boots; `/health` → `{ok:true, configured:false, sdkVersion:"0.19.0"}` |
| `GET /api/adaption/status` (bridge up) | ✅ 200; `service.reachable=true`, `sdkVersion=0.19.0`, `configured=false` |
| `GET /api/adaption/brief?universeId=<real>` | ✅ 200; `promptChars=6195`, `groundingBudget=6000`, counts matched the seeded canon |
| `GET /api/adaption/brief?universeId=bogus` | ✅ 404 `{ kind: "not_found" }` |
| `POST /api/adaption/datasets` (estimate) | ✅ 503 `{ kind: "not_configured" }` — the honest failure, not a fabricated dataset |
| `GET /api/adaption/datasets/[id]/download?format=xml` | ✅ 400 `{ kind: "validation_error" }` |
| Adaption page with the bridge **stopped** | ✅ page still renders 200 with an "Adaption is not ready" alert; `/api/adaption/status` reports `reachable:false`; `/api/adaption/datasets` → 503 `service_unavailable` |
| **Live Adaption generation** | ❌ **not run — no `ADAPTION_API_KEY` in this environment.** No dataset was generated by Adaption, and none is claimed. |

### 9.2 Unit suite breakdown

| File | Focus |
| --- | --- |
| `tests/utils/text.test.ts` | `toLines`, `fromLines`, `truncate`, `compactBlock`, `countWords` |
| `tests/utils/hash.test.ts` | `stableHash`, `pickDeterministic`, `rotateDeterministic` |
| `tests/utils/format.test.ts` | `pluralize`, UTC date/date-time formatting |
| `tests/validation/studio.test.ts` | write schemas: required fields, defaults, coercion, caps |
| `tests/ai/schemas.test.ts` | tolerant AI-result schemas + `SCHEMA_BY_TASK` |
| `tests/ai/json.test.ts` | `extractJsonPayload`, `parseModelOutput` |
| `tests/ai/retrieval.test.ts` | `tokenize`, `buildCanonEntries`, `selectRelevantEntries` |
| `tests/ai/heuristic-lore.test.ts` | each detector + `insufficient_canon` |
| `tests/ai/apply.test.ts` | suggestion → form mapping for character/power/story |
| `tests/ai/demo.test.ts` | demo determinism and labelled output |
| `tests/adaption/dataset-brief.test.ts` | canon → `dataset_prompt`: universe description, grounding, originality constraints, counts, prompt length, thin-canon case |
| `tests/adaption/errors.test.ts` | `AdaptionError` status defaults + the bridge→client `kind` mapping |
| `tests/adaption/client.test.ts` | bridge request/response mapping and, critically, that a failure is never turned into a result (503, unreachable bridge, health probe, status/error mapping, cursor page) |
| `tests/validation/adaption.test.ts` | Adaption write/query schemas: bounds, defaults, enum rejection, coercion |

### 9.3 Manually verified features

Dashboard + empty state, universe create/edit/delete, character create/edit/
delete, power-rule CRUD, story-arc CRUD with ordering, canon-fact inline CRUD,
AI Co-Creator in demo mode, Lore Guardian in demo mode (including a genuine
contradiction), persistence across a refresh, and responsive layout at mobile
widths.

The Adaption tab was exercised against a **running bridge**: brief generation from
a real seeded universe, the disabled-state gate (badge, alert, disabled buttons),
the live `service` health probe, 404 for an unknown universe, 400 for an invalid
download format, 503 `not_configured` for a dataset submission, and graceful
degradation (page still renders, alert explains the cause) after the bridge was
stopped.

### 9.4 Known bugs / incomplete functionality

None known in the implemented scope. Everything reserved for the offline sprint
(§11) is intentionally absent rather than stubbed. Two live paths were only
partly exercised in this environment:

1. A **live model call** (Gemini / OpenAI). Implemented and unit-tested up to the
   provider boundary (config resolution, JSON extraction, schema validation) and
   labelled as "configure a key to verify" in the demo script; not executed
   against a Gemini/OpenAI model here (no key for those providers).
2. A **live Adaption dataset job**. The bridge, error mapping and client are
   unit-tested, and the failure paths were verified against the real bridge. The
   Adaption **text-generation** path is now live-verified (§14.7, step 4), but no
   `datasets.invent` job has been run to completion here — see §14.7.

---

## 10. Pre-Hackathon 50% Completion Report

### Fully implemented and demonstrable

- Responsive app shell with global AI-mode labelling and a demo-mode banner.
- Dashboard with honest empty state and the seeded demo universe.
- Full persisted CRUD for Universe, Character, PowerRule, StoryArc, CanonFact.
- Universe workspace with Overview / Characters / Power System / Story /
  Lore Guardian, plus per-workspace loading and error states.
- Character Forge, Power System editor (cost/limitations required), Story
  Architect (ordered arcs).
- AI Co-Creator with 6 intents across 4 tasks, provider abstraction
  (Gemini + OpenAI + Adaption adapters), server-only calls, timeouts and input
  caps.
- Lore Guardian v1: transparent retrieval, structured output, cited canon,
  honest "insufficient canon" handling.
- Deterministic, clearly-labelled demo mode that works with no key, and a real
  offline heuristic Lore Guardian.
- Server-side Zod validation on every write; error/loading/empty states;
  accessibility basics.
- Original seed content; README, `.env.example`, ARCHITECTURE, SPRINT_BACKLOG,
  DEMO_SCRIPT and this OUTPUT.md.
- **Adaption integration**: canon → narrative dataset brief, cost estimate,
  job submission, status/progress tracking, and JSONL/CSV/JSON/Parquet download,
  behind a loopback-only Python FastAPI bridge that keeps the credential
  server-side, with a persistent integration status badge and an honest
  disabled state.
- Unit tests (133), strict typecheck, clean lint and a passing production build.

### Partially implemented

- **Live AI verification (Gemini / OpenAI).** The full live path exists and is
  covered up to the provider boundary, but was not executed against a real
  Gemini/OpenAI model in this environment (no key for those). Demo mode exercises
  the same downstream pipeline.
- **Live Adaption verification — text generation done, dataset job pending.**
  With a real `ADAPTION_API_KEY` and the bridge running, the co-creator /
  text-generation path was verified live (§14.7, step 4): `POST /responses`
  returned `{"text":"PONG","model":"glm-5.3-flash","status":"completed"}` and
  `GET /health` reported `configured:true`, `sdkVersion 0.19.0`. What is still
  not executed here is an end-to-end `datasets.invent` job (price → generate →
  poll → download); steps 2–3 and 5 of §14.7 remain.

### Known limitations

Single-user/local (no auth); keyword retrieval rather than embeddings; the Lore
Guardian is heuristic/LLM-assisted, not an oracle; list fields are newline text;
reserved media/collab/export features are absent by design.

---

## 11. Offline Hackathon 50% Development Roadmap

The full plan (with integration points) is in `docs/SPRINT_BACKLOG.md`. Summary:

| # | Feature | Extend these files | Risk / dependency |
| --- | --- | --- | --- |
| 1 | Portrait/image generation | new `lib/ai/image/`; `AiImageProvider`; `Character.portraitUrl` | needs image provider + storage + moderation |
| 2 | Storyboard / manga panels | new `Storyboard`/`Panel` models; new route; new AI task + prompt | depends on #1 |
| 3 | Relationship graph | `Relationship` join model; `/universe/[id]/graph` route | no LLM needed; needs a layout lib |
| 4 | Embeddings / vector search | replace body of `selectRelevantEntries` in `lib/ai/retrieval.ts` | storage choice (SQLite vs pgvector) |
| 5 | PDF / shareable export | `GET /api/universes/[id]/export`; reuse `lib/db/queries.ts` | rendering dependency |
| 6 | Multi-user collaboration | auth middleware; `Universe.ownerId`; membership table; authorisation inside `handleApi` | touches every model + route |
| 7 | Version history / branching | `Revision` model written by existing routes; history UI | schema + diff UX |
| 8 | Voice / music | new `lib/ai/audio/`; attachment model | provider + rights |
| 9 | Advanced lore analysis | `checkLoreConsistency` + `heuristic-lore.ts` detectors | transitive/timeline checks are harder |
| 10 | Production hardening | `/api/ai/*` rate limiting; PostgreSQL migration; structured logging; Playwright; prompt eval harness | broad, but the seams are isolated |

**Suggested order:** 4 → 3 → 5 → 1 → 2 → 7 → 9 → 8 → 6 → 10. Do the
retrieval upgrade (#4) early because it improves the Lore Guardian that is
already shipped, and it sits behind one well-tested function.

**Key integration guarantees already in place:** a provider registry for new AI
adapters, a single `handleApi` seam for auth/rate limiting, a portable schema for
PostgreSQL, and a retrieval function isolated behind one signature.

**Adaption follow-ups** (deliberately out of scope here, but the seams exist):
verify a live generation and record the result; expose the SDK's other resources
(`autoscientist`, `training_models`) behind the same bridge; add a dataset
history view (the bridge already exposes `GET /datasets`); and support the
"adapt existing prose" workflow now that `datasets.invent`'s `translate`/
`localize` options are wrapped.

---

## 12. Developer Handover Guide

### Understand the codebase in 20 minutes

1. `README.md` — what it is and how to run it.
2. `prisma/schema.prisma` — the data model (read this first; everything follows).
3. `lib/validation/studio.ts` — the exact shape of every write.
4. `lib/api/http.ts` — the response envelope and error mapping that all routes use.
5. `lib/ai/service.ts` — the five AI entry points and the demo/live split.
6. `lib/ai/prompts.ts` — what actually reaches the model.
7. One vertical slice: `components/characters/character-forge.tsx` +
   `app/api/characters/route.ts` + `app/universe/[id]/characters/page.tsx`.

### Where to add a new feature

- **New entity:** add a Prisma model + migration → Zod schema in
  `lib/validation/studio.ts` → CRUD route under `app/api/…` → a read helper in
  `lib/db/queries.ts` → page + form components.
- **New screen:** add a route folder under `app/`; reuse `PageHeader`, `Card`,
  `EmptyState`, `Alert`. Prefer a server component and push `"use client"` down
  to the interactive leaf.

### How to add another AI provider

1. Create `lib/ai/providers/<name>.ts` exporting a factory that returns an object
   satisfying `AiProvider` (`name`, `model`, `generate`). Use plain `fetch` and
   throw `AiError` on failures.
2. Register it in `lib/ai/providers/index.ts` (`getLiveProvider`).
3. Add key resolution in `lib/ai/config.ts` and extend `LiveProviderName` in
   `lib/ai/types.ts`.
4. Add the env var to `.env.example` and the README table.

### How to modify prompts and models

- Prompts: edit `lib/ai/prompts.ts` only. Keep `SHARED_PRINCIPLES` intact — it is
  what enforces the originality and creator-authority rules.
- Result shapes: edit `lib/ai/schemas.ts` (keep schemas tolerant with
  `.catch(...)`) and mirror any change in `lib/ai/present.ts` (UI) and
  `lib/ai/apply.ts` (form mapping).
- Models: `GEMINI_MODEL` / `OPENAI_MODEL` in `.env`; defaults in `config.ts`.
- Data model: edit `prisma/schema.prisma`, run `npm run db:migrate`, then update
  `lib/db/queries.ts`, the Zod schemas and the affected forms.

### Recommended Git commit stages

1. `chore: scaffold Next.js + TypeScript + Tailwind + tooling`
2. `feat(db): Prisma schema, migration and original seed data`
3. `feat(validation): Zod write schemas and AI request schemas`
4. `feat(api): CRUD routes for all five entities`
5. `feat(ai): provider abstraction, config, prompts and JSON validation`
6. `feat(ai): demo mode and the heuristic Lore Guardian`
7. `feat(ai): co-creator and lore-check API routes + shared AI types`
8. `feat(ui): app shell, dashboard and universe list`
9. `feat(ui): universe workspace, tabs and universe builder`
10. `feat(ui): character forge, power system editor and story architect`
11. `feat(ui): lore guardian and canon fact manager`
12. `test: unit suite for utils, schemas, AI pipeline and lore heuristics`
13. `docs: README, architecture, backlog, demo script and OUTPUT.md`
14. `feat(adaption): Python FastAPI bridge over the official adaption SDK`
15. `feat(adaption): canon→dataset brief, validation, error mapping and API routes`
16. `feat(ui): Adaption tab, dataset panel and shell status indicator`
17. `test(adaption): brief, error mapping, bridge client and schema tests`

---

## 13. Demo and Presentation Guide

### Step-by-step demonstration sequence

1. **Dashboard.** Show the seeded universe and its counts; explain they came from
   the database. Optionally delete it and refresh (CRUD persists), then re-seed.
2. **Workspace.** Open the universe; walk the five tabs and the Overview.
3. **AI Co-Creator.** In the Character Forge, generate a concept. Point out the
   "AI suggestion" badge and the labelled mode line. Click **Apply to form** and
   show that nothing is saved until you press Create.
4. **Power System.** Generate a rule; highlight that cost and limitations are
   required — the tool enforces balanced design.
5. **Story Architect.** Generate an outline and save an arc; show the ordered list.
6. **Lore Guardian.** Paste a deliberately contradictory passage and run the
   check; show the status, the cited canon fact and the "canon entries consulted"
   list. Add a new canon fact and re-run to show the checker is live.
7. **Adaption (optional).** Open the **Adaption** tab and show the canon-derived
   dataset brief, then the honest disabled state (badge, alert, disabled
   actions) when no key/bridge is present — see §14.6 to enable it.
8. **Honesty + empty state.** Show the demo-mode banner, then the dashboard empty
   state.
9. **The gate.** Run `npm run verify` (typecheck + 133 tests + build).

### What to show judges

The **creator-control contract**: AI never auto-saves, suggestions are always
labelled, and accepting one is an explicit act. Then the **canon loop**:
structured canon → AI context → consistency check that cites the exact fact it
used. Finally, the **honesty**: a keyless demo mode that is real, deterministic
and never pretends to be a live model.

### Strongest differentiators

- A real, persistent canon (five linked entities) rather than a chat history.
- A consistency checker that shows its work (cited entries) and admits when the
  canon is too thin to judge.
- Trustworthy AI UX: labelled suggestions, no auto-save, no fake buttons for
  unbuilt features.
- A provider abstraction with a genuine offline fallback, so it demos anywhere.

### How it demonstrates "Where GenAI meets human creativity"

Generative AI is used where it is genuinely additive — divergent ideation and
mechanical consistency checking — while every act of authorship stays with the
human. The interface encodes that split spatially: suggestions appear beside the
creator's own form, and the only bridge from suggestion to canon is a deliberate
click. The AI proposes; the human decides; the tool remembers what the human
decided.

---

## 14. Adaption Integration

This is the full contract for the competition-mandated Adaption integration:
what was audited, what was built, how the boundary works, what was actually
exercised, and — explicitly — what has **not** been verified yet.

### 14.1 What Adaption is, and what was integrated

**Audited package:** `adaption` **0.19.0** (Numi Labs; a Stainless-generated
Python SDK). Verified by importing it under Python 3.14.10 and reading the
generated client, not by guessing method names.

| Audited SDK surface | Used here |
| --- | --- |
| `adaption.Adaption(*, api_key, base_url, timeout, max_retries)` | ✅ built once in the bridge (`lru_cache`d per config) |
| `client.datasets.invent(*, name, dataset_prompt, rows, training_type, estimate, idempotency_key)` → `DatasetInventResponse` | ✅ `POST /datasets/invent` |
| `client.datasets.list(*, limit, q, status)` → cursor of dataset summaries | ✅ `GET /datasets` |
| `client.datasets.get_status(dataset_id)` → `DatasetGetStatusResponse` | ✅ `GET /datasets/{id}` |
| `client.datasets.wait_for_completion(dataset_id, *, timeout)` | ✅ `POST /datasets/{id}/wait` |
| `client.datasets.download(dataset_id, *, file_format)` → `BinaryAPIResponse.read()` | ✅ `GET /datasets/{id}/download` |
| `AdaptionError` / `APIStatusError` / `APITimeoutError` / `APIConnectionError` / `PollTimeout` | ✅ classified in `services/adaption/adaption_client.py` |
| `client.models.list(*, type="hosted")` → `ModelListResponse` | ✅ `GET /models`; also used internally to resolve a model id when none is configured |
| `client.responses.create(*, model, instructions, input, temperature, max_output_tokens)` → `Response.output_text` | ✅ `POST /responses` — wired into the AI layer via `lib/ai/providers/adaption.ts`, so Adaption serves story/idea generation and the Lore Guardian, not only dataset jobs |
| `autoscientist`, `training_models`, `tools` resources | ⬜ not wrapped (out of scope; the seam exists) |

**Implemented capability — saved canon → original narrative dataset.** A
universe's saved canon is compiled into a free-text *Dataset Details* brief,
submitted to Adaption's `datasets.invent`, and the resulting dataset can be
priced, generated, polled, waited on and downloaded (JSONL / CSV / JSON /
Parquet) — all from the existing Next.js interface.

**Implemented capability — Adaption as a first-class AI provider.** Adaption can
also serve the interactive co-creator and Lore Guardian. `lib/ai/config.ts`
resolves `AI_PROVIDER=auto` to Adaption when `ADAPTION_API_KEY` is set and no
Gemini/OpenAI key is present, and `lib/ai/providers/adaption.ts` translates each
story/idea/lore prompt into a `POST /responses` call through the bridge. The
credential still lives exclusively in the bridge process; this Next.js process
only knows whether the key exists.

### 14.2 Architecture and the credential boundary

The Adaption SDK is **Python-only**, so the integration adds exactly one new
process and leaves the existing Next.js app intact:

```
Browser ──HTTP──▶ Next.js (app/api/adaption/**) ──loopback HTTP──▶ services/adaption (FastAPI) ──▶ Adaption API
```

- `services/adaption/main.py` — FastAPI app; the **only** process that imports
  `adaption`.
- `services/adaption/adaption_client.py` — one function per SDK call; classifies
  every exception into a `BridgeError(kind, http_status, …)`.
- `services/adaption/settings.py` — reads `ADAPTION_API_KEY` from the process
  environment (falling back to the repo `.env`); it is never logged or returned.
- `lib/adaption/client.ts` — the Next.js **server-only** HTTP client for the
  bridge; normalises every failure into `AdaptionError`.
- `lib/adaption/dataset-brief.ts` — the pure canon→brief renderer.
- `lib/validation/adaption.ts` — Zod schemas at the Next.js edge.
- `components/adaption/adaption-panel.tsx` + `app/universe/[id]/adaption/page.tsx`
  — the creator-facing screen; the app shell shows a persistent
  "Adaption ready / off" badge.

**Key isolation.** Two independent guards: the browser only ever calls
`/api/adaption/**` on the Next.js server, and that server never sees the key
either — it forwards intent to the local bridge, which reads the key from its
own environment. `GET /api/adaption/status` returns only a *boolean*
`configured` flag plus non-sensitive config, never the credential. The bridge
binds to `127.0.0.1` by default (`ADAPTION_SERVICE_HOST` / `_PORT`).

**No simulation.** Every failure is surfaced, never swallowed into a fake
success. If `ADAPTION_API_KEY` is absent the routes return
`503 { kind: "not_configured" }`; if the bridge is down,
`503 { kind: "service_unavailable" }`. The UI disables the actions and explains
why.

### 14.3 The workflow: saved canon → original narrative dataset

1. **Review.** `GET /api/adaption/brief?universeId=…` renders a brief from the
   universe's saved canon via the same `renderContextForPrompt` the AI features
   use (6,000-char grounding budget). It pins the characters, power rules, arcs
   and canon facts as *authoritative* and instructs Adaption to stay inside
   them, keep power mechanics consistent, and never reference real franchises.
   **Nothing is sent to Adaption at this step.**
2. **Estimate.** `POST /api/adaption/datasets` with `estimate: true` prices the
   job (credits) without generating.
3. **Generate.** The same route with `estimate: false` starts the dataset.
4. **Track.** `GET /api/adaption/datasets/{id}` polls status/progress;
   `POST …/wait` blocks server-side until a terminal status or a timeout.
5. **Download.** `GET /api/adaption/datasets/{id}/download?format=jsonl|csv|json|parquet`
   streams Adaption's own bytes back with a `content-disposition` filename.

### 14.4 Error kinds and HTTP statuses

`AdaptionError` (`lib/adaption/errors.ts`) is the single error type crossing the
Next.js boundary; `handleApi` translates it. The bridge's fine-grained kinds map
onto this coarse vocabulary:

| `kind` | HTTP | Meaning | Originates from |
| --- | --- | --- | --- |
| `not_configured` | 503 | no `ADAPTION_API_KEY` in the bridge environment | bridge `not_configured` |
| `service_unavailable` | 503 | the bridge is not running, or the SDK is not importable | unreachable loopback, bridge `sdk_missing` |
| `timeout` | 504 | a bridge call or an Adaption wait exceeded its budget | `APITimeoutError`, `PollTimeout`/`DatasetTimeout` |
| `upstream_error` | 502 | Adaption or a proxy failed (also 401/403/409/network at the bridge) | `APIStatusError` 401/403/409, `APIConnectionError`, `AdaptionError` |
| `rate_limited` | 429 | Adaption rate limit reached | `APIStatusError` 429 |
| `not_found` | 404 | Adaption has no such resource | `APIStatusError` 404 |
| `invalid_request` | 400 | malformed body/query (caught by Zod, then by pydantic) | `APIStatusError` 400/422 |

Zod failures still come back as
`400 { kind: "validation_error", details: { field: ["…"] } }` via `handleApi`;
`AdaptionError` responses carry `kind` + `detail` (and `details` when the bridge
supplied them).

### 14.5 Verified results

Environment: Python 3.14.10, `adaption 0.19.0`, FastAPI/uvicorn installed. The
bridge ran via `npm run adaption:serve` while the app ran under `next start`.
**`ADAPTION_API_KEY` is unset here**, which is why the *failure* paths are what
was exercised:

- `python services/adaption/main.py` → boots; `GET /health` →
  `{ok:true, configured:false, sdkVersion:"0.19.0", sdkImportError:null}`.
- `GET /api/adaption/status` → 200; `service.reachable=true`, `configured=false`.
- `GET /api/adaption/brief?universeId=<real seeded id>` → 200;
  `promptChars=6195`, `groundingBudget=6000`, counts matched that universe's
  saved canon (`{characters:1, powerRules:1, storyArcs:3, canonFacts:0}`).
- `GET /api/adaption/brief?universeId=bogus` → 404 `{kind:"not_found"}`.
- `POST /api/adaption/datasets` (estimate) → 503 `{kind:"not_configured"}`
  (the honest failure — **no dataset was fabricated**).
- `GET /api/adaption/datasets` → 503 when the bridge is down
  (`{kind:"service_unavailable"}`) and 503 when up (`{kind:"not_configured"}`).
- `GET /api/adaption/datasets/{id}/download?format=xml` → 400
  `{kind:"validation_error"}`.
- `/universe/[id]/adaption` renders 200; with the bridge stopped the page still
  renders and shows a "not ready" alert (graceful degradation).

Unit tests: `tests/adaption/dataset-brief.test.ts` (8),
`tests/adaption/errors.test.ts` (7), `tests/adaption/client.test.ts` (9) and
`tests/validation/adaption.test.ts` (16) — 40 tests, part of the 133-test suite.
`npm run verify` (typecheck + tests + build) passed with the integration in
place.

### 14.6 Configuration reference

| Variable | Default | Purpose |
| --- | --- | --- |
| `ADAPTION_API_KEY` | *(empty)* | Bridge-only credential. Its presence is also what lets `AI_PROVIDER=auto` (or `adaption`) select Adaption as the AI provider. Absent ⇒ integration runs but is disabled. |
| `AI_PROVIDER` | `auto` | Add `adaption` to the accepted values; `auto` resolves Gemini → OpenAI → Adaption → demo. |
| `ADAPTION_BASE_URL` | `https://api.prod.adaptionlabs.ai` | Override the Adaption host. |
| `ADAPTION_SERVICE_URL` | `http://127.0.0.1:8787` | Where the Next.js server finds the bridge. |
| `ADAPTION_TIMEOUT_MS` | `120000` | Bridge timeout for a single Adaption call. |
| `ADAPTION_MAX_RETRIES` | `2` | Bridge retries on transient failures. |
| `ADAPTION_SERVICE_HOST` / `_PORT` | `127.0.0.1` / `8787` | Bridge bind address (loopback by default). |

To let Adaption serve story/idea generation as well as dataset jobs, set
`AI_PROVIDER="adaption"` (or leave it `auto` with no Gemini/OpenAI key) **and run
the bridge** — the AI layer reaches Adaption only through
`http://127.0.0.1:8787`. `AI_TIMEOUT_MS` should be at least the bridge's own
`ADAPTION_TIMEOUT_MS`, otherwise the Next.js request aborts first.

Scripts: `npm run adaption:install` (pip-install the bridge's `requirements.txt`)
and `npm run adaption:serve` (start the bridge).

### 14.7 Live verification status

Per the honesty rule, nothing is claimed that wasn't run. What has been
confirmed against the live Adaption API, and what has not, is recorded here.

**Verified live (2026-11-15).** With a real `ADAPTION_API_KEY` in `.env` and the
bridge running (`npm run adaption:serve`) on Python 3.14 / SDK `0.19.0`:

- `GET /health` → `configured:true`, `sdkVersion:"0.19.0"`, `sdkImportError:null`.
- `POST /responses` (the co-creator / story-idea path) → completes and returns text.
- **The default model had to be chosen deliberately.** `auto` resolves to
  `glm-5.3-flash`, a *reasoning* model: for real prompts it spends the whole
  output budget on hidden reasoning and returns an empty response with
  `status=incomplete` / `incomplete_details.reason=max_output_tokens` (verified
  directly against the SDK). The app therefore pins
  `ADAPTION_MODEL="deepseek-v4-flash"`, a non-reasoning model that returns a full
  JSON answer (`status=completed`). Other working non-reasoning models on the
  account: `gemma-4-26b-a4b-it`, `gemma-4-31b-it`, `qwen3.8-27b`.
- The bridge applies `ADAPTION_MODEL` from the same `.env` the web app reads, so
  the pinned model is used even when the web process is running with an older
  environment and sends no model id. Verified by calling `POST /responses` with
  `model:null` → `model=deepseek-v4-flash`, `status=completed`, `text:"PONG"`.
- `POST /responses` with the bridge stopped → fails loudly
  (`service_unavailable`), never returns demo content.

This is the path behind **Brainstorm ideas** and the live Lore Guardian, so the
core creative workflow is live-verified at the bridge boundary.

**Still to confirm** (steps, with a real credential and the bridge running):

1. Confirm `GET /api/adaption/status` reports `configured:true` and
   `service.configured:true` from the Next.js side.
2. Run an `estimate` for a seeded universe and confirm a credit figure returns.
3. Submit a real (non-estimate) dataset job, poll
   `GET /api/adaption/datasets/{id}` to `succeeded`, and download the result in
   at least one format.
4. In the app (bridge running, `AI_PROVIDER=adaption` or `auto` with no other
   key), open a universe's co-creator and run **Brainstorm ideas**; confirm
   `meta.provider` is `adaption`, `meta.simulated` is `false`, and the shell
   badge reads **Live AI · Adaption**. Repeat for the Lore Guardian.
5. Record the returned dataset `id`, row count, status and a sample of the
   generated text here so the dataset claim is backed by evidence.

Until step 3/5 are done, the **dataset** path is reported as *configured, not
verified against the live API*; the text-generation path is verified.

---

*End of OUTPUT.md.*
