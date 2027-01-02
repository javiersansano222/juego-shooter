// Pruebas de la partida en red y del ranking, sin navegador: `npm run pruebas`.
import {
  EQUIPO_AMBAR,
  EQUIPO_CIAN,
  LIMITE_EQUIPOS_RED,
  LIMITE_RED,
  MAX_JUGADORES_RED,
  MODOS_RED,
  VIDA_RED,
  agregarJugadorRed,
  crearPartidaRed,
  iniciarPartidaRed,
  actualizarPosicionRed,
  equipoDeIndice,
  limiteDeModo,
  nombreEquipo,
  normalizarModoRed,
  registrarDisparoRed,
  ejecutarJugadorRed,
  validarDisparoRed,
  pasoPartidaRed,
  serializarPartidaRed,
  partidaDesdeSnapshotRed,
  resumenJugadorRed,
  crearEntradaRankingRed,
  aparicionesDeMapa,
  MAPAS_RED,
  normalizarMapaRed,
} from '../src/logic/partidaRed.js';
import { APARICIONES_RED, CIUDAD } from '../src/mundo/ciudad.js';
import {
  EJECUCION,
  faseEjecucion,
  elegirObjetivoEjecucion,
  esPorDetras,
  victimaEjecutable,
} from '../src/logic/ejecuciones.js';
import {
  VECINDARIO,
  APARICIONES_VECINDARIO,
  APARICIONES_EQUIPO_VECINDARIO,
  LIMITES_VECINDARIO,
} from '../src/mundo/vecindario.js';
import {
  normalizarEntradaRanking,
  ordenarRanking,
  puestoEnRanking,
} from '../src/logic/ranking.js';
import { ARMAS } from '../src/logic/proyectiles.js';
import { crearSalaLocal } from '../src/red/salaLocal.js';
import { crearRankingLocal } from '../src/red/rankingLocal.js';
import {
  configurarSupabase,
  haySupabase,
  puedeEscribirSupabase,
} from '../src/red/rankingSupabase.js';

