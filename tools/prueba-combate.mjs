// Pruebas de combate y misiones 2-5, sin navegador: `npm run pruebas`.
import { crearMapa, crearEstado, paso } from '../src/logic/movimiento.js';
import { crearMision, pasoMision, anotarPunto } from '../src/logic/mision.js';
import {
  crearBot,
  pasoBot,
  hayLineaDeVision,
  danoEfectivoBot,
  reaccionarGolpeBot,
} from '../src/logic/bots.js';
import {
  ARMAS,
  crearProyectil,
  avanzarProyectiles,
  direccionDesdeAngulos,
} from '../src/logic/proyectiles.js';
import { CAJAS } from '../src/mundo/arena1.js';
import { CAMPANA } from '../src/mundo/campana.js';
import { CIUDAD, APARICIONES_RED } from '../src/mundo/ciudad.js';

const mapa = crearMapa(CAJAS);
const FIXED = 1 / 120;

let fallos = 0;
function afirmar(cond, msg) {
  if (!cond) throw new Error(msg);
}
function prueba(nombre, fn) {
  try {
    fn();
    console.log(`  ok  ${nombre}`);
  } catch (err) {
    fallos += 1;
    console.log(`FALLO ${nombre} — ${err.message}`);
  }
}

// Avanza las balas hasta que impacten o mueran.
function avanzarHastaImpacto(balas, objetivos, ticks = 120, cajas = mapa.cajas) {
  let activas = balas;
  const golpes = [];
  for (let i = 0; i < ticks && activas.length; i++) {
    const r = avanzarProyectiles(activas, { cajas, objetivos }, FIXED);
    activas = r.proyectiles;
    golpes.push(...r.golpes);
  }
  return { proyectiles: activas, golpes };
}

console.log('Proyectiles');

prueba('la dirección sale de yaw y pitch', () => {
  const d = direccionDesdeAngulos(0, 0);
  afirmar(Math.abs(d.x) < 1e-9 && Math.abs(d.y) < 1e-9 && Math.abs(d.z + 1) < 1e-9, 'yaw 0 debería mirar a -z');
  const arriba = direccionDesdeAngulos(0, 0.5);
  afirmar(arriba.y > 0.4, 'pitch positivo debería mirar arriba');
});

prueba('una bala contra una pared no la atraviesa', () => {
  const muro = crearMapa([{ min: [-10, -2, -10], max: [10, 0, 10] }, { min: [-1, 0, -6], max: [1, 6, -5] }]);
  let p = crearProyectil(0, 1.5, 0, { x: 0, y: 0, z: -1 }, ARMAS.rifle, 'jugador');
  let golpes = [];
  let activas = [p];
  for (let i = 0; i < 120 && activas.length; i++) {
    const r = avanzarProyectiles(activas, { cajas: muro.cajas, objetivos: [] }, FIXED);
    activas = r.proyectiles;
    golpes.push(...r.golpes);
  }
  afirmar(golpes.length === 1, 'debería impactar una vez');
  afirmar(golpes[0].tipo === 'pared', 'el golpe debería ser de pared');
  afirmar(golpes[0].z > -5.1, `impacto demasiado atrás: z=${golpes[0].z.toFixed(2)}`);
});

prueba('una bala daña a un bot (dos impactos)', () => {
  const objetivo = { id: 'bot0', x: 0, y: 0, z: -6, altura: 1.7, vivo: true };
  const p1 = crearProyectil(0, 1.4, 0, { x: 0, y: 0, z: -1 }, ARMAS.rifle, 'jugador');
  const r1 = avanzarHastaImpacto([p1], [objetivo], 120, []);
  afirmar(r1.golpes.length === 1 && r1.golpes[0].id === 'bot0', 'la primera bala debería dar al bot');

  const p2 = crearProyectil(0, 1.4, 0, { x: 0, y: 0, z: -1 }, ARMAS.rifle, 'jugador');
  const r2 = avanzarHastaImpacto([p2], [objetivo], 120, []);
  afirmar(r2.golpes.length === 1 && r2.golpes[0].dano === ARMAS.rifle.dano, 'la segunda bala también');
});

