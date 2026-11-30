const express = require("express");
const request = require("supertest");
const { DB } = require("../src/config/db");
const { signToken } = require("../src/helpers/jwt");
const errorMiddleware = require("../src/middlewares/errorMiddleware");

jest.mock("../src/config/db", () => ({ DB: { query: jest.fn(), connect: jest.fn() } }));

const app = express();
app.use(express.json());
app.use(require("../src/routes/routes"));
app.use(errorMiddleware);

const auth = () => `Bearer ${signToken({ correo: "prueba@example.test" })}`;
const admin = { id: 8, rol: "admin" };

beforeEach(() => jest.resetAllMocks());

test.each([
    ["post", "/productos/planta"], ["patch", "/productos/planta/1"], ["delete", "/productos/planta/1"],
    ["post", "/uploads"], ["post", "/uploads/multiple"], ["get", "/uploads/private/foto.png"],
    ["get", "/admin/resumen"], ["get", "/admin/productos"], ["get", "/admin/usuarios"],
    ["get", "/admin/usuarios/1"], ["get", "/admin/pedidos"], ["get", "/admin/pedidos/1"],
    ["patch", "/admin/pedidos/1/despacho"],
])("%s %s exige sesión y rol administrativo", async (method, route) => {
    await request(app)[method](route).expect(401);
    expect(DB.query).not.toHaveBeenCalled();

    DB.query.mockResolvedValueOnce({ rows: [{ ...admin, rol: "user" }] });
    await request(app)[method](route).set("Authorization", auth()).expect(403);
    expect(DB.query).toHaveBeenCalledWith(expect.stringContaining("SELECT id, rol"), ["prueba@example.test"]);
    expect(DB.query).toHaveBeenCalledTimes(1);
});

test("la ficha pública sigue siendo accesible sin sesión", async () => {
    DB.query.mockResolvedValueOnce({ rows: [{ id: 4, nombre_planta: "Monstera" }] });
    const { body } = await request(app).get("/productos/planta/4").expect(200);
    expect(body.planta).toMatchObject({ id: 4 });
});

test("el listado de usuarios selecciona solo los datos permitidos y busca por nombre o correo", async () => {
    DB.query.mockResolvedValueOnce({ rows: [admin] }).mockResolvedValueOnce({ rows: [] });
    await request(app).get("/admin/usuarios?q=Cliente&pagina=2").set("Authorization", auth())
        .expect("Cache-Control", "no-store").expect(200, { usuarios: [], pagina: 2, haySiguiente: false });
    expect(DB.query).toHaveBeenLastCalledWith(
        expect.stringMatching(/SELECT id, nombre, apellido, correo, rol FROM usuarios/), ["Cliente", 21, 20]
    );
});

test("el despacho conserva el seguimiento y el estado de compra", async () => {
    DB.query.mockResolvedValueOnce({ rows: [admin] }).mockResolvedValueOnce({ rows: [{ id: 4, estadoDespacho: "Entregado" }] });
    const { body } = await request(app).patch("/admin/pedidos/4/despacho").set("Authorization", auth()).send({ estado: "Entregado" }).expect(200);
    expect(body.pedido.estadoDespacho).toBe("Entregado");
    expect(DB.query).toHaveBeenLastCalledWith(expect.stringContaining("estado = 'Completado' AND estado_despacho = $4"),
        [4, "Entregado", null, "Despachado"]);
});

test("un salto inválido en el estado devuelve conflicto", async () => {
    DB.query.mockResolvedValueOnce({ rows: [admin] }).mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rowCount: 1 });
    await request(app).patch("/admin/pedidos/4/despacho").set("Authorization", auth()).send({ estado: "Entregado" }).expect(409);
});

test("rechaza archivos que no son una imagen admitida aunque se anuncien como PNG", async () => {
    DB.query.mockResolvedValueOnce({ rows: [admin] });
    await request(app).post("/uploads").set("Authorization", auth())
        .attach("file", Buffer.from("no es una imagen"), { filename: "foto.png", contentType: "image/png" }).expect(400);
});
