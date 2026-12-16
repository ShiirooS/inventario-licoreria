# Action Plan — Liquor Store Inventory System (multi-agent)

Final Project · Tópicos Especiales II · UTP FISC 1GS-241
Guiding question: How can multi-agent AI be used to accelerate the full development cycle without sacrificing quality?

---

## 1. Final stack (with the architect's adjustments)

| Layer | Technology | Architect's note |
|---|---|---|
| Monorepo | **Nx** | Front and back in a single repo; tags + `@nx/enforce-module-boundaries` |
| Backend | **NestJS** (TypeScript) | Modular monolith: one Nest module per domain |
| Frontend | **Next.js (App Router) + React + TypeScript** | Layered architecture with Compound Components as the main pattern |
| State | **Zustand** | Only `core` and `hooks` know about it; the UI accesses it via `hooks/adapters` |
| Server state | **TanStack Query** | Client-side queries and cache, inside `hooks` |
| HTTP | **Axios** in `core/http` | With interceptors for JWT and errors; used by the API routes (proxy) to reach NestJS |
| Database | **PostgreSQL 16** + **Prisma** (or TypeORM) | Versioned migrations = data model deliverable |
| Cache | **Redis** | Catalog, reports and sessions/refresh tokens |
| Feature flags | **GrowthBook** (self-hosted in Docker) | One flag per module (`module.sales`, `module.reports`, …) as a *kill switch* |
| Service mesh | **Istio** → **future phase** | With a modular monolith, Istio adds no value and eats up hours. It stays in the "final/future" diagram |
| Containers | **Docker Compose** | api, web, postgres, redis, growthbook |
| CI | **GitHub Actions** | lint → test → build on every PR |
| Tests | Jest (Nest), Jest + React Testing Library (web), Supertest (API e2e) | |
| AI / MCP | **GitHub MCP server** | Issues, branches and PRs from the agents; meets the MCP requirement |

### Frontend architecture
- The layers prompt is applied as is: `app` → `features` → `ui-blocks` → `ui-compounds` → `ui-primitives` → `hooks` → `core`.
- **API proxy**: the browser calls the Next.js API routes (`app/api/*`), and these call NestJS.
- **`country/<iso2>`** → **not used** (a single store in Panama). The Registry/Resolver pattern is removed.

---

## 2. Functional modules (MVP scope)

| # | Module | Backend (Nest) | Frontend | Flag |
|---|---|---|---|---|
| M0 | Auth and roles (admin, cashier, warehouse clerk) | JWT + refresh in Redis, role-based guards, bcrypt | Login | always on |
| M1 | Product catalog | CRUD, category, ml, alcohol content, barcode, tax | List + form | `module.catalog` |
| M2 | Inventory and kardex (stock movement ledger) | Stock, minimums, unit/case, shrinkage adjustments | Stock + alerts | `module.inventory` |
| M3 | Purchases/stock receipts | Suppliers, receiving by batch and expiration date | Receiving form | `module.purchases` |
| M4 | Sales (basic POS) | Sale that deducts stock using FIFO by batch, with legal drinking age confirmation | Checkout screen | `module.sales` |
| M5 | Reports | Best sellers, inventory value, running low (Redis cache) | Dashboard | `module.reports` |
| M6 | Audit | Log of who changed the stock and when | Audit table | `module.audit` |

**Out of scope (future work):** multi-branch, official electronic invoicing, Istio/microservices, mobile app.

---

## 3. Agent organization

```
                 ┌─────────────────────────────────┐
 Bruno (Director)│  Approves plan, PRs and merges  │
                 └───────────────┬─────────────────┘
                                 │
             ┌───────────────────▼───────────────────┐
             │ ARCHITECT-ORCHESTRATOR (Opus 5.5 /    │
             │ Sonnet 5.5): plans, creates issues,   │
             │ assigns, reviews PRs (code review),   │
             │ resolves conflicts, writes specs      │
             └──┬──────┬──────┬──────┬──────┬────────┘
                │      │      │      │      │   (parallel, Haiku 5.5)
          ┌─────▼┐ ┌───▼──┐ ┌─▼────┐ ┌▼─────┐ ┌▼────────┐
          │infra │ │db    │ │api-* │ │web-* │ │qa-docs  │
          └──────┘ └──────┘ └──────┘ └──────┘ └─────────┘
```

