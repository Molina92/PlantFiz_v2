const express = require('express');
const request = require('supertest');
const bcrypt = require('bcrypt');
const Auth = require('../src/models/Auth');
const userRoutes = require('../src/routes/user.Routes');

jest.mock('../src/models/Auth');
jest.mock('bcrypt');

const app = express();
app.use(express.json());
app.use('/user', userRoutes);
app.use(require('../src/middlewares/errorMiddleware'));

test.each([undefined, '', 'admin'])('el registro no acepta el rol enviado (%p)', async (rol) => {
    jest.clearAllMocks();
    const datos = {
        rut: '1-9',
        nombre: 'Cliente',
        apellido: 'Ejemplo',
        correo: 'cliente@example.test',
        telefono: '5550000'
    };
    Auth.getUser.mockResolvedValue(null);
    bcrypt.hash.mockResolvedValue('hash-de-prueba');
    Auth.createUser.mockResolvedValue({ ...datos, rol: 'user' });

    const { body } = await request(app).post('/user/createUser')
        .send({ ...datos, contrasena: 'solo-para-la-prueba', rol }).expect(201);

    expect(Auth.createUser).toHaveBeenCalledWith(
        datos.rut, datos.nombre, datos.apellido, datos.correo, 'hash-de-prueba', datos.telefono
    );
    expect(body.user).toEqual({ ...datos, rol: 'user' });
});
