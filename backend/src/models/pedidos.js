const { createHash } = require("node:crypto");
const { DB } = require("../config/db");

class ConflictoCompra extends Error {
    constructor(codigo, message, detalle, status = 409) {
        super(message);
        this.codigo = codigo;
        this.detalle = detalle;
        this.status = status;
    }
}

const columnasPedido = `
    p.id, p.fecha_pedido AS "fecha", p.estado, p.total,
    p.estado_despacho AS "estadoDespacho", p.despachado_en AS "despachadoEn",
    p.entregado_en AS "entregadoEn", p.seguimiento,
    json_build_object(
        'direccion', p.direccion_texto, 'ciudad', p.ciudad_texto,
        'region', p.region_texto, 'codigoPostal', p.codigo_postal_texto,
        'referencias', p.referencias_texto
    ) AS direccion,
    COALESCE((
        SELECT json_agg(json_build_object(
            'productoId', d.id_planta, 'nombre', d.nombre_planta_texto,
            'cantidad', d.cantidad, 'precioUnitario', d.precio_unitario_planta
        ) ORDER BY d.id_planta)
        FROM pedido_plantas d WHERE d.id_pedido = p.id
    ), '[]'::json) AS items`;

const serializarPedido = (pedido) => ({ ...pedido, total: Number(pedido.total) });

const buscarUsuario = async (db, correo, bloquear = false) => {
    const { rows: [usuario] } = await db.query(
        `SELECT id, rol FROM usuarios WHERE correo = $1 ${bloquear ? "FOR NO KEY UPDATE" : ""}`,
        [correo]
    );
    if (!usuario) throw new Error("USER_NOT_FOUND");
    if (usuario.rol !== "user") throw new Error("PERMISSION_DENIED");
    return usuario.id;
};

const resolverDireccion = async (db, usuarioId, direccion, guardar) => {
    if (direccion.id) {
        const { rows: [guardada] } = await db.query(
            `SELECT id, direccion, ciudad, region, codigo_postal, referencias
             FROM direcciones WHERE id = $1 AND id_usuario = $2 FOR KEY SHARE`,
            [direccion.id, usuarioId]
        );
        if (!guardada) {
            throw new ConflictoCompra("DIRECCION_NO_DISPONIBLE", "La dirección seleccionada no está disponible.", {}, 404);
        }
        return guardada;
    }
    if (!guardar) return direccion;

    const { rows: [{ id }] } = await db.query(
        `INSERT INTO direcciones (id_usuario, direccion, ciudad, region, codigo_postal, referencias)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [usuarioId, direccion.direccion, direccion.ciudad, direccion.region, direccion.codigo_postal, direccion.referencias]
    );
    return { ...direccion, id };
};

const crear = async (correo, { claveCompra, items, direccion, guardarDireccion }) => {
    const huella = createHash("sha256")
        .update(JSON.stringify({ items, direccion, guardarDireccion })).digest("hex");
    const db = await DB.connect();
    try {
        await db.query("BEGIN");
        // Serializa reintentos del mismo usuario antes de leer la clave de compra.
        const usuarioId = await buscarUsuario(db, correo, true);
        const { rows: [existente] } = await db.query(
            `SELECT ${columnasPedido}, p.huella_compra
             FROM pedidos p WHERE p.id_usuario = $1 AND p.clave_compra = $2`,
            [usuarioId, claveCompra]
        );
        if (existente) {
            const { huella_compra, ...pedido } = existente;
            if (huella_compra !== huella) {
                throw new ConflictoCompra("CLAVE_REUTILIZADA", "La clave corresponde a otra compra.");
            }
            await db.query("COMMIT");
            return { pedido: serializarPedido(pedido), repetido: true };
        }

        const datosEnvio = await resolverDireccion(db, usuarioId, direccion, guardarDireccion);
        const { rows } = await db.query(
            `SELECT p.id, p.nombre_planta, p.precio, s.cantidad
             FROM plantas p JOIN stock_plantas s ON s.id_planta = p.id
             WHERE p.id = ANY($1::int[])
             ORDER BY p.id FOR UPDATE OF p, s`,
            [items.map(({ productoId }) => productoId)]
        );
        const productos = new Map(rows.map((producto) => [producto.id, producto]));
        const faltantes = items.filter(({ productoId, cantidad }) =>
            (productos.get(productoId)?.cantidad ?? 0) < cantidad
        ).map(({ productoId }) => ({ productoId, disponible: productos.get(productoId)?.cantidad ?? 0 }));
        if (faltantes.length) {
            throw new ConflictoCompra("STOCK_INSUFICIENTE", "Algunos productos no tienen stock suficiente.", { faltantes });
        }

        const lineas = items.map(({ productoId, cantidad }) => {
            const { nombre_planta, precio } = productos.get(productoId);
            if (!Number.isInteger(precio) || precio < 0) throw new Error("SERVER_ERROR");
            return { productoId, cantidad, nombre: nombre_planta, precioUnitario: precio };
        });
        const total = lineas.reduce((suma, item) => suma + item.precioUnitario * item.cantidad, 0);
        if (lineas.some((item, i) => item.precioUnitario !== items[i].precioEsperado)) {
            throw new ConflictoCompra("PRECIO_ACTUALIZADO", "Los precios cambiaron. Revisa el nuevo total.", { items: lineas, total });
        }

        const { rows: [{ id }] } = await db.query(
            `INSERT INTO pedidos (id_usuario, id_direccion, estado, direccion_texto, ciudad_texto,
             region_texto, codigo_postal_texto, referencias_texto, total, clave_compra, huella_compra)
             VALUES ($1, $2, 'Completado', $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
            [usuarioId, datosEnvio.id ?? null, datosEnvio.direccion, datosEnvio.ciudad, datosEnvio.region,
                datosEnvio.codigo_postal, datosEnvio.referencias, total, claveCompra, huella]
        );
        for (const item of lineas) {
            await db.query(
                `INSERT INTO pedido_plantas (id_pedido, id_planta, cantidad, precio_unitario_planta, nombre_planta_texto)
                 VALUES ($1, $2, $3, $4, $5)`,
                [id, item.productoId, item.cantidad, item.precioUnitario, item.nombre]
            );
            await db.query("UPDATE stock_plantas SET cantidad = cantidad - $1 WHERE id_planta = $2",
                [item.cantidad, item.productoId]);
        }
        const { rows: [pedido] } = await db.query(
            `SELECT ${columnasPedido} FROM pedidos p WHERE p.id = $1`, [id]
        );
        await db.query("COMMIT");
        return { pedido: serializarPedido(pedido), repetido: false };
    } catch (error) {
        await db.query("ROLLBACK");
        throw error;
    } finally {
        db.release();
    }
};

