import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Middleware central de errores', () => {
  it('una ruta que no existe devuelve 404 en JSON', async () => {
    const res = await request(app).get('/api/ruta-que-no-existe');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.body).toHaveProperty('error');
    expect(res.body.error).toBe('Route not found');
  });
});
