// Reglas de misión: alcanzar (con checkpoints), eliminar, sobrevivir y puntos.
// Lógica pura: sin three, sin DOM, sin red (regla 2 del proyecto).
import { alturaJugador } from './movimiento.js';

const CENTRO_ALTURA = 0.9;

function dentro(estado, caja) {
  const cx = estado.x;
  const cy = estado.y + Math.min(CENTRO_ALTURA, alturaJugador(estado) * 0.5);
  const cz = estado.z;
  return (
    cx >= caja.min[0] && cx <= caja.max[0] &&
    cy >= caja.min[1] && cy <= caja.max[1] &&
    cz >= caja.min[2] && cz <= caja.max[2]
  );
}

export function crearMision({
  zona = null,
  checkpoints = [],
  aparicion,
  respawnY = -12,
  tipo = 'alcanzar',
  duracion = 0,
  limite = 0,
  puntosRivalInicial = 0,
}) {
  return {
    zona,
    checkpoints,
    respawnY,
    tipo,
    duracion,
    limite,
    completa: false,
    ganada: false,
    tiempo: 0,
    caidas: 0,
    derribos: 0,
    bajas: 0,
    puntosJugador: 0,
    puntosRival: puntosRivalInicial,
    checkpoint: { x: aparicion.x, y: aparicion.y, z: aparicion.z },
  };
}

// La regla central: cada baja suma un punto. Devuelve true si el marcador ya
// decidió la partida (el paso de misión lo confirma en el siguiente tick).
export function anotarPunto(mision, bando) {
  if (mision.tipo !== 'puntos' || mision.completa) return false;
  if (bando === 'jugador') mision.puntosJugador = Math.min(mision.limite, mision.puntosJugador + 1);
  else mision.puntosRival = Math.min(mision.limite, mision.puntosRival + 1);
  return mision.puntosJugador >= mision.limite || mision.puntosRival >= mision.limite;
}

// Devuelve 'respawn' | 'completa' | 'derrota' | null.
// Muta el estado del jugador y la misión.
export function pasoMision(estado, mision, dt, contexto = null) {
  mision.tiempo += dt;
  if (mision.completa) return null;

  if (estado.y < mision.respawnY) {
    estado.x = mision.checkpoint.x;
    estado.y = mision.checkpoint.y;
    estado.z = mision.checkpoint.z;
    estado.vx = 0;
    estado.vy = 0;
    estado.vz = 0;
    estado.deslizando = false;
    estado.enSuelo = true;
    mision.caidas += 1;
    // En una partida por puntos, caerse también le da un punto al rival.
    if (mision.tipo === 'puntos') {
      mision.puntosRival += 1;
      if (mision.puntosRival >= mision.limite) {
        mision.completa = true;
        mision.ganada = false;
        return 'derrota';
      }
    }
    return 'respawn';
  }

  if (mision.tipo === 'alcanzar') {
    for (const cp of mision.checkpoints) {
      if (estado.enSuelo && dentro(estado, cp)) {
        mision.checkpoint = {
          x: (cp.min[0] + cp.max[0]) / 2,
          y: cp.min[1] + 0.02,
          z: (cp.min[2] + cp.max[2]) / 2,
        };
      }
    }
    if (mision.zona && dentro(estado, mision.zona)) {
      mision.completa = true;
      mision.ganada = true;
      return 'completa';
    }
    return null;
  }

  if (mision.tipo === 'eliminar') {
    if (contexto && contexto.bots.length > 0 && contexto.bots.every((b) => !b.vivo)) {
      mision.completa = true;
      mision.ganada = true;
      return 'completa';
    }
    return null;
  }

  if (mision.tipo === 'sobrevivir') {
    if (mision.tiempo >= mision.duracion) {
      mision.completa = true;
      mision.ganada = true;
      return 'completa';
    }
    return null;
  }

  if (mision.tipo === 'puntos') {
    if (mision.puntosJugador >= mision.limite) {
      mision.completa = true;
      mision.ganada = true;
      return 'completa';
    }
    if (mision.puntosRival >= mision.limite) {
      mision.completa = true;
      mision.ganada = false;
      return 'derrota';
    }
    return null;
  }

  return null;
}
