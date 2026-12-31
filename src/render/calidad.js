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
  auto: {
    id: 'auto',
    nombre: 'AUTO',
    nota: 'Ajuste automático: parte de calidad media y reduce resolución, SMAA o bloom si los fps caen por debajo de 55.',
    texturas: '1k',
    pixelRatio: 1,
    sombra: 2048,
    smaa: true,
    bloom: true,
    vegetacionCompleta: true,
    anisotropia: 8,
    adaptativo: true,
  },
};

// --- Calidad adaptativa (preset AUTO) --------------------------------------
// Escalones de rendimiento: primero baja la resolución interna, después quita
// SMAA y por último bloom. Se sube solo tras varios segundos por encima de 58
// fps para evitar oscilar entre escalones.
export const ADAPTATIVO = {
  fpsBajar: 55,
  fpsSubir: 58,
  ventanaBajar: 2,
  ventanaSubir: 6,
};

export const ESCALONES_ADAPTATIVOS = [
  { etiqueta: 'Media nativa · SMAA + bloom', pixelRatio: 1, smaa: true, bloom: true },
  { etiqueta: 'Resolución 0,85x · SMAA + bloom', pixelRatio: 0.85, smaa: true, bloom: true },
  { etiqueta: 'Resolución 0,70x · sin SMAA ni bloom', pixelRatio: 0.7, smaa: false, bloom: false },
];

export function escalonAdaptativo(nivel = 0) {
  const n = Math.max(
    0,
    Math.min(ESCALONES_ADAPTATIVOS.length - 1, Math.floor(Number(nivel) || 0))
  );
  return { ...ESCALONES_ADAPTATIVOS[n], nivel: n };
}

// Control puro con histéresis. `estado` = { nivel, bajo, alto } (segundos
// acumulados por debajo de 55 fps y por encima de 58 fps). Devuelve el estado
// nuevo, el cambio de escalón (+1 baja calidad, -1 la sube) y el escalón.
export function pasoControlAdaptativo(estado = {}, fps, dt) {
  let nivel = Math.max(
    0,
    Math.min(ESCALONES_ADAPTATIVOS.length - 1, Math.floor(Number(estado?.nivel) || 0))
  );
  let bajo = Math.max(0, Number(estado?.bajo) || 0);
  let alto = Math.max(0, Number(estado?.alto) || 0);
  const paso = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const f = Number(fps) || 0;
  if (f > 0 && f < ADAPTATIVO.fpsBajar) {
    bajo += paso;
    alto = 0;
  } else if (f > ADAPTATIVO.fpsSubir) {
    alto += paso;
    bajo = Math.max(0, bajo - paso * 0.5);
  } else {
    bajo = Math.max(0, bajo - paso * 0.5);
    alto = Math.max(0, alto - paso * 0.5);
  }
  let cambio = 0;
  if (bajo >= ADAPTATIVO.ventanaBajar && nivel < ESCALONES_ADAPTATIVOS.length - 1) {
    nivel += 1;
    cambio = 1;
    bajo = 0;
    alto = 0;
  } else if (alto >= ADAPTATIVO.ventanaSubir && nivel > 0) {
    nivel -= 1;
    cambio = -1;
    bajo = 0;
    alto = 0;
  }
  return { nivel, bajo, alto, cambio, escalon: escalonAdaptativo(nivel) };
}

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
