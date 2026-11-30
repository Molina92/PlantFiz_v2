const express = require("express");
const request = require("supertest");
const { randomUUID, createHash } = require("node:crypto");
const { DB } = require("../src/config/db");
const { signToken } = require("../src/helpers/jwt");
const errorMiddleware = require("../src/middlewares/errorMiddleware");

jest.mock("../src/config/db", () => ({ DB: { query: jest.fn(), connect: jest.fn() } }));

const app = express();
app.use(express.json());
app.use("/pedidos", require("../src/routes/pedidos.routes"));
app.use(errorMiddleware);

const auth = () => `Bearer ${signToken({ correo: "cliente@example.test" })}`;
const items = [{ productoId: 10, cantidad: 2, precioEsperado: 3500 }];
const cliente = { id: 3, rol: "user" };
const stock = { id: 10, nombre_planta: "Monstera", precio: 3500, cantidad: 2 };
const direccionNueva = { calle: "Los Robles", numero: "19", ciudad: "Santiago", region: "Metropolitana" };
const snapshot = {
    id: 8, estado: "Completado", total: "7000",
    direccion: { direccion: "Los Robles 19", ciudad: "Santiago" }, items: [],
};
const compra = (extra = {}) => ({ items, claveCompra: randomUUID(), direccionNueva, ...extra });
const simularConexion = (...responses) => {
    const db = { query: jest.fn(), release: jest.fn() };
    for (const rows of responses) db.query.mockResolvedValueOnce({ rows });
    db.query.mockResolvedValue({ rows: [] });
    DB.connect.mockResolvedValue(db);
    return db;
};

beforeEach(() => jest.resetAllMocks());

test("ambas rutas exigen autenticación", async () => {
    await request(app).post("/pedidos").send(compra()).expect(401);
    await request(app).get("/pedidos/mis-pedidos").expect(401);
    expect(DB.connect).not.toHaveBeenCalled();
});

test.each([
    { items: [] }, { items: [items[0], items[0]] },
    { items: [{ ...items[0], cantidad: -2 }] }, { direccionNueva: { ...direccionNueva, numero: " " } },
])("rechaza los datos inválidos antes de acceder a la base: %j", async (invalid) => {
    await request(app).post("/pedidos").set("Authorization", auth()).send(compra(invalid)).expect(400);
    expect(DB.connect).not.toHaveBeenCalled();
});

test("la búsqueda de una dirección guardada está limitada al dueño", async () => {
    const db = simularConexion([], [cliente], [], []);
    await request(app).post("/pedidos").set("Authorization", auth())
        .send(compra({ direccionNueva: undefined, direccionId: 45 })).expect(404);
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining("id_usuario = $2"), [45, cliente.id]);
    expect(db.query).toHaveBeenLastCalledWith("ROLLBACK");
});

test("stock insuficiente revierte la transacción, incluso si se pidió guardar la dirección", async () => {
    const db = simularConexion([], [cliente], [], [{ id: 7 }], [{ ...stock, cantidad: 1 }]);
    const { body } = await request(app).post("/pedidos").set("Authorization", auth())
        .send(compra({ guardarDireccion: true })).expect(409);
    expect(body).toMatchObject({ codigo: "STOCK_INSUFICIENTE", faltantes: [{ productoId: 10, disponible: 1 }] });
    expect(db.query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(db.release).toHaveBeenCalledTimes(1);
});

test("precio cambiado devuelve el resumen vigente sin producir una orden", async () => {
    const db = simularConexion([], [cliente], [], [{ ...stock, precio: 4000 }]);
    const { body } = await request(app).post("/pedidos").set("Authorization", auth()).send(compra()).expect(409);
    expect(body).toMatchObject({ codigo: "PRECIO_ACTUALIZADO", total: 8000, items: [{ precioUnitario: 4000 }] });
    expect(db.query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(db.query.mock.calls.some(([sql]) => sql.includes("INSERT INTO pedidos"))).toBe(false);
});

test("la confirmación crea el pedido, guarda el precio vigente y descuenta stock antes de commit", async () => {
    const db = simularConexion([], [cliente], [], [stock], [{ id: 8 }], [], [], [snapshot]);
    const { body } = await request(app).post("/pedidos").set("Authorization", auth()).send(compra()).expect(201);
    expect(body.pedido).toMatchObject({ id: 8, total: 7000, estado: "Completado" });
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining("FOR UPDATE OF p, s"), [[10]]);
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO pedido_plantas"), [8, 10, 2, 3500, "Monstera"]);
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining("UPDATE stock_plantas"), [2, 10]);
    expect(db.query).toHaveBeenLastCalledWith("COMMIT");
});

test("reintentar el mismo pedido devuelve el comprobante sin modificar el stock", async () => {
    const payload = compra();
    const huella = createHash("sha256").update(JSON.stringify({
        items, direccion: { direccion: "Los Robles 19", ciudad: "Santiago", region: "Metropolitana", codigo_postal: null, referencias: null },
        guardarDireccion: false,
    })).digest("hex");
    const db = simularConexion([], [cliente], [{ ...snapshot, huella_compra: huella }]);
    const { body } = await request(app).post("/pedidos").set("Authorization", auth()).send(payload).expect(200);
    expect(body.pedido).toMatchObject({ id: 8, total: 7000 });
    expect(body.pedido).not.toHaveProperty("huella_compra");
    expect(db.query).toHaveBeenCalledTimes(4);
    expect(db.query).toHaveBeenLastCalledWith("COMMIT");
});

test("el historial se limita al usuario autenticado y se ordena de más reciente a más antiguo", async () => {
    DB.query.mockResolvedValueOnce({ rows: [cliente] }).mockResolvedValueOnce({ rows: [snapshot] });
    const { body } = await request(app).get("/pedidos/mis-pedidos?id_usuario=999")
        .set("Authorization", auth()).expect("Cache-Control", "no-store").expect(200);
    expect(DB.query).toHaveBeenLastCalledWith(expect.stringMatching(/p\.id_usuario = \$1\s+ORDER BY p\.fecha_pedido DESC, p\.id DESC/), [cliente.id]);
    expect(body.pedidos).toEqual([{ ...snapshot, total: 7000 }]);
});
