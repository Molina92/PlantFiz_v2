const { Router } = require("express");
const { validateToken } = require("../middlewares/validationMiddleware");
const { crearPedido, listarPedidos } = require("../controllers/pedidos.controller");

const router = Router();
router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
router.post("/", validateToken, crearPedido);
router.get("/mis-pedidos", validateToken, listarPedidos);

module.exports = router;
