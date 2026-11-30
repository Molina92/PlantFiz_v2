const { Router } = require("express");
const { validateToken } = require("../middlewares/validationMiddleware");
const { requireAdmin } = require("../middlewares/requireAdmin");
const { productos, usuarios, fichaUsuario, pedidos, fichaPedido, cambiarDespacho, resumen } = require("../controllers/admin.controller");

const router = Router();
router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
}, validateToken, requireAdmin);
router.get("/productos", productos);
router.get("/resumen", resumen);
router.get("/usuarios", usuarios);
router.get("/usuarios/:id", fichaUsuario);
router.get("/pedidos", pedidos);
router.get("/pedidos/:id", fichaPedido);
router.patch("/pedidos/:id/despacho", cambiarDespacho);

module.exports = router;
