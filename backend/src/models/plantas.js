const { DB } = require("../config/db");

const transaccion = async (operacion) => {
    const db = await DB.connect();
    try {
        await db.query("BEGIN");
        const resultado = await operacion(db);
        await db.query("COMMIT");
        return resultado;
    } catch (error) {
        await db.query("ROLLBACK");
        throw error;
    } finally {
        db.release();
    }
};

const agregarPlanta = (nombre, precio, origen, descripcion, ideal, agua, luz, cantidad, imagen) =>
    transaccion(async (db) => {
        const { rows: [planta] } = await db.query(
            `INSERT INTO plantas (nombre_planta, precio, origen, descripcion_hojas, ideal_para, agua, luz)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [nombre, precio, origen, descripcion, ideal, agua, luz]
        );
        await db.query("INSERT INTO stock_plantas (id_planta, cantidad) VALUES ($1, $2)", [planta.id, cantidad]);
        await db.query("INSERT INTO imagenes_plantas (id_planta, imagen_url) VALUES ($1, $2)", [planta.id, imagen]);
        return { id_planta: planta.id };
    });

const ficha = `
    SELECT p.*, s.cantidad, i.imagen_url FROM plantas p
    LEFT JOIN LATERAL (SELECT cantidad FROM stock_plantas WHERE id_planta = p.id ORDER BY id LIMIT 1) s ON true
    LEFT JOIN LATERAL (SELECT imagen_url FROM imagenes_plantas WHERE id_planta = p.id ORDER BY id LIMIT 1) i ON true`;

const obtenerPlantas = async (limit = 12, offset = 0, soloAgotadas = false) =>
    (await DB.query(`${ficha} ${soloAgotadas ? "WHERE COALESCE(s.cantidad, 0) = 0" : ""}
        ORDER BY p.id LIMIT $1 OFFSET $2`, [limit, offset])).rows;

const ObtenerPlantaPorId = async (id) =>
    (await DB.query(`${ficha} WHERE p.id = $1`, [id])).rows[0];

const editarPlanta = (id, cambios) => transaccion(async (db) => {
    const { rows: [existente] } = await db.query("SELECT * FROM plantas WHERE id = $1 FOR UPDATE", [id]);
    if (!existente) return null;
    const campos = ["nombre_planta", "precio", "origen", "descripcion_hojas", "ideal_para", "agua", "luz"]
        .filter((campo) => Object.hasOwn(cambios, campo));
    let planta = existente;
    if (campos.length) {
        const asignaciones = campos.map((campo, i) => `${campo} = $${i + 2}`).join(", ");
        const { rows } = await db.query(
            `UPDATE plantas SET ${asignaciones} WHERE id = $1 RETURNING *`, [id, ...campos.map((campo) => cambios[campo])]
        );
        planta = rows[0];
    }
    if (cambios.cantidad !== undefined) {
        const { rowCount } = await db.query("UPDATE stock_plantas SET cantidad = $2 WHERE id_planta = $1", [id, cambios.cantidad]);
        if (!rowCount) await db.query("INSERT INTO stock_plantas (id_planta, cantidad) VALUES ($1, $2)", [id, cambios.cantidad]);
    }
    if (cambios.imagen_url !== undefined) {
        const { rowCount } = await db.query("UPDATE imagenes_plantas SET imagen_url = $2 WHERE id_planta = $1", [id, cambios.imagen_url]);
        if (!rowCount) await db.query("INSERT INTO imagenes_plantas (id_planta, imagen_url) VALUES ($1, $2)", [id, cambios.imagen_url]);
    }
    return planta;
});

const eliminarPlanta = async (id) =>
    (await DB.query("DELETE FROM plantas WHERE id = $1 RETURNING *", [id])).rows[0] ?? null;

const existe = async (id) => (await DB.query("SELECT 1 FROM plantas WHERE id = $1", [id])).rowCount > 0;

module.exports = { obtenerPlantas, agregarPlanta, editarPlanta, eliminarPlanta, ObtenerPlantaPorId, existe };
