// Partida multijugador: eliminación a N puntos, todos contra todos.
// Lógica pura (sin three, sin DOM, sin red) para que el anfitrión y las
// pruebas de node ejecuten exactamente las mismas reglas.
import { ARMAS, crearProyectil, avanzarProyectiles } from './proyectiles.js';
import { resolverArmaRed } from './arsenal.js';
import { APARICIONES_RED } from '../mundo/ciudad.js';
import {
  armaConClase,
  danoRecibidoClase,
  normalizarCamuflajeLibre,
  normalizarClase,
  vidaDeClase,
} from './progresion.js';

export const LIMITE_RED = 10;
export const VIDA_RED = 100;
export const REAPARICION_RED = 2.5;
export const PROTECCION_RED = 1.0;
export const ALCANCE_ORIGEN_RED = 3;

// Las apariciones viven en el mapa (mundo/ciudad.js): calles despejadas del
// Distrito 09, repartidas por los cuatro lados de la plaza central.
export { APARICIONES_RED };

function crearJugador(id, nombre, indice, opciones = {}) {
  const clase = normalizarClase(opciones?.clase);
  const vida = vidaDeClase(clase);
  return {
    id: String(id),
    nombre: String(nombre || 'UNIDAD').slice(0, 14),
    clase,
    camuflaje: normalizarCamuflajeLibre(opciones?.camuflaje),
    puntos: 0,
    muertes: 0,
    vivo: true,
    vida,
    vidaMax: vida,
    respawnEn: 0,
    disparoEn: -Infinity,
    ultimaPos: null,
    aparicion: Math.abs(indice) % APARICIONES_RED.length,
    proteccion: 0,
  };
}

export function crearPartidaRed({ limite = LIMITE_RED, jugadores = [], ahora = Date.now() } = {}) {
  const partida = {
    tipo: 'red',
    limite: Math.max(1, Math.floor(Number(limite) || LIMITE_RED)),
    estado: 'espera',
    tiempo: 0,
    inicio: null,
    ganador: null,
    jugadores: {},
    proyectiles: [],
    siguienteBala: 1,
    actualizado: ahora,
  };
  jugadores.forEach((j, i) => {
    if (!j || j.id == null) return;
    partida.jugadores[String(j.id)] = crearJugador(j.id, j.nombre, i, j);
  });
  return partida;
}

export function iniciarPartidaRed(partida, ahora = Date.now()) {
  if (!partida || partida.estado === 'terminada') return partida;
  partida.estado = 'jugando';
  partida.inicio = ahora;
  partida.actualizado = ahora;
  return partida;
}

export function agregarJugadorRed(partida, jugador, ahora = Date.now()) {
  if (!partida || !jugador || jugador.id == null) return null;
  const id = String(jugador.id);
  const existente = partida.jugadores[id];
  if (existente) {
    existente.nombre = String(jugador.nombre || existente.nombre).slice(0, 14);
    if (jugador.camuflaje != null) {
      existente.camuflaje = normalizarCamuflajeLibre(jugador.camuflaje);
    }
    // La clase solo puede cambiar en el vestíbulo: a mitad de partida se
    // respetan vida y multiplicadores con los que se entró al duelo.
    if (partida.estado !== 'jugando' && partida.estado !== 'terminada' && jugador.clase != null) {
      const clase = normalizarClase(jugador.clase);
      if (clase !== existente.clase) {
        existente.clase = clase;
        existente.vidaMax = vidaDeClase(clase);
        existente.vida = existente.vidaMax;
      }
    }
    return existente;
  }
  if (partida.estado === 'terminada') return null;
  const indice = Object.keys(partida.jugadores).length;
  const nuevo = crearJugador(id, jugador.nombre, indice, jugador);
  partida.jugadores[id] = nuevo;
  partida.actualizado = ahora;
  return nuevo;
}

export function quitarJugadorRed(partida, id) {
  if (!partida) return false;
  return delete partida.jugadores[String(id)];
}

export function actualizarPosicionRed(partida, id, pos) {
  if (!partida || !pos) return;
  const jugador = partida.jugadores[String(id)];
  if (!jugador) return;
  const numeros = [pos.x, pos.y, pos.z];
  if (!numeros.every((n) => Number.isFinite(n))) return;
  jugador.ultimaPos = {
    x: pos.x,
    y: pos.y,
    z: pos.z,
    vx: Number.isFinite(pos.vx) ? pos.vx : 0,
    vy: Number.isFinite(pos.vy) ? pos.vy : 0,
    vz: Number.isFinite(pos.vz) ? pos.vz : 0,
    yaw: Number.isFinite(pos.yaw) ? pos.yaw : 0,
  };
}

