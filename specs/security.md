# Seguridad

| Control | Dónde |
|---|---|
| Contraseñas con bcrypt | `modules/auth`, `prisma/seed.ts` |
| Access token JWT de 15 min | `kernel/auth.guards.ts` |
| Refresh token opaco, guardado como hash en Redis, rotado en cada uso | `modules/auth` |
| Tokens en cookies `httpOnly`, `SameSite=Strict`; el JavaScript del navegador no los ve | proxy en `apps/web/app/api` |
| Toda ruta exige sesión salvo las marcadas `@Public()` | `JwtAuthGuard` global |
| Permisos por rol | `RolesGuard` global |
| Validación con lista blanca: un campo desconocido es 400 | `configure-app.ts` |
| Rate limiting general y más estricto en login | `ThrottlerGuard` |
| Cabeceras con helmet | `configure-app.ts` |
| Precio e impuesto calculados en el servidor | `modules/sales` |
| Bloqueo de fila al mover stock | `kernel/stock-ledger.service.ts` |
| Secretos fuera del repo | `.env` ignorado, `.env.example` sin valores reales |

**Límites conocidos.** No hay TLS en local, ni bloqueo de cuenta, ni segundo factor. Un access token sigue vivo hasta 15 minutos después de cerrar sesión.
