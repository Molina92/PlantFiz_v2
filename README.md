# ProyectoFinal_PlantFiz


## Panel administrativo

En una base existente que ya tiene el esquema de checkout, aplica
`backend/src/config/migrations/003_pedidos_despacho.sql` antes de desplegar el
backend. Los pedidos existentes empezarán con despacho pendiente; revisa
manualmente los que se hayan gestionado fuera de PlantFiz. El avance del
despacho es manual y no llama a un transportista.

Las imágenes de productos se guardan en `backend/uploads/public/` en local.
En producción, configura `UPLOAD_DIR` con la ruta de un volumen persistente
y copia allí las imágenes existentes, conservando las carpetas `public` y
`private`. No subas las imágenes nuevas a Git.

El panel de Usuarios es de solo lectura. Los roles solo se gestionan desde
PostgreSQL, no desde el registro público ni desde el panel.

