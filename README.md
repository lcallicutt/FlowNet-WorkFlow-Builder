# FlowNet Workflow Builder

Turn a repetitive business process into an **implementation-ready automation plan** — complete with workflow logic, technology recommendations, testing requirements, savings estimates, and next steps.

FlowNet Workflow Builder helps consultants and businesses **map, evaluate, price, document, and prepare** business processes for automation. It deliberately does **not** execute workflows — n8n, GoHighLevel, Make, Zapier, or custom code do that. This tool answers the questions that come first:

- What should be automated?
- How should the workflow operate?
- Which platform should run it?
- What is the automation worth?
- How should it be tested and maintained?

## Running the app

```bash
npm install
npm run dev        # API server (:3001) + Vite dev server (:5173) together
npm run build      # type-check client + server, production build to dist/
npm start          # production: Express serves the API and the built SPA on :3001
```

Built with React 18 + TypeScript + Vite + Tailwind CSS 4 on the frontend, and Express + Drizzle ORM + Postgres on the backend.

## Database (Neon)

Workflows are stored in Postgres via [Neon](https://neon.tech):

1. Create a Neon project and copy the connection string (Neon console → **Connect**).
2. `cp .env.example .env` and paste it as `DATABASE_URL`.
3. Start the app — the server creates the `workflows` table and indexes automatically on first start (no migration step needed).

**No `DATABASE_URL`?** The server falls back to an embedded local Postgres ([PGlite](https://pglite.dev)) stored in `.data/` — zero-setup development with the exact same SQL, schema, and code path. Set `DATABASE_URL` whenever you're ready to point at Neon.

The schema (`server/schema.ts`) keeps the full workflow document in a `jsonb` column and denormalizes the filterable/aggregatable fields (client, department, industry, type, status, platform, complexity, hours saved, monthly value) into indexed scalar columns — ready for the FlowNet Analytics Dashboard to query with plain SQL later. The API surface is small: `GET /api/workflows`, `PUT /api/workflows/:id` (upsert), `DELETE /api/workflows/:id`, `GET /api/health`.

## MVP pages

| Page | What it does |
| --- | --- |
| **Dashboard** | Total / draft / approved / active workflows, estimated hours saved, estimated client value, workflows by client and by status, recent activity. Includes a one-click sample-data loader. |
| **Workflow Library** | Search plus filters for client, department, industry, status, complexity, platform, and workflow type. |
| **Workflow Builder** | A guided 10-step intake: business context → current process → trigger & frequency → applications → pain points → future state → human approvals → exceptions & risks → savings calculation → review & generate. |
| **Workflow Detail** | Executive summary, current-state process, future-state visual workflow map, tech stack, integrations, approval points, exception rules, data & security considerations, phased implementation plan, testing checklist, risks, pricing recommendation with ROI, notes, and version history. |
| **Template Library** | 15 pre-built patterns (lead capture, missed-call text-back, appointment booking, client onboarding, invoice follow-up, email intake & routing, content repurposing, church visitor follow-up, donation acknowledgment, event registration, support escalation, document approval, employee onboarding, SOP generation, KPI reporting) that pre-fill the builder. |

## Core workflow structure

Every generated future-state workflow follows the standard pattern:

**Trigger → Conditions → Actions → Decisions → Human Review → Output → Logging → Error Handling**

## The generation engine (`src/lib/generator.ts`)

Deterministic, rule-based generation from the intake answers:

- **Future-state map** — rewrites repetitive manual steps as automated actions and inserts validation, dedupe, exception routing, approval gates, logging, and error handling.
- **Platform recommendation** — GoHighLevel for lead/communication-centric processes, n8n for complex/custom/API-heavy work, Make for multi-app scenarios, Zapier for short linear flows (with a stated reason).
- **Complexity score (1–10)** — from step count, connected apps, approvals, exceptions, people involved, and custom-logic signals.
- **Savings estimate** — automation coverage (30–90% depending on how repetitive the process is and how many approval gates exist) × frequency × minutes × hourly labor value.
- **Pricing suggestion** — setup fee anchored to complexity and integration count; monthly support fee anchored to ~12% of monthly value delivered (min $97), with the client-facing ROI multiple shown alongside.
- **Checklists** — a 4-phase implementation plan (foundation → build → test & launch → handoff) and a testing checklist that includes a scenario for every approval gate and exception rule entered.

Every workflow also gets a standard **run-logging step** so the future FlowNet Analytics Dashboard can consume run history, time saved, error rates, and client ROI.

## Data model

`Workflow = intake + generated plan + status + notes + version history` — see `src/types.ts`. Statuses: `draft → approved → active → archived`. Version history records generation, regeneration, and status changes. The frontend keeps an optimistic in-memory cache (`src/lib/store.ts`) synced to the API.

## Product phases

1. **Internal consulting tool** (this MVP) — audits, discovery calls, proposals.
2. **Client portal** — clients review, comment, approve.
3. **AI-assisted generation** — from discovery answers, Loom videos, transcripts, SOPs.
4. **Execution integrations** — push approved designs to n8n / GoHighLevel / Make.
5. **FlowNet Analytics Dashboard** — the reporting layer over workflows designed here.