let fallos = 0;
function afirmar(cond, msg) {
  if (!cond) throw new Error(msg);
}
function prueba(nombre, fn) {
  const resultado = fn();
  if (resultado && typeof resultado.then === 'function') {
    return resultado.then(
      () => console.log(`  ok  ${nombre}`),
      (err) => {
        fallos += 1;
        console.log(`FALLO ${nombre} — ${err.message}`);
      }
    );
  }
  console.log(`  ok  ${nombre}`);
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function partidaDeDos() {
  const partida = crearPartidaRed({
    limite: LIMITE_RED,
    jugadores: [
      { id: 'ana', nombre: 'UNIDAD-ANA' },
      { id: 'beto', nombre: 'UNIDAD-BETO' },
    ],
    ahora: 1000,
  });
  actualizarPosicionRed(partida, 'ana', { x: 0, y: 0.02, z: 18, yaw: 0 });
  actualizarPosicionRed(partida, 'beto', { x: 0, y: 0.02, z: 12, yaw: 0 });
  iniciarPartidaRed(partida, 1000);
  return partida;
}

function disparoDeAna() {
  return { x: 0, y: 1.52, z: 17.4, dir: { x: 0, y: 0, z: -1 } };
}

function avanzar(partida, segundos, ahora = 2000) {
  const total = { golpes: [], bajas: [], renacimientos: [], fin: null };
  const pasos = Math.ceil(segundos * 120);
  for (let i = 0; i < pasos; i++) {
    const eventos = pasoPartidaRed(partida, 1 / 120, { cajas: [], posiciones: {}, ahora });
    total.golpes.push(...eventos.golpes);
    total.bajas.push(...eventos.bajas);
    total.renacimientos.push(...eventos.renacimientos);
    if (eventos.fin) total.fin = eventos.fin;
  }
  return total;
}

function matarUnaVez(partida, ahora) {
  let ultimo = null;
  // Los disparos necesarios salen de las stats reales del rifle, no de un
  // número fijo: así el test sigue valiendo si se ajusta el daño.
  const disparos = Math.ceil(VIDA_RED / ARMAS.rifle.dano);
  for (let i = 0; i < disparos; i++) {
    const r = registrarDisparoRed(partida, 'ana', disparoDeAna(), ahora + i * 200);
    afirmar(r.ok, `el disparo ${i + 1} debería ser válido: ${r.motivo ?? ''}`);
    ultimo = avanzar(partida, 0.5, ahora + i * 200 + 100);
  }
  return ultimo;
}

function disparoHacia(partida, tirador, victima) {
  const a = partida.jugadores[tirador].ultimaPos;
  const v = partida.jugadores[victima].ultimaPos;
  const dx = v.x - a.x;
  const dy = v.y + 1.2 - (a.y + 1.52);
  const dz = v.z - a.z;
  const largo = Math.hypot(dx, dy, dz) || 1;
  const dir = { x: dx / largo, y: dy / largo, z: dz / largo };
  return {
    x: a.x + dir.x * 0.6,
    y: a.y + 1.52 + dir.y * 0.6,
    z: a.z + dir.z * 0.6,
    dir,
  };
}

console.log('Partida en red');

await prueba('la partida reparte apariciones y empieza en espera', () => {
  const p = crearPartidaRed({
    limite: 10,
    jugadores: [{ id: 'a', nombre: 'A' }, { id: 'b', nombre: 'B' }],
  });
  afirmar(p.estado === 'espera', 'debería empezar en espera');
  afirmar(Object.keys(p.jugadores).length === 2, 'deberían estar los dos');
  afirmar(p.jugadores.a.aparicion !== p.jugadores.b.aparicion, 'no deberían compartir aparición');
  iniciarPartidaRed(p, 123);
  afirmar(p.estado === 'jugando' && p.inicio === 123, 'debería empezar a jugar');
});

await prueba('el host valida cadencia, origen y jugador vivo', () => {
  const p = partidaDeDos();
  const primero = registrarDisparoRed(p, 'ana', disparoDeAna(), 2000);
  afirmar(primero.ok, `el primero debería valer: ${primero.motivo ?? ''}`);
  const repetido = validarDisparoRed(p, 'ana', disparoDeAna(), 2010);
  afirmar(!repetido.ok && repetido.motivo === 'Cadencia', 'el segundo inmediato no debería valer');

  const lejos = { ...disparoDeAna(), z: 30 };
  const origen = validarDisparoRed(p, 'ana', lejos, 3000);
  afirmar(!origen.ok && origen.motivo === 'Origen demasiado lejos', 'un origen lejano no debería valer');

  p.jugadores.beto.vivo = false;
  const muerto = validarDisparoRed(p, 'beto', disparoDeAna(), 3000);
  afirmar(!muerto.ok && muerto.motivo === 'El jugador está fuera', 'un muerto no debería disparar');
});

await prueba('una bala del host baja a otro jugador y suma un punto', () => {
  const p = partidaDeDos();
  const eventos = matarUnaVez(p, 2000);
  afirmar(p.jugadores.beto.vivo === false, 'Beto debería quedar fuera');
  afirmar(p.jugadores.beto.muertes === 1, 'Beto debería tener una muerte');
  afirmar(p.jugadores.ana.puntos === 1, 'Ana debería sumar un punto');
  afirmar(eventos.bajas.length === 1, 'debería emitir una baja');
  afirmar(eventos.bajas[0].atacante === 'ana', 'la baja debería ser de Ana');
  afirmar(p.jugadores.beto.respawnEn > 0, 'Beto debería tener un respawn pendiente');
});

await prueba('el jugador vuelve tras 2,5 s y el límite termina la partida', () => {
  const p = partidaDeDos();
  matarUnaVez(p, 2000);
  const renacer = avanzar(p, 3, 4000);
  afirmar(renacer.renacimientos.length === 1, 'debería renacer una vez');
  afirmar(p.jugadores.beto.vivo, 'Beto debería volver');
  afirmar(p.jugadores.beto.vida === 100, 'debería volver con vida completa');

  p.jugadores.ana.puntos = 9;
  const final = matarUnaVez(p, 6000);
  afirmar(final.fin, 'la décima baja debería terminar');
  afirmar(p.estado === 'terminada', 'la partida debería quedar terminada');
  afirmar(p.ganador.id === 'ana' && p.ganador.puntos === 10, 'debería ganar Ana con 10');
});

await prueba('el estado se puede serializar y heredar tras cambiar el anfitrión', () => {
  const p = partidaDeDos();
  p.jugadores.ana.puntos = 4;
  p.jugadores.beto.puntos = 2;
  p.tiempo = 42.5;
  const snapshot = serializarPartidaRed(p);
  const heredada = partidaDesdeSnapshotRed(snapshot, { ahora: 9000 });
  afirmar(heredada.estado === 'jugando', 'la heredada debería seguir jugando');
  afirmar(heredada.jugadores.ana.puntos === 4, 'debería conservar los puntos');
  afirmar(Math.abs(heredada.tiempo - 42.5) < 1e-9, 'debería conservar el tiempo');
  afirmar(serializarPartidaRed(heredada).jugadores.length === 2, 'debería conservar los jugadores');
});

await prueba('un snapshot heredado con respawnEn 0 devuelve al jugador', () => {
  const heredada = partidaDesdeSnapshotRed(
    {
      estado: 'jugando',
      limite: 10,
      tiempo: 12,
      jugadores: [
        { id: 'ana', nombre: 'ANA', vivo: true, vida: 100, vidaMax: 100 },
        { id: 'beto', nombre: 'BETO', vivo: false, vida: 0, vidaMax: 100, respawnEn: 0 },
      ],
    },
    { ahora: 9000 }
  );
  const eventos = pasoPartidaRed(heredada, 1 / 120, { ahora: 9000 });
  afirmar(heredada.jugadores.beto.vivo, 'Beto debería volver al heredar');
  afirmar(heredada.jugadores.beto.vida === 100, 'debería volver con vida completa');
  afirmar(eventos.renacimientos.length === 1, 'debería avisar del renacimiento');
});

await prueba('el resumen y la entrada de ranking usan el marcador final', () => {
  const p = partidaDeDos();
  p.jugadores.ana.puntos = 10;
  p.jugadores.beto.puntos = 7;
  p.estado = 'terminada';
  p.ganador = { id: 'ana', nombre: 'UNIDAD-ANA', puntos: 10 };
  const resumen = resumenJugadorRed(p, 'beto');
  afirmar(resumen.puesto === 2 && resumen.total === 2, 'Beto debería quedar segundo');
  const entrada = crearEntradaRankingRed(p, 'beto', { ahora: 123 });
  afirmar(entrada.nombre === 'UNIDAD-BETO' && entrada.puntos === 7 && entrada.fecha === 123, 'entrada mal formada');
});

console.log('Distrito 09 ampliado y duelo por equipos');

await prueba('el mapa ampliado ofrece 30 apariciones libres y 15 por equipo', () => {
  afirmar(MAX_JUGADORES_RED === 30 && APARICIONES_RED.length === 30, 'debería haber 30 apariciones');
  afirmar(new Set(APARICIONES_RED.map((a) => `${a.x},${a.z}`)).size === 30, 'las 30 apariciones deben ser distintas');
  afirmar(
    APARICIONES_RED.filter((a) => a.equipo === EQUIPO_CIAN).length === 15 &&
      APARICIONES_RED.filter((a) => a.equipo === EQUIPO_AMBAR).length === 15,
    'debería haber 15 apariciones por equipo'
  );
  afirmar(APARICIONES_RED.every((a, i) => a.equipo === i % 2), 'los bandos se alternan por índice');
  const suelo = CIUDAD.find((c) => c.tipo === 'suelo');
  const ancho = suelo.max[0] - suelo.min[0];
  const fondo = suelo.max[2] - suelo.min[2];
  afirmar(ancho >= 280 && fondo >= 280, `el mapa debería medir al menos 280×280 (${ancho}×${fondo})`);
  for (const [i, a] of APARICIONES_RED.entries()) {
    afirmar(Math.abs(a.x) <= 132 && Math.abs(a.z) <= 132, `aparición ${i} dentro de los límites`);
    const obstaculo = CIUDAD.find(
      (c) =>
        c.tipo !== 'suelo' &&
        c.min[1] < a.y + 1.7 &&
        c.max[1] > a.y &&
        a.x > c.min[0] - 0.35 &&
        a.x < c.max[0] + 0.35 &&
        a.z > c.min[2] - 0.35 &&
        a.z < c.max[2] + 0.35
    );
    afirmar(!obstaculo, `aparición ${i} (${a.x},${a.z}) libre de obstáculos (${obstaculo?.nombre})`);
  }
});

await prueba('la partida admite 30 jugadores, reparte 15 por equipo y rechaza al 31', () => {
  afirmar(
    MODOS_RED.equipos.limite === LIMITE_EQUIPOS_RED &&
      MODOS_RED.todos.limite === LIMITE_RED &&
      limiteDeModo('equipos') === LIMITE_EQUIPOS_RED &&
      limiteDeModo('todos') === LIMITE_RED &&
      nombreEquipo(EQUIPO_CIAN) === 'CIAN' &&
      nombreEquipo(EQUIPO_AMBAR) === 'ÁMBAR' &&
      normalizarModoRed('EQUIPOS') === 'equipos' &&
      normalizarModoRed('otro') === 'todos' &&
      equipoDeIndice(3, 'equipos') === EQUIPO_AMBAR &&
      equipoDeIndice(3, 'todos') === null,
    'catálogo de modos mal definido'
  );
  const treinta = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, nombre: `UNIDAD-${i}` }));
  const p = crearPartidaRed({ modo: 'equipos', jugadores: treinta, ahora: 100 });
  afirmar(Object.keys(p.jugadores).length === 30, 'deberían entrar 30 jugadores');
  afirmar(p.modo === 'equipos' && p.limite === LIMITE_EQUIPOS_RED, 'modo equipos con su límite');
  const equipos = [0, 0];
  const apariciones = new Set();
  let alternan = true;
  Object.values(p.jugadores).forEach((j, i) => {
    equipos[j.equipo] += 1;
    apariciones.add(j.aparicion);
    if (j.equipo !== i % 2) alternan = false;
  });
  afirmar(equipos[0] === 15 && equipos[1] === 15 && alternan, 'debería haber 15 en cada equipo alternados');
  afirmar(apariciones.size === 30, 'las 30 apariciones deberían ser distintas');
  afirmar(agregarJugadorRed(p, { id: 'p30', nombre: 'EXTRA' }, 200) === null && Object.keys(p.jugadores).length === 30, 'el 31 no debería entrar');
  const recortada = crearPartidaRed({ modo: 'equipos', jugadores: [...treinta, { id: 'p30', nombre: 'EXTRA' }] });
  afirmar(Object.keys(recortada.jugadores).length === 30, 'crearPartidaRed debería recortar a 30');
  const ffa = crearPartidaRed({ jugadores: treinta });
  afirmar(ffa.modo === 'todos' && ffa.limite === LIMITE_RED, 'por defecto todos contra todos a 10');
  afirmar(Object.values(ffa.jugadores).every((j) => j.equipo === null), 'en todos contra todos no hay equipos');
  afirmar(new Set(Object.values(ffa.jugadores).map((j) => j.aparicion)).size === 30, 'la FFA reparte las 30 apariciones');
});

