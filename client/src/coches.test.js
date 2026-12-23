import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  apiDecodeVin,
  apiDecodeVinAmericana,
  apiDecodeVinEuropea,
  extraerDatosAmericana,
} from './coches.js';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('apiDecodeVinAmericana (NHTSA vPIC)', () => {
  it('llama a NHTSA vPIC con el VIN y devuelve los datos', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        Results: [
          { Variable: 'Make', Value: 'Ford' },
          { Variable: 'Model', Value: 'Mustang' },
          { Variable: 'Model Year', Value: '2018' },
        ],
      }),
    }));

    const result = await apiDecodeVinAmericana('1FA6P8TH0E5123456', fetchImpl);

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/1FA6P8TH0E5123456?format=json'
    );
    expect(result.ok).toBe(true);
    expect(result.status).toBe(200);
    expect(result.data.Results[0].Value).toBe('Ford');
  });

  it('propaga el error cuando la respuesta no es ok', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 404,
      json: async () => ({ Message: 'VIN no encontrado' }),
    }));

    const result = await apiDecodeVinAmericana('INVALID', fetchImpl);

    expect(result.ok).toBe(false);
    expect(result.status).toBe(404);
    expect(result.data.Message).toBe('VIN no encontrado');
  });
});

describe('apiDecodeVinEuropea (backend proxy)', () => {
  it('llama al endpoint /api/auth/vin/eu/:vin con token y normaliza la respuesta', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ marca: 'BMW', modelo: 'Serie 3', anio: '2020', imagen: 'https://api.auto.dev/foto.jpg' }),
    }));

    const result = await apiDecodeVinEuropea('WBA3A9C50DF123456', { token: 'test-token-123', fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/vin/eu/WBA3A9C50DF123456', {
      headers: { Authorization: 'Bearer test-token-123' }
    });
    expect(result.ok).toBe(true);
    expect(result.data.marca).toBe('BMW');
  });

  it('responde error si el backend devuelve 404', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 404,
      json: async () => ({ error: 'No se pudo decodificar el VIN' }),
    }));

    const result = await apiDecodeVinEuropea('WBA3A9C50DF123456', { token: 'test-token', fetchImpl });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(404);
    expect(result.data.error).toContain('decodificar');
  });

  it('llama sin token si no se proporciona', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ marca: 'BMW', modelo: 'Serie 3', anio: '2020' }),
    }));

    await apiDecodeVinEuropea('WBA3A9C50DF123456', { fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/vin/eu/WBA3A9C50DF123456', { headers: {} });
  });
});

describe('extraerDatosAmericana', () => {
  it('extrae marca, modelo y anio de los resultados de NHTSA', () => {
    const datos = {
      Results: [
        { Variable: 'Make', Value: 'Ford' },
        { Variable: 'Model', Value: 'Mustang' },
        { Variable: 'Model Year', Value: '2018' },
      ],
    };

    expect(extraerDatosAmericana(datos)).toEqual({
      marca: 'Ford',
      modelo: 'Mustang',
      anio: '2018',
    });
  });

  it('devuelve cadenas vacias si no hay resultados', () => {
    expect(extraerDatosAmericana({})).toEqual({ marca: '', modelo: '', anio: '' });
    expect(extraerDatosAmericana({ Results: [] })).toEqual({ marca: '', modelo: '', anio: '' });
  });
});

describe('apiDecodeVin (unificado auto-detect)', () => {
  it('detecta VIN americano (empieza por 1) y usa API US', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        Results: [
          { Variable: 'Make', Value: 'Ford' },
          { Variable: 'Model', Value: 'Mustang' },
          { Variable: 'Model Year', Value: '2018' },
        ],
      }),
    }));

    const result = await apiDecodeVin('1FA6P8TH0E5123456', { fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/1FA6P8TH0E5123456?format=json'
    );
    expect(result.ok).toBe(true);
    expect(result.data.marca).toBe('Ford');
    expect(result.data.origen).toBe('americana');
  });

  it('detecta VIN europeo (empieza por W) y usa API EU', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ marca: 'BMW', modelo: 'Serie 3', anio: '2020' }),
    }));

    const result = await apiDecodeVin('WBA3A9C50DF123456', { token: 'test-token', fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/vin/eu/WBA3A9C50DF123456', {
      headers: { Authorization: 'Bearer test-token' }
    });
    expect(result.ok).toBe(true);
    expect(result.data.marca).toBe('BMW');
    expect(result.data.origen).toBe('europea');
  });

  it('fallback a API EU si US falla para VIN americano', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ marca: 'BMW', modelo: 'Serie 3', anio: '2020' }),
      });

    const result = await apiDecodeVin('1FA6P8TH0E5123456', { token: 'test-token', fetchImpl });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(result.ok).toBe(true);
    expect(result.data.marca).toBe('BMW');
    expect(result.data.origen).toBe('europea');
  });
});
