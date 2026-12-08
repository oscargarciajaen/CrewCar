import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

vi.mock('../../models/user.js', () => {
  const users = [];
  return {
    default: {
      findOne: vi.fn(async (filtro) => {
        const correo = filtro && filtro.correo;
        return (
          users.find((u) => u.correo === correo) || null
        );
      }),
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: 'mock-id-login',
          createdAt: new Date(),
          updatedAt: new Date(),
          toObject: () => ({ ...data, _id: 'mock-id-login' }),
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

const CORREO = 'usuario@example.com';
const CONTRASEÑA_TEXTO_PLANO = 'MiPass2026!';
let hashGuardado;

process.env.JWT_SECRET = 'test-secret-login';

beforeEach(async () => {
  User.findOne.mockClear();
  User.create.mockClear();
  User.__clearDb();
  hashGuardado = await bcrypt.hash(CONTRASEÑA_TEXTO_PLANO, 10);
  await User.create({
    username: 'usuario',
    correo: CORREO,
    contraseña: hashGuardado,
  });
});

describe('POST /api/auth/login', () => {
  it('inicia sesion con credenciales validas, devuelve 200, token y usuario sin contraseña', async () => {
    User.findOne.mockResolvedValueOnce({
      _id: 'mock-id-login',
      username: 'usuario',
      correo: CORREO,
      contraseña: hashGuardado,
      toObject: () => ({
        _id: 'mock-id-login',
        username: 'usuario',
        correo: CORREO,
        contraseña: hashGuardado,
      }),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: CORREO, contraseña: CONTRASEÑA_TEXTO_PLANO });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({
      username: 'usuario',
      correo: CORREO,
    });
    expect(res.body.user).not.toHaveProperty('contraseña');

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.id).toBe('mock-id-login');
    expect(decoded.username).toBe('usuario');
    expect(decoded.correo).toBe(CORREO);
  });

  it('acepta el correo en mayusculas y lo normaliza para buscar al usuario', async () => {
    User.findOne.mockResolvedValueOnce({
      _id: 'mock-id-login',
      username: 'usuario',
      correo: CORREO,
      contraseña: hashGuardado,
      toObject: () => ({
        _id: 'mock-id-login',
        username: 'usuario',
        correo: CORREO,
        contraseña: hashGuardado,
      }),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'USUARIO@EXAMPLE.COM', contraseña: CONTRASEÑA_TEXTO_PLANO });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(User.findOne).toHaveBeenCalledWith({ correo: 'usuario@example.com' });
  });

  it('responde 400 cuando faltan campos obligatorios', async () => {
    User.create.mockClear();

    const res = await request(app).post('/api/auth/login').send({ correo: CORREO });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('obligatorios');

    const res2 = await request(app).post('/api/auth/login').send({});
    expect(res2.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
  });

  it('responde 401 con mensaje generico cuando la contraseña es incorrecta', async () => {
    User.findOne.mockResolvedValueOnce({
      _id: 'mock-id-login',
      username: 'usuario',
      correo: CORREO,
      contraseña: hashGuardado,
      toObject: () => ({
        _id: 'mock-id-login',
        username: 'usuario',
        correo: CORREO,
        contraseña: hashGuardado,
      }),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: CORREO, contraseña: 'ContrasenaIncorrecta2026!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('Credenciales invalidas');
  });

  it('responde 401 con el mismo mensaje generico cuando el usuario no existe (sin enumerar)', async () => {
    User.findOne.mockResolvedValueOnce(null);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'noexiste@example.com', contraseña: CONTRASEÑA_TEXTO_PLANO });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('Credenciales invalidas');
    expect(res.body).not.toHaveProperty('user');
    expect(res.body).not.toHaveProperty('token');
  });
});