prueba('el bot apunta y acierta a un jugador quieto', () => {
  const bot = crearBot('bot0', 0, 0, 13.5, { error: 0, semilla: 7 });
  bot.enfriamiento = 0; // el bot espera medio segundo antes del primer disparo
  const jugadorQuieto = { x: 0, y: 0, z: 18, vida: 100 };
  const decision = pasoBot(bot, jugadorQuieto, mapa, ARMAS.rifle, FIXED);
  afirmar(decision.disparo, 'debería decidir disparar');
  const d = direccionDesdeAngulos(decision.disparo.yaw, decision.disparo.pitch);
  const bala = crearProyectil(decision.disparo.x, decision.disparo.y, decision.disparo.z, d, ARMAS.rifle, 'bot0');
  const r = avanzarHastaImpacto([bala], [{ id: 'jugador', x: 0, y: 0, z: 18, altura: 1.7, vivo: true }]);
  afirmar(r.golpes.some((g) => g.id === 'jugador'), 'la bala del bot debería dar al jugador');
});

console.log('Misiones 2 y 3');

prueba('misión eliminar: completa al caer el único bot', () => {
  const cfg = CAMPANA[1];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  const bots = cfg.bots.map((b, i) => crearBot(`bot${i}`, b.x, b.y, b.z, b));
  const estado = crearEstado(0, 0.02, 18);
  afirmar(pasoMision(estado, m, FIXED, { bots }) === null, 'no debería completarse al empezar');
  bots[0].vivo = false;
  afirmar(pasoMision(estado, m, FIXED, { bots }) === 'completa', 'debería completarse al morir el bot');
  afirmar(m.completa, 'la misión debería quedar completa');
});

prueba('misión sobrevivir: completa al llegar a los 45 s', () => {
  const cfg = CAMPANA[2];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  const bots = cfg.bots.map((b, i) => crearBot(`bot${i}`, b.x, b.y, b.z, b));
  const estado = crearEstado(0, 0.02, 18);
  let evento = null;
  while (evento !== 'completa' && m.tiempo < 60) {
    evento = pasoMision(estado, m, FIXED, { bots });
  }
  afirmar(evento === 'completa', 'debería completarse');
  afirmar(Math.abs(m.tiempo - 45) < 0.1, `tiempo ${m.tiempo.toFixed(2)}`);
});

console.log('Partidas por puntos');

prueba('misión 4: cada baja suma y la décima decide', () => {
  const cfg = CAMPANA[3];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  const estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z);
  afirmar(m.puntosJugador === 0 && m.puntosRival === 0, 'empieza 0-0');
  for (let i = 0; i < 9; i++) {
    afirmar(anotarPunto(m, 'jugador') === false, `no debería acabar en la baja ${i + 1}`);
  }
  afirmar(anotarPunto(m, 'jugador') === true, 'la décima baja debería decidir');
  afirmar(pasoMision(estado, m, FIXED, { bots: [] }) === 'completa', 'debería completarse');
  afirmar(m.completa && m.ganada, 'victoria del jugador');
  afirmar(m.puntosJugador === 10 && m.puntosRival === 0, 'marcador 10-0');
});

prueba('misión 4: si el rival llega a 10, derrota', () => {
  const cfg = CAMPANA[3];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  const estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z);
  for (let i = 0; i < 10; i++) anotarPunto(m, 'rival');
  afirmar(pasoMision(estado, m, FIXED, { bots: [] }) === 'derrota', 'debería ser derrota');
  afirmar(m.completa && !m.ganada, 'la misión queda perdida');
});

