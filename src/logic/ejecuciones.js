// Ejecuciones cuerpo a cuerpo (estilo Titanfall): lógica pura y determinista.
// Permite rematar a un enemigo cercano si se le sorprende por la espalda o si
// está herido (en estado "sentenciado"). Sin Three, sin DOM y sin red.

export const EJECUCION = Object.freeze({
  alcance: 2.7,
  alcanceVertical: 1.7,
  duracion: 1.35,
  recarga: 2.2,
  umbralVida: 0.45,
  // dot(víctima→atacante, frente de la víctima) por debajo de esto = por detrás.
  cosEspalda: -0.15,
});

export function direccionDeYaw(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

export function esPorDetras(atacante, victima) {
  const dx = (atacante.x ?? 0) - (victima.x ?? 0);
  const dz = (atacante.z ?? 0) - (victima.z ?? 0);
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-4) return false;
  const frente = direccionDeYaw(victima.yaw ?? 0);
  return (dx / dist) * frente.x + (dz / dist) * frente.z <= EJECUCION.cosEspalda;
}

export function estaSentenciado(victima) {
  const vida = Number(victima?.vida);
  const vidaMax = Number(victima?.vidaMax) || 100;
  return Number.isFinite(vida) && vida > 0 && vida <= vidaMax * EJECUCION.umbralVida;
}

export function victimaEjecutable(atacante, victima, opciones = {}) {
  if (!atacante || !victima) return false;
  if (victima.id == null) return false;
  if (atacante.id != null && String(atacante.id) === String(victima.id)) return false;
  if (victima.vivo === false) return false;
  if ((Number(victima.proteccion) || 0) > 0) return false;
  if (victima.enEjecucion || victima.ejecutando) return false;
  const dx = (atacante.x ?? 0) - (victima.x ?? 0);
  const dz = (atacante.z ?? 0) - (victima.z ?? 0);
  const dy = (atacante.y ?? 0) - (victima.y ?? 0);
  const dist = Math.hypot(dx, dz);
  if (dist > (opciones.alcance ?? EJECUCION.alcance)) return false;
  if (Math.abs(dy) > EJECUCION.alcanceVertical) return false;
  return esPorDetras(atacante, victima) || estaSentenciado(victima);
}

export function elegirObjetivoEjecucion(atacante, candidatos = [], opciones = {}) {
  const excluir = new Set((opciones.excluir ?? []).map(String));
  let mejor = null;
  let mejorCoste = Infinity;
  for (const victima of candidatos) {
    if (!victima || victima.id == null || excluir.has(String(victima.id))) continue;
    if (!victimaEjecutable(atacante, victima, opciones)) continue;
    const dist = Math.hypot((atacante.x ?? 0) - (victima.x ?? 0), (atacante.z ?? 0) - (victima.z ?? 0));
    const coste = dist - (estaSentenciado(victima) ? 0.4 : 0);
    if (coste < mejorCoste) {
      mejorCoste = coste;
      mejor = victima;
    }
  }
  return mejor;
}

export const FASES_EJECUCION = Object.freeze([
  { t: 0, nombre: 'acercar' },
  { t: 0.26, nombre: 'agarrar' },
  { t: 0.56, nombre: 'golpear' },
  { t: 0.86, nombre: 'derribar' },
  { t: 1.14, nombre: 'recuperar' },
]);

export function faseEjecucion(tiempo, duracion = EJECUCION.duracion) {
  const normalizado = Math.max(0, Math.min(1, Number(tiempo) / (Number(duracion) || EJECUCION.duracion)));
  const t = normalizado * EJECUCION.duracion;
  let actual = FASES_EJECUCION[0];
  for (const fase of FASES_EJECUCION) if (t >= fase.t) actual = fase;
  return {
    nombre: actual.nombre,
    progreso: normalizado,
    impacto: t >= 0.56,
    terminada: normalizado >= 1,
  };
}
