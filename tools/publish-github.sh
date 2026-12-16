#!/usr/bin/env bash
# Publishes the work to GitHub: repository, labels, issues, branches and pull requests.
# Run once, from a clone that has every feat/* branch and after `gh auth login`.
# Usage: tools/publish-github.sh <owner/repo> [--private|--public]
set -euo pipefail

repo=$1
visibility=${2:---private}
base=$(git merge-base feat/infra chore/integration)
api='Criterios: los de su módulo en specs/acceptance-criteria.md y las filas de specs/api.md. Terminado: typecheck, pruebas y lint en verde.'
web='Criterios: pantalla con carga, vacío y error, permisos por rol y pruebas con React Testing Library. Terminado: typecheck, pruebas y lint en verde.'

gh repo create "$repo" "$visibility" --description 'Inventario para licorería construido con un equipo multiagente'
git remote add origin "https://github.com/$repo.git"
git push -q origin "$base:refs/heads/main"
gh repo edit "$repo" --default-branch main

label() { gh label create "$1" --repo "$repo" --color "$2" --force >/dev/null; }
label human B60205

# Issue numbers are not assumed: each task keeps the URL that GitHub returns.
issue() { # agent title body
  label "agent:$1" 1D76DB
  gh issue create --repo "$repo" --title "$2" --body "$3" --label "agent:$1"
}

pull() { # agent model branch title body
  local url
  url=$(issue "$1" "$4" "$5")
  git push -q origin "$3"
  gh pr create --repo "$repo" --base main --head "$3" --title "$4" --body "Closes #${url##*/}

Agente: \`$1\` · Modelo: $2

$5

🤖 Generated with [Claude Code](https://claude.com/claude-code)"
}

foundation=$(issue architect 'chore: specs, contratos y base del monorepo' 'Specs, contratos compartidos, esquema Prisma, kernel del API y reglas de capas. Está en el commit inicial de main.')
gh issue close "$foundation"

haiku='Claude Haiku 5.5'
pull infra "$haiku" feat/infra 'ci: Docker Compose, imágenes y pipeline' 'Archivos: docker-compose.yml, docker/, .github/.'
pull db "$haiku" feat/db 'feat(db): migración inicial, seed y modelo de datos' 'Archivos: prisma/, specs/data-model.md.'
pull api-auth "$haiku" feat/api-auth 'feat(auth): login, refresh y logout' "$api"
pull api-catalog "$haiku" feat/api-catalog 'feat(catalog): productos con búsqueda y caché' "$api"
pull api-inventory "$haiku" feat/api-inventory 'feat(inventory): stock, kardex y ajustes' "$api"
pull api-sales "$haiku" feat/api-sales 'feat(sales): venta con FIFO y mayoría de edad' "$api"
pull api-purchases "$haiku" feat/api-purchases 'feat(purchases): proveedores y recepción por lote' "$api"
pull api-reports "$haiku" feat/api-reports 'feat(reports): resumen y auditoría' "$api"
pull architect 'Claude Opus 5.5' feat/web-shell 'feat(web): shell, login y proxy de API' "$web"
pull web-catalog "$haiku" feat/web-catalog 'feat(web): pantalla de catálogo' "$web"
pull web-inventory "$haiku" feat/web-inventory 'feat(web): stock, ajustes y kardex' "$web"
pull web-sales "$haiku" feat/web-sales 'feat(web): punto de venta' "$web"
pull web-backoffice "$haiku" feat/web-backoffice 'feat(web): compras, reportes y auditoría' "$web"
pull architect 'Claude Opus 5.5' chore/integration 'chore: integración, e2e y documentación' 'Une todas las ramas, corrige las pruebas y añade e2e, README, CHANGELOG y AI log. Se fusiona de último: es la rama con las pruebas completas en verde.'

gh issue create --repo "$repo" --label human --title 'chore: configurar GrowthBook' --body 'Crear la cuenta local, los seis flags y la client key. Pasos en specs/feature-flags.md.'
gh issue create --repo "$repo" --label human --title 'docs: demo grabada y láminas' --body 'Guion en README.md (Demo) y contenido en PLAN.md, sección 6.'
