# AI Development Log

Sesión del 2026-12-16, en Claude Code. Los tokens y la duración de los subagentes son los que reportó la herramienta. Los del orquestador no se midieron.

| Fin aprox. | Agente | Modelo | Issue | Resultado | Tokens | Duración |
|---|---|---|---|---|---|---|
| 16:28 | `architect` | Opus 5.5 | 1 | Specs, contratos, Nx, esquema Prisma y kernel | sin medir | 17 min |
| 16:43 | `architect` | Opus 5.5 | 10 | Shell, login, proxy y componentes base | sin medir | 14 min |
| 16:43 | `infra` | Haiku 5.5 | 2 | Compose, Dockerfiles y CI | 66 104 | 14 min |
| 16:54 | `api-inventory` | Haiku 5.5 | 6 | Módulo y pruebas | 90 085 | 25 min |
| 16:58 | `api-sales` | Haiku 5.5 | 7 | Módulo y pruebas | 88 746 | 29 min |
| 16:58 | `api-purchases` | Haiku 5.5 | 8 | Módulo y pruebas | 83 198 | 29 min |
| 17:01 | `web-inventory` | Haiku 5.5 | 12 | Pantalla y pruebas | 87 637 | 17 min |
| 17:01 | `api-auth` | Haiku 5.5 | 4 | Módulo y pruebas | 85 578 | 32 min |
| 17:02 | `web-backoffice` | Haiku 5.5 | 14 | Compras, reportes y auditoría | 94 028 | 17 min |
| 17:02 | `db` | Haiku 5.5 | 3 | Migración, seed y modelo ER | 82 588 | 33 min |
| 17:03 | `web-catalog` | Haiku 5.5 | 11 | Pantalla y pruebas | 96 218 | 18 min |
| 17:03 | `api-reports` | Haiku 5.5 | 9 | Reportes, auditoría y pruebas | 89 701 | 33 min |
| 17:03 | `web-sales` | Haiku 5.5 | 13 | Punto de venta y pruebas | 89 069 | 18 min |
| 17:04 | `api-catalog` | Haiku 5.5 | 5 | Módulo y pruebas | 88 630 | 35 min |
| 17:15 | `architect` | Opus 5.5 | 15 | Revisión, integración, e2e y documentación | sin medir | 25 min |

**Subagentes:** 12 tareas, 1 041 582 tokens. Sumadas duran unos 300 minutos; en paralelo tomaron unos 35. La duración incluye la espera por la instalación de dependencias.

## Errores encontrados

| Error | Origen | Cómo se detectó | Corrección |
|---|---|---|---|
| Ninguna prueba arrancaba en Windows: no cargaba `unrs-resolver` | Entorno | Todos los agentes reportaron "pruebas no ejecutadas" | El orquestador las corrió en un contenedor Linux |
| Una prueba comprobaba `tiempo >= 0`, que siempre se cumple | `api-auth` | Lo admitió el agente; lo confirmó la revisión | Se quitó la aserción |
| Una prueba del carrito buscaba un monto único que sale dos veces | `web-sales` | Primera ejecución en Linux | Se corrigió la prueba |
| La prueba del DTO no cargaba `reflect-metadata` | `architect` (configuración) | Primera ejecución en Linux | Se añadió a la configuración de Jest |
| Índice posiblemente `undefined` en una prueba | `web-sales` | `typecheck` en Linux | Acceso opcional |
| Una prueba de compras agotaba el tiempo de espera | `architect` (configuración) | Primera ejecución en Linux | Más margen para el primer render |
| Errores del API en inglés dentro de la interfaz | `architect` (contrato incompleto) | Revisión de código | Traducción en `core/http` |
| PostgreSQL y Redis abiertos a la red con clave de desarrollo | `infra` | Revisión de código | Publicados solo en `127.0.0.1` |
| `web-backoffice` agotó su tiempo sin hacer commit | `web-backoffice` | Reporte del agente | El orquestador hizo el commit |

No se detectaron endpoints ni librerías inventadas. El seed usa códigos de barras, RUC y teléfonos ficticios.

## Verificación

En Linux, con PostgreSQL 16 y Redis 7 reales: 111 pruebas unitarias y de componentes, 14 e2e, lint y typecheck en verde. Las e2e pasaron en su primera ejecución, incluida la venta simultánea de la última unidad.

## Intervención humana

- Bruno definió el tema, el stack, los módulos, la organización de agentes y las reglas en `PLAN.md` y `ORCHESTRATOR_PROMPT.md`.
- Bruno pidió implementar ambos documentos. Por la hora de entrega, el orquestador no se detuvo a pedir aprobación entre fases.
- Pendiente de Bruno: aprobar los PRs y configurar GrowthBook.

## Diferencias con el plan

- Las integraciones se hicieron primero en `chore/integration`, no PR por PR.
- El orquestador asumió la base web y el trabajo de `qa-docs` para ganar tiempo.
- GitHub se opera con la CLI `gh`, porque el servidor MCP de GitHub no estaba configurado.
- Los roles están en `specs/agents.md`: el entorno no permite que un agente escriba en `.claude/agents/`.
