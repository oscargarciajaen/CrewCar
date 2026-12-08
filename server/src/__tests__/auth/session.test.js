import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';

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
          _id: 'mock-id-session',
          createdAt: new Date(),
          updatedAt: new Date(),
          toObject: () => ({ ...data, _id: 'mock-id-session' }),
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

const HASH_CLIENTE = '$2a$10$hashgeneradoporelcliente';
const TEST_IMAGE_BASE64 = 'data:image/png;base64,iVBORw0KGgo=';

process.env.JWT_SECRET = 'test-secret-session';

beforeEach(() => {
  User.findOne.mockClear();
  User.findById.mockClear();
  User.create.mockClear();
  User.__clearDb();
});

describe('Flujo de sesion: registro -> token -> /me (sesion activa)', () => {
  it('despues de registrarse, el token recibido permite acceder a /me (sesion activa)', async () => {
    // 1. Registro: el servidor devuelve un token JWT
    const payloadRegistro = {
      username: 'usuario_sesion',
      correo: 'sesion@example.com',
      contraseña: HASH_CLIENTE,
      telefono: '612345678',
      imagen: TEST_IMAGE_BASE64,
    };

    const resRegistro = await request(app)
      .post('/api/auth/register')
      .send(payloadRegistro);

    expect(resRegistro.status).toBe(201);
    expect(resRegistro.body.token).toBeDefined();
    expect(resRegistro.body.user).toMatchObject({
      username: 'usuario_sesion',
      correo: 'sesion@example.com',
    });
    expect(resRegistro.body.user).not.toHaveProperty('contraseña');

    const token = resRegistro.body.token;

    // Verificamos que el token es un JWT válido y contiene los datos del usuario
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.username).toBe('usuario_sesion');
    expect(decoded.correo).toBe('sesion@example.com');
    expect(decoded.id).toBe('mock-id-session');

    // 2. Sesion activa: usar el token para acceder a /me
    const resMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(resMe.status).toBe(200);
    expect(resMe.body.user).toMatchObject({
      username: 'usuario_sesion',
      correo: 'sesion@example.com',
      telefono: '612345678',
      imagen: TEST_IMAGE_BASE64,
    });
    expect(resMe.body.user).not.toHaveProperty('contraseña');
  });

  it('sin token, /me responde 401 (sesion no activa)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error).toContain('falta el token de sesion');
  });

  it('con token invalido, /me responde 401 (sesion no valida)', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token-invalido');
    expect(res.status).toBe(401);
    expect(res.body.error).toContain('invalido');
  });

  it('con token expirado, /me responde 401 (sesion expirada)', async () => {
    const tokenExpirado = jwt.sign(
      { id: 'mock-id-session', username: 'usuario', correo: 'u@example.com' },
      process.env.JWT_SECRET,
      { expiresIn: 0 }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenExpirado}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('expirado');
  });
});