prueba('misión 5: la final empieza 0-3 y se juega a 15', () => {
  const cfg = CAMPANA[4];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  const estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z);
  afirmar(m.puntosRival === 3, `el rival debería empezar con 3, empieza ${m.puntosRival}`);
  afirmar(m.limite === 15, `el límite debería ser 15, es ${m.limite}`);
  for (let i = 0; i < 11; i++) anotarPunto(m, 'rival');
  afirmar(m.puntosRival === 14, 'el rival se queda a uno');
  afirmar(pasoMision(estado, m, FIXED, { bots: [] }) === null, 'con 14 no debería acabar');
  anotarPunto(m, 'rival');
  afirmar(pasoMision(estado, m, FIXED, { bots: [] }) === 'derrota', 'con 15 debería acabar');
});

prueba('caerse en una partida por puntos da un punto al rival', () => {
  const cfg = CAMPANA[3];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  const estado = crearEstado(0, -20, 0);
  afirmar(pasoMision(estado, m, FIXED, { bots: [] }) === 'respawn', 'debería reaparecer');
  afirmar(m.puntosRival === 1, `el rival debería sumar 1, suma ${m.puntosRival}`);
  afirmar(m.caidas === 1, 'debería contar la caída');
});

prueba('las misiones sin puntos no aceptan anotaciones', () => {
  const cfg = CAMPANA[1];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  afirmar(anotarPunto(m, 'jugador') === false, 'no debería anotar');
  afirmar(m.puntosJugador === 0 && m.puntosRival === 0, 'el marcador sigue a cero');
});

console.log('Bots en Distrito 09');

prueba('el bot adelanta la puntería a un jugador en movimiento', () => {
  const abierto = crearMapa([{ min: [-20, -2, -20], max: [20, 0, 20] }]);
  const bot = crearBot('bot0', 0, 0, 0, { error: 0, semilla: 7 });
  bot.enfriamiento = 0;
  const jugador = { x: 0, y: 0, z: 12, vx: 5, vy: 0, vz: 0, vida: 100 };
  const decision = pasoBot(bot, jugador, abierto, ARMAS.rifle, FIXED);
  afirmar(decision.disparo, 'debería disparar con línea de visión');
  const d = direccionDesdeAngulos(decision.disparo.yaw, decision.disparo.pitch);
  afirmar(d.x > 0.05, `debería apuntar por delante del jugador (dx=${d.x.toFixed(3)})`);
});

prueba('el bot no dispara si una pared tapa la línea de visión', () => {
  const conMuro = crearMapa([
    { min: [-20, -2, -20], max: [20, 0, 20] },
    { min: [-5, 0, 4], max: [5, 6, 5] },
  ]);
  const bot = crearBot('bot0', 0, 0, 0, { error: 0, semilla: 7 });
  bot.enfriamiento = 0;
  const jugador = { x: 0, y: 0, z: 10, vida: 100 };
  afirmar(!hayLineaDeVision(conMuro, 0, 1.35, 0, 0, 0.9, 10), 'el muro debería tapar la vista');
  let disparos = 0;
  for (let i = 0; i < 120; i++) {
    const decision = pasoBot(bot, jugador, conMuro, ARMAS.rifle, FIXED);
    bot.estado = paso(bot.estado, decision.input, conMuro, FIXED);
    if (decision.disparo) disparos += 1;
  }
  afirmar(disparos === 0 && bot.fase !== 'ATACAR', `no debería disparar ni atacar (${bot.fase})`);
});

