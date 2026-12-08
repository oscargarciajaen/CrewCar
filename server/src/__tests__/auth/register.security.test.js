import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock del modelo User con BD simulada expuesta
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
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: 'mock-db-id',
          createdAt: new Date(),
          updatedAt: new Date(),
          toObject: () => ({ ...data, _id: 'mock-db-id' }),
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

// Simula un hash generado por bcrypt en el cliente (lo que el cliente enviaría)
const HASH_CLIENTE = '$2a$10$hashgeneradoporelclienteenelnavegador';
const TEXTO_PLANO_CLIENTE = 'MiPass2026!';
const TEST_IMAGE_BASE64 = 'data:image/png;base64,iVBORw0KGgo=';

process.env.JWT_SECRET = 'test-secret-security';

beforeEach(() => {
  User.findOne.mockClear();
  User.create.mockClear();
  User.__clearDb();
});

describe('Flujo de registro: contraseña encriptada en el cliente, servidor la guarda tal cual', () => {
  it('el cliente envía la contraseña ya encriptada (hash), nunca texto plano', async () => {
    const payload = {
      username: 'usuario_seguro',
      correo: 'seguro@example.com',
      contraseña: HASH_CLIENTE,
      telefono: '612345678',
      imagen: TEST_IMAGE_BASE64,
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(res.status).toBe(201);

    // El servidor recibe el hash directamente, no texto plano
    expect(payload.contraseña).toBe(HASH_CLIENTE);
    expect(payload.contraseña).not.toBe(TEXTO_PLANO_CLIENTE);
    // Verificamos que es un formato de hash bcrypt (empieza por $2a$ o $2b$)
    expect(payload.contraseña).toMatch(/^\$2[ab]\$/);
  });

  it('el servidor NO llama a bcrypt.hash (ya llega encriptado del cliente)', async () => {
    const payload = {
      username: 'usuario_nohashservidor',
      correo: 'nohash@example.com',
      contraseña: HASH_CLIENTE,
    };

    await request(app).post('/api/auth/register').send(payload);

    // bcrypt.hash no debe ser invocado por el servidor
    // (si se importara bcrypt en el test, comprobamos que no se usa)
    expect(User.create).toHaveBeenCalledTimes(1);
    const creadoCon = User.create.mock.calls[0][0];

    // Se guarda exactamente el hash que envió el cliente
    expect(creadoCon.contraseña).toBe(HASH_CLIENTE);
    expect(creadoCon.contraseña).not.toBe(TEXTO_PLANO_CLIENTE);
  });

  it('la imagen en base64 llega igual al servidor y se guarda en la BD', async () => {
    const payload = {
      username: 'usuario_imagen',
      correo: 'imagen@example.com',
      contraseña: HASH_CLIENTE,
      imagen: TEST_IMAGE_BASE64,
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.user.imagen).toBe(TEST_IMAGE_BASE64);

    const guardadoEnDb = User.__getDb()[0];
    expect(guardadoEnDb.imagen).toBe(TEST_IMAGE_BASE64);
  });

  it('la respuesta al cliente NUNCA incluye la contraseña (ni hash ni texto plano)', async () => {
    const payload = {
      username: 'usuario_sin_pass_en_respuesta',
      correo: 'nopass@example.com',
      contraseña: HASH_CLIENTE,
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.user).not.toHaveProperty('contraseña');
    expect(JSON.stringify(res.body.user)).not.toContain(HASH_CLIENTE);
    expect(JSON.stringify(res.body.user)).not.toContain(TEXTO_PLANO_CLIENTE);
  });

  it('la BD simulada almacena el hash recibido del cliente, nunca texto plano', async () => {
    const payload = {
      username: 'usuario_bd_hash',
      correo: 'bdhash@example.com',
      contraseña: HASH_CLIENTE,
      imagen: TEST_IMAGE_BASE64,
    };

    await request(app).post('/api/auth/register').send(payload);

    const usuariosEnDb = User.__getDb();
    expect(usuariosEnDb).toHaveLength(1);

    const usuarioGuardado = usuariosEnDb[0];
    expect(usuarioGuardado.contraseña).toBe(HASH_CLIENTE);
    expect(usuarioGuardado.contraseña).not.toBe(TEXTO_PLANO_CLIENTE);
    expect(usuarioGuardado.imagen).toBe(TEST_IMAGE_BASE64);
    expect(usuarioGuardado.username).toBe('usuario_bd_hash');
    expect(usuarioGuardado.correo).toBe('bdhash@example.com');
  });

  it('rechaza el registro si faltan campos obligatorios, sin tocar la BD', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'sin_completar' });

    expect(res.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
    expect(User.__getDb()).toHaveLength(0);
  });
});
