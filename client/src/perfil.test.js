import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  apiChangePassword,
  apiGetMe,
  apiUpdateProfile,
  clearStoredSession,
  compressImageFile,
  dataUrlBytes,
  fitDimensions,
  getProfilePayload,
  getStoredToken,
  isSafeImageDataUrl,
  isValidImageUrl,
  saveStoredToken,
  validateImageFile,
  validatePasswordForm,
  validateProfileForm,
} from './perfil.js';

function createStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
    snapshot: () => ({ ...data }),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Sesión en localStorage', () => {
  it('lee y guarda solo el token', () => {
    const storage = createStorage();
    expect(getStoredToken(storage)).toBeNull();

    saveStoredToken('token-123', storage);

    expect(getStoredToken(storage)).toBe('token-123');
    expect(storage.snapshot()).toEqual({ crewcar_token: 'token-123' });
  });

  it('limpia el token y cualquier usuario legado', () => {
    const storage = createStorage({
      crewcar_token: 'token-123',
      crewcar_usuario: '{"username":"juan"}',
    });

    clearStoredSession(storage);

    expect(storage.snapshot()).toEqual({});
  });
});

describe('Llamadas a la API de perfil', () => {
  it('GET /api/auth/me envia el token y devuelve el usuario', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ user: { username: 'juan' } }),
    }));

    const result = await apiGetMe('token-123', fetchImpl);

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/me', {
      headers: { Authorization: 'Bearer token-123' },
    });
    expect(result).toEqual({ ok: true, status: 200, data: { user: { username: 'juan' } } });
  });

  it('PATCH /api/auth/me envia solo los datos del perfil', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ user: { username: 'juan_nuevo' }, token: 'nuevo-token' }),
    }));

    await apiUpdateProfile('token-123', { username: 'juan_nuevo', telefono: '612345678' }, fetchImpl);

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/me', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-123',
      },
      body: JSON.stringify({ username: 'juan_nuevo', telefono: '612345678' }),
    });
  });

  it('PATCH /api/auth/password envia los nombres que espera el servidor', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: 'La contraseña actual no es correcta' }),
    }));

    const result = await apiChangePassword(
      'token-123',
      { currentPassword: 'Actual2026!', newPassword: 'Nueva2026#' },
      fetchImpl
    );

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/password', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-123',
      },
      body: JSON.stringify({
        contraseñaActual: 'Actual2026!',
        contraseñaNueva: 'Nueva2026#',
      }),
    });
    expect(result.status).toBe(401);
    expect(result.data.error).toContain('actual');
  });

  it('devuelve un objeto vacio si la respuesta no es JSON', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json');
      },
    }));

    const result = await apiGetMe('token-123', fetchImpl);

    expect(result).toEqual({ ok: false, status: 500, data: {} });
  });
});

describe('Validación del formulario de perfil', () => {
  it('acepta username válido y teléfono opcional vacío', () => {
    expect(validateProfileForm({ username: 'juan_123', telefono: '' })).toEqual({});
    expect(validateProfileForm({ username: 'juan_123', telefono: '  ' })).toEqual({});
  });

  it('acepta username válido y teléfono válido', () => {
    expect(validateProfileForm({ username: 'juan.123', telefono: '+34 612-345-678' })).toEqual({});
  });

  it('rechaza username inválido y teléfono inválido', () => {
    const errors = validateProfileForm({ username: 'nombre con espacios', telefono: 'abc' });
    expect(errors.username).toContain('Máximo 20 caracteres');
    expect(errors.telefono).toBe('Ingresa un número de teléfono válido.');
  });
});

describe('Construcción del payload de perfil', () => {
  it('recorta username y teléfono y omite la imagen si no cambia', () => {
    const payload = getProfilePayload({
      username: '  juan  ',
      telefono: ' 612345678 ',
      imagen: undefined,
    });

    expect(payload).toEqual({ username: 'juan', telefono: '612345678' });
    expect(payload).not.toHaveProperty('imagen');
  });

  it('incluye la imagen cuando se envia una nueva', () => {
    const imagen = 'data:image/jpeg;base64,/9j/4AAQ';
    const payload = getProfilePayload({ username: 'juan', telefono: '', imagen });
    expect(payload.imagen).toBe(imagen);
  });
});

