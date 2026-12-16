# Reglas de negocio

| ID | Regla |
|---|---|
| BR-01 | El stock de un producto es la suma de `quantityRemaining` de sus lotes. No se guarda aparte. |
| BR-02 | Todo cambio de stock pasa por `StockLedgerService` y deja, en la misma transacción, un movimiento de kardex y una entrada de auditoría con usuario y hora. |
| BR-03 | El kardex solo crece: un error se corrige con otro ajuste. |
| BR-04 | La venta descuenta primero del lote más antiguo (FIFO por fecha de recepción). |
| BR-05 | Un lote vencido no se vende. Solo puede salir por merma o ajuste. |
| BR-06 | El stock nunca es negativo. Si falta una unidad de un solo producto, se rechaza toda la venta (409). |
| BR-07 | Si algún producto tiene grado alcohólico mayor que 0, la venta exige `ageConfirmed = true` (422). |
| BR-08 | Precio e impuesto los pone el servidor desde el catálogo; el cliente solo envía producto y cantidad. |
| BR-09 | ITBMS por producto: 0, 7, 10 (bebidas alcohólicas) o 15 %. Se calcula por línea y se redondea al centavo. |
| BR-10 | Una caja equivale a `unitsPerCase` unidades. El stock siempre se guarda en unidades. |
| BR-11 | Hay alerta cuando `stock <= minStock`. |
| BR-12 | Merma: cantidad positiva que se descuenta. Ajuste: con signo y distinto de cero. Los dos exigen motivo. |
| BR-13 | Un ajuste positivo crea el lote `ADJ-<fecha>-<aleatorio>` con el costo del último lote recibido (0 si no hay). |
| BR-14 | El código de lote es único por producto. El código de barras es único en el catálogo. |
| BR-15 | Un producto no se borra: se desactiva. Inactivo, no aparece en el catálogo ni se puede vender. |
| BR-16 | Roles: ADMIN hace todo; CASHIER vende y consulta; WAREHOUSE recibe, ajusta y consulta inventario. |
| BR-17 | Un módulo con su flag apagado responde 503 y el front oculta su ruta. Los demás siguen funcionando. |
