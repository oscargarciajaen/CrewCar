import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs'; // mismo que usa el cliente para encriptar

vi.mock('../../models/user.js', () => {
  const db = [];
  return {
    default: {
      findOne: vi.fn(async ({ $or }) => {
        return (
          db.find((u) =>
            $or.some((cond) => u.username === cond.username || u.correo === cond.correo)
          ) || null
        );
      }),
      findById: vi.fn(async (id) => {
        return db.find((u) => u._id === id) || null;
      }),
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: 'mock-id-integration',
          createdAt: new Date(),
          updatedAt: new Date(),
          toObject: () => ({ ...data, _id: 'mock-id-integration' }),
        };
        db.push(user);
        return user;
      }),
      __getDb: () => db,
      __clearDb: () => {
        db.length = 0;
      },
    },
  };
});

import request from 'supertest';
import User from '../../models/user.js';
import app from '../../app.js';

const TEST_IMAGE_BASE64 = 'data:image/png;base64,iVBORw0KGgo=';
const PASSWORD_TEXTO_PLANO = 'MiPass2026!';

process.env.JWT_SECRET = 'test-secret-integration';

beforeEach(() => {
  User.findOne.mockClear();
  User.findById.mockClear();
  User.create.mockClear();
  User.__clearDb();
  vi.clearAllMocks();
});

describe('Integracion con Supertest: registro y sesion activa', () => {
  it('registro devuelve token y los datos del usuario llegan a la BD (contraseña hasheada por el servidor, sin texto plano)', async () => {
    const payload = {
      username: 'usuario_integracion',
      correo: 'integracion@example.com',
      contraseña: PASSWORD_TEXTO_PLANO,
      telefono: '612345678',
      imagen: TEST_IMAGE_BASE64,
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({
      username: 'usuario_integracion',
      correo: 'integracion@example.com',
      telefono: '612345678',
      imagen: TEST_IMAGE_BASE64,
    });
    expect(res.body.user).not.toHaveProperty('contraseña');

    // Verificar que en la BD solo queda un hash bcrypt, nunca el texto plano
    const guardadoEnDb = User.__getDb()[0];
    expect(guardadoEnDb.contraseña).toMatch(/^\$2[ab]\$/);
    expect(guardadoEnDb.contraseña).not.toBe(PASSWORD_TEXTO_PLANO);
    expect(await bcrypt.compare(PASSWORD_TEXTO_PLANO, guardadoEnDb.contraseña)).toBe(true);
    expect(guardadoEnDb.imagen).toBe(TEST_IMAGE_BASE64);
  });

  it('despues del registro, el token permite acceder a /me (sesion activa)', async () => {
    const resRegistro = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'usuario_sesion_integ',
        correo: 'sesioninteg@example.com',
        contraseña: PASSWORD_TEXTO_PLANO,
      });

    expect(resRegistro.status).toBe(201);
    const token = resRegistro.body.token;

    // Verificar que el token es un JWT válido
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.username).toBe('usuario_sesion_integ');
    expect(decoded.correo).toBe('sesioninteg@example.com');

    // Acceder a /me con el token -> sesion activa
    const resMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(resMe.status).toBe(200);
    expect(resMe.body.user).toMatchObject({
      username: 'usuario_sesion_integ',
      correo: 'sesioninteg@example.com',
    });
    expect(resMe.body.user).not.toHaveProperty('contraseña');
  });

  it('sin token, /me responde 401 (sesion no activa)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error).toContain('falta el token de sesion');
  });

  it('logout con token valido responde 200', async () => {
    const resRegistro = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'usuario_logout_integ',
        correo: 'logoutinteg@example.com',
        contraseña: PASSWORD_TEXTO_PLANO,
      });

    const token = resRegistro.body.token;

    const resLogout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(resLogout.status).toBe(200);
    expect(resLogout.body.message).toContain('Sesion cerrada');
  });

  it('registro falla (400) si faltan campos obligatorios, sin tocar la BD', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'sin_completar' });

    expect(res.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
    expect(User.__getDb()).toHaveLength(0);
  });

  it('registro falla (409) si el username o correo ya existen', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        username: 'usuario_duplicado',
        correo: 'duplicado@example.com',
        contraseña: PASSWORD_TEXTO_PLANO,
      });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'usuario_duplicado',
        correo: 'otro@example.com',
        contraseña: PASSWORD_TEXTO_PLANO,
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('ya están registrados');
  });
});
