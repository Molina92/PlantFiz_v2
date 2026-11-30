const pedidos = require("../models/pedidos");

const enteroPositivo = (valor, max = 2147483647) =>
    Number.isInteger(valor) && valor > 0 && valor <= max;
const texto = (valor, max) =>
    typeof valor === "string" && valor.trim().length > 0 && valor.trim().length <= max && !valor.includes("\0");
const opcional = (valor, max) => valor == null || valor === "" || texto(valor, max);
const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

const validarCompra = (body = {}) => {
    const { items, direccionId, direccionNueva, guardarDireccion = false, claveCompra } = body ?? {};
    if (typeof claveCompra !== "string" || !uuid.test(claveCompra) ||
        !Array.isArray(items) || items.length === 0 || items.length > 100 ||
        typeof guardarDireccion !== "boolean") return null;

    const ids = new Set();
    for (const item of items) {
        if (!enteroPositivo(item?.productoId) || !enteroPositivo(item.cantidad, 9999) ||
            !Number.isInteger(item.precioEsperado) || item.precioEsperado < 0 ||
            item.precioEsperado > 2147483647 || ids.has(item.productoId)) return null;
        ids.add(item.productoId);
    }

    let direccion;
    if (direccionId != null) {
        if (!enteroPositivo(direccionId) || direccionNueva != null || guardarDireccion) return null;
        direccion = { id: direccionId };
    } else {
        if (!texto(direccionNueva?.calle, 170) || !texto(direccionNueva.numero, 20) ||
            !texto(direccionNueva.ciudad, 100) || !texto(direccionNueva.region, 100) ||
            !opcional(direccionNueva.codigoPostal, 20) || !opcional(direccionNueva.referencias, 300)) return null;
        direccion = {
            direccion: `${direccionNueva.calle.trim()} ${direccionNueva.numero.trim()}`,
            ciudad: direccionNueva.ciudad.trim(),
            region: direccionNueva.region.trim(),
            codigo_postal: direccionNueva.codigoPostal?.trim() || null,
            referencias: direccionNueva.referencias?.trim() || null,
        };
    }

    return {
        claveCompra: claveCompra.toLowerCase(),
        items: items.map(({ productoId, cantidad, precioEsperado }) => ({ productoId, cantidad, precioEsperado }))
            .sort((a, b) => a.productoId - b.productoId),
        direccion,
        guardarDireccion,
    };
};

const crearPedido = async (req, res, next) => {
    const compra = validarCompra(req.body);
    if (!compra) return res.status(400).json({ message: "Revisa los productos y la dirección de despacho." });

    try {
        const { pedido, repetido } = await pedidos.crear(req.user.correo, compra);
        return res.status(repetido ? 200 : 201).json({ pedido });
    } catch (error) {
        if (error instanceof pedidos.ConflictoCompra) {
            return res.status(error.status).json({ codigo: error.codigo, message: error.message, ...error.detalle });
        }
        return next(error);
    }
};

const listarPedidos = async (req, res, next) => {
    try {
        return res.json({ pedidos: await pedidos.listar(req.user.correo) });
    } catch (error) {
        return next(error);
    }
};

module.exports = { crearPedido, listarPedidos };
