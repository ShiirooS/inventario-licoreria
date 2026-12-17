# Arquitectura

## Versión original (plan inicial)

```mermaid
flowchart LR
  U[Navegador] --> W[Next.js]
  W --> I[Istio]
  I --> S1[NestJS por dominio]
  S1 --> P[(PostgreSQL)]
  S1 --> R[(Redis)]
  S1 --> G[GrowthBook]
```

> Reconstruida a partir de `PLAN.md`. Si el diagrama enviado al profesor es distinto, reemplázala por ese.

## Versión final

```mermaid
flowchart LR
  U[Navegador] -->|cookies httpOnly| W["Next.js<br/>UI + proxy /api"]
  W -->|JWT| A
  subgraph A["NestJS: monolito modular"]
    direction TB
    K["kernel<br/>auth guards · flags · stock ledger"]
    M["auth · catalog · inventory<br/>purchases · sales · reports · audit"]
    M --> K
  end
  A -->|Prisma| P[(PostgreSQL 16)]
  A -->|caché y refresh tokens| R[(Redis 7)]
  A -->|flags cada 5 s| G[GrowthBook]
  G --> MO[(MongoDB)]
```

## Qué cambió y por qué

| Cambio | Motivo |
|---|---|
| Istio queda fuera | Con un solo servicio no hay malla que gestionar. Sería el paso siguiente si los módulos se separan. |
| `StockLedgerService` en el kernel | Ventas, compras e inventario mueven stock. Un único punto garantiza FIFO, bloqueo, kardex y auditoría iguales. |
| MongoDB | Lo exige GrowthBook. La aplicación no lo usa. |
| `FLAGS_OFF` | Permite apagar un módulo aunque GrowthBook no esté disponible. |

## Capas del frontend

```mermaid
flowchart TD
  app --> features --> ui-blocks --> ui-compounds --> ui-primitives --> core
  features --> hooks
  ui-blocks --> hooks
  hooks --> core
```

Cada capa es una librería Nx con tag `type:*`. Un import hacia arriba rompe el lint (`@nx/enforce-module-boundaries`).

## Una venta, de punta a punta

```mermaid
sequenceDiagram
  actor C as Cajero
  participant W as Next.js
  participant S as sales
  participant L as StockLedger
  participant DB as PostgreSQL
  C->>W: Cobrar
  W->>S: POST /api/sales + JWT
  S->>DB: BEGIN y bloqueo de productos en orden
  S->>S: valida edad, calcula precio e ITBMS
  S->>L: consume (FIFO)
  L->>DB: lotes, kardex y auditoría
  alt stock suficiente
    DB-->>C: 201 y recibo
  else falta stock
    DB-->>C: 409, nada cambia
  end
```
