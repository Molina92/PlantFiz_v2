const { DB } = require("../config/db");

const obtenerResumen = async () => {
    const { rows: [resumen] } = await DB.query(`
        SELECT
          (SELECT count(*) FROM pedidos WHERE estado = 'Completado' AND estado_despacho = 'Pendiente') AS pendientes,
          (SELECT count(*) FROM plantas p WHERE NOT EXISTS (
              SELECT 1 FROM stock_plantas s WHERE s.id_planta = p.id AND s.cantidad > 0
          )) AS agotados,
          (SELECT count(*) FROM usuarios) AS usuarios,
          COALESCE((
              SELECT json_agg(json_build_object('id', id, 'fecha', fecha_pedido::timestamptz, 'cliente', cliente) ORDER BY fecha_pedido, id)
              FROM (
                  SELECT p.id, p.fecha_pedido, concat_ws(' ', u.nombre, u.apellido) AS cliente
                  FROM pedidos p JOIN usuarios u ON u.id = p.id_usuario
                  WHERE p.estado = 'Completado' AND p.estado_despacho = 'Pendiente'
                  ORDER BY p.fecha_pedido, p.id LIMIT 5
              ) prioritarios
          ), '[]'::json) AS prioritarios`);
    return {
        pendientes: Number(resumen.pendientes),
        agotados: Number(resumen.agotados),
        usuarios: Number(resumen.usuarios),
        prioritarios: resumen.prioritarios,
    };
};

module.exports = { obtenerResumen };
