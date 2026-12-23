import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';

vi.mock('../../models/user.js', () => {
  const users = [];
  return {
    default: {
      findById: vi.fn(async (id) => {
        return users.find((u) => u._id === id) || null;
      }),
      findOne: vi.fn(async (filtro) => {
        return users.find((u) => u.username === filtro.username) || null;
      }),
      create: vi.fn(async (data) => {
        const user = {
          ...data,
          _id: data._id || 'mock-id-profile',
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

process.env.JWT_SECRET = 'test-secret-update-profile';

const tokenValido = jwt.sign(
  { id: 'mock-id-profile', username: 'juan', correo: 'juan@example.com' },
  process.env.JWT_SECRET
);

beforeEach(async () => {
  vi.clearAllMocks();
  User.__clearDb();
  await User.create({
    _id: 'mock-id-profile',
    username: 'juan',
    correo: 'juan@example.com',
    contraseña: 'hash-guardado',
  });
});

describe('PATCH /api/auth/me', () => {
  it('actualiza solo el username y devuelve usuario sin contraseña y token nuevo', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ username: 'juan_nuevo' });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      username: 'juan_nuevo',
      correo: 'juan@example.com',
    });
    expect(res.body.user).not.toHaveProperty('contraseña');
    expect(res.body.token).toBeDefined();

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.username).toBe('juan_nuevo');
  });

  it('actualiza solo la imagen sin exigir username', async () => {
    const imagen = 'data:image/png;base64,iVBORw0KGgo=';

    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ imagen });

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('juan');
    expect(res.body.user.imagen).toBe(imagen);
  });

  it('actualiza el telefono valido y lo recorta', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ telefono: '  +34 612-345-678  ' });

    expect(res.status).toBe(200);
    expect(res.body.user.telefono).toBe('+34 612-345-678');
    expect(res.body.user.username).toBe('juan');
    expect(res.body.user).not.toHaveProperty('contraseña');
  });

  it('permite vaciar el telefono', async () => {
    const user = await User.findById('mock-id-profile');
    user.telefono = '612345678';

    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ telefono: '   ' });

    expect(res.status).toBe(200);
    expect(res.body.user.telefono).toBeUndefined();
  });

  it('responde 400 cuando el telefono no es valido', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ telefono: 'abc' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('telefono');
  });

  it('responde 400 cuando el telefono no es una cadena', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ telefono: 612345678 });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('telefono');
  });

  it('responde 400 cuando no se envia ningun campo', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('No hay campos');
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('responde 400 cuando el username no cumple el formato', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ username: 'nombre con espacios' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('nombre de usuario');
  });

  it('responde 409 cuando el username ya pertenece a otro usuario', async () => {
    await User.create({
      _id: 'mock-id-other',
      username: 'ocupado',
      correo: 'otro@example.com',
      contraseña: 'hash-guardado',
    });

    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ username: 'ocupado' });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('ya esta en uso');
  });

  it('responde 401 cuando no envia token de sesion', async () => {
    const res = await request(app).patch('/api/auth/me').send({ username: 'juan_nuevo' });

    expect(res.status).toBe(401);
    expect(res.body.error).toContain('falta el token de sesion');
  });

  it('responde 404 cuando el usuario del token ya no existe', async () => {
    User.__clearDb();

    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ username: 'juan_nuevo' });

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('no encontrado');
  });
});

describe('PATCH /api/auth/me - coche', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    User.__clearDb();
    await User.create({
      _id: 'mock-id-profile',
      username: 'juan',
      correo: 'juan@example.com',
      contraseña: 'hash-guardado',
    });
  });

  it('guarda coche europeo con imagen de la API', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        cocheMarca: 'BMW',
        cocheModelo: 'Serie 3',
        cocheAnio: 2020,
        cocheVin: 'WBA3A9C50DF123456',
        cocheImagen: 'https://api.auto.dev/example/foto.jpg',
        cocheOrigen: 'europea',
      });

    expect(res.status).toBe(200);
    expect(res.body.user.cocheMarca).toBe('BMW');
    expect(res.body.user.cocheModelo).toBe('Serie 3');
    expect(res.body.user.cocheAnio).toBe(2020);
    expect(res.body.user.cocheVin).toBe('WBA3A9C50DF123456');
    expect(res.body.user.cocheImagen).toBe('https://api.auto.dev/example/foto.jpg');
    expect(res.body.user.cocheOrigen).toBe('europea');
  });

  it('guarda coche americano sin imagen', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({
        cocheMarca: 'Ford',
        cocheModelo: 'Mustang',
        cocheAnio: 2018,
        cocheVin: '1FA6P8TH0E5123456',
        cocheOrigen: 'americana',
      });

    expect(res.status).toBe(200);
    expect(res.body.user.cocheMarca).toBe('Ford');
    expect(res.body.user.cocheModelo).toBe('Mustang');
    expect(res.body.user.cocheAnio).toBe(2018);
    expect(res.body.user.cocheVin).toBe('1FA6P8TH0E5123456');
    expect(res.body.user.cocheImagen).toBeUndefined();
    expect(res.body.user.cocheOrigen).toBe('americana');
  });

  it('responde 400 cuando el origen no es valido', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ cocheOrigen: 'asiatica' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('origen');
  });

  it('responde 400 cuando el numero de bastidor no tiene 17 caracteres', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ cocheVin: 'corto' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('bastidor');
  });

  it('responde 400 cuando el año no es numero', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${tokenValido}`)
      .send({ cocheVin: '1FA6P8TH0E5123456', cocheAnio: 'no-es-numero' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('año');
  });
});