await prueba('en equipos no hay fuego amigo, las bajas suman al equipo y el respawn conserva bando', () => {
  const p = crearPartidaRed({
    modo: 'equipos',
    limite: 2,
    jugadores: [
      { id: 'ana', nombre: 'ANA' },
      { id: 'beto', nombre: 'BETO' },
      { id: 'carla', nombre: 'CARLA' },
    ],
    ahora: 1000,
  });
  afirmar(p.jugadores.ana.equipo === EQUIPO_CIAN && p.jugadores.beto.equipo === EQUIPO_AMBAR && p.jugadores.carla.equipo === EQUIPO_CIAN, 'equipos alternos mal repartidos');
  actualizarPosicionRed(p, 'ana', { x: 0, y: 0.02, z: 10, yaw: 0 });
  actualizarPosicionRed(p, 'carla', { x: 0, y: 0.02, z: 5, yaw: 0 });
  actualizarPosicionRed(p, 'beto', { x: 0, y: 0.02, z: 1, yaw: 0 });
  iniciarPartidaRed(p, 1000);

  let r = registrarDisparoRed(p, 'ana', disparoHacia(p, 'ana', 'beto'), 2000);
  afirmar(r.ok, `el disparo debería salir: ${r.motivo ?? ''}`);
  let ev = avanzar(p, 0.5, 2100);
  afirmar(p.jugadores.carla.vida === p.jugadores.carla.vidaMax, 'la bala debería atravesar a la compañera sin dañarla');
  afirmar(!ev.golpes.some((g) => g.id === 'carla'), 'no debería haber golpe contra la compañera');
  afirmar(ev.golpes.some((g) => g.id === 'beto') && p.jugadores.beto.vida === p.jugadores.beto.vidaMax - 20, 'la bala sí debería dañar al rival');

  p.jugadores.beto.vida = 10;
  r = registrarDisparoRed(p, 'ana', disparoHacia(p, 'ana', 'beto'), 3000);
  afirmar(r.ok, 'el segundo disparo debería salir');
  ev = avanzar(p, 0.5, 3100);
  afirmar(!p.jugadores.beto.vivo && p.jugadores.ana.puntos === 1, 'la baja debería sumar un punto individual');
  afirmar(p.puntosEquipo[0] === 1 && p.puntosEquipo[1] === 0, 'CIAN debería sumar un punto de equipo');
  const baja = ev.bajas[0];
  afirmar(!!baja && baja.equipoAtacante === EQUIPO_CIAN && baja.puntosEquipo[0] === 1 && baja.modo === 'equipos', 'el evento de baja debería llevar el equipo y el marcador');

  const aparicionAntes = p.jugadores.beto.aparicion;
  const resp = avanzar(p, 3, 4000);
  afirmar(p.jugadores.beto.vivo && p.jugadores.beto.equipo === EQUIPO_AMBAR, 'Beto debería volver a su equipo');
  afirmar(p.jugadores.beto.aparicion === (aparicionAntes + 2) % APARICIONES_RED.length, 'el respawn debería avanzar dos apariciones y conservar el bando');
  afirmar(resp.renacimientos.length === 1 && resp.renacimientos[0].equipo === EQUIPO_AMBAR, 'el renacimiento debería avisar del equipo');

  actualizarPosicionRed(p, 'beto', { x: 0, y: 0.02, z: 1, yaw: 0 });
  p.jugadores.beto.vida = 10;
  p.jugadores.beto.proteccion = 0;
  r = registrarDisparoRed(p, 'ana', disparoHacia(p, 'ana', 'beto'), 5000);
  afirmar(r.ok, 'el disparo final debería salir');
  ev = avanzar(p, 0.5, 5100);
  afirmar(p.estado === 'terminada' && p.ganador?.equipo === EQUIPO_CIAN && p.ganador?.nombre === 'CIAN', 'el segundo punto debería ganar para CIAN');
  afirmar(p.puntosEquipo[0] === 2 && p.puntosEquipo[1] === 0, 'el marcador de equipo debería quedar 2-0');
  afirmar(ev.fin?.equipoGanador === EQUIPO_CIAN && ev.fin?.modo === 'equipos' && ev.fin?.limite === 2, 'el fin debería llevar modo, límite y equipo ganador');
});

