# Inventario Licorería

Sistema de inventario para una licorería, construido por un equipo de agentes de IA con dirección humana.
Proyecto final de Tópicos Especiales II, UTP FISC, 1GS-241.

Vende, recibe mercancía y ajusta stock sabiendo siempre cuánto hay, de qué lote salió y quién lo cambió.

## Arrancar

Necesitas Docker.

1. Copia `.env.example` a `.env` y cambia `JWT_SECRET` y `SEED_PASSWORD`.
2. Levanta la aplicación:
   ```bash
   docker compose up -d --build web
   ```
3. Abre http://localhost:3000.

La base se migra y se llena con datos de demo al arrancar. GrowthBook es opcional: `docker compose up -d growthbook`, luego [specs/feature-flags.md](specs/feature-flags.md).

| Usuario | Rol | Puede |
|---|---|---|
| `admin` | Administrador | Todo |
| `cajero` | Cajero | Vender, ver catálogo e inventario |
| `bodega` | Bodeguero | Recibir compras, ajustar stock |

La contraseña de los tres es el valor de `SEED_PASSWORD`.

## Demo

1. Entra como `cajero` y vende un ron: el botón *Cobrar* se activa al confirmar la mayoría de edad.
2. Abre *Inventario*: el stock bajó, y los productos en su mínimo tienen alerta.
3. Entra como `admin` y abre *Auditoría*: aparece la venta con el usuario.
4. Pon `FLAGS_OFF=module.sales` en `.env` y ejecuta `docker compose up -d api`. *Ventas* desaparece y el resto sigue funcionando.

## Desarrollo

```bash
npm ci --legacy-peer-deps
npx prisma generate
npm run lint
npm test
npm run build
```

Las pruebas e2e usan PostgreSQL y Redis reales, con la base migrada y con seed: `npm run e2e`.

Si en Windows Jest dice `Module ts-jest in the transform option was not found`, no cargó el binario nativo `unrs-resolver`. Corre las pruebas en Linux o en WSL.

## Estructura

```
apps/api                NestJS: kernel + un módulo por dominio
apps/web                Next.js: rutas y proxy /api
libs/shared/contracts   Tipos que comparten front y back
libs/web/*              Una librería por capa de la interfaz
prisma                  Esquema, migración y seed
specs                   Especificaciones
```

| Spec | Contenido |
|---|---|
| [outcome](specs/outcome.md) | Problema, resultado y alcance |
| [architecture](specs/architecture.md) | Diagrama original y final |
| [business-rules](specs/business-rules.md) | Reglas de negocio |
| [api](specs/api.md) | Endpoints, roles y errores |
| [acceptance-criteria](specs/acceptance-criteria.md) | Criterios de aceptación |
| [data-model](specs/data-model.md) | Modelo de datos |
| [security](specs/security.md) | Controles y límites |
| [feature-flags](specs/feature-flags.md) | Apagar módulos |
| [agents](specs/agents.md) | Roles de los agentes |
| [ai-log](specs/ai-log.md) | AI Development Log |

## Créditos

Foto del login: [Backbar with various bottles](https://commons.wikimedia.org/wiki/File:Backbar_with_various_bottles.jpg), de Stefan Giesbert, licencia CC BY-SA 4.0.