export function validarDisparoRed(partida, id, disparo, ahora = Date.now()) {
  if (!partida || partida.estado !== 'jugando') {
    return { ok: false, motivo: 'La partida no está en marcha' };
  }
  const jugador = partida.jugadores[String(id)];
  if (!jugador || !jugador.vivo) {
    return { ok: false, motivo: 'El jugador está fuera' };
  }
  if (!disparo || !Number.isFinite(disparo.x) || !Number.isFinite(disparo.y) || !Number.isFinite(disparo.z)) {
    return { ok: false, motivo: 'Origen no válido' };
  }
  const d = disparo.dir;
  if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y) || !Number.isFinite(d.z)) {
    return { ok: false, motivo: 'Dirección no válida' };
  }
  const largo = Math.hypot(d.x, d.y, d.z);
  if (largo < 1e-6) return { ok: false, motivo: 'Dirección vacía' };

  // La cadencia se valida en el host con el arma de la clase del jugador.
  const arma = armaConClase(jugador.clase, ARMAS.rifle);
  const cadencia = 1000 / arma.cadencia;
  if (ahora - jugador.disparoEn < cadencia * 0.8) {
    return { ok: false, motivo: 'Cadencia' };
  }

  // El origen debe estar cerca de la última posición conocida: así una
  // pestaña no puede disparar desde el otro extremo de la arena.
  if (jugador.ultimaPos) {
    const dx = disparo.x - jugador.ultimaPos.x;
    const dy = disparo.y - jugador.ultimaPos.y;
    const dz = disparo.z - jugador.ultimaPos.z;
    if (Math.hypot(dx, dy, dz) > ALCANCE_ORIGEN_RED) {
      return { ok: false, motivo: 'Origen demasiado lejos' };
    }
  }

  return {
    ok: true,
    dir: { x: d.x / largo, y: d.y / largo, z: d.z / largo },
    origen: { x: disparo.x, y: disparo.y, z: disparo.z },
  };
}

export function registrarDisparoRed(partida, id, disparo, ahora = Date.now()) {
  const validado = validarDisparoRed(partida, id, disparo, ahora);
  if (!validado.ok) return validado;
  const jugador = partida.jugadores[String(id)];
  jugador.disparoEn = ahora;
  // Los clientes nuevos indican qué arma de su dotación usan; si el tiro no
  // trae arma (clientes viejos) se conserva el fusil de la clase. La cadencia
  // validada arriba sigue siendo la del fusil de clase, así que las armas
  // primarias comparten cadencia y las secundarias (más lentas) nunca se
  // rechazan por disparar demasiado rápido.
  const armaBala = disparo?.armaId
    ? resolverArmaRed(jugador.clase, disparo.armaId)
    : { ...armaConClase(jugador.clase, ARMAS.rifle), id: 'vk7' };
  const bala = crearProyectil(
    validado.origen.x,
    validado.origen.y,
    validado.origen.z,
    validado.dir,
    armaBala,
    jugador.id
  );
  bala.id = partida.siguienteBala++;
  bala.nacida = ahora;
  bala.armaId = armaBala.id;
  partida.proyectiles.push(bala);
  partida.actualizado = ahora;
  return { ok: true, bala };
}

function vacio() {
  return { golpes: [], bajas: [], renacimientos: [], fin: null };
}

export function pasoPartidaRed(partida, dt, { cajas = [], posiciones = {}, ahora = Date.now() } = {}) {
  if (!partida || partida.estado !== 'jugando') return vacio();
  const eventos = vacio();
  partida.tiempo += dt;
  partida.actualizado = ahora;

  for (const [id, pos] of Object.entries(posiciones)) actualizarPosicionRed(partida, id, pos);

  for (const jugador of Object.values(partida.jugadores)) {
    if (jugador.proteccion > 0) jugador.proteccion = Math.max(0, jugador.proteccion - dt);
    if (!jugador.vivo) {
      // Si un snapshot heredado trae respawnEn 0, el jugador vuelve en este
      // mismo tick en lugar de quedarse fuera para siempre.
      if (jugador.respawnEn > 0) jugador.respawnEn = Math.max(0, jugador.respawnEn - dt);
      if (jugador.respawnEn <= 0) {
        jugador.vivo = true;
        jugador.vida = jugador.vidaMax;
        jugador.proteccion = PROTECCION_RED;
        jugador.aparicion = (jugador.aparicion + 1) % APARICIONES_RED.length;
        eventos.renacimientos.push({ id: jugador.id, aparicion: jugador.aparicion });
      }
    }
  }

  const objetivos = Object.values(partida.jugadores)
    .filter((j) => j.vivo && j.ultimaPos && j.proteccion <= 0)
    .map((j) => ({
      id: j.id,
      x: j.ultimaPos.x,
      y: j.ultimaPos.y,
      z: j.ultimaPos.z,
      altura: 1.7,
      vivo: true,
    }));

  const resultado = avanzarProyectiles(
    partida.proyectiles,
    { cajas, objetivos },
    dt,
    { todosContraTodos: true }
  );
  partida.proyectiles = resultado.proyectiles;

  for (const golpe of resultado.golpes) {
    if (golpe.tipo === 'pared') {
      eventos.golpes.push(golpe);
      continue;
    }
    const victima = partida.jugadores[golpe.id];
    if (!victima || !victima.vivo || victima.proteccion > 0) continue;
    const dano = danoRecibidoClase(victima.clase, golpe.dano);
    victima.vida = Math.max(0, victima.vida - dano);
    eventos.golpes.push({ ...golpe, dano, vida: victima.vida });
    if (victima.vida > 0) continue;

    victima.vivo = false;
    victima.muertes += 1;
    victima.respawnEn = REAPARICION_RED;
    victima.vida = 0;

    const atacante = partida.jugadores[golpe.dueno];
    if (!atacante || atacante.id === victima.id) continue;
    atacante.puntos += 1;
    eventos.bajas.push({
      atacante: atacante.id,
      victima: victima.id,
      nombreAtacante: atacante.nombre,
      nombreVictima: victima.nombre,
      puntos: atacante.puntos,
      limite: partida.limite,
    });
    if (atacante.puntos >= partida.limite) {
      partida.estado = 'terminada';
      partida.ganador = {
        id: atacante.id,
        nombre: atacante.nombre,
        puntos: atacante.puntos,
      };
      eventos.fin = {
        ganador: { ...partida.ganador },
        limite: partida.limite,
        tiempo: partida.tiempo,
      };
      partida.proyectiles = [];
      break;
    }
  }

  return eventos;
}

