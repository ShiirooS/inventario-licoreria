# Feature flags

Un flag booleano por módulo: `module.catalog`, `module.inventory`, `module.purchases`, `module.sales`, `module.reports`, `module.audit`. Auth no tiene flag.

**Orden de decisión** (`kernel/flags.service.ts`):
1. Si está en `FLAGS_OFF`, apagado.
2. Si hay `GROWTHBOOK_CLIENT_KEY`, decide GrowthBook. Un flag que no existe o está desactivado en el entorno cuenta como apagado.
3. Si no hay clave, encendido.

El API consulta GrowthBook como máximo cada 5 segundos. Si GrowthBook cae, conserva el último estado conocido.

**Efecto al apagar:** el controller responde 503 y el menú oculta la ruta.

## Configurar GrowthBook
1. `docker compose up -d` y abrir http://localhost:3100. Crear la cuenta local de administrador.
2. Crear los seis flags de arriba, tipo boolean, valor por defecto `true`, activos en `production`.
3. En *SDK Connections*, crear una conexión para `production` y copiar la *Client Key*.
4. Ponerla en `.env` como `GROWTHBOOK_CLIENT_KEY` y recrear el API: `docker compose up -d api`.

**Demo sin GrowthBook:** `FLAGS_OFF=module.sales` en `.env` y recrear el API.
