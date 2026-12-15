import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

vi.mock('../../models/user.js', () => {
  const users = [];
  return {
    default: {
      findById: vi.fn(async (id) => {
        return users.find((u) => u._id === id) || null;
      }),
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: data._id || 'mock-id-password',
          save: vi.fn(async () => user),
          toObject: () => ({ ...user }),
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

process.env.JWT_SECRET = 'test-secret-change-password';

const CONTRASEÑA_ACTUAL = 'MiPass2026!';
const CONTRASEÑA_NUEVA = 'OtraPass2026#';

const tokenValido = jwt.sign(
  { id: 'mock-id-password', username: 'juan', correo: 'juan@example.com' },
  process.env.JWT_SECRET
);

async function crearUsuarioConHash(hash) {
  await User.create({
    _id: 'mock-id-password',
    username: 'juan',
    correo: 'juan@example.com',
    contraseña: hash,
  });
}

beforeEach(async () => {
  vi.clearAllMocks();
  User.__clearDb();
  const hash = await bcrypt.hash(CONTRASEÑA_ACTUAL, 10);
  await crearUsuarioConHash(hash);
});

describe('PATCH /api/auth/password', () => {
  it('cambia la contraseña cuando la actual es correcta y la nueva cumple los requisitos', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: CONTRASEÑA_NUEVA,
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('actualizada');

    const user = await User.findById('mock-id-password');
    const nuevaValida = await bcrypt.compare(CONTRASEÑA_NUEVA, user.contraseña);
    expect(nuevaValida).toBe(true);
    expect(user.contraseña).not.toBe(CONTRASEÑA_NUEVA);
  });

  it('responde 401 y no cambia nada cuando la contraseña actual es incorrecta', async () => {
    const hashAntes = (await User.findById('mock-id-password')).contraseña;

    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: 'Incorrecta2026!',
        contraseñaNueva: CONTRASEÑA_NUEVA,
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('actual no es correcta');

    const user = await User.findById('mock-id-password');
    expect(user.contraseña).toBe(hashAntes);
  });

  it('acepta una nueva contraseña con mayúscula y número aunque no tenga carácter especial', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: 'NUEVACLAVE2026',
      });

    expect(res.status).toBe(200);
    const user = await User.findById('mock-id-password');
    expect(await bcrypt.compare('NUEVACLAVE2026', user.contraseña)).toBe(true);
  });

  it('rechaza una nueva contraseña sin mayúscula', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: 'nuevaclave2026#',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('requisitos');
  });

  it('rechaza una nueva contraseña sin número ni carácter especial', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: 'NuevaClaveSegura',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('requisitos');
  });

  it('responde 400 cuando la nueva contraseña no cumple los requisitos', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: 'corta',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('requisitos');
  });

  it('responde 400 cuando faltan campos obligatorios', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ contraseñaActual: CONTRASEÑA_ACTUAL });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('obligatorios');
  });

  it('responde 401 cuando no envia token de sesion', async () => {
    const res = await request(app)
      .patch('/api/auth/password')
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: CONTRASEÑA_NUEVA,
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('falta el token de sesion');
  });

  it('responde 404 cuando el usuario del token ya no existe', async () => {
    User.__clearDb();

    const res = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        contraseñaActual: CONTRASEÑA_ACTUAL,
        contraseñaNueva: CONTRASEÑA_NUEVA,
      });

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('no encontrado');
  });
});
