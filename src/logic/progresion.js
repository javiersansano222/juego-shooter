// Progresión del operativo: XP, niveles, camuflajes desbloqueables y clases
// jugables. Lógica pura (sin DOM, sin three, sin red): se prueba con
// `npm run pruebas` y la usan igual campaña, multijugador y simulador.

export const NIVEL_MAX = 25;
export const CLASE_INICIAL = 'asalto';
export const CAMUFLAJE_INICIAL = 'chispa';

// --- Niveles y XP ---------------------------------------------------------

// XP que hay que reunir para pasar del nivel `nivel` al siguiente.
export function xpParaSiguienteNivel(nivel) {
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  if (n >= NIVEL_MAX) return 0;
  return 100 + (n - 1) * 50;
}

// XP acumulada necesaria para alcanzar `nivel` (nivel 1 = 0 XP).
export function xpTotalParaNivel(nivel) {
  const objetivo = Math.max(1, Math.min(NIVEL_MAX, Math.floor(Number(nivel) || 1)));
  let total = 0;
  for (let n = 1; n < objetivo; n++) total += xpParaSiguienteNivel(n);
  return total;
}

export function calcularNivel(xp) {
  const total = Math.max(0, Math.floor(Number(xp) || 0));
  let restante = total;
  let nivel = 1;
  while (nivel < NIVEL_MAX) {
    const necesario = xpParaSiguienteNivel(nivel);
    if (restante < necesario) break;
    restante -= necesario;
    nivel += 1;
  }
  const inicio = xpTotalParaNivel(nivel);
  const maximo = nivel >= NIVEL_MAX;
  const necesario = maximo ? 0 : xpParaSiguienteNivel(nivel);
  const xpEnNivel = Math.max(0, total - inicio);
  return {
    nivel,
    xp: total,
    xpEnNivel,
    xpNecesario: necesario,
    xpNivelInicio: inicio,
    xpSiguienteNivel: maximo ? inicio : inicio + necesario,
    progreso: necesario <= 0 ? 1 : Math.max(0, Math.min(1, xpEnNivel / necesario)),
    maximo,
  };
}

// --- Camuflajes -----------------------------------------------------------

// El aspecto se pinta en el personaje (ropa + patrón) y en el arma/acentos.
// `patron` lo interpreta `src/render/personaje.js`.
export const CAMUFLAJES = [
  {
    id: 'chispa',
    nombre: 'Chispa',
    nivel: 1,
    descripcion: 'Cian de la Estación Relámpago con acentos ámbar.',
    patron: 'liso',
    color: 0x2ec4d6,
    acento: 0xffd166,
    secundario: 0x15516b,
  },
  {
    id: 'ceniza',
    nombre: 'Ceniza',
    nivel: 2,
    descripcion: 'Gris urbano de bajo perfil con pixelado digital.',
    patron: 'digital',
    color: 0x646c78,
    acento: 0xffb347,
    secundario: 0x2b3038,
  },
  {
    id: 'bosque',
    nombre: 'Bosque',
    nivel: 3,
    descripcion: 'Verde táctico de patrulla con manchas irregulares.',
    patron: 'camuflaje',
    color: 0x3f6b3a,
    acento: 0xb6ff6a,
    secundario: 0x1f3a22,
  },
  {
    id: 'desierto',
    nombre: 'Desierto',
    nivel: 4,
    descripcion: 'Ocre y arena para operar bajo el sol de la estación.',
    patron: 'camuflaje',
    color: 0xb08a52,
    acento: 0xffe08a,
    secundario: 0x6d5430,
  },
  {
    id: 'hielo',
    nombre: 'Hielo',
    nivel: 5,
    descripcion: 'Blanco glacial con placas digitales azuladas.',
    patron: 'digital',
    color: 0xcfe9f5,
    acento: 0x5cecff,
    secundario: 0x4f7d96,
  },
  {
    id: 'magma',
    nombre: 'Magma',
    nivel: 7,
    descripcion: 'Negro volcánico con rayas rojas incandescentes.',
    patron: 'rayas',
    color: 0x2a2328,
    acento: 0xff5a3c,
    secundario: 0xb3261e,
  },
  {
    id: 'neon',
    nombre: 'Neón',
    nivel: 9,
    descripcion: 'Morado eléctrico con celdas hexagonales rosas.',
    patron: 'hexagonal',
    color: 0x5b2a8f,
    acento: 0xff5fd2,
    secundario: 0x2a1147,
  },
  {
    id: 'sombra',
    nombre: 'Sombra',
    nivel: 12,
    descripcion: 'Negro mate de infiltración con luz cian.',
    patron: 'digital',
    color: 0x1b1e28,
    acento: 0x8ffcff,
    secundario: 0x0c0d12,
  },
  {
    id: 'oro',
    nombre: 'Oro',
    nivel: 15,
    descripcion: 'Aleación dorada para operativos veteranos.',
    patron: 'liso',
    color: 0xb8892f,
    acento: 0xfff2a8,
    secundario: 0x6f4d14,
  },
  {
    id: 'relampago',
    nombre: 'Relámpago',
    nivel: 20,
    descripcion: 'Blanco y cian con rayas amarillas de tormenta.',
    patron: 'rayas',
    color: 0xe8f6ff,
    acento: 0xffd166,
    secundario: 0x29e6ff,
  },
];

const CAMUFLAJE_POR_ID = new Map(CAMUFLAJES.map((c) => [c.id, c]));

export function esCamuflajeValido(id) {
  return CAMUFLAJE_POR_ID.has(String(id ?? ''));
}

export function obtenerCamuflaje(id) {
  return CAMUFLAJE_POR_ID.get(String(id ?? '')) ?? CAMUFLAJES[0];
}