| Agent | Model | Responsibility | Branch |
|---|---|---|---|
| `architect` | Opus 5.5 (or Sonnet 5.5) | Orchestrates, does code review, specs, ADRs and diagram | `main` (merges only) |
| `infra` | Haiku 5.5 | Nx workspace, Docker Compose, CI, GrowthBook | `feat/infra-*` |
| `db` | Haiku 5.5 | Prisma schema, migrations, seed, ER model | `feat/db-*` |
| `api-<module>` | Haiku 5.5 (one instance per module) | Nest module + unit and e2e tests | `feat/api-<module>` |
| `web-<module>` | Haiku 5.5 (one instance per module) | React feature (Next.js) + components + tests | `feat/web-<module>` |
| `qa-docs` | Haiku 5.5 | Missing tests, README, AI Development Log, CHANGELOG | `docs/*`, `test/*` |

**Rules to save tokens**
- Each subagent receives **only**: the issue, the module spec, `CLAUDE.md` and the contracts (`libs/core/types`). It does not receive the full repo.
- Work is **contract-first**: the architect defines DTOs/types in `libs/shared/contracts` before launching back and front in parallel.
- Each subagent works in its own **git worktree**, so there are no conflicts.
- The orchestrator reviews diffs, not full files.

---

## 4. Phases and parallelism (adjusted to today's deadline)

| Time | Phase | Agents in parallel | Output |
|---|---|---|---|
| 0:00–0:30 | **F0 Specs and contracts** | `architect` | `specs/*`, GitHub issues, `libs/shared/contracts`, `CLAUDE.md` |
| 0:30–1:15 | **F1 Foundations** | `infra` ∥ `db` | Nx + Docker + CI ∥ schema + migration + seed |
| 1:15–3:15 | **F2 Modules** | `api-auth` ∥ `api-catalog` ∥ `api-inventory` ∥ `api-sales` ∥ `web-shell+auth` ∥ `web-catalog` ∥ `web-inventory` ∥ `web-sales` | PRs per module with tests |
| 3:15–3:45 | **F3 Integration** | `architect` (review + merge) ∥ `api-reports`/`api-audit` | `main` green |
| 3:45–4:30 | **F4 QA and docs** | `qa-docs` ∥ `architect` (final diagram) | README, AI log, CHANGELOG, diagram |
| 4:30–5:15 | **F5 Demo and slides** | Bruno | Recorded demo as backup + 5 slides |
| **5:30 PM** | **Submission on Teams** | | |

If time runs out, cut in this order: M6 Audit → M5 Reports → M3 Purchases. M0, M1, M2 and M4 form the core of the demo.

---

## 5. Deliverables checklist (per the PDF)

| Deliverable | Where / how |
|---|---|
| Git repository with branches | `main` + `feat/*`, `docs/*`, `test/*` |
| Issues | One issue per task, labels `agent:<name>` and `human` |
| Identifiable commits | Prefix `[human]` or `[agent:<name>]` + `Co-Authored-By` trailer |
| PRs | One PR per issue; `architect` does the review and Bruno approves the merge |
| Automated tests | GitHub Actions running lint, test and build |
| Unit tests | `*.spec.ts` next to each file |
| Change history | `CHANGELOG.md` (Conventional Commits) |
| Data model | `specs/data-model.md` + ER diagram (Mermaid) |
| Final architecture diagram | `specs/architecture.md` (original vs. final) |
| README | Setup, `docker compose up`, demo users |
| AI Development Log | `specs/ai-log.md`: agent, model, task, approx. tokens, result, human correction |
| Specs | `outcome.md`, `architecture.md`, `business-rules.md`, `api.md`, `acceptance-criteria.md`, `ai-log.md`, `feature-flags.md`, `security.md` |
| MCP | GitHub MCP server used by the agents |
| Skills / Markdowns | `CLAUDE.md` + `.claude/agents/*.md` (roles) + `.claude/skills/*` |

---

## 6. Presentation (5 slides, 4 min)
1. Problem and solution (liquor store: internal theft, stockouts, expirations).
2. Architecture: original vs. final diagram.
3. Agent team: Opus/Sonnet orchestrator + Haiku subagents, and why (cost vs. quality).
4. Evidence: Issues/PRs, human/agent commits, tests in CI, feature flags.
5. AI Development Log: metrics, agent errors and how you corrected them.
Then, the demo: login → sale → stock goes down → alert → turn off `module.sales` in GrowthBook and see that the rest keeps working.