await prueba('los snapshots de equipos conservan modo, puntos y bando al heredar', () => {
  const p = crearPartidaRed({
    modo: 'equipos',
    jugadores: [
      { id: 'a', nombre: 'A' },
      { id: 'b', nombre: 'B' },
      { id: 'c', nombre: 'C' },
      { id: 'd', nombre: 'D' },
    ],
    ahora: 100,
  });
  p.jugadores.a.puntos = 3;
  p.jugadores.b.puntos = 1;
  p.puntosEquipo = [3, 1];
  p.tiempo = 12.5;
  iniciarPartidaRed(p, 100);
  const snap = serializarPartidaRed(p);
  afirmar(snap.modo === 'equipos' && snap.puntosEquipo[0] === 3 && snap.puntosEquipo[1] === 1, 'el snapshot debería llevar modo y puntos de equipo');
  afirmar(snap.jugadores.find((j) => j.id === 'b')?.equipo === EQUIPO_AMBAR, 'el snapshot debería llevar el bando');
  const h = partidaDesdeSnapshotRed(snap, { ahora: 500 });
  afirmar(h.modo === 'equipos' && h.puntosEquipo[0] === 3 && h.puntosEquipo[1] === 1 && h.limite === LIMITE_EQUIPOS_RED, 'la herencia debería conservar modo y marcador');
  afirmar(h.jugadores.b.equipo === EQUIPO_AMBAR && h.jugadores.d.equipo === EQUIPO_AMBAR && h.jugadores.c.equipo === EQUIPO_CIAN, 'la herencia debería conservar los bandos');
  const resumen = resumenJugadorRed(h, 'b');
  afirmar(resumen.modo === 'equipos' && resumen.equipo === EQUIPO_AMBAR && resumen.puntosEquipo[0] === 3, 'el resumen debería incluir el equipo');
  afirmar(crearEntradaRankingRed(h, 'a', { ahora: 9 }).puntos === 3, 'el ranking debería conservar los puntos individuales');
  h.jugadores.b.vivo = false;
  h.jugadores.b.vida = 0;
  h.jugadores.b.respawnEn = 0;
  const ev = pasoPartidaRed(h, 1 / 120, { ahora: 600 });
  afirmar(ev.renacimientos.length === 1 && ev.renacimientos[0].equipo === EQUIPO_AMBAR && h.jugadores.b.equipo === EQUIPO_AMBAR, 'el renacer heredado debería conservar el equipo');
});

console.log('Vecindario');

await prueba('el Vecindario ofrece 30 apariciones libres, 15 por bando y estructura completa', () => {
  afirmar(
    MAPAS_RED.distrito?.nombre === 'DISTRITO 09' &&
      MAPAS_RED.vecindario?.nombre === 'VECINDARIO' &&
      normalizarMapaRed(' VECINDARIO ') === 'vecindario' &&
      normalizarMapaRed('otro') === 'distrito' &&
      MAPAS_RED.vecindario.descripcion.length > 20,
    'los mapas deberían normalizarse a distrito o vecindario'
  );
  afirmar(
    APARICIONES_VECINDARIO.length === 30 &&
      APARICIONES_EQUIPO_VECINDARIO[0].length === 15 &&
      APARICIONES_EQUIPO_VECINDARIO[1].length === 15 &&
      new Set(APARICIONES_VECINDARIO.map((a) => `${a.x},${a.z}`)).size === 30 &&
      APARICIONES_VECINDARIO.every((a, i) => a.equipo === i % 2),
    'el Vecindario debería tener 30 apariciones alternas (15 por equipo)'
  );
  const suelo = VECINDARIO.find((c) => c.tipo === 'suelo');
  const ancho = suelo.max[0] - suelo.min[0];
  const fondo = suelo.max[2] - suelo.min[2];
  afirmar(
    ancho === 120 && fondo === 120 &&
      LIMITES_VECINDARIO.ancho === 120 &&
      LIMITES_VECINDARIO.fondo === 120,
    `el Vecindario debería medir 120×120 (${ancho}×${fondo})`
  );
  for (const [i, a] of APARICIONES_VECINDARIO.entries()) {
    afirmar(
      a.x >= -58 && a.x <= 58 && a.z >= -58 && a.z <= 58,
      `aparición ${i} dentro de los límites del Vecindario`
    );
    const obstaculo = VECINDARIO.find(
      (c) =>
        c.tipo !== 'suelo' &&
        c.min[1] < a.y + 1.7 &&
        c.max[1] > a.y &&
        a.x > c.min[0] - 0.35 &&
        a.x < c.max[0] + 0.35 &&
        a.z > c.min[2] - 0.35 &&
        a.z < c.max[2] + 0.35
    );
    afirmar(!obstaculo, `aparición ${i} (${a.x},${a.z}) libre de obstáculos (${obstaculo?.nombre})`);
  }
  const cuenta = (tipo) => VECINDARIO.filter((c) => c.tipo === tipo).length;
  afirmar(
    cuenta('casa') === 10 &&
      cuenta('coche') === 4 &&
      cuenta('arbol') >= 20 &&
      cuenta('valla') >= 12 &&
      cuenta('seto') === 8 &&
      cuenta('fuente') === 1 &&
      cuenta('gazebo') === 1 &&
      cuenta('juegos') >= 10 &&
      cuenta('banco') === 8 &&
      cuenta('farola') === 12 &&
      cuenta('pod') === 10 &&
      cuenta('barrera') === 12 &&
      cuenta('cajas') === 8 &&
      cuenta('jardinera') === 8 &&
      cuenta('kiosko') === 4 &&
      VECINDARIO.length >= 150,
    `faltan elementos del Vecindario (casas ${cuenta('casa')}, árboles ${cuenta('arbol')}, juegos ${cuenta('juegos')}, cajas ${VECINDARIO.length})`
  );
});

