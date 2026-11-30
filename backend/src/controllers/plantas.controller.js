const plantas = require("../models/plantas");
const { guardarImagen, deshacerImagen, ImagenInvalida } = require("../helpers/imagenes");

const entero = (value, min = 0, max = 2147483647) => {
    if (typeof value === "string" && /^\d+$/.test(value)) value = Number(value);
    return Number.isInteger(value) && value >= min && value <= max ? value : null;
};

const campos = { nombre_planta: 100, origen: 100, descripcion_hojas: 4000, ideal_para: 4000, agua: 250, luz: 250 };
const validarProducto = (body, crear) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    if (Object.keys(body).some((key) => !Object.hasOwn(campos, key) && !["precio", "cantidad", "imagen_url"].includes(key))) return null;
    const datos = {};
    for (const [campo, maximo] of Object.entries(campos)) {
        if (!Object.hasOwn(body, campo)) continue;
        if (typeof body[campo] !== "string") return null;
        const valor = body[campo].trim();
        if (valor.length > maximo || valor.includes("\0") || (campo === "nombre_planta" && !valor)) return null;
        datos[campo] = valor || null;
    }
    for (const campo of ["precio", "cantidad"]) {
        if (!Object.hasOwn(body, campo)) continue;
        const valor = entero(body[campo]);
        if (valor === null) return null;
        datos[campo] = valor;
    }
    if (crear && (!datos.nombre_planta || datos.precio === undefined || datos.cantidad === undefined)) return null;
    if (Object.hasOwn(body, "imagen_url")) {
        const url = body.imagen_url;
        if (typeof url !== "string" || url.length > 2048 || !/^(?:https?:\/\/[^\s]+|\/uploads\/public\/[\w.-]+)$/i.test(url)) return null;
        datos.imagen_url = url;
    }
    return datos;
};

const handleGetAllPlantas = async (req, res, next) => {
    const limit = entero(req.query.limit ?? "12", 1, 100);
    if (limit === null) return res.status(400).json({ message: "Límite de productos inválido." });
    try {
        return res.json({ message: "Plantas obtenidas correctamente", plantas: await plantas.obtenerPlantas(limit) });
    } catch (error) {
        return next(error);
    }
};

const handleGetPlanta = async (req, res, next) => {
    const id = entero(req.params.id, 1);
    if (id === null) return res.sendStatus(404);
    try {
        const planta = await plantas.ObtenerPlantaPorId(id);
        if (!planta) return res.status(404).json({ message: "Planta no encontrada." });
        return res.json({ message: "Planta obtenida correctamente", planta });
    } catch (error) {
        return next(error);
    }
};

const guardarProducto = (crear) => async (req, res, next) => {
    const id = crear ? null : entero(req.params.id, 1);
    if (!crear && id === null) return res.sendStatus(404);
    const datos = validarProducto(req.body, crear);
    if (!datos || (crear && !req.file && !datos.imagen_url) || (!crear && !req.file && !Object.keys(datos).length)) {
        return res.status(400).json({ message: "Revisa los campos del producto y la imagen." });
    }

    let imagen;
    try {
        if (req.file) {
            imagen = await guardarImagen(req.file);
            datos.imagen_url = imagen.url;
        }
        let planta;
        if (crear) {
            const { nombre_planta, precio, origen, descripcion_hojas, ideal_para, agua, luz, cantidad, imagen_url } = datos;
            planta = await plantas.agregarPlanta(nombre_planta, precio, origen, descripcion_hojas, ideal_para, agua, luz, cantidad, imagen_url);
        } else {
            planta = await plantas.editarPlanta(id, datos);
        }
        if (!planta) {
            await deshacerImagen(imagen);
            return res.status(404).json({ message: "Planta no encontrada." });
        }
        return res.status(crear ? 201 : 200).json({ data: planta });
    } catch (error) {
        await deshacerImagen(imagen);
        if (error instanceof ImagenInvalida) return res.status(400).json({ message: error.message });
        return next(error);
    }
};

const handleDeletePlanta = async (req, res, next) => {
    const id = entero(req.params.id, 1);
    if (id === null) return res.sendStatus(404);
    try {
        const planta = await plantas.eliminarPlanta(id);
        if (!planta) return res.status(404).json({ message: "Planta no encontrada." });
        return res.json({ data: planta });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    handleGetAllPlantas, handleGetPlanta, handleDeletePlanta,
    handlePostPlanta: guardarProducto(true), handleEditPlanta: guardarProducto(false),
};
