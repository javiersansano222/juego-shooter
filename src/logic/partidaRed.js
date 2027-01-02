// Partida multijugador: eliminación a N puntos, todos contra todos.
// Lógica pura (sin three, sin DOM, sin red) para que el anfitrión y las
// pruebas de node ejecuten exactamente las mismas reglas.
import { ARMAS, crearProyectil, avanzarProyectiles } from './proyectiles.js';
import { resolverArmaRed } from './arsenal.js';
import { APARICIONES_RED } from '../mundo/ciudad.js';
import { APARICIONES_VECINDARIO } from '../mundo/vecindario.js';
import {
  EQUIPO_AMBAR,
  EQUIPO_CIAN,
  LIMITE_EQUIPOS_RED,
  LIMITE_RED,
  MAX_JUGADORES_RED,
  MODOS_RED,
  equipoDeIndice,
  limiteDeModo,
  nombreEquipo,
  normalizarMapaRed,
  normalizarModoRed,
  siguienteAparicion,
} from './modosRed.js';
import {
  armaConClase,
  danoRecibidoClase,
  normalizarCamuflajeLibre,
  normalizarClase,
  vidaDeClase,
} from './progresion.js';
import { absorberDanoHabilidad } from './habilidadesMovimiento.js';
import { EJECUCION, victimaEjecutable } from './ejecuciones.js';

export {
  EQUIPO_AMBAR,
  EQUIPO_CIAN,
  LIMITE_EQUIPOS_RED,
  LIMITE_RED,
  MAX_JUGADORES_RED,
  MAPAS_RED,
  MODOS_RED,
  equipoDeIndice,
  limiteDeModo,
  nombreEquipo,
  normalizarMapaRed,
  normalizarModoRed,
  siguienteAparicion,
} from './modosRed.js';
export const VIDA_RED = 100;
export const REAPARICION_RED = 2.5;
export const PROTECCION_RED = 1.0;
export const ALCANCE_ORIGEN_RED = 3;
export { EJECUCION } from './ejecuciones.js';

// Las apariciones viven en el mapa (mundo/ciudad.js): 30 puntos alrededor del
// Distrito 09 ampliado, intercalados por equipo (par = Cian, impar = Ámbar).
export { APARICIONES_RED, APARICIONES_VECINDARIO };

export function aparicionesDeMapa(mapa) {
  return normalizarMapaRed(mapa) === 'vecindario' ? APARICIONES_VECINDARIO : APARICIONES_RED;
}

function crearJugador(id, nombre, indice, opciones = {}, modo = 'todos', mapa = 'distrito') {
  const clase = normalizarClase(opciones?.clase);
  const vida = vidaDeClase(clase);
  const modoLimpio = normalizarModoRed(modo);
  const totalApariciones = aparicionesDeMapa(mapa).length;
  const n = Math.max(0, Math.floor(Number(indice) || 0));
  const equipo =
    modoLimpio === 'equipos'
      ? opciones?.equipo === EQUIPO_CIAN || opciones?.equipo === EQUIPO_AMBAR
        ? opciones.equipo
        : equipoDeIndice(n, modoLimpio)
      : null;
  return {
    id: String(id),
    nombre: String(nombre || 'UNIDAD').slice(0, 14),
    clase,
    camuflaje: normalizarCamuflajeLibre(opciones?.camuflaje),
    equipo,
    puntos: 0,
    muertes: 0,
    vivo: true,
    vida,
    vidaMax: vida,
    respawnEn: 0,
    disparoEn: -Infinity,
    ejecucionEn: -Infinity,
    ultimaPos: null,
    aparicion: Math.abs(n) % totalApariciones,
    proteccion: 0,
    // Escudo cinético de la Pesada sincronizado desde su pestaña (0 = inactivo).
    escudo: 0,
  };
}