await prueba('la partida en red conserva el mapa y usa las apariciones del Vecindario', () => {
  afirmar(
    aparicionesDeMapa('vecindario') === APARICIONES_VECINDARIO &&
      aparicionesDeMapa('distrito') === APARICIONES_RED,
    'cada mapa debería usar su lista de apariciones'
  );
  const jugadores = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}`, nombre: `UNIDAD-${i}` }));
  const partida = crearPartidaRed({ mapa: 'vecindario', modo: 'equipos', jugadores });
  afirmar(
    partida.mapa === 'vecindario' &&
      partida.jugadores.p0.aparicion === 0 &&
      partida.jugadores.p1.aparicion === 1 &&
      partida.jugadores.p2.aparicion === 2 &&
      partida.jugadores.p3.aparicion === 3 &&
      partida.jugadores.p0.equipo === EQUIPO_CIAN &&
      partida.jugadores.p1.equipo === EQUIPO_AMBAR,
    'la partida del Vecindario debería repartir apariciones y bandos'
  );
  const snapshot = serializarPartidaRed(partida);
  afirmar(snapshot.mapa === 'vecindario', 'el snapshot debería incluir el mapa');
  const heredada = partidaDesdeSnapshotRed(snapshot);
  afirmar(
    heredada.mapa === 'vecindario' &&
      heredada.jugadores.p1.aparicion === 1 &&
      heredada.jugadores.p1.equipo === EQUIPO_AMBAR,
    'al heredar el anfitrión se conserva el mapa del Vecindario'
  );
  const porDefecto = crearPartidaRed({ jugadores });
  afirmar(porDefecto.mapa === 'distrito', 'sin mapa explícito debería usarse el Distrito 09');
});

console.log('Ejecuciones');

await prueba('las ejecuciones exigen cercanía y espalda o vida baja', () => {
  const victima = { id: 'v', x: 0, y: 0, z: 0, yaw: 0, vida: 100, vidaMax: 100, vivo: true };
  const detras = { id: 'a', x: 0, y: 0, z: 1.5, yaw: Math.PI };
  const delante = { id: 'a', x: 0, y: 0, z: -1.5, yaw: 0 };
  const lejos = { id: 'a', x: 0, y: 0, z: 4, yaw: 0 };
  afirmar(esPorDetras(detras, victima) && !esPorDetras(delante, victima), 'detrás sí, delante no');
  afirmar(victimaEjecutable(detras, victima), 'por detrás se puede ejecutar aunque esté sano');
  afirmar(!victimaEjecutable(delante, victima), 'de frente y sano no se puede');
  afirmar(!victimaEjecutable(lejos, victima), 'demasiado lejos no se puede');
  const herida = { ...victima, id: 'v2', vida: 40 };
  afirmar(victimaEjecutable(delante, herida), 'herido por debajo del 45 % se puede desde cualquier lado');
  afirmar(!victimaEjecutable(detras, { ...victima, vivo: false }), 'un muerto no se ejecuta');
  afirmar(!victimaEjecutable(detras, { ...victima, proteccion: 0.8 }), 'la protección al reaparecer lo impide');
  afirmar(EJECUCION.alcance >= 2 && EJECUCION.umbralVida === 0.45, 'parámetros de ejecución razonables');
  const elegido = elegirObjetivoEjecucion(detras, [
    { ...victima, id: 'lejos', z: 0 },
    herida,
  ]);
  afirmar(!!elegido, 'debería elegir un objetivo válido');
  const f0 = faseEjecucion(0);
  const fMedia = faseEjecucion(0.7);
  const fFin = faseEjecucion(EJECUCION.duracion + 1);
  afirmar(
    f0.nombre === 'acercar' && !f0.impacto && fMedia.impacto && fFin.terminada && fFin.progreso === 1,
    'las fases de la ejecución avanzan e impactan a mitad'
  );
});

await prueba('la ejecución en red valida, remata y respeta recarga y bando', () => {
  const jugadores = [
    { id: 'ana', nombre: 'ANA' },
    { id: 'beto', nombre: 'BETO' },
    { id: 'caro', nombre: 'CARO' },
  ];
  const partida = crearPartidaRed({ modo: 'todos', jugadores });
  iniciarPartidaRed(partida, 1000);
  actualizarPosicionRed(partida, 'ana', { x: 0, y: 0, z: 1.5, yaw: 0 });
  actualizarPosicionRed(partida, 'beto', { x: 0, y: 0, z: 0, yaw: 0 });
  actualizarPosicionRed(partida, 'caro', { x: 0, y: 0, z: 30, yaw: 0 });
  const front = crearPartidaRed({ modo: 'todos', jugadores });
  iniciarPartidaRed(front, 1000);
  actualizarPosicionRed(front, 'ana', { x: 0, y: 0, z: -1.5, yaw: 0 });
  actualizarPosicionRed(front, 'beto', { x: 0, y: 0, z: 0, yaw: 0 });
  afirmar(
    ejecutarJugadorRed(front, 'ana', 'beto', { ahora: 2000 }).ok === false,
    'de frente y con vida completa no debería permitir ejecutar'
  );
  const r1 = ejecutarJugadorRed(partida, 'ana', 'beto', { ahora: 5000 });
  afirmar(
    r1.ok && r1.eventos.bajas.length === 1 && r1.eventos.bajas[0].ejecucion === true &&
      partida.jugadores.ana.puntos === 1 && partida.jugadores.beto.vivo === false &&
      partida.jugadores.beto.muertes === 1 && r1.eventos.bajas[0].puntos === 1,
    'la ejecución por la espalda remata y anota la baja'
  );
  actualizarPosicionRed(partida, 'caro', { x: 0, y: 0, z: 1.2, yaw: 0 });
  const r2 = ejecutarJugadorRed(partida, 'ana', 'caro', { ahora: 5500 });
  afirmar(r2.ok === false, 'la ejecución debería entrar en recarga');
  const r3 = ejecutarJugadorRed(partida, 'ana', 'caro', { ahora: 5000 + EJECUCION.recarga * 1000 + 10 });
  afirmar(r3.ok === true && partida.jugadores.ana.puntos === 2, 'tras la recarga se puede volver a ejecutar');

  const equipos = crearPartidaRed({ modo: 'equipos', jugadores });
  iniciarPartidaRed(equipos, 1000);
  actualizarPosicionRed(equipos, 'ana', { x: 0, y: 0, z: 1.5, yaw: 0 });
  actualizarPosicionRed(equipos, 'caro', { x: 0, y: 0, z: 0, yaw: 0 });
  afirmar(
    equipos.jugadores.ana.equipo === equipos.jugadores.caro.equipo &&
      ejecutarJugadorRed(equipos, 'ana', 'caro', { ahora: 2000 }).ok === false,
    'en equipos no se ejecuta a un compañero'
  );
});

console.log('Clases y camuflajes en red');

await prueba('la partida red crea y conserva clase, vida y camuflaje', () => {
  const p = crearPartidaRed({
    limite: LIMITE_RED,
    jugadores: [
      { id: 'ana', nombre: 'ANA', clase: 'pesada', camuflaje: 'magma' },
      { id: 'beto', nombre: 'BETO', clase: 'explorador', camuflaje: 'bosque' },
      { id: 'carla', nombre: 'CARLA', clase: 'inventada', camuflaje: 'nope' },
    ],
    ahora: 1000,
  });
  afirmar(p.jugadores.ana.clase === 'pesada' && p.jugadores.ana.camuflaje === 'magma', 'Ana conserva pesada/magma');
  afirmar(p.jugadores.ana.vidaMax === 140 && p.jugadores.ana.vida === 140, 'Pesada entra con 140 de vida');
  afirmar(p.jugadores.beto.clase === 'explorador' && p.jugadores.beto.camuflaje === 'bosque', 'Beto conserva explorador/bosque');
  afirmar(p.jugadores.beto.vidaMax === 85 && p.jugadores.beto.vida === 85, 'Explorador entra con 85 de vida');
  afirmar(p.jugadores.carla.clase === 'asalto' && p.jugadores.carla.camuflaje === 'chispa', 'lo inválido se normaliza');

  p.jugadores.ana.vida = 60;
  const snapshot = serializarPartidaRed(p);
  const porId = Object.fromEntries(snapshot.jugadores.map((j) => [j.id, j]));
  afirmar(porId.ana.clase === 'pesada' && porId.ana.camuflaje === 'magma', 'el snapshot serializa clase y camuflaje');
  afirmar(porId.ana.vidaMax === 140 && porId.ana.vida === 60, 'el snapshot conserva vida y vidaMax de la clase');
  const heredada = partidaDesdeSnapshotRed(snapshot, { ahora: 9000 });
  afirmar(heredada.jugadores.ana.clase === 'pesada' && heredada.jugadores.ana.camuflaje === 'magma', 'la herencia conserva clase y camuflaje');
  afirmar(heredada.jugadores.ana.vidaMax === 140 && heredada.jugadores.ana.vida === 60, 'la herencia conserva la vida de la clase');
  afirmar(heredada.jugadores.beto.vidaMax === 85, 'la herencia conserva la vida del explorador');
});

await prueba('la cadencia del host depende de la clase del jugador', () => {
  const p = crearPartidaRed({
    limite: LIMITE_RED,
    jugadores: [
      { id: 'ana', nombre: 'ANA', clase: 'asalto' },
      { id: 'beto', nombre: 'BETO', clase: 'explorador' },
      { id: 'carla', nombre: 'CARLA', clase: 'pesada' },
    ],
    ahora: 1000,
  });
  actualizarPosicionRed(p, 'ana', { x: 0, y: 0.02, z: 18, yaw: 0 });
  actualizarPosicionRed(p, 'beto', { x: 1, y: 0.02, z: 18, yaw: 0 });
  actualizarPosicionRed(p, 'carla', { x: -1, y: 0.02, z: 18, yaw: 0 });
  iniciarPartidaRed(p, 1000);
  const disparoAna = disparoDeAna();
  const disparoBeto = { ...disparoDeAna(), x: 1 };
  const disparoCarla = { ...disparoDeAna(), x: -1 };

  afirmar(registrarDisparoRed(p, 'ana', disparoAna, 2000).ok, 'Asalto dispara en t=2000');
  afirmar(registrarDisparoRed(p, 'beto', disparoBeto, 2000).ok, 'Explorador dispara en t=2000');
  afirmar(registrarDisparoRed(p, 'carla', disparoCarla, 2000).ok, 'Pesada dispara en t=2000');

  // El host tolera un 20% de margen sobre el intervalo de la clase:
  // Asalto (117.6 ms) valida desde 94.1 ms; Explorador (106.9 ms) desde 85.6;
  // Pesada (133.7 ms) desde 107.0. A 90 ms solo el Explorador puede repetir.
  afirmar(!validarDisparoRed(p, 'ana', disparoAna, 2090).ok, 'Asalto no recarga a 90 ms');
  afirmar(validarDisparoRed(p, 'beto', disparoBeto, 2090).ok, 'Explorador ya recarga a 90 ms');
  afirmar(!validarDisparoRed(p, 'carla', disparoCarla, 2090).ok, 'Pesada no recarga a 90 ms');

  // A 100 ms: Asalto ya puede, Pesada todavía no.
  afirmar(validarDisparoRed(p, 'ana', disparoAna, 2100).ok, 'Asalto recarga a 100 ms');
  afirmar(!validarDisparoRed(p, 'carla', disparoCarla, 2100).ok, 'Pesada no recarga a 100 ms');
  afirmar(validarDisparoRed(p, 'carla', disparoCarla, 2110).ok, 'Pesada recarga a 110 ms');
});

await prueba('el blindaje de la clase reduce el daño en la partida red', () => {
  const p = crearPartidaRed({
    limite: LIMITE_RED,
    jugadores: [
      { id: 'ana', nombre: 'ANA', clase: 'asalto' },
      { id: 'beto', nombre: 'BETO', clase: 'pesada' },
    ],
    ahora: 1000,
  });
  actualizarPosicionRed(p, 'ana', { x: 0, y: 0.02, z: 18, yaw: 0 });
  actualizarPosicionRed(p, 'beto', { x: 0, y: 0.02, z: 12, yaw: 0 });
  iniciarPartidaRed(p, 1000);
  const r = registrarDisparoRed(p, 'ana', disparoDeAna(), 2000);
  afirmar(r.ok, 'el disparo de Ana sale');
  const eventos = avanzar(p, 0.5, 2100);
  const golpe = eventos.golpes.find((g) => g.id === 'beto');
  afirmar(!!golpe, 'el golpe debería llegar a Beto');
  afirmar(golpe.dano === 16, `Pesada debería recibir 16 de daño, recibe ${golpe.dano}`);
  afirmar(p.jugadores.beto.vida === 124, `Beto debería quedar con 124 de vida, queda ${p.jugadores.beto.vida}`);
  afirmar(golpe.vida === 124, 'el evento de golpe lleva la vida restante');
});

await prueba('el host usa el arma de la dotación que indica el tiro', () => {
  const conSecundaria = partidaDeDos();
  const r = registrarDisparoRed(conSecundaria, 'ana', { ...disparoDeAna(), armaId: 'k9' }, 2000);
  afirmar(r.ok && r.bala.armaId === 'k9' && r.bala.dano === 24, `P-9 debería hacer 24 de daño: ${JSON.stringify(r)}`);
  const eventos = avanzar(conSecundaria, 0.5, 2100);
  const golpe = eventos.golpes.find((g) => g.id === 'beto');
  afirmar(!!golpe && golpe.dano === 24 && conSecundaria.jugadores.beto.vida === 76, 'la bala de P-9 baja 24 de vida');

  const conPrimaria = partidaDeDos();
  const r2 = registrarDisparoRed(conPrimaria, 'ana', { ...disparoDeAna(), armaId: 'titan12' }, 2000);
  // titan12 no es arma de asalto: el host cae a la primaria de la clase (vk7).
  afirmar(r2.ok && r2.bala.armaId === 'vk7' && r2.bala.dano === 20, 'un arma fuera de la dotación cae a la primaria');
  const eventos2 = avanzar(conPrimaria, 0.5, 2100);
  const golpe2 = eventos2.golpes.find((g) => g.id === 'beto');
  afirmar(!!golpe2 && golpe2.dano === 20 && conPrimaria.jugadores.beto.vida === 80, 'la primaria de asalto hace 20');

  const pesada = crearPartidaRed({
    limite: LIMITE_RED,
    jugadores: [
      { id: 'ana', nombre: 'ANA', clase: 'pesada' },
      { id: 'beto', nombre: 'BETO', clase: 'asalto' },
    ],
    ahora: 1000,
  });
  actualizarPosicionRed(pesada, 'ana', { x: 0, y: 0.02, z: 18, yaw: 0 });
  actualizarPosicionRed(pesada, 'beto', { x: 0, y: 0.02, z: 12, yaw: 0 });
  iniciarPartidaRed(pesada, 1000);
  const r3 = registrarDisparoRed(pesada, 'ana', { ...disparoDeAna(), armaId: 'titan12' }, 2000);
  afirmar(r3.ok && r3.bala.armaId === 'titan12' && Math.abs(r3.bala.dano - 28.35) < 1e-9, `Titán-12 pesada debería hacer 28.35: ${r3.bala?.dano}`);
  const eventos3 = avanzar(pesada, 0.5, 2100);
  const golpe3 = eventos3.golpes.find((g) => g.id === 'beto');
  afirmar(!!golpe3 && Math.abs(golpe3.dano - 28.35) < 1e-9 && Math.abs(pesada.jugadores.beto.vida - 71.65) < 1e-9, 'la primaria de pesada hace 28.35 a asalto');

  const viejo = partidaDeDos();
  const r4 = registrarDisparoRed(viejo, 'ana', disparoDeAna(), 2000);
  afirmar(r4.ok && r4.bala.dano === 20 && r4.bala.armaId === 'vk7', 'un tiro sin armaId conserva el fusil de clase');
});

await prueba('la sala local propaga clase y camuflaje', async () => {
  const salaA = crearSalaLocal({
    codigo: 'CLSX',
    nombre: 'UNIDAD-AAA',
    clase: 'rara',
    camuflaje: 'nope',
  });
  afirmar(salaA.yo.clase === 'asalto' && salaA.yo.camuflaje === 'chispa', 'la sala normaliza clase y camuflaje iniciales');
  salaA.salir();

  const a = crearSalaLocal({
    codigo: 'CLAS',
    nombre: 'UNIDAD-AAA',
    clase: 'pesada',
    camuflaje: 'magma',
  });
  const b = crearSalaLocal({ codigo: 'CLAS', nombre: 'UNIDAD-BBB' });
  try {
    a.entrar();
    b.entrar();
    await esperar(250);
    const vistaA = b.jugadores.find((j) => j.nombre === 'UNIDAD-AAA');
    afirmar(!!vistaA, 'B debería ver a A');
    afirmar(vistaA.clase === 'pesada' && vistaA.camuflaje === 'magma', 'B ve la clase y camuflaje de A');
    const host = a.anfitrion.id === a.yo.id ? a : b;
    afirmar(
      a.anfitrion.clase === host.yo.clase && a.anfitrion.camuflaje === host.yo.camuflaje,
      'el anfitrión expone la clase y el camuflaje de quien preside'
    );

    a.cambiarAspecto({ clase: 'explorador', camuflaje: 'bosque' });
    await esperar(200);
    const vistaNueva = b.jugadores.find((j) => j.nombre === 'UNIDAD-AAA');
    afirmar(vistaNueva.clase === 'explorador' && vistaNueva.camuflaje === 'bosque', 'B recibe el cambio de aspecto');
    afirmar(a.yo.clase === 'explorador' && a.yo.camuflaje === 'bosque', 'A actualiza su propio aspecto');
  } finally {
    a.salir();
    b.salir();
  }
});

await prueba('la sala local sincroniza el modo y solo el anfitrión lo cambia', async () => {
  const eventosB = [];
  const a = crearSalaLocal({ codigo: 'MODX', nombre: 'UNIDAD-AAA' });
  await esperar(5);
  const b = crearSalaLocal({
    codigo: 'MODX',
    nombre: 'UNIDAD-BBB',
    alEvento: (e) => eventosB.push(e),
  });
  try {
    a.entrar();
    b.entrar();
    await esperar(250);
    afirmar(a.esAnfitrion && !b.esAnfitrion, 'A debería ser el anfitrión');
    afirmar(a.modo === 'todos' && b.modo === 'todos', 'la sala debería empezar en todos contra todos');
    afirmar(b.cambiarModo('equipos') === false, 'un invitado no debería poder cambiar el modo');
    await esperar(80);
    afirmar(a.modo === 'todos' && b.modo === 'todos', 'el intento del invitado no debería cambiar nada');

    afirmar(a.cambiarModo('equipos') === true, 'el anfitrión debería poder cambiar a equipos');
    await esperar(220);
    afirmar(a.modo === 'equipos' && b.modo === 'equipos', 'B debería recibir el modo equipos');

    a.iniciarPartida({ limite: 20, inicio: 5000, modo: 'equipos' });
    await esperar(120);
    const inicio = eventosB.find((e) => e.tipo === 'empezar');
    afirmar(!!inicio && inicio.modo === 'equipos' && inicio.limite === 20, 'el evento de inicio debería llevar el modo y el límite');

    a.salir();
    await esperar(250);
    afirmar(b.esAnfitrion, 'B debería heredar el anfitrión');
    afirmar(b.cambiarModo('todos') === true && b.modo === 'todos', 'el nuevo anfitrión debería poder cambiar el modo');
  } finally {
    a.salir();
    b.salir();
  }
});

console.log('Ranking');

await prueba('ordena por puntos, muertes y duración', () => {
  const lista = ordenarRanking([
    { nombre: 'C', puntos: 5, muertes: 2, duracion: 30 },
    { nombre: 'A', puntos: 5, muertes: 1, duracion: 30 },
    { nombre: 'B', puntos: 8, muertes: 9, duracion: 10 },
  ]);
  afirmar(lista[0].nombre === 'B', 'debería ganar el que más puntos tiene');
  afirmar(lista[1].nombre === 'A', 'a igualdad de puntos, menos muertes');
  afirmar(puestoEnRanking(lista, 'C') === 3, 'C debería quedar tercero');
});

await prueba('el ranking local persiste y ordena en un almacén', () => {
  const memoria = new Map();
  const almacen = {
    getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
    setItem: (k, v) => memoria.set(k, v),
    removeItem: (k) => memoria.delete(k),
  };
  const ranking = crearRankingLocal({ almacen });
  ranking.anotar({ nombre: 'B', puntos: 3, muertes: 2, limite: 10, duracion: 20 });
  ranking.anotar({ nombre: 'A', puntos: 10, muertes: 0, limite: 10, duracion: 12 });
  const lista = ranking.leer();
  afirmar(lista.length === 2, 'deberían quedar dos entradas');
  afirmar(lista[0].nombre === 'A' && lista[0].puntos === 10, 'el ganador debería ir primero');
  ranking.limpiar();
  afirmar(ranking.leer().length === 0, 'limpiar debería vaciar el ranking');
});

await prueba('el adaptador Supabase se configura sin conectarse', () => {
  configurarSupabase(null);
  afirmar(!haySupabase(), 'sin configuración no hay Supabase');
  configurarSupabase({ url: 'https://ejemplo.supabase.co', anonKey: 'anon' });
  afirmar(haySupabase(), 'con url y anonKey hay Supabase');
  afirmar(!puedeEscribirSupabase(), 'sin sesión no se puede escribir');
  configurarSupabase({
    url: 'https://ejemplo.supabase.co',
    anonKey: 'anon',
    accessToken: 'token',
    userId: 'uuid',
  });
  afirmar(puedeEscribirSupabase(), 'con sesión sí se puede escribir');
  configurarSupabase(null);
});

await prueba('normaliza valores raros sin romper el ranking', () => {
  const e = normalizarEntradaRanking({ nombre: '  ', puntos: -3, muertes: 'x', limite: 0, duracion: -1 });
  afirmar(e.nombre === 'UNIDAD', 'debería poner un nombre por defecto');
  afirmar(e.puntos === 0 && e.muertes === 0 && e.limite === 10 && e.duracion === 0, 'debería recortar los valores');
});

console.log('Herencia de anfitrión en la sala local');

await prueba('si se va el anfitrión, el siguiente hereda y puede enviar estado', async () => {
  const eventosB = [];
  const eventosC = [];
  const a = crearSalaLocal({ codigo: 'HOST', nombre: 'A' });
  await esperar(5);
  const b = crearSalaLocal({
    codigo: 'HOST',
    nombre: 'B',
    alEvento: (e) => eventosB.push(e),
  });
  await esperar(5);
  const c = crearSalaLocal({
    codigo: 'HOST',
    nombre: 'C',
    alEvento: (e) => eventosC.push(e),
  });

  try {
    a.entrar();
    b.entrar();
    c.entrar();
    await esperar(250);
    afirmar(a.esAnfitrion && !b.esAnfitrion && !c.esAnfitrion, 'A debería ser el anfitrión');

    a.salir();
    await esperar(250);
    afirmar(!a.esAnfitrion, 'A ya no está');
    afirmar(b.esAnfitrion && !c.esAnfitrion, 'B debería heredar el anfitrión');

    b.enviarPartida({ estado: 'jugando', jugadores: [{ id: 'b', puntos: 3 }] });
    c.enviarDisparo({ x: 1, y: 2, z: 3, dir: { x: 0, y: 0, z: -1 } });
    await esperar(150);
    afirmar(
      eventosC.some((e) => e.tipo === 'partida' && e.snapshot?.estado === 'jugando'),
      'C debería recibir el estado del nuevo anfitrión'
    );
    afirmar(
      eventosB.some((e) => e.tipo === 'disparo'),
      'el nuevo anfitrión debería recibir los disparos de C'
    );
  } finally {
    a.salir();
    b.salir();
    c.salir();
  }
});

await prueba('el host aplica el escudo cinético frontal sincronizado y respeta la espalda', () => {
  const p = crearPartidaRed({
    limite: 10,
    jugadores: [
      { id: 'ana', nombre: 'ANA' },
      { id: 'beto', nombre: 'BETO', clase: 'pesada' },
    ],
    ahora: 1000,
  });
  actualizarPosicionRed(p, 'ana', { x: 0, y: 0.02, z: 18, yaw: 0 });
  // Beto es Pesada y mira hacia el sur (yaw PI), de frente a Ana, con el escudo desplegado.
  actualizarPosicionRed(p, 'beto', { x: 0, y: 0.02, z: 12, yaw: Math.PI, escudo: 55 });
  iniciarPartidaRed(p, 1000);

  let r = registrarDisparoRed(p, 'ana', disparoHacia(p, 'ana', 'beto'), 2000);
  afirmar(r.ok, `el disparo frontal debería salir: ${r.motivo ?? ''}`);
  let ev = avanzar(p, 0.6, 2100);
  const golpe = ev.golpes.find((g) => g.id === 'beto' && g.tipo === 'entidad');
  afirmar(!!golpe && golpe.absorbido > 0 && golpe.dano === 0, 'el escudo frontal debería absorber el disparo');
  afirmar(p.jugadores.beto.vida === p.jugadores.beto.vidaMax, 'Beto no debería perder vida con el escudo');
  afirmar(p.jugadores.beto.escudo === 55 - golpe.absorbido, 'el escudo restante debería descontarse');

  // Mismo disparo con Beto de espaldas (yaw 0): el escudo no debe absorber.
  p.jugadores.beto.vida = p.jugadores.beto.vidaMax;
  actualizarPosicionRed(p, 'beto', { x: 0, y: 0.02, z: 12, yaw: 0, escudo: 55 });
  r = registrarDisparoRed(p, 'ana', disparoHacia(p, 'ana', 'beto'), 3000);
  afirmar(r.ok, `el disparo por la espalda debería salir: ${r.motivo ?? ''}`);
  ev = avanzar(p, 0.6, 3100);
  const porDetras = ev.golpes.find((g) => g.id === 'beto' && g.tipo === 'entidad');
  afirmar(!!porDetras && !porDetras.absorbido && porDetras.dano > 0, 'por la espalda el escudo no debería absorber');
  afirmar(p.jugadores.beto.vida < p.jugadores.beto.vidaMax, 'el impacto por la espalda debería dañar');
  afirmar(p.jugadores.beto.escudo === 55, 'el escudo debería seguir intacto tras un golpe por la espalda');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de red pasan.');
