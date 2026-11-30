const { DB } = require("../config/db");
const pgFormat = require('pg-format');

const getUserById = async (correo) => {
    try {
        const SQLQuery = pgFormat(
            `SELECT correo, id FROM usuarios
            WHERE correo = %L`,
            correo
        );

        const result = await DB.query(SQLQuery);
        return result.rows[0] || null;
    } catch (error) {
        throw error;
    }
};

const getDirections = async (id_usuario) => {
    try {
        const SQLQuery = pgFormat(
            `SELECT id_usuario, id, direccion, ciudad, region, codigo_postal, referencias FROM direcciones
            WHERE id_usuario = %L
            ORDER BY id ASC`,
            id_usuario
        );

        const result = await DB.query(SQLQuery);
        return result.rows || null;

    } catch (error) {
        throw error;
    }
};

const createDirection = async (id_usuario, direccion, ciudad, region, codigo_postal) => {
    try {
        const SQLQuery = pgFormat(
            `INSERT INTO direcciones (id_usuario, direccion, ciudad, region, codigo_postal)
            VALUES (%L, %L, %L, %L, %L)
            RETURNING *`,
            id_usuario,
            direccion,
            ciudad,
            region,
            codigo_postal
        );

        const result = await DB.query(SQLQuery);
        return result.rows[0] || null;
    } catch (error) {
        throw error;
    }
};

const updateDirection = async (id, id_usuario, direccion, ciudad, region, codigo_postal) => {
    try {
        const SQLQuery = pgFormat(
            `UPDATE direcciones
            SET direccion = %L, ciudad = %L, region = %L, codigo_postal = %L
            WHERE id = %L AND id_usuario = %L
            RETURNING *`,
            direccion,
            ciudad,
            region,
            codigo_postal,
            id,
            id_usuario
        );

        const result = await DB.query(SQLQuery);
        return result.rows[0] || null;

    } catch (error) {
        throw error;
    }
};

const deleteDirection = async (id, id_usuario) => {
    try {
        const SQLQuery = pgFormat(
            `DELETE FROM direcciones
            WHERE id = %L AND id_usuario = %L
            RETURNING *`,
            id,
            id_usuario
        );

        const result = await DB.query(SQLQuery);
        return result.rows[0] || null;
    } catch (error) {
        throw error;
    }
};

module.exports = {
    getUserById,
    getDirections,
    createDirection,
    updateDirection,
    deleteDirection
};
