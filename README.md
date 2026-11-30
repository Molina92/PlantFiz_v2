# ProyectoFinal_PlantFiz

## Compras simuladas

Antes de habilitar el checkout en una base existente, respáldala y ejecuta
`backend/src/config/migrations/001_pedidos_checkout.sql` sobre la base de
PlantFiz. No vuelvas a ejecutar `init.sql` sobre una base existente.
Si la migración reporta más de una fila de stock por planta, revisa y consolida
el inventario antes de volver a aplicarla.

- `POST /pedidos`: confirma la compra simulada y descuenta stock. Recibe
  `claveCompra` (UUID v4), `items` (`productoId`, `cantidad`, `precioEsperado`
  en CLP), y `direccionId` o `direccionNueva` (`calle`, `numero`, `ciudad`,
  `region`, `codigoPostal` y `referencias`, estos dos últimos opcionales).
  Con `direccionNueva`, `guardarDireccion: true` la agrega a la libreta.
  Repite la misma clave y datos al reintentar una confirmación incierta.
- `GET /pedidos/mis-pedidos`: devuelve el historial del cliente autenticado.

Ambos endpoints requieren el token Bearer del cliente. El estado `Completado`
indica que se registró la simulación: no se cobra ni se inicia un despacho real.

