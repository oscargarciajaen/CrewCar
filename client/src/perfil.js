import { REGEX_PHONE, validatePassword, validateUsername } from './validation.js';

export const MAX_IMAGE_SIDE = 512;
export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024;
export const TARGET_IMAGE_BYTES = 70 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i;

export function getStoredToken(storage = globalThis.localStorage) {
  return storage?.getItem('crewcar_token') || null;
}

export function saveStoredToken(token, storage = globalThis.localStorage) {
  if (token) {
    storage?.setItem('crewcar_token', token);
  }
}

export function clearStoredSession(storage = globalThis.localStorage) {
  storage?.removeItem('crewcar_token');
  storage?.removeItem('crewcar_usuario');
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export async function apiGetMe(token, fetchImpl = fetch) {
  const response = await fetchImpl('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export async function apiUpdateProfile(token, payload, fetchImpl = fetch) {
  const response = await fetchImpl('/api/auth/me', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export async function apiChangePassword(token, { currentPassword, newPassword }, fetchImpl = fetch) {
  const response = await fetchImpl('/api/auth/password', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      contraseñaActual: currentPassword,
      contraseñaNueva: newPassword,
    }),
  });
  return { ok: response.ok, status: response.status, data: await readJson(response) };
}

export function validateProfileForm({ username, telefono }) {
  const errors = {};
  const usernameError = validateUsername(username);
  if (usernameError) {
    errors.username = usernameError;
  }

  const telefonoNormalizado = String(telefono ?? '').trim();
  if (telefonoNormalizado !== '' && !REGEX_PHONE.test(telefonoNormalizado)) {
    errors.telefono = 'Ingresa un número de teléfono válido.';
  }

  return errors;
}

export function getProfilePayload({ username, telefono, imagen }) {
  const payload = {
    username: String(username ?? '').trim(),
    telefono: String(telefono ?? '').trim(),
  };

  if (imagen !== undefined && imagen !== null) {
    payload.imagen = imagen;
  }

  return payload;
}

export function getCochePayload({
  cocheMarca,
  cocheModelo,
  cocheAnio,
  cocheVin,
  cocheImagen,
  cocheOrigen,
}) {
  const payload = {};
  if (cocheMarca !== undefined) payload.cocheMarca = cocheMarca;
  if (cocheModelo !== undefined) payload.cocheModelo = cocheModelo;
  if (cocheAnio !== undefined) payload.cocheAnio = cocheAnio;
  if (cocheVin !== undefined) payload.cocheVin = cocheVin;
  if (cocheImagen !== undefined) payload.cocheImagen = cocheImagen;
  if (cocheOrigen !== undefined) payload.cocheOrigen = cocheOrigen;
  return payload;
}

export function validatePasswordForm({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};

  if (!currentPassword || currentPassword.trim() === '') {
    errors.currentPassword = 'La contraseña actual es obligatoria.';
  }

  const newPasswordError = validatePassword(newPassword);
  if (newPasswordError) {
    errors.newPassword = newPasswordError;
  }

  if (!confirmPassword || confirmPassword.trim() === '') {
    errors.confirmPassword = 'Repite la nueva contraseña.';
  } else if (confirmPassword !== newPassword) {
    errors.confirmPassword = 'Las contraseñas deben coincidir.';
  }

  return errors;
}

export function isSafeImageDataUrl(value) {
  return typeof value === 'string' && SAFE_IMAGE_DATA_URL.test(value);
}

export function isValidImageUrl(value) {
  if (typeof value !== 'string') return false;
  if (SAFE_IMAGE_DATA_URL.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateImageFile(file) {
  if (!file) {
    return 'Selecciona una imagen.';
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'El archivo debe ser una imagen JPG, PNG, WEBP o GIF.';
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return 'La imagen no puede superar 5 MB.';
  }
  return null;
}

export function fitDimensions(width, height, maxSide = MAX_IMAGE_SIDE) {
  if (!width || !height || width <= 0 || height <= 0) {
    return { width: maxSide, height: maxSide };
  }
  const ratio = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export function dataUrlBytes(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] || '';
  return Math.ceil((base64.length * 3) / 4);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
    image.src = src;
  });
}

export async function compressImageFile(
  file,
  { maxSide = MAX_IMAGE_SIDE, maxBytes = TARGET_IMAGE_BYTES } = {}
) {
  const fileError = validateImageFile(file);
  if (fileError) {
    throw new Error(fileError);
  }

  const originalDataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(originalDataUrl);
  let side = maxSide;
  let quality = 0.8;
  let result = '';

  for (let attempt = 0; attempt < 7; attempt += 1) {
    const dimensions = fitDimensions(
      image.naturalWidth || image.width,
      image.naturalHeight || image.height,
      side
    );
    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo procesar la imagen.');
    }

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL('image/jpeg', quality);

    if (dataUrlBytes(result) <= maxBytes) {
      break;
    }

    if (quality > 0.5) {
      quality -= 0.15;
    } else {
      side = Math.max(128, Math.round(side * 0.75));
    }
  }

  if (dataUrlBytes(result) > maxBytes) {
    throw new Error('La imagen sigue siendo demasiado grande.');
  }

  return result;
}
