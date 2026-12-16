# Plan de acción — Sistema de Inventario para Licorería (multiagente)

Proyecto Final · Tópicos Especiales II · UTP FISC 1GS-241
Pregunta guía: ¿Cómo usar IA multiagente para acelerar el ciclo completo de desarrollo sin sacrificar calidad?

---

## 1. Stack definitivo (con ajustes del arquitecto)

| Capa | Tecnología | Nota del arquitecto |
|---|---|---|
| Monorepo | **Nx** | Front y back en un solo repo; tags + `@nx/enforce-module-boundaries` |
| Backend | **NestJS** (TypeScript) | Monolito modular: un módulo Nest por dominio |
| Frontend | **Next.js (App Router) + React + TypeScript** | Arquitectura en capas con Compound Components como patrón principal |
| Estado | **Zustand** | Solo `core` y `hooks` lo conocen; la UI accede vía `hooks/adapters` |
| Server state | **TanStack Query** | Queries y caché del lado del cliente, dentro de `hooks` |
| HTTP | **Axios** en `core/http` | Con interceptores para JWT y errores; lo usan las API routes (proxy) hacia NestJS |
| Base de datos | **PostgreSQL 16** + **Prisma** (o TypeORM) | Migraciones versionadas = modelo de datos entregable |
| Caché | **Redis** | Catálogo, reportes y sesiones/refresh tokens |
| Feature flags | **GrowthBook** (self-hosted en Docker) | Un flag por módulo (`module.sales`, `module.reports`, …) como *kill switch* |
| Malla de servicios | **Istio** → **fase futura** | Con un monolito modular, Istio no aporta y consume horas. Queda en el diagrama "final/futuro" |
| Contenedores | **Docker Compose** | api, web, postgres, redis, growthbook |
| CI | **GitHub Actions** | lint → test → build en cada PR |
| Tests | Jest (Nest), Jest + React Testing Library (web), Supertest (e2e API) | |
| IA / MCP | **GitHub MCP server** | Issues, branches y PRs de los agentes; cumple el requisito MCP |

### Arquitectura frontend
- Se aplica el prompt de capas tal cual: `app` → `features` → `ui-blocks` → `ui-compounds` → `ui-primitives` → `hooks` → `core`.
- **Proxy de API**: el navegador llama a las API routes de Next.js (`app/api/*`) y estas llaman a NestJS.
- **`country/<iso2>`** → **no se usa** (una sola tienda en Panamá). Se elimina el patrón Registry/Resolver.

---

## 2. Módulos funcionales (alcance del MVP)

| # | Módulo | Backend (Nest) | Frontend | Flag |
|---|---|---|---|---|
| M0 | Auth y roles (admin, cajero, bodeguero) | JWT + refresh en Redis, guards por rol, bcrypt | Login | siempre on |
| M1 | Catálogo de productos | CRUD, categoría, ml, grado alcohólico, código de barras, impuesto | Lista + formulario | `module.catalog` |
| M2 | Inventario y kardex | Stock, mínimos, unidad/caja, ajustes por merma | Stock + alertas | `module.inventory` |
| M3 | Compras/entradas | Proveedores, recepción por lote y vencimiento | Formulario de recepción | `module.purchases` |
| M4 | Ventas (POS básico) | Venta que descuenta stock con FIFO por lote y confirmación de mayoría de edad | Pantalla de caja | `module.sales` |
| M5 | Reportes | Más vendidos, valor del inventario, por agotarse (caché Redis) | Dashboard | `module.reports` |
| M6 | Auditoría | Bitácora de quién cambió el stock y cuándo | Tabla de auditoría | `module.audit` |

**Fuera de alcance (trabajo futuro):** multi-sucursal, facturación electrónica oficial, Istio/microservicios, app móvil.

---

## 3. Organización de agentes

```
                 ┌─────────────────────────────────┐
  Bruno (Director)│  Aprueba plan, PRs y merges     │
                 └───────────────┬─────────────────┘
                                 │
             ┌───────────────────▼───────────────────┐
             │ ARQUITECTO-ORQUESTADOR (Opus 5.5 /     │
             │ Sonnet 5.5): planifica, crea issues,   │
             │ asigna, revisa PRs (code review),      │
             │ resuelve conflictos, escribe specs     │
             └──┬──────┬──────┬──────┬──────┬────────┘
                │      │      │      │      │   (paralelo, Haiku 5.5)
          ┌─────▼┐ ┌───▼──┐ ┌─▼────┐ ┌▼─────┐ ┌▼────────┐
          │infra │ │db    │ │api-* │ │web-* │ │qa-docs  │
          └──────┘ └──────┘ └──────┘ └──────┘ └─────────┘
```

