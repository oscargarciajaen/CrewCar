import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('mongoose', () => {
  const connection = {
    readyState: 1,
    db: {
      command: vi.fn(),
    },
  };
  return {
    default: { connection, Schema: class {}, model: vi.fn(), connect: vi.fn() },
    connection,
    Schema: class {},
    model: vi.fn(),
    connect: vi.fn(),
  };
});

import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';

beforeEach(() => {
  mongoose.connection.readyState = 1;
  mongoose.connection.db.command.mockReset();
  mongoose.connection.db.command.mockResolvedValue({ ok: 1 });
});

describe('GET /api/health', () => {
  it('responde 200 con { status: "ok", db: "up" } cuando MongoDB responde al ping', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('responde 503 con { status: "error", db: "down" } cuando el ping falla', async () => {
    mongoose.connection.db.command.mockRejectedValue(new Error('no connection'));
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', db: 'down' });
  });

  it('responde 503 con { status: "error", db: "down" } cuando la conexion no esta lista', async () => {
    mongoose.connection.readyState = 0;
    mongoose.connection.db.command.mockResolvedValue({ ok: 1 });
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', db: 'down' });
  });
});
