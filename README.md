# ProyectoFinal_PlantFiz

## Rol predeterminado en el registro

Si ya tienes una base PostgreSQL, aplica
`backend/src/config/migrations/002_usuario_rol_default.sql` antes de desplegar
el backend actualizado. PostgreSQL asignará `user` a las nuevas cuentas del
registro público. La migración no modifica los roles existentes.