export function serializarPartidaRed(partida) {
  return {
    estado: partida.estado,
    limite: partida.limite,
    tiempo: partida.tiempo,
    ganador: partida.ganador ? { ...partida.ganador } : null,
    jugadores: Object.values(partida.jugadores).map((j) => ({
      id: j.id,
      nombre: j.nombre,
      clase: j.clase,
      camuflaje: j.camuflaje,
      puntos: j.puntos,
      muertes: j.muertes,
      vivo: j.vivo,
      vida: j.vida,
      vidaMax: j.vidaMax,
      respawnEn: j.respawnEn,
      aparicion: j.aparicion,
      proteccion: j.proteccion,
    })),
    siguienteBala: partida.siguienteBala,
    actualizado: partida.actualizado,
  };
}

export function partidaDesdeSnapshotRed(snapshot, { ahora = Date.now() } = {}) {
  const partida = {
    tipo: 'red',
    limite: Math.max(1, Math.floor(Number(snapshot?.limite) || LIMITE_RED)),
    estado: snapshot?.estado ?? 'espera',
    tiempo: Number(snapshot?.tiempo) || 0,
    inicio: null,
    ganador: snapshot?.ganador ? { ...snapshot.ganador } : null,
    jugadores: {},
    proyectiles: [],
    siguienteBala: Number(snapshot?.siguienteBala) || 1,
    actualizado: ahora,
  };
  for (const j of snapshot?.jugadores ?? []) {
    if (!j || j.id == null) continue;
    const base = crearJugador(j.id, j.nombre, Number(j.aparicion) || 0, {
      clase: j.clase,
      camuflaje: j.camuflaje,
    });
    partida.jugadores[String(j.id)] = {
      ...base,
      puntos: Math.max(0, Math.floor(Number(j.puntos) || 0)),
      muertes: Math.max(0, Math.floor(Number(j.muertes) || 0)),
      vivo: j.vivo !== false,
      vida: Math.max(0, Number(j.vida) || 0),
      vidaMax: Math.max(1, Number(j.vidaMax) || base.vidaMax),
      respawnEn: Math.max(0, Number(j.respawnEn) || 0),
      aparicion: Math.abs(Number(j.aparicion) || 0) % APARICIONES_RED.length,
      proteccion: Math.max(0, Number(j.proteccion) || 0),
    };
  }
  return partida;
}

export function resumenJugadorRed(fuente, id) {
  const lista = Array.isArray(fuente?.jugadores)
    ? fuente.jugadores
    : Object.values(fuente?.jugadores ?? {});
  const orden = [...lista].sort(
    (a, b) =>
      (b.puntos ?? 0) - (a.puntos ?? 0) ||
      (a.muertes ?? 0) - (b.muertes ?? 0) ||
      String(a.nombre).localeCompare(String(b.nombre))
  );
  const indice = orden.findIndex((j) => String(j.id) === String(id));
  const propio = indice >= 0 ? orden[indice] : null;
  return {
    puesto: indice >= 0 ? indice + 1 : null,
    total: orden.length,
    puntos: propio?.puntos ?? 0,
    muertes: propio?.muertes ?? 0,
    tiempo: Number(fuente?.tiempo) || 0,
    limite: Number(fuente?.limite) || LIMITE_RED,
    ganador: fuente?.ganador ?? null,
    nombre: propio?.nombre ?? 'UNIDAD',
  };
}

export function crearEntradaRankingRed(fuente, id, { ahora = Date.now() } = {}) {
  const resumen = resumenJugadorRed(fuente, id);
  return {
    nombre: resumen.nombre,
    puntos: resumen.puntos,
    muertes: resumen.muertes,
    limite: resumen.limite,
    duracion: Math.round(resumen.tiempo * 10) / 10,
    fecha: ahora,
  };
}
