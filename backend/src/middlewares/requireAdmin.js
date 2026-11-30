const { DB } = require("../config/db");

const requireAdmin = async (req, res, next) => {
    try {
        const { rows: [usuario] } = await DB.query(
            "SELECT id, rol FROM usuarios WHERE correo = $1", [req.user.correo]
        );
        if (usuario?.rol !== "admin") return res.status(403).json({ message: "Se requiere una cuenta administradora." });
        req.adminId = usuario.id;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = { requireAdmin };
