# Outcome

**Problema.** Una licorería pierde dinero por robo interno, quiebres de stock y lotes que vencen sin que nadie lo note.

**Resultado esperado.** Una tienda en Panamá puede vender, recibir mercancía y ajustar inventario sabiendo siempre cuánto hay, de qué lote salió y quién lo cambió.

| Problema | Respuesta del sistema |
|---|---|
| Robo interno | Kardex que solo crece y auditoría por usuario en cada movimiento |
| Quiebre de stock | Mínimo por producto y alerta |
| Vencimientos | Lotes con fecha, venta FIFO, bloqueo de lotes vencidos |
| Venta a menores | Confirmación de mayoría de edad obligatoria |

**Alcance.** Auth y roles, catálogo, inventario, compras, ventas, reportes, auditoría.

**Fuera de alcance.** Multi-sucursal, facturación electrónica oficial, microservicios con Istio, app móvil.

**Pregunta del curso.** El proyecto también muestra cómo un orquestador y varios subagentes aceleran el ciclo completo con controles verificables: contratos primero, límites de arquitectura en el linter, pruebas y CI. La evidencia está en [ai-log.md](ai-log.md).
