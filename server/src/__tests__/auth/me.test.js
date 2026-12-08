import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';

vi.mock('../../models/user.js', () => {
  const users = [];
  return {
    default: {
      findOne: vi.fn(async (filtro) => {
        return (
          users.find((u) => u.correo === filtro.correo) || null
        );
      }),
      findById: vi.fn(async (id) => {
        return users.find((u) => u._id === id) || null;
      }),
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: 'mock-id-me',
          createdAt: new Date(),
          updatedAt: new Date(),
          toObject: () => ({ ...data, _id: 'mock-id-me' }),
        };
        users.push(user);
        return user;
      }),
      __clearDb: () => {
        users.length = 0;
      },
    },
  };
});

import request from 'supertest';
import User from '../../models/user.js';
import app from '../../app.js';

const HASH_CLIENTE = '$2a$10$hashgeneradoporelcliente';

process.env.JWT_SECRET = 'test-secret-me';

const tokenValido = jwt.sign(
  { id: 'mock-id-me', username: 'juan', correo: 'juan@example.com' },
  process.env.JWT_SECRET
);

beforeEach(() => {
  User.findOne.mockClear();
  User.findById.mockClear();
  User.create.mockClear();
  User.__clearDb();
  vi.clearAllMocks();
});

describe('GET /api/auth/me', () => {
  it('devuelve el usuario autenticado sin contraseña cuando el token es valido', async () => {
    await User.create({
      username: 'juan',
      correo: 'juan@example.com',
      contraseña: HASH_CLIENTE,
      telefono: '600000000',
    });

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      username: 'juan',
      correo: 'juan@example.com',
      telefono: '600000000',
    });
    expect(res.body.user).not.toHaveProperty('contraseña');
  });

  it('responde 404 cuando el usuario del token ya no existe', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`);

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('no encontrado');
  });

  it('responde 401 cuando no envia token de sesion', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('falta el token de sesion');
  });

  it('responde 401 cuando el token ha expirado', async () => {
    const tokenExpirado = jwt.sign(
      { id: 'mock-id-me', username: 'juan', correo: 'juan@example.com' },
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