const listar = async (correo) => {
    const usuarioId = await buscarUsuario(DB, correo);
    const { rows } = await DB.query(
        `SELECT ${columnasPedido} FROM pedidos p WHERE p.id_usuario = $1
         ORDER BY p.fecha_pedido DESC, p.id DESC`, [usuarioId]
    );
    return rows.map(serializarPedido);
};

const consultaDespacho = `SELECT ${columnasPedido}, json_build_object(
    'id', u.id, 'nombre', u.nombre, 'apellido', u.apellido, 'correo', u.correo
) AS cliente FROM pedidos p JOIN usuarios u ON u.id = p.id_usuario`;

const listarParaDespacho = async (estado, limit, offset) => {
    const { rows } = await DB.query(
        `${consultaDespacho} WHERE ($1::varchar IS NULL OR p.estado_despacho = $1)
         ORDER BY p.fecha_pedido DESC, p.id DESC LIMIT $2 OFFSET $3`, [estado, limit, offset]
    );
    return rows.map(serializarPedido);
};

const obtenerParaDespacho = async (id) => {
    const { rows: [pedido] } = await DB.query(`${consultaDespacho} WHERE p.id = $1`, [id]);
    return pedido ? serializarPedido(pedido) : null;
};

const avanzarDespacho = async (id, estado, seguimiento) => {
    const { rows: [pedido] } = await DB.query(
        `UPDATE pedidos SET estado_despacho = $2::text,
           seguimiento = CASE WHEN $2::text = 'Despachado' THEN $3::text ELSE seguimiento END,
           despachado_en = CASE WHEN $2::text = 'Despachado' THEN CURRENT_TIMESTAMP ELSE despachado_en END,
           entregado_en = CASE WHEN $2::text = 'Entregado' THEN CURRENT_TIMESTAMP ELSE entregado_en END
         WHERE id = $1 AND estado = 'Completado' AND estado_despacho = $4
         RETURNING id, estado_despacho AS "estadoDespacho", seguimiento,
            despachado_en AS "despachadoEn", entregado_en AS "entregadoEn"`,
        [id, estado, seguimiento, estado === "Despachado" ? "Pendiente" : "Despachado"]
    );
    if (pedido) return pedido;
    const { rowCount } = await DB.query("SELECT 1 FROM pedidos WHERE id = $1", [id]);
    if (!rowCount) throw new ConflictoCompra("PEDIDO_NO_ENCONTRADO", "Pedido no encontrado.", {}, 404);
    throw new ConflictoCompra("DESPACHO_INVALIDO", "No se puede aplicar ese cambio al estado actual. Actualiza el listado.");
};

module.exports = { crear, listar, ConflictoCompra, listarParaDespacho, obtenerParaDespacho, avanzarDespacho };
