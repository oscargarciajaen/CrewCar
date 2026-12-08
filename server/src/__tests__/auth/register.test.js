import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('bcrypt', () => ({
  default: { hash: vi.fn().mockResolvedValue('hashed-password') },
}));

vi.mock('../../models/user.js', () => {
  const users = [];
  return {
    default: {
      findOne: vi.fn(async ({ $or }) => {
        return (
          users.find((u) =>
            $or.some((cond) => u.username === cond.username || u.correo === cond.correo)
          ) || null
        );
      }),
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: 'mock-id',
          createdAt: new Date(),
          updatedAt: new Date(),
          toObject: () => ({ ...data, _id: 'mock-id' }),
        };
        users.push(user);
        return user;
      }),
    },
  };
});

import request from 'supertest';
import bcrypt from 'bcrypt';
import User from '../../models/user.js';
import app from '../../app.js';

beforeEach(() => {
  bcrypt.hash.mockClear();
  User.findOne.mockClear();
  User.create.mockClear();
});

describe('POST /api/auth/register', () => {
  it('crea un usuario con campos obligatorios y opcionales, respondiendo 201 sin la contraseña', async () => {
    const payload = {
      username: 'juan',
      correo: 'juan@example.com',
      contraseña: '$2b$10$clientehash...',
      telefono: '600000000',
      imagen: 'data:image/png;base64,iVBORw0KGgo=',
    };
    const res = await request(app).post('/api/auth/register').send(payload);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      username: 'juan',
      correo: 'juan@example.com',
      telefono: '600000000',
      imagen: 'data:image/png;base64,iVBORw0KGgo=',
    });
    expect(res.body.user).not.toHaveProperty('contraseña');
    expect(bcrypt.hash).toHaveBeenCalledWith(payload.contraseña, 10);
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({ contraseña: 'hashed-password' })
    );
  });

  it('responde 201 cuando no se envian los campos opcionales telefono e imagen', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'ana',
      correo: 'ana@example.com',
      contraseña: '$2b$10$clientehash...',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe('ana');
  });

  it('responde 400 cuando faltan campos obligatorios', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'juan' });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('obligatorios');
  });

  it('responde 409 cuando el username o el correo ya existen', async () => {
    User.findOne.mockResolvedValueOnce({ username: 'juan' });
    const res = await request(app).post('/api/auth/register').send({
      username: 'juan',
      correo: 'juan@example.com',
      contraseña: '$2b$10$clientehash...',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toContain('ya están registrados');
  });

  it('responde 500 cuando falla la creacion en la base de datos', async () => {
    User.findOne.mockResolvedValueOnce(null);
    User.create.mockRejectedValueOnce(new Error('db error'));
    const res = await request(app).post('/api/auth/register').send({
      username: 'usuario-500',
      correo: 'usuario500@example.com',
      contraseña: '$2b$10$clientehash...',
    });
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Error interno del servidor');
  });
});
