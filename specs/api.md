# API

Base: `/api`. JSON. Every route needs `Authorization: Bearer <accessToken>` except those marked public.
Types named here are in `libs/shared/contracts/src`.

| Method and path | Roles | Body / query → response | Errors |
|---|---|---|---|
| GET `/health` | public | → `{status}` | |
| GET `/flags` | any | → `FlagMap` | |
| POST `/auth/login` | public | `LoginRequest` → 200 `AuthTokens` | 401 |
| POST `/auth/refresh` | public | `RefreshRequest` → 200 `AuthTokens` (rotates) | 401 |
| POST `/auth/logout` | public | `RefreshRequest` → 204 | |
| GET `/auth/me` | any | → `SessionUser` | |
| GET `/catalog/categories` | any | → `Category[]` | |
| GET `/catalog/products` | any | `ProductQuery` → `Page<Product>` (active only) | |
| GET `/catalog/products/:id` | any | → `Product` | 404 |
| POST `/catalog/products` | ADMIN | `CreateProductRequest` → 201 `Product` | 409 barcode taken |
| PATCH `/catalog/products/:id` | ADMIN | `UpdateProductRequest` → `Product` | 404, 409 |
| DELETE `/catalog/products/:id` | ADMIN | → 204 (sets `active=false`) | 404 |
| GET `/inventory/stock` | any | `?lowOnly=true` → `StockItem[]` | |
| GET `/inventory/movements` | ADMIN, WAREHOUSE | `?productId=` → `StockMovement[]` (newest 100) | |
| POST `/inventory/adjustments` | ADMIN, WAREHOUSE | `CreateAdjustmentRequest` → 201 `StockItem` | 404, 409 no stock |
| GET `/purchases/suppliers` | ADMIN, WAREHOUSE | → `Supplier[]` | |
| POST `/purchases/suppliers` | ADMIN | `CreateSupplierRequest` → 201 `Supplier` | 409 name taken |
| GET `/purchases/receipts` | ADMIN, WAREHOUSE | → `Receipt[]` (newest 100) | |
| POST `/purchases/receipts` | ADMIN, WAREHOUSE | `CreateReceiptRequest` → 201 `Receipt` | 404, 409 lot exists |
| GET `/sales` | ADMIN, CASHIER | → `Sale[]` (newest 50) | |
| GET `/sales/:id` | ADMIN, CASHIER | → `Sale` | 404 |
| POST `/sales` | ADMIN, CASHIER | `CreateSaleRequest` → 201 `Sale` | 404, 409 no stock, 422 age not confirmed |
| GET `/reports/summary` | ADMIN | → `ReportSummary` (cached 60 s) | |
| GET `/audit` | ADMIN | → `AuditEntry[]` (newest 100) | |

Common errors: 400 validation, 401 no session, 403 role, 429 rate limit, 503 module flag off.
