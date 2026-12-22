// Presets de calidad gráfica de IRON VEIL. Se usan desde el menú, el renderer,
// la cadena de posprocesado, las sombras y la carga de texturas 1K/2K.
// "media" es el preset por defecto: 1K y 60 fps a 1080p en equipos modestos.

export const CLAVE_CALIDAD = 'vatio:graficos:v1';

export const CALIDADES = {
  baja: {
    id: 'baja',
    nombre: 'BAJA',
    nota: 'Texturas 1K · sombras 1024 · sin bloom · 0,75x resolución',
    texturas: '1k',
    pixelRatio: 0.75,
    sombra: 1024,
    smaa: false,
    bloom: false,
    vegetacionCompleta: false,
    anisotropia: 4,
  },
  media: {
    id: 'media',
    nombre: 'MEDIA',
    nota: 'Texturas 1K · sombras 2048 · SMAA + bloom · 1080p nativo',
    texturas: '1k',
    pixelRatio: 1,
    sombra: 2048,
    smaa: true,
    bloom: true,
    vegetacionCompleta: true,
    anisotropia: 8,
  },
  alta: {
    id: 'alta',
    nombre: 'ALTA',
    nota: 'Texturas 2K · sombras 2048 · SMAA + bloom · hasta 1,5x DPR',
    texturas: '2k',
    pixelRatio: 1.5,
    sombra: 2048,
    smaa: true,
    bloom: true,
    vegetacionCompleta: true,
    anisotropia: 16,
  },
};

export function normalizarCalidad(valor) {
  const id = String(valor ?? '').trim().toLowerCase();
  return CALIDADES[id] ? id : 'media';
}

export function presetCalidad(valor) {
  return CALIDADES[normalizarCalidad(valor)];
}

function almacenPorDefecto() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function leerCalidad({ almacen = almacenPorDefecto() } = {}) {
  try {
    return normalizarCalidad(almacen?.getItem(CLAVE_CALIDAD));
  } catch {
    return 'media';
  }
}

export function guardarCalidad(valor, { almacen = almacenPorDefecto() } = {}) {
  const id = normalizarCalidad(valor);
  try {
    almacen?.setItem(CLAVE_CALIDAD, id);
  } catch {
    // localStorage puede estar bloqueado; el preset sigue activo en memoria.
  }
  return id;
}

export function pixelRatioDeCalidad(preset, devicePixelRatio = 1) {
  return Math.max(0.5, Math.min(devicePixelRatio || 1, preset.pixelRatio));
}
