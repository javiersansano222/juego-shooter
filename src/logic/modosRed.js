// Modos de partida multijugador y reglas de equipo. Lógica pura (sin three,
// sin DOM, sin red): la usan partidaRed, salaLocal, la UI y las pruebas.

export const MAX_JUGADORES_RED = 30;
export const LIMITE_RED = 10;
export const LIMITE_EQUIPOS_RED = 20;
export const EQUIPO_CIAN = 0;
export const EQUIPO_AMBAR = 1;

export const NOMBRES_EQUIPO = Object.freeze(['CIAN', 'ÁMBAR']);

export const MODOS_RED = Object.freeze({
  todos: Object.freeze({
    id: 'todos',
    nombre: 'TODOS CONTRA TODOS',
    corto: 'TODOS',
    limite: LIMITE_RED,
    descripcion: 'Cada operativo suma sus propias bajas. Primero a 10 puntos.',
  }),
  equipos: Object.freeze({
    id: 'equipos',
    nombre: 'DUELO POR EQUIPOS',
    corto: 'EQUIPOS',
    limite: LIMITE_EQUIPOS_RED,
    descripcion: 'Dos equipos alternos (Cian y Ámbar), sin fuego amigo. Primero a 20 bajas de equipo.',
  }),
});

export function normalizarModoRed(modo) {
  return String(modo ?? '').trim().toLowerCase() === 'equipos' ? 'equipos' : 'todos';
}

// Mapas multijugador disponibles. El anfitrión elige uno en el vestíbulo y se
// sincroniza con la sala y la partida. `distrito` es el Distrito 09 de siempre;
// `vecindario` es el barrio residencial con parque central.
export const MAPAS_RED = Object.freeze({
  distrito: Object.freeze({
    id: 'distrito',
    nombre: 'DISTRITO 09',
    corto: 'DISTRITO 09',
    descripcion: 'Ciudad neón de 280 × 280 m con azoteas, pasarelas y calles.',
  }),
  vecindario: Object.freeze({
    id: 'vecindario',
    nombre: 'VECINDARIO',
    corto: 'VECINDARIO',
    descripcion: 'Barrio residencial con parque, fuente, gazebo, juegos y calles arboladas.',
  }),
});

export function normalizarMapaRed(mapa) {
  return String(mapa ?? '').trim().toLowerCase() === 'vecindario' ? 'vecindario' : 'distrito';
}

export function nombreMapaRed(mapa) {
  return MAPAS_RED[normalizarMapaRed(mapa)].nombre;
}

export function limitesDeModo(modo) {
  const id = normalizarModoRed(modo);
  return { modo: id, limite: MODOS_RED[id].limite };
}

export function limiteDeModo(modo) {
  return MODOS_RED[normalizarModoRed(modo)].limite;
}

export function nombreEquipo(equipo) {
  if (equipo === EQUIPO_CIAN) return NOMBRES_EQUIPO[0];
  if (equipo === EQUIPO_AMBAR) return NOMBRES_EQUIPO[1];
  return '—';
}

// En equipos el índice de la lista ordenada alterna bando: 0, 2, 4… Cian;
// 1, 3, 5… Ámbar. En todos contra todos no hay equipo.
export function equipoDeIndice(indice, modo) {
  if (normalizarModoRed(modo) !== 'equipos') return null;
  const n = Math.max(0, Math.floor(Number(indice) || 0));
  return n % 2 === 0 ? EQUIPO_CIAN : EQUIPO_AMBAR;
}

// Las apariciones del anillo están intercaladas (par = Cian, impar = Ámbar),
// así que en equipos se avanza de dos en dos para conservar el bando y la
// misma mitad del mapa; en todos contra todos se avanza de una en una.
export function siguienteAparicion(aparicion, modo, total = MAX_JUGADORES_RED) {
  const n = Math.max(0, Math.floor(Number(total) || 0));
  if (n <= 0) return 0;
  const actual = Math.abs(Math.floor(Number(aparicion) || 0)) % n;
  const paso = normalizarModoRed(modo) === 'equipos' && n % 2 === 0 ? 2 : 1;
  return (actual + paso) % n;
}

// Puntuación de equipo a partir de la lista de jugadores (útil para rankings,
// tablas y resultados cuando solo se tiene un snapshot).
export function puntosDeEquipo(jugadores = [], modo = 'todos') {
  const puntos = [0, 0];
  if (normalizarModoRed(modo) !== 'equipos') return puntos;
  for (const j of jugadores) {
    if (!j || (j.equipo !== EQUIPO_CIAN && j.equipo !== EQUIPO_AMBAR)) continue;
    puntos[j.equipo] += Math.max(0, Math.floor(Number(j.puntos) || 0));
  }
  return puntos;
}
