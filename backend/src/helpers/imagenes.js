const { mkdir, writeFile, unlink } = require("node:fs/promises");
const { randomUUID } = require("node:crypto");
const path = require("node:path");

const uploadsPath = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "../../uploads"));
const tipos = {
    "image/jpeg": { extension: "jpg", firma: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
    "image/png": { extension: "png", firma: (b) => b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) },
    "image/webp": { extension: "webp", firma: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
};

class ImagenInvalida extends Error {}

const guardarImagen = async (file, carpeta = "public") => {
    const tipo = Object.hasOwn(tipos, file.mimetype) ? tipos[file.mimetype] : null;
    if (!tipo || !tipo.firma(file.buffer)) throw new ImagenInvalida("Selecciona una imagen JPEG, PNG o WebP válida.");
    const dir = path.join(uploadsPath, carpeta);
    const nombre = `plantfiz-${randomUUID()}.${tipo.extension}`;
    const ruta = path.join(dir, nombre);
    await mkdir(dir, { recursive: true });
    await writeFile(ruta, file.buffer, { flag: "wx" });
    return { ruta, url: `/uploads/${carpeta}/${nombre}` };
};

const deshacerImagen = async (imagen) => {
    if (imagen) await unlink(imagen.ruta).catch((error) => console.error("No se pudo limpiar una imagen nueva:", error.code));
};

module.exports = { uploadsPath, guardarImagen, deshacerImagen, ImagenInvalida };