// Para datos que vienen de red o de una selección ya validada: solo comprueba
// que el id exista, sin mirar el nivel del jugador.
export function normalizarCamuflajeLibre(id) {
  return esCamuflajeValido(id) ? String(id) : CAMUFLAJE_INICIAL;
}

export function camuflajeDesbloqueado(id, nivel) {
  const camo = CAMUFLAJE_POR_ID.get(String(id ?? ''));
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  return !!camo && camo.nivel <= n;
}

export function normalizarCamuflaje(id, nivel) {
  return camuflajeDesbloqueado(id, nivel) ? String(id) : CAMUFLAJE_INICIAL;
}

export function camuflajesDesbloqueados(nivel) {
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  return CAMUFLAJES.filter((c) => c.nivel <= n);
}

export function siguienteCamuflaje(nivel) {
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  return CAMUFLAJES.find((c) => c.nivel > n) ?? null;
}

export function nuevosDesbloqueos(nivelAntes, nivelDespues) {
  const a = Math.max(1, Math.floor(Number(nivelAntes) || 1));
  const b = Math.max(1, Math.floor(Number(nivelDespues) || 1));
  if (b <= a) return [];
  return CAMUFLAJES.filter((c) => c.nivel > a && c.nivel <= b);
}

// --- Clases jugables ------------------------------------------------------

// `blindaje` reduce el daño recibido (0.2 = 20% menos). `velocidad`, `cadencia`,
// `dano` y `dispersion` son multiplicadores sobre los valores base del fusil.
export const CLASES = [
  {
    id: 'asalto',
    nombre: 'Asalto',
    descripcion: 'Operativo equilibrado. Sin bonus ni penalizaciones.',
    vida: 100,
    velocidad: 1,
    cadencia: 1,
    dano: 1,
    dispersion: 1,
    blindaje: 0,
    resumen: '100 vida · 100% velocidad · daño y cadencia base',
  },
  {
    id: 'pesada',
    nombre: 'Pesada',
    descripcion: 'Armadura frontal y más aguante a cambio de movilidad.',
    vida: 140,
    velocidad: 0.9,
    cadencia: 0.88,
    dano: 1.05,
    dispersion: 1.15,
    blindaje: 0.2,
    resumen: '140 vida · 20% blindaje · −10% velocidad · −12% cadencia',
  },
  {
    id: 'explorador',
    nombre: 'Explorador',
    descripcion: 'Ligero y rápido, con ráfagas más precisas pero frágil.',
    vida: 85,
    velocidad: 1.12,
    cadencia: 1.1,
    dano: 0.92,
    dispersion: 0.8,
    blindaje: 0.04,
    resumen: '85 vida · +12% velocidad · +10% cadencia · +20% precisión',
  },
];

const CLASE_POR_ID = new Map(CLASES.map((c) => [c.id, c]));

function redondear(n, decimales = 2) {
  const f = 10 ** decimales;
  return Math.round(Number(n) * f + 1e-9) / f;
}

export function esClaseValida(id) {
  return CLASE_POR_ID.has(String(id ?? ''));
}

export function obtenerClase(id) {
  return CLASE_POR_ID.get(String(id ?? '')) ?? CLASES[0];
}

export function normalizarClase(id) {
  return esClaseValida(id) ? String(id) : CLASE_INICIAL;
}

export function vidaDeClase(claseId) {
  return obtenerClase(claseId).vida;
}

export function danoRecibidoClase(claseId, dano) {
  const clase = obtenerClase(claseId);
  return Math.max(0, Number(dano) || 0) * (1 - clase.blindaje);
}

// Devuelve una copia del arma base con los multiplicadores de la clase.
export function armaConClase(claseId, arma) {
  const clase = obtenerClase(claseId);
  return {
    ...arma,
    cadencia: redondear(arma.cadencia * clase.cadencia),
    dano: redondear(arma.dano * clase.dano),
    dispersion: redondear(arma.dispersion * clase.dispersion, 4),
  };
}

// --- Perfil ---------------------------------------------------------------

export function normalizarPerfil(datos = {}) {
  const xp = Math.max(0, Math.floor(Number(datos?.xp) || 0));
  const { nivel } = calcularNivel(xp);
  return {
    xp,
    clase: normalizarClase(datos?.clase),
    camuflaje: normalizarCamuflaje(datos?.camuflaje, nivel),
  };
}

// --- Recompensas ----------------------------------------------------------

export function xpDeMision(cfg = {}, mision = {}, opciones = {}) {
  const tipo = cfg?.tipo ?? mision?.tipo ?? 'alcanzar';
  let xp = 110;
  if (tipo === 'alcanzar') xp = 120;
  else if (tipo === 'eliminar') xp = 120;
  else if (tipo === 'sobrevivir') xp = 150;
  else if (tipo === 'puntos') xp = 120;
  const bajas = Math.max(0, Number(mision?.bajas) || 0);
  const puntos = tipo === 'puntos' ? Math.max(0, Number(mision?.puntosJugador) || 0) : 0;
  const derribos = Math.max(0, Number(mision?.derribos) || 0);
  xp += bajas * 12 + puntos * 6;
  xp -= Math.min(40, derribos * 4);
  if (opciones.esFinal) xp += 180;
  return Math.max(0, Math.round(xp));
}

export function xpDePartidaRed(resumen = {}, opciones = {}) {
  const puntos = Math.max(0, Number(resumen?.puntos) || 0);
  const muertes = Math.max(0, Number(resumen?.muertes) || 0);
  const gano = !!opciones.gano;
  return Math.max(10, Math.round(40 + puntos * 18 + (gano ? 80 : 15) - muertes * 2));
}
