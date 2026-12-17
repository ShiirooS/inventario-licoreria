# Equipo de agentes

Bruno dirige. El orquestador planifica, define contratos, revisa e integra. Los subagentes implementan en paralelo, cada uno en su git worktree y su rama.

| Agente | Modelo | Puede tocar | Debe leer |
|---|---|---|---|
| `architect` | Opus 5.5 | specs, contratos, kernel, base web, integración | todo |
| `infra` | Haiku 5.5 | `docker-compose.yml`, `docker/`, `.github/` | `.env.example`, `feature-flags.md` |
| `db` | Haiku 5.5 | `prisma/`, `data-model.md` | `business-rules.md` |
| `api-<módulo>` | Haiku 5.5 | `apps/api/src/modules/<módulo>` | `api.md`, `business-rules.md`, su contrato, `kernel/` |
| `web-<módulo>` | Haiku 5.5 | carpetas `<módulo>` en i18n, `hooks`, `ui-blocks`, `features` y su página | su contrato, componentes compartidos |

**Reglas de delegación**
- Solo se pasa el issue, las specs necesarias, el contrato y las rutas permitidas.
- Terminado significa typecheck, pruebas y lint en verde, con el resultado real en el reporte.
- Al segundo fallo en la misma tarea, la toma el orquestador.

**Opus para orquestar, Haiku para implementar:** las decisiones difíciles (contratos, concurrencia del stock, límites) se toman una vez; con ellas fijas, el resto es trabajo acotado que un modelo más barato resuelve en paralelo.
