# Criterios de aceptación

**M0 Auth**
- AC-01 Con credenciales válidas recibo tokens; con inválidas, 401 y el mismo mensaje exista o no el usuario.
- AC-02 Un refresh token sirve una sola vez. Tras `logout` deja de servir.
- AC-03 Un cajero que intenta crear un producto recibe 403.

**M1 Catálogo**
- AC-04 Busco por nombre o código de barras, con paginación.
- AC-05 Un código de barras repetido devuelve 409.

**M2 Inventario**
- AC-06 Una merma de 1 caja de 12 baja el stock en 12 y queda en el kardex con usuario y motivo.
- AC-07 Una merma mayor que el stock devuelve 409 y no cambia nada.
- AC-08 Con `stock <= minStock` el producto aparece con alerta.

**M3 Compras**
- AC-09 Recibir 2 cajas de 12 crea un lote de 24 unidades y sube el stock en 24.

**M4 Ventas**
- AC-10 Con un lote de 3 y otro de 10, vender 5 deja 0 y 8.
- AC-11 Vender alcohol sin confirmar la edad devuelve 422 y no descuenta stock.
- AC-12 Dos ventas simultáneas de la última unidad: una pasa y la otra recibe 409.
- AC-13 El total es la suma de subtotales e impuestos calculados en el servidor.

**M5 Reportes**
- AC-14 El resumen muestra ventas de hoy, valor del inventario, más vendidos, por agotarse y por vencer.

**M6 Auditoría**
- AC-15 Cada venta, merma y recepción aparece con usuario, acción y hora.

**Feature flags**
- AC-16 Con `module.sales` apagado, `POST /sales` devuelve 503, el menú oculta Ventas y `GET /catalog/products` sigue en 200.
