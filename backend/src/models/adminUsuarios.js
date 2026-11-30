const { DB } = require("../config/db");

const listarUsuarios = async (busqueda, limit, offset) => {
    const { rows } = await DB.query(
        `SELECT id, nombre, apellido, correo, rol FROM usuarios
         WHERE $1 = '' OR strpos(lower(concat_ws(' ', nombre, apellido, correo)), lower($1)) > 0
         ORDER BY lower(apellido), lower(nombre), id LIMIT $2 OFFSET $3`,
        [busqueda, limit, offset]
    );
    return rows;
};

const obtenerUsuario = async (id) => {
    const { rows: [usuario] } = await DB.query(
        "SELECT id, nombre, apellido, correo, rol, rut, telefono FROM usuarios WHERE id = $1", [id]
    );
    return usuario;
};

module.exports = { listarUsuarios, obtenerUsuario };
