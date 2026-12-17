# Rosemary's Wine Store · Inventario

Sistema de ventas e inventario para una licorería: vende, recibe mercancía y ajusta stock sabiendo siempre cuánto hay, de qué lote salió y quién lo cambió.

Proyecto final de **Tópicos Especiales II** (UTP, FISC, grupo 1GS-241). Lo construyó un equipo de agentes de IA con dirección humana: cada módulo se trabajó en su propia rama y llegó por pull request.

![Inicio de sesión](docs/screenshots/login.png)

## Qué hace

| Módulo | Qué resuelve |
|---|---|
| **Ventas** | Punto de venta con filtro por categoría, ITBMS por línea, salida de stock FIFO por lote y confirmación de mayoría de edad para productos con alcohol. |
| **Inventario** | Stock por producto con nivel frente al mínimo, alertas de stock bajo y de vencimiento, mermas, ajustes y kardex. |
| **Catálogo** | Alta, edición y baja de productos con búsqueda y paginación. |
| **Compras** | Recepción por lote con costo unitario y fecha de vencimiento. |
| **Reportes** | Ventas del día, valor del inventario, más vendidos, por agotarse y por vencer. |
| **Auditoría** | Bitácora de cada movimiento de stock, con usuario y motivo. |

Cada módulo se puede apagar con un feature flag sin afectar al resto.

| Punto de venta | Inventario |
|---|---|
| ![Punto de venta](docs/screenshots/sales.png) | ![Inventario](docs/screenshots/inventory.png) |
| **Detalle de producto** | **Nuevo producto** |
| ![Detalle de producto](docs/screenshots/inventory-detail.png) | ![Nuevo producto](docs/screenshots/catalog-new.png) |
| **Reportes** | **Auditoría** |
| ![Reportes](docs/screenshots/reports.png) | ![Auditoría](docs/screenshots/audit.png) |

## Tecnología

- **BACKEND:** NestJS 11, Prisma 6, PostgreSQL 16, Redis 7, JWT con refresh token rotativo.
- **FRONTEND:** Next.js 15 (App Router), React 19, TanStack Query, Zustand. El navegador solo habla con el proxy `/api` de Next; la sesión va en cookies `httpOnly`.
- **Monorepo:** Nx 22, contratos de tipos compartidos entre front y back.
- **Calidad:** Jest y React Testing Library, pruebas e2e contra PostgreSQL y Redis reales, ESLint con reglas de capas.
- **Entrega:** Docker Compose y GitHub Actions. Feature flags con GrowthBook (opcional) o `FLAGS_OFF`.

## Arrancar

Solo se necesita Docker.

1. Copia `.env.example` a `.env` y cambia `JWT_SECRET` y `SEED_PASSWORD`.
2. Levanta la aplicación:
   ```bash
   docker compose up -d --build web
   ```
3. Abre http://localhost:3000.

Al arrancar, la base se migra y se carga con datos de demostración.

| Usuario | Rol | Puede |
|---|---|---|
| `admin` | Administrador | Todo |
| `cajero` | Cajero | Vender, ver catálogo e inventario |
| `bodega` | Bodeguero | Recibir compras y ajustar stock |

Los tres usan la contraseña definida en `SEED_PASSWORD`.

## Demo en cuatro pasos

1. Entra como `cajero` y vende un ron: *Cobrar* se activa al confirmar la mayoría de edad.
2. Abre *Inventario*: el stock bajó y los productos en su mínimo muestran alerta.
3. Entra como `admin` y abre *Auditoría*: aparece la venta con el usuario que la hizo.
4. Pon `FLAGS_OFF=module.sales` en `.env` y ejecuta `docker compose up -d api`: *Ventas* desaparece y el resto sigue funcionando.

## Desarrollo

```bash
npm ci --legacy-peer-deps
npx prisma generate
npm run lint
npm test
npm run build
npm run e2e   # necesita PostgreSQL y Redis con la base migrada
```

En Windows, si Jest dice `Module ts-jest in the transform option was not found`, no cargó el binario nativo `unrs-resolver`: corre las pruebas en Linux o en WSL.

## Estructura

```
apps/api                NestJS: kernel global y un módulo por dominio
apps/web                Next.js: rutas y proxy /api
libs/shared/contracts   Tipos compartidos entre front y back
libs/web/*              Una librería por capa: core, hooks, ui-primitives,
                        ui-compounds, ui-blocks, features
prisma                  Esquema, migraciones y seed
specs                   Especificaciones del proyecto
```

En la web las dependencias solo bajan: `app → features → ui-blocks → ui-compounds → ui-primitives`, y `hooks → core`. ESLint lo verifica.

## Especificaciones

| Documento | Contenido |
|---|---|
| [outcome](specs/outcome.md) | Problema, resultado esperado y alcance |
| [architecture](specs/architecture.md) | Diagrama original y final |
| [business-rules](specs/business-rules.md) | Reglas de negocio |
| [api](specs/api.md) | Endpoints, roles y errores |
| [acceptance-criteria](specs/acceptance-criteria.md) | Criterios de aceptación |
| [data-model](specs/data-model.md) | Modelo de datos |
| [security](specs/security.md) | Controles de seguridad |
| [feature-flags](specs/feature-flags.md) | Cómo apagar módulos |
| [agents](specs/agents.md) | Roles de los agentes |
| [ai-log](specs/ai-log.md) | Bitácora de desarrollo con IA |

## Cómo se construyó

`main` arrancó con las specs, los contratos y el kernel del API. Cada agente recibió un issue, trabajó en su rama (`feat/*`) y abrió un pull request; la rama `chore/integration` une todas, corrige lo que falló al juntarlas y añade las pruebas e2e. El detalle está en [specs/agents.md](specs/agents.md) y [specs/ai-log.md](specs/ai-log.md).

## Créditos

Foto del inicio de sesión: [Backbar with various bottles](https://commons.wikimedia.org/wiki/File:Backbar_with_various_bottles.jpg), de Stefan Giesbert, licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
