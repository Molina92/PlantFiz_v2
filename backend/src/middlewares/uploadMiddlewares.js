const multer = require("multer");

const uploader = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 4, fields: 12, fieldSize: 16 * 1024 },
});

const recibirArchivos = (parse) => (req, res, next) => {
    parse(req, res, (error) => {
        if (!error) return next();
        const grande = error.code === "LIMIT_FILE_SIZE";
        return res.status(grande ? 413 : 400).json({
            message: grande ? "Cada imagen debe pesar como máximo 5 MB." : "No se pudo leer la carga de imágenes.",
        });
    });
};

module.exports = { uploader, recibirArchivos };
