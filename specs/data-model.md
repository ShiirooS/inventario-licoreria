# Modelo de datos

Fuente de verdad: `prisma/schema.prisma`. Reglas de negocio: `specs/business-rules.md`.

## Diagrama de entidades

```mermaid
erDiagram
    User ||--o{ StockMovement : "registra"
    User ||--o{ Sale : "vende"
    User ||--o{ AuditLog : "genera"
    Category ||--o{ Product : "agrupa"
    Product ||--o{ Lot : "se recibe en"
    Product ||--o{ StockMovement : "tiene kardex"
    Product ||--o{ SaleItem : "aparece en"
    Supplier ||--o{ Lot : "provee"
    Lot ||--o{ StockMovement : "origina"
    Sale ||--o{ SaleItem : "contiene"
    Sale ||--o{ StockMovement : "descuenta con"

    User {
        string id PK
        string username UK
        string fullName
        string passwordHash
        enum role "ADMIN | CASHIER | WAREHOUSE"
        boolean active
        datetime createdAt
    }
    Category {
        string id PK
        string name UK
    }
    Product {
        string id PK
        string barcode UK
        string name
        string categoryId FK
        int volumeMl
        float abv
        int priceCents
        int taxRate "0, 7, 10 o 15"
        int unitsPerCase
        int minStock
        boolean active
        datetime createdAt
        datetime updatedAt
    }
    Supplier {
        string id PK
        string name UK
        string ruc
        string phone
    }
    Lot {
        string id PK
        string productId FK
        string supplierId FK
        string lotCode "UK con productId"
        int quantityReceived
        int quantityRemaining
        int unitCostCents
        datetime expiresAt
        datetime receivedAt
    }
    StockMovement {
        string id PK
        string productId FK
        string lotId FK
        enum type "ENTRY | SALE | WASTE | ADJUSTMENT"
        int quantity
        int balanceAfter
        string reason
        string saleId FK
        string userId FK
        datetime createdAt
    }
    Sale {
        string id PK
        int number UK
        string userId FK
        enum paymentMethod "CASH | CARD | YAPPY"
        boolean ageConfirmed
        int subtotalCents
        int taxCents
        int totalCents
        datetime createdAt
    }
    SaleItem {
        string id PK
        string saleId FK
        string productId FK
        int quantity
        int unitPriceCents
        int taxCents
        int subtotalCents
    }
    AuditLog {
        string id PK
        string userId FK
        string action
        string entity
        string entityId
        json detail
        datetime createdAt
    }
```

## Decisiones no obvias

| Decisión | Por qué |
|---|---|
| El stock no se guarda en `Product`; es la suma de `Lot.quantityRemaining` (BR-01). | Un único origen de verdad: no hay contador que pueda desincronizarse de los lotes. |
| `StockMovement` es un kardex solo de inserción (BR-03). Un error se corrige con otro movimiento, nunca con `UPDATE` o `DELETE`. | Trazabilidad completa para inspección sanitaria y auditoría. |
| Cada movimiento guarda `balanceAfter`. | El saldo histórico se lee sin recalcular toda la historia. |
| Un `CHECK` impide `Lot.quantityRemaining < 0` (BR-06). | La base de datos rechaza un stock negativo aunque falle la capa de aplicación. |
| Un `CHECK` impide `StockMovement.quantity = 0`. | Un movimiento sin cantidad no aporta nada al kardex; un ajuste debe tener signo y magnitud distintos de cero (BR-12). |
| Todo cambio de stock escribe movimiento y `AuditLog` en la misma transacción (BR-02). | Sin movimiento sin auditoría ni auditoría huérfana. |
| Dinero en centavos enteros (`priceCents`, `taxCents`, `unitCostCents`, `totalCents`). | Evita errores de coma flotante; el ITBMS se redondea al centavo por línea (BR-09). |
| `Lot` guarda `expiresAt` y `receivedAt`; el FIFO ordena por `receivedAt` (BR-04). | El lote más antiguo sale primero; un lote vencido no se vende (BR-05). |
| `Product.taxRate` y `priceCents` los fija el servidor desde el catálogo (BR-08). | El cliente solo envía producto y cantidad. |
| `Product` no se borra: `active = false` (BR-15). | Las ventas y el kardex siguen apuntando a productos existentes. |
| `Sale.number` es autoincremental y único. | Número de recibo legible sin depender del UUID. |
| `StockMovement.saleId` es opcional. | Solo las ventas lo llenan; entradas, mermas y ajustes no tienen venta. |
| `AuditLog.detail` es JSON libre. | Cada acción guarda su propio contexto (`lotId`, `quantity`, `balanceAfter`, `reason`, `saleId`). |
| `Lot` tiene `@@unique([productId, lotCode])` y `Product.barcode` es único. | Códigos de lote por producto y código de barras único en el catálogo (BR-14). |