export function crearPartidaRed({
  limite = null,
  modo = 'todos',
  mapa = 'distrito',
  jugadores = [],
  ahora = Date.now(),
} = {}) {
  const modoLimpio = normalizarModoRed(modo);
  const mapaLimpio = normalizarMapaRed(mapa);
  const partida = {
    tipo: 'red',
    modo: modoLimpio,
    mapa: mapaLimpio,
    limite: Math.max(1, Math.floor(Number(limite) || limiteDeModo(modoLimpio))),
    estado: 'espera',
    tiempo: 0,
    inicio: null,
    ganador: null,
    puntosEquipo: [0, 0],
    jugadores: {},
    proyectiles: [],
    siguienteBala: 1,
    actualizado: ahora,
  };
  let indice = 0;
  for (const j of jugadores) {
    if (!j || j.id == null) continue;
    if (indice >= MAX_JUGADORES_RED) break;
    const id = String(j.id);
    if (partida.jugadores[id]) continue;
    partida.jugadores[id] = crearJugador(id, j.nombre, indice, j, modoLimpio, mapaLimpio);
    indice += 1;
  }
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
  if (Object.keys(partida.jugadores).length >= MAX_JUGADORES_RED) return null;
  const indice = Object.keys(partida.jugadores).length;
  const nuevo = crearJugador(id, jugador.nombre, indice, jugador, partida.modo, partida.mapa);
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
  jugador.escudo = Math.max(0, Math.min(200, Number(pos.escudo) || 0));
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

// Anota una baja (puntos, marcador de equipo y final de partida). Devuelve
// true si la partida termina con esta baja. `extra` añade campos al evento
// (por ejemplo `ejecucion: true`).
function aplicarBajaRed(partida, atacante, victima, eventos, modo, extra = {}) {
  if (!atacante || atacante.id === victima.id) return false;
  // Salvaguarda extra: en equipos nunca se anota una baja a un compañero.
  if (modo === 'equipos' && atacante.equipo === victima.equipo) return false;
  atacante.puntos += 1;
  if (modo === 'equipos') {
    const equipoAtacante = atacante.equipo === EQUIPO_AMBAR ? EQUIPO_AMBAR : EQUIPO_CIAN;
    if (!Array.isArray(partida.puntosEquipo)) partida.puntosEquipo = [0, 0];
    partida.puntosEquipo[equipoAtacante] += 1;
    partida.puntosEquipo[1 - equipoAtacante] = partida.puntosEquipo[1 - equipoAtacante] || 0;
    eventos.bajas.push({
      atacante: atacante.id,
      victima: victima.id,
      nombreAtacante: atacante.nombre,
      nombreVictima: victima.nombre,
      puntos: atacante.puntos,
      limite: partida.limite,
      modo,
      equipoAtacante,
      equipoVictima: victima.equipo ?? null,
      puntosEquipo: [...partida.puntosEquipo],
      limiteEquipo: partida.limite,
      ...extra,
    });
    if (partida.puntosEquipo[equipoAtacante] >= partida.limite) {
      partida.estado = 'terminada';
      partida.ganador = {
        id: null,
        tipo: 'equipo',
        equipo: equipoAtacante,
        nombre: nombreEquipo(equipoAtacante),
        puntos: partida.puntosEquipo[equipoAtacante],
      };
      eventos.fin = {
        ganador: { ...partida.ganador },
        limite: partida.limite,
        tiempo: partida.tiempo,
        modo,
        equipoGanador: equipoAtacante,
        puntosEquipo: [...partida.puntosEquipo],
      };
      partida.proyectiles = [];
      return true;
    }
    return false;
  }
  eventos.bajas.push({
    atacante: atacante.id,
    victima: victima.id,
    nombreAtacante: atacante.nombre,
    nombreVictima: victima.nombre,
    puntos: atacante.puntos,
    limite: partida.limite,
    modo,
    ...extra,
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
      modo,
    };
    partida.proyectiles = [];
    return true;
  }
  return false;
}

export function pasoPartidaRed(partida, dt, { cajas = [], posiciones = {}, ahora = Date.now() } = {}) {
  if (!partida || partida.estado !== 'jugando') return vacio();
  const eventos = vacio();
  partida.tiempo += dt;
  partida.actualizado = ahora;

  for (const [id, pos] of Object.entries(posiciones)) actualizarPosicionRed(partida, id, pos);

  const modo = normalizarModoRed(partida.modo);
  for (const jugador of Object.values(partida.jugadores)) {
    if (jugador.proteccion > 0) jugador.proteccion = Math.max(0, jugador.proteccion - dt);
    if (!jugador.vivo) {
      // Si un snapshot heredado trae respawnEn 0, el jugador vuelve en este
      // mismo tick en lugar de quedarse fuera para siempre.
      if (jugador.respawnEn > 0) jugador.respawnEn = Math.max(0, jugador.respawnEn - dt);
      if (jugador.respawnEn <= 0) {
        jugador.vivo = true;
        jugador.vida = jugador.vidaMax;
        jugador.escudo = 0;
        jugador.proteccion = PROTECCION_RED;
        jugador.aparicion = siguienteAparicion(jugador.aparicion, modo, aparicionesDeMapa(partida.mapa).length);
        eventos.renacimientos.push({
          id: jugador.id,
          aparicion: jugador.aparicion,
          equipo: jugador.equipo ?? null,
        });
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

  // En equipos, una bala atraviesa a los compañeros de bando sin dañarlos.
  const equipoPorId = new Map(Object.values(partida.jugadores).map((j) => [String(j.id), j.equipo]));
  const puedeDaniar =
    modo === 'equipos'
      ? (dueno, objetivo) => {
          if (String(dueno) === String(objetivo)) return false;
          const ea = equipoPorId.get(String(dueno));
          const eb = equipoPorId.get(String(objetivo));
          if (ea == null || eb == null) return true;
          return ea !== eb;
        }
      : null;

  const resultado = avanzarProyectiles(
    partida.proyectiles,
    { cajas, objetivos },
    dt,
    { todosContraTodos: true, puedeDaniar }
  );
  partida.proyectiles = resultado.proyectiles;

  for (const golpe of resultado.golpes) {
    if (golpe.tipo === 'pared') {
      eventos.golpes.push(golpe);
      continue;
    }
    const victima = partida.jugadores[golpe.id];
    if (!victima || !victima.vivo || victima.proteccion > 0) continue;
    const danoClase = danoRecibidoClase(victima.clase, golpe.dano);
    // Escudo cinético de la Pesada: el host aplica la absorción frontal con el
    // escudo que la pestaña de la víctima sincronizó en su última posición.
    const escudo = absorberDanoHabilidad(
      { habilidadTipo: 'pesada', habilidadTiempo: 1, escudo: Math.max(0, Number(victima.escudo) || 0) },
      danoClase,
      { yaw: victima.ultimaPos?.yaw ?? 0, vx: golpe.vx, vz: golpe.vz }
    );
    victima.escudo = escudo.escudo;
    const dano = escudo.dano;
    victima.vida = Math.max(0, victima.vida - dano);
    eventos.golpes.push({
      ...golpe,
      dano,
      absorbido: escudo.absorbido,
      escudo: victima.escudo,
      vida: victima.vida,
    });
    if (victima.vida > 0) continue;

    victima.vivo = false;
    victima.muertes += 1;
    victima.respawnEn = REAPARICION_RED;
    victima.vida = 0;

    const atacante = partida.jugadores[golpe.dueno];
    if (aplicarBajaRed(partida, atacante, victima, eventos, modo)) break;
  }

  return eventos;
}

// Ejecución cuerpo a cuerpo validada por el anfitrión: remata al objetivo si
// está cerca y se le sorprende por la espalda o está herido (sentenciado).
export function ejecutarJugadorRed(partida, atacanteId, victimaId, { ahora = Date.now() } = {}) {
  const eventos = vacio();
  if (!partida || partida.estado !== 'jugando') {
    return { ok: false, motivo: 'La partida no está en marcha' };
  }
  const atacante = partida.jugadores[String(atacanteId)];
  const victima = partida.jugadores[String(victimaId)];
  if (!atacante || !victima) return { ok: false, motivo: 'Jugador inexistente' };
  if (String(atacante.id) === String(victima.id)) return { ok: false, motivo: 'No puedes ejecutarte' };
  if (!atacante.vivo || !victima.vivo) return { ok: false, motivo: 'Jugador fuera de combate' };
  const modo = normalizarModoRed(partida.modo);
  if (modo === 'equipos' && atacante.equipo === victima.equipo) {
    return { ok: false, motivo: 'No se ejecuta a un compañero' };
  }
  if (ahora - (Number(atacante.ejecucionEn) || -Infinity) < EJECUCION.recarga * 1000) {
    return { ok: false, motivo: 'Ejecución en recarga' };
  }
  const posA = atacante.ultimaPos;
  const posV = victima.ultimaPos;
  if (!posA || !posV) return { ok: false, motivo: 'Sin posición conocida' };
  const origen = { id: atacante.id, x: posA.x, y: posA.y, z: posA.z, yaw: posA.yaw ?? 0 };
  const destino = {
    id: victima.id,
    x: posV.x,
    y: posV.y,
    z: posV.z,
    yaw: posV.yaw ?? 0,
    vida: victima.vida,
    vidaMax: victima.vidaMax,
    vivo: victima.vivo,
    proteccion: victima.proteccion,
  };
  if (!victimaEjecutable(origen, destino)) {
    return { ok: false, motivo: 'Objetivo fuera de alcance' };
  }
  atacante.ejecucionEn = ahora;
  victima.vivo = false;
  victima.muertes += 1;
  victima.respawnEn = REAPARICION_RED;
  victima.vida = 0;
  victima.escudo = 0;
  aplicarBajaRed(partida, atacante, victima, eventos, modo, { ejecucion: true });
  return { ok: true, eventos };
}

export function serializarPartidaRed(partida) {
  return {
    estado: partida.estado,
    modo: normalizarModoRed(partida.modo),
    mapa: normalizarMapaRed(partida.mapa),
    limite: partida.limite,
    tiempo: partida.tiempo,
    ganador: partida.ganador ? { ...partida.ganador } : null,
    puntosEquipo: Array.isArray(partida.puntosEquipo)
      ? [Number(partida.puntosEquipo[0]) || 0, Number(partida.puntosEquipo[1]) || 0]
      : [0, 0],
    jugadores: Object.values(partida.jugadores).map((j) => ({
      id: j.id,
      nombre: j.nombre,
      clase: j.clase,
      camuflaje: j.camuflaje,
      equipo: j.equipo ?? null,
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
  const modo = normalizarModoRed(snapshot?.modo);
  const mapa = normalizarMapaRed(snapshot?.mapa);
  const totalApariciones = aparicionesDeMapa(mapa).length;
  const partida = {
    tipo: 'red',
    modo,
    mapa,
    limite: Math.max(1, Math.floor(Number(snapshot?.limite) || limiteDeModo(modo))),
    estado: snapshot?.estado ?? 'espera',
    tiempo: Number(snapshot?.tiempo) || 0,
    inicio: null,
    ganador: snapshot?.ganador ? { ...snapshot.ganador } : null,
    puntosEquipo: Array.isArray(snapshot?.puntosEquipo)
      ? [Math.max(0, Math.floor(Number(snapshot.puntosEquipo[0]) || 0)), Math.max(0, Math.floor(Number(snapshot.puntosEquipo[1]) || 0))]
      : [0, 0],
    jugadores: {},
    proyectiles: [],
    siguienteBala: Number(snapshot?.siguienteBala) || 1,
    actualizado: ahora,
  };
  for (const j of snapshot?.jugadores ?? []) {
    if (!j || j.id == null) continue;
    const aparicion = Math.abs(Number(j.aparicion) || 0) % totalApariciones;
    const base = crearJugador(j.id, j.nombre, aparicion, {
      clase: j.clase,
      camuflaje: j.camuflaje,
      equipo: j.equipo,
    }, modo, mapa);
    partida.jugadores[String(j.id)] = {
      ...base,
      puntos: Math.max(0, Math.floor(Number(j.puntos) || 0)),
      muertes: Math.max(0, Math.floor(Number(j.muertes) || 0)),
      vivo: j.vivo !== false,
      vida: Math.max(0, Number(j.vida) || 0),
      vidaMax: Math.max(1, Number(j.vidaMax) || base.vidaMax),
      respawnEn: Math.max(0, Number(j.respawnEn) || 0),
      aparicion,
      equipo: modo === 'equipos'
        ? (j.equipo === EQUIPO_CIAN || j.equipo === EQUIPO_AMBAR ? j.equipo : equipoDeIndice(aparicion, modo))
        : null,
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
  const modo = normalizarModoRed(fuente?.modo);
  const puntosEquipo = Array.isArray(fuente?.puntosEquipo)
    ? [Number(fuente.puntosEquipo[0]) || 0, Number(fuente.puntosEquipo[1]) || 0]
    : [0, 0];
  return {
    puesto: indice >= 0 ? indice + 1 : null,
    total: orden.length,
    puntos: propio?.puntos ?? 0,
    muertes: propio?.muertes ?? 0,
    tiempo: Number(fuente?.tiempo) || 0,
    limite: Number(fuente?.limite) || limiteDeModo(modo),
    ganador: fuente?.ganador ?? null,
    nombre: propio?.nombre ?? 'UNIDAD',
    modo,
    mapa: normalizarMapaRed(fuente?.mapa),
    equipo: modo === 'equipos' ? (propio?.equipo ?? null) : null,
    puntosEquipo,
    equipoGanador: fuente?.ganador?.equipo ?? null,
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