describe('Validación del cambio de contraseña', () => {
  it('acepta contraseña actual y nueva válida con confirmación', () => {
    expect(
      validatePasswordForm({
        currentPassword: 'Actual2026!',
        newPassword: 'Nueva2026#',
        confirmPassword: 'Nueva2026#',
      })
    ).toEqual({});
  });

  it('muestra errores si falta la actual, la nueva es débil o no coincide', () => {
    const errors = validatePasswordForm({
      currentPassword: '',
      newPassword: 'corta',
      confirmPassword: 'otra',
    });

    expect(errors.currentPassword).toBe('La contraseña actual es obligatoria.');
    expect(errors.newPassword).toContain('Mínimo 8 caracteres');
    expect(errors.confirmPassword).toBe('Las contraseñas deben coincidir.');
  });
});

describe('Imagen de perfil', () => {
  it('acepta solo data URLs de imagen raster seguras', () => {
    expect(isSafeImageDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageDataUrl('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isSafeImageDataUrl('data:image/webp;base64,UklGRg==')).toBe(true);
    expect(isSafeImageDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageDataUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageDataUrl('https://example.com/foto.png')).toBe(false);
    expect(isSafeImageDataUrl('')).toBe(false);
  });

  it('isValidImageUrl acepta data URLs y cualquier HTTPS', () => {
    expect(isValidImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isValidImageUrl('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isValidImageUrl('https://api.auto.dev/photos/WBA3A9C50DF123456')).toBe(true);
    expect(isValidImageUrl('https://cdn.example.com/foto.jpeg')).toBe(true);
    expect(isValidImageUrl('https://cdn.example.com/foto.webp')).toBe(true);
    expect(isValidImageUrl('https://cdn.example.com/foto.gif')).toBe(true);
    expect(isValidImageUrl('https://cdn.example.com/foto.pdf')).toBe(true);
    expect(isValidImageUrl('http://inseguro.com/foto.png')).toBe(false);
    expect(isValidImageUrl('javascript:alert(1)')).toBe(false);
    expect(isValidImageUrl('')).toBe(false);
    expect(isValidImageUrl(null)).toBe(false);
  });

  it('valida tipo y tamaño del archivo', () => {
    expect(validateImageFile(null)).toBe('Selecciona una imagen.');
    expect(validateImageFile({ type: 'application/pdf', size: 100 })).toContain('JPG');
    expect(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 })).toContain('5 MB');
    expect(validateImageFile({ type: 'image/png', size: 1024 })).toBeNull();
  });

  it('calcula dimensiones manteniendo proporción y sin ampliar', () => {
    expect(fitDimensions(1000, 500, 512)).toEqual({ width: 512, height: 256 });
    expect(fitDimensions(500, 1000, 512)).toEqual({ width: 256, height: 512 });
    expect(fitDimensions(300, 200, 512)).toEqual({ width: 300, height: 200 });
    expect(fitDimensions(0, 0, 512)).toEqual({ width: 512, height: 512 });
  });

  it('calcula los bytes aproximados de una data URL', () => {
    expect(dataUrlBytes('data:image/jpeg;base64,AAAA')).toBe(3);
  });

  it('rechaza archivos no válidos antes de procesarlos', async () => {
    await expect(
      compressImageFile({ type: 'application/pdf', size: 1000 })
    ).rejects.toThrow('JPG');
  });

  it('redimensiona y comprime la imagen a JPEG', async () => {
    const originalFile = new File(['contenido'], 'foto.png', { type: 'image/png' });
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({
        fillStyle: '',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      })),
      toDataURL: vi.fn(() => 'data:image/jpeg;base64,AAAA'),
    };

    vi.stubGlobal(
      'FileReader',
      class {
        readAsDataURL() {
          this.result = 'data:image/png;base64,ORIGINAL';
          this.onload();
        }
      }
    );
    vi.stubGlobal(
      'Image',
      class {
        constructor() {
          this.naturalWidth = 1000;
          this.naturalHeight = 500;
        }

        set src(value) {
          this._src = value;
          this.onload();
        }
      }
    );
    vi.spyOn(document, 'createElement').mockReturnValue(canvas);

    const result = await compressImageFile(originalFile);

    expect(result).toBe('data:image/jpeg;base64,AAAA');
    expect(canvas.width).toBe(512);
    expect(canvas.height).toBe(256);
    expect(canvas.getContext).toHaveBeenCalledWith('2d');
  });
});