| Agente | Modelo | Responsabilidad | Rama |
|---|---|---|---|
| `architect` | Opus 5.5 (o Sonnet 5.5) | Orquesta, hace code review, specs, ADRs y diagrama | `main` (solo merges) |
| `infra` | Haiku 5.5 | Nx workspace, Docker Compose, CI, GrowthBook | `feat/infra-*` |
| `db` | Haiku 5.5 | Esquema Prisma, migraciones, seed, modelo ER | `feat/db-*` |
| `api-<modulo>` | Haiku 5.5 (una instancia por módulo) | Módulo Nest + tests unitarios y e2e | `feat/api-<modulo>` |
| `web-<modulo>` | Haiku 5.5 (una instancia por módulo) | Feature React (Next.js) + componentes + tests | `feat/web-<modulo>` |
| `qa-docs` | Haiku 5.5 | Tests faltantes, README, AI Development Log, CHANGELOG | `docs/*`, `test/*` |

**Reglas para ahorrar tokens**
- Cada subagente recibe **solo**: el issue, la spec del módulo, `CLAUDE.md` y los contratos (`libs/core/types`). No recibe el repo completo.
- Se trabaja por **contrato primero**: el arquitecto define DTOs/tipos en `libs/shared/contracts` antes de lanzar back y front en paralelo.
- Cada subagente trabaja en su propio **git worktree**, así no hay conflictos.
- El orquestador revisa diffs, no archivos completos.

---

## 4. Fases y paralelismo (ajustado a la entrega de hoy)

| Hora | Fase | Agentes en paralelo | Salida |
|---|---|---|---|
| 0:00–0:30 | **F0 Specs y contratos** | `architect` | `specs/*`, issues en GitHub, `libs/shared/contracts`, `CLAUDE.md` |
| 0:30–1:15 | **F1 Fundaciones** | `infra` ∥ `db` | Nx + Docker + CI ∥ esquema + migración + seed |
| 1:15–3:15 | **F2 Módulos** | `api-auth` ∥ `api-catalog` ∥ `api-inventory` ∥ `api-sales` ∥ `web-shell+auth` ∥ `web-catalog` ∥ `web-inventory` ∥ `web-sales` | PRs por módulo con tests |
| 3:15–3:45 | **F3 Integración** | `architect` (review + merge) ∥ `api-reports`/`api-audit` | `main` verde |
| 3:45–4:30 | **F4 QA y docs** | `qa-docs` ∥ `architect` (diagrama final) | README, AI log, CHANGELOG, diagrama |
| 4:30–5:15 | **F5 Demo y slides** | Bruno | Demo grabada como respaldo + 5 láminas |
| **5:30 PM** | **Entrega en Teams** | | |

Si el tiempo se acaba, se recortan en este orden: M6 Auditoría → M5 Reportes → M3 Compras. M0, M1, M2 y M4 forman el núcleo de la demo.

---

## 5. Checklist de entregables (según el PDF)

| Entregable | Dónde / cómo |
|---|---|
| Repositorio Git con ramas | `main` + `feat/*`, `docs/*`, `test/*` |
| Issues | Un issue por tarea, etiquetas `agent:<nombre>` y `human` |
| Commits identificables | Prefijo `[human]` o `[agent:<nombre>]` + trailer `Co-Authored-By` |
| PRs | Un PR por issue; el review lo hace `architect` y el merge lo aprueba Bruno |
| Pruebas automatizadas | GitHub Actions corriendo lint, test y build |
| Pruebas unitarias | `*.spec.ts` junto a cada archivo |
| Historial de cambios | `CHANGELOG.md` (Conventional Commits) |
| Modelo de datos | `specs/data-model.md` + diagrama ER (Mermaid) |
| Diagrama de arquitectura final | `specs/architecture.md` (original vs. final) |
| README | Setup, `docker compose up`, usuarios demo |
| AI Development Log | `specs/ai-log.md`: agente, modelo, tarea, tokens aprox., resultado, corrección humana |
| Specs | `outcome.md`, `architecture.md`, `business-rules.md`, `api.md`, `acceptance-criteria.md`, `ai-log.md`, `feature-flags.md`, `security.md` |
| MCP | GitHub MCP server usado por los agentes |
| Skills / Markdowns | `CLAUDE.md` + `.claude/agents/*.md` (roles) + `.claude/skills/*` |

---

## 6. Presentación (5 láminas, 4 min)
1. Problema y solución (licorería: robo interno, quiebre de stock, vencimientos).
2. Arquitectura: diagrama original vs. final.
3. Equipo de agentes: orquestador Opus/Sonnet + subagentes Haiku, y por qué (costo vs. calidad).
4. Evidencia: Issues/PRs, commits humano/agente, tests en CI, feature flags.
5. AI Development Log: métricas, errores de los agentes y cómo los corregiste.
Después, la demo: login → venta → stock baja → alerta → apagar `module.sales` en GrowthBook y ver que el resto sigue funcionando.
