# Changelog

## 0.1.0 (2026-12-16)

### Features
- **auth:** login, rotación de refresh token, logout y permisos por rol
- **catalog:** productos con búsqueda, paginación y caché
- **inventory:** stock por lotes, alertas de mínimo, mermas, ajustes y kardex
- **purchases:** proveedores y recepción por lote con vencimiento
- **sales:** punto de venta con FIFO, ITBMS y confirmación de mayoría de edad
- **reports:** ventas del día, valor del inventario, más vendidos, por agotarse y por vencer
- **audit:** bitácora de cada movimiento de stock
- **flags:** interruptor por módulo con GrowthBook o `FLAGS_OFF`
- **web:** interfaz por capas con proxy de API y sesión en cookies `httpOnly`

### Infrastructure
- Docker Compose, imágenes de API y web, GitHub Actions
- Migración inicial y seed idempotente

### Fixes
- Bases de datos publicadas solo en `127.0.0.1`
- Errores del API traducidos al español
- Pruebas de agentes corregidas al integrarlas
