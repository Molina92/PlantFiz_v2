const path = require("node:path");
const { uploadsPath, guardarImagen, deshacerImagen, ImagenInvalida } = require("../helpers/imagenes");

const cargar = (multiple) => async (req, res, next) => {
    const archivos = multiple ? req.files : req.file ? [req.file] : [];
    if (!archivos?.length) return res.status(400).json({ message: "Selecciona al menos una imagen." });
    const guardadas = [];
    try {
        for (const archivo of archivos) {
            guardadas.push(await guardarImagen(archivo, req.query.type === "private" ? "private" : "public"));
        }
        const urls = guardadas.map(({ url }) => url);
        return res.status(201).json({ data: multiple ? urls : urls[0] });
    } catch (error) {
        await Promise.all(guardadas.map(deshacerImagen));
        if (error instanceof ImagenInvalida) return res.status(400).json({ message: error.message });
        return next(error);
    }
};

const servir = (carpeta) => (req, res, next) => {
    const { filename } = req.params;
    if (!/^[\p{L}\p{N}_ -][\p{L}\p{N}_. ()-]*\.(?:jpe?g|png|webp)$/iu.test(filename)) {
        return res.sendStatus(404);
    }
    res.set("X-Content-Type-Options", "nosniff");
    if (carpeta === "private") res.set("Cache-Control", "no-store");
    return res.sendFile(filename, { root: path.join(uploadsPath, carpeta), cacheControl: carpeta === "public" }, (error) => {
        if (error?.status === 404 && !res.headersSent) return res.sendStatus(404);
        if (error) return next(error);
    });
};

module.exports = {
    uploadSingle: cargar(false),
    uploadMultiple: cargar(true),
    getPublicFile: servir("public"),
    getPrivateFile: servir("private"),
};
