const { listarUsuarios, obtenerUsuario } = require("../models/adminUsuarios");
const { listarParaDespacho, obtenerParaDespacho, avanzarDespacho, ConflictoCompra } = require("../models/pedidos");
const { obtenerPlantas } = require("../models/plantas");
const { obtenerResumen } = require("../models/adminResumen");

const estados = ["Pendiente", "Despachado", "Entregado"];
const limite = 20;
const entero = (valor, max = 2147483647) =>
    typeof valor === "string" && /^\d+$/.test(valor) && Number(valor) >= 1 && Number(valor) <= max ? Number(valor) : null;

const listado = (clave, buscar) => async (req, res, next) => {
    const pagina = entero(req.query.pagina ?? "1", 100000);
    if (!pagina) return res.status(400).json({ message: "Página inválida." });
    try {
        const filas = await buscar(req.query, limite + 1, (pagina - 1) * limite);
        return res.json({ [clave]: filas.slice(0, limite), pagina, haySiguiente: filas.length > limite });
    } catch (error) {
        if (error instanceof ConflictoCompra) return res.status(error.status).json({ message: error.message });
        return next(error);
    }
};

const productos = listado("productos", ({ stock }, limit, offset) => {
    if (stock !== undefined && stock !== "agotado") {
        throw new ConflictoCompra("STOCK_INVALIDO", "Filtro de stock inválido.", {}, 400);
    }
    return obtenerPlantas(limit, offset, stock === "agotado");
});
const usuarios = listado("usuarios", ({ q = "" }, limit, offset) => {
    if (typeof q !== "string" || q.length > 100 || q.includes("\0")) {
        throw new ConflictoCompra("BUSQUEDA_INVALIDA", "La búsqueda no es válida.", {}, 400);
    }
    return listarUsuarios(q.trim(), limit, offset);
});
const pedidos = listado("pedidos", ({ estado }, limit, offset) => {
    if (estado !== undefined && !estados.includes(estado)) {
        throw new ConflictoCompra("ESTADO_INVALIDO", "Estado de despacho inválido.", {}, 400);
    }
    return listarParaDespacho(estado ?? null, limit, offset);
});

const fichaUsuario = async (req, res, next) => {
    const id = entero(req.params.id);
    if (!id) return res.sendStatus(404);
    try {
        const usuario = await obtenerUsuario(id);
        if (!usuario) return res.status(404).json({ message: "Cuenta no encontrada." });
        return res.json({ usuario });
    } catch (error) {
        return next(error);
    }
};

const fichaPedido = async (req, res, next) => {
    const id = entero(req.params.id);
    if (!id) return res.sendStatus(404);
    try {
        const pedido = await obtenerParaDespacho(id);
        if (!pedido) return res.status(404).json({ message: "Pedido no encontrado." });
        return res.json({ pedido });
    } catch (error) {
        return next(error);
    }
};

const cambiarDespacho = async (req, res, next) => {
    const id = entero(req.params.id);
    const { estado, seguimiento } = req.body ?? {};
    if (!id) return res.sendStatus(404);
    if (!estados.slice(1).includes(estado) ||
        (seguimiento != null && (estado !== "Despachado" || typeof seguimiento !== "string" || seguimiento.length > 100 || seguimiento.includes("\0")))) {
        return res.status(400).json({ message: "Revisa el estado y el número de seguimiento." });
    }
    try {
        return res.json({ pedido: await avanzarDespacho(id, estado, seguimiento?.trim() || null) });
    } catch (error) {
        if (error instanceof ConflictoCompra) return res.status(error.status).json({ message: error.message });
        return next(error);
    }
};

const resumen = async (_req, res, next) => {
    try {
        return res.json({ resumen: await obtenerResumen() });
    } catch (error) {
        return next(error);
    }
};

module.exports = { productos, usuarios, fichaUsuario, pedidos, fichaPedido, cambiarDespacho, resumen };
