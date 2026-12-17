// Pruebas de la partida en red y del ranking, sin navegador: `npm run pruebas`.
import {
  LIMITE_RED,
  VIDA_RED,
  crearPartidaRed,
  iniciarPartidaRed,
  actualizarPosicionRed,
  registrarDisparoRed,
  validarDisparoRed,
  pasoPartidaRed,
  serializarPartidaRed,
  partidaDesdeSnapshotRed,
  resumenJugadorRed,
  crearEntradaRankingRed,
} from '../src/logic/partidaRed.js';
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

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de red pasan.');
