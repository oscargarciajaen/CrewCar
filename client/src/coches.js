const NHTSA_VPIC_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles';

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function isLikelyAmericanVin(vin) {
  const firstChar = vin.charAt(0);
  return ['1', '2', '3', '4', '5'].includes(firstChar);
}

export async function apiDecodeVin(vin, { token, fetchImpl = fetch } = {}) {
  if (isLikelyAmericanVin(vin)) {
    const usResult = await apiDecodeVinAmericana(vin, fetchImpl);
    if (usResult.ok && usResult.data) {
      const extra = extraerDatosAmericana(usResult.data);
      if (extra.marca || extra.modelo || extra.anio) {
        return { ok: true, status: usResult.status, data: { ...extra, origen: 'americana' } };
      }
    }
    const euResult = await apiDecodeVinEuropea(vin, { token, fetchImpl });
    if (euResult.ok && euResult.data) {
      return { ok: true, status: euResult.status, data: { ...euResult.data, origen: 'europea' } };
    }
    return { ok: false, status: usResult.status, data: { error: 'No se pudo decodificar el VIN', origen: 'desconocido' } };
  } else {
    const euResult = await apiDecodeVinEuropea(vin, { token, fetchImpl });
    if (euResult.ok && euResult.data) {
      return { ok: true, status: euResult.status, data: { ...euResult.data, origen: 'europea' } };
    }
    const usResult = await apiDecodeVinAmericana(vin, fetchImpl);
    if (usResult.ok && usResult.data) {
      const extra = extraerDatosAmericana(usResult.data);
      if (extra.marca || extra.modelo || extra.anio) {
        return { ok: true, status: usResult.status, data: { ...extra, origen: 'americana' } };
      }
    }
    return { ok: false, status: euResult.status, data: { error: 'No se pudo decodificar el VIN', origen: 'desconocido' } };
  }
}

export async function apiDecodeVinAmericana(vin, fetchImpl = fetch) {
  const url = `${NHTSA_VPIC_BASE}/DecodeVin/${encodeURIComponent(vin)}?format=json`;
  const response = await fetchImpl(url);
  const data = await readJson(response);
  return { ok: response.ok, status: response.status, data };
}

export async function apiDecodeVinEuropea(vin, { token, fetchImpl = fetch } = {}) {
  const url = `/api/auth/vin/eu/${encodeURIComponent(vin)}`;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetchImpl(url, { headers });
  const data = await readJson(response);
  if (response.ok && data && data.marca && data.modelo) {
    return { ok: true, status: response.status, data };
  }
  return { ok: response.ok, status: response.status, data };
}

export function extraerDatosAmericana(data) {
  const resultados = Array.isArray(data.Results) ? data.Results : [];
  const obtener = (campo) => {
    const entrada = resultados.find((item) => item.Variable === campo);
    return entrada ? (entrada.Value || '').trim() : '';
  };

  return {
    marca: obtener('Make') || '',
    modelo: obtener('Model') || '',
    anio: obtener('Model Year') || '',
  };
}
