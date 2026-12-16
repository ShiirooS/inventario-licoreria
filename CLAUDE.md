# Inventario Licorería — rules for every agent

Nx monorepo: `apps/api` (NestJS), `apps/web` (Next.js App Router), `libs/shared/contracts`, `libs/web/*` (one lib per layer).
Read only your issue, the spec it names, and the contracts. Touch only the paths your issue allows.

## Contracts first
- Types shared by front and back live in `libs/shared/contracts/src/<domain>.ts`. Import them as `@licoreria/contracts/<domain>`. Do not change a contract: report the problem instead.
- Endpoints, roles and status codes: `specs/api.md`. Business rules: `specs/business-rules.md`.
- Money is integer cents. Dates are ISO strings on the wire.

## Backend (`apps/api/src`)
- One folder per domain in `modules/<domain>`: controller → service → repository (Prisma). The `*.module.ts` stub exists and is already registered in `app.module.ts`.
- `kernel/` is global and read-only for you: `PrismaService`, `RedisService` (`cached`, `invalidate`), `StockLedgerService` (the only way to change stock), `FeatureFlagGuard('module.x')`, `@Roles(...)`, `@Public()`, `@CurrentUser()`.
- JWT is required everywhere by default. DTOs are classes validated with `class-validator`, in `<domain>.dto.ts`, and `implements` the contract type.
- Decorated constructor parameters and DTO types need value imports (not `import type`), or Nest loses the metadata.

## Frontend
Dependencies go down only: `app → features → ui-blocks → ui-compounds → ui-primitives`, plus `hooks → core`. ESLint enforces it.
- Import as `@licoreria/<layer>/<path>`; inside the same lib use relative paths. No `index.ts` barrels.
- Multi-section components are compound objects with `Root`. Screen state lives in the block's `Provider`; its Context is private.
- `ui-*` receives `t` and navigation callbacks by props: no router, no `useTranslation`.
- Only `core` and `hooks` know Zustand; the UI goes through `hooks/adapters`.
- No layout props (`showX`, `isCompact`, `variant`): compose pieces.
- The browser calls `/api/*` (Next proxy), never NestJS directly.

## Style
- Code in English, UI text in Spanish (in `core/src/i18n/<domain>.ts`). kebab-case files. Tests next to the file (`*.spec.ts` api, `*.test.tsx` web).
- Small functions, no comments that repeat the code, no `any`.

## Done means
`npx nx lint <project>`, `npx nx typecheck <project>` and `npx nx test <project>` pass. Report real output: never claim a check you did not run.

## Git
- Never commit to `main`. Message: `[agent:<name>] feat(<scope>): <what>` or `[human] ...`, ending with the trailer `Co-Authored-By: Claude <Model> <noreply@anthropic.com>`.