prueba('las placas subdérmicas reducen el daño y el impacto hace reaccionar al bot', () => {
  const bot = crearBot('bot0', 0, 0, 0, { semilla: 5 });
  afirmar(bot.blindaje > 0, 'el bot por defecto debería tener blindaje');
  const efectivo = danoEfectivoBot(bot, 20);
  afirmar(efectivo < 20 && efectivo > 0, `el daño efectivo debería ser menor (${efectivo})`);
  bot.fase = 'ATACAR';
  bot.esquivaEnfria = 0;
  reaccionarGolpeBot(bot);
  afirmar(bot.esquivaTiempo > 0 && bot.esquivaEnfria > 0, 'el impacto debería activar la esquiva reactiva');
  const abierto = crearMapa([{ min: [-20, -2, -20], max: [20, 0, 20] }]);
  const antes = bot.estado.x;
  let movio = false;
  for (let i = 0; i < 30; i++) {
    const decision = pasoBot(bot, { x: 0, y: 0, z: 6, vida: 100 }, abierto, ARMAS.rifle, FIXED);
    bot.estado = paso(bot.estado, decision.input, abierto, FIXED);
    if (Math.abs(bot.estado.x - antes) > 0.05) movio = true;
  }
  afirmar(movio, 'durante la esquiva el bot debería desplazarse lateralmente');
});

prueba('en combate el bot se mueve y cambia de lado', () => {
  const abierto = crearMapa([{ min: [-20, -2, -20], max: [20, 0, 20] }]);
  const bot = crearBot('bot0', 0, 0, 0, { error: 1, semilla: 11 });
  bot.fase = 'ATACAR';
  const jugador = { x: 0, y: 0, z: 7, vida: 100 };
  const lados = new Set();
  let desplazamiento = 0;
  let anteriorX = bot.estado.x;
  for (let i = 0; i < 120 * 6; i++) {
    const decision = pasoBot(bot, jugador, abierto, ARMAS.rifle, FIXED);
    bot.estado = paso(bot.estado, decision.input, abierto, FIXED);
    desplazamiento += Math.abs(bot.estado.x - anteriorX);
    anteriorX = bot.estado.x;
    lados.add(Math.sign(decision.input.x || 0));
  }
  afirmar(desplazamiento > 1.5, `el bot debería moverse por el escenario (${desplazamiento.toFixed(2)})`);
  afirmar(lados.has(-1) && lados.has(1), 'el bot debería cambiar de dirección lateral');
});

prueba('el bot recorre callejón, azotea y pasarela del Distrito 09', () => {
  const ciudad = crearMapa(CIUDAD);
  const jugadorLejos = { x: 1000, y: 0, z: 1000, vida: 100 };
  const casos = [
    { indice: 0, listo: (b) => b.estado.y >= 17.5, nombre: 'azotea suroeste' },
    { indice: 2, listo: (b) => b.estado.y >= 13.8, nombre: 'azotea sureste' },
    {
      indice: 1,
      listo: (b) =>
        b.estado.y >= 5.5 && b.estado.y <= 6.1 &&
        b.estado.z >= -30.5 && b.estado.z <= -25.5 && Math.abs(b.estado.x) < 14,
      nombre: 'pasarela norte',
    },
  ];
  for (const { indice, listo, nombre } of casos) {
    const a = APARICIONES_RED[indice];
    const bot = crearBot(`bot${indice}`, a.x, a.y, a.z, { semilla: 9 });
    let alcanzado = false;
    let salio = false;
    for (let i = 0; i < 120 * 20 && !alcanzado; i++) {
      const decision = pasoBot(bot, jugadorLejos, ciudad, ARMAS.rifle, FIXED);
      bot.estado = paso(bot.estado, decision.input, ciudad, FIXED);
      afirmar(!decision.disparo, 'en patrulla no debería disparar');
      if (Math.hypot(bot.estado.x - a.x, bot.estado.z - a.z) > 3) salio = true;
      if (listo(bot)) alcanzado = true;
    }
    afirmar(salio, `el bot ${indice} debería salir del spawn`);
    afirmar(alcanzado, `el bot ${indice} debería llegar a ${nombre}`);
  }
  afirmar(
    !hayLineaDeVision(ciudad, -45, 1.35, -25, -5, 1.35, -25),
    'un edificio del Distrito 09 debería bloquear la vista'
  );
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de combate pasan.');
