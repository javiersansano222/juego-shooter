// Bots de steering y táctica: patrullan, persiguen, orbitan, disparan con
// error, buscan coberturas, se asoman a disparar y flanquean según su perfil.
// Deterministas (RNG con semilla) para que las simulaciones de balance se repitan.
import { crearEstado } from './movimiento.js';
import { RUTAS_PATRULLA_D09 } from '../mundo/ciudad.js';

// Perfiles tácticos. `velocidad` se aplica al movimiento (main/simulador pasan
// `decision.velocidad` a `paso`), `distFactor` ajusta la distancia preferida,
// `coverProb` es la probabilidad de buscar cobertura en cada decisión, y
// `flankProb` la de intentar un flanco. `saludCubrir` fuerza cobertura al estar
// herido. Los tiempos están en segundos.
export const PERFILES_BOT = {
  asalto: {
    etiqueta: 'Asalto',
    velocidad: 1,
    distFactor: 1,
    coverProb: 0.2,
    saludCubrir: 0.4,
    pausaCobertura: [0.45, 0.9],
    asomo: [1.1, 1.8],
    asomoPaso: 1.25,
    flankProb: 0.2,
    flancoDur: [1.2, 2.0],
  },
  pesada: {
    etiqueta: 'Pesada',
    velocidad: 0.92,
    distFactor: 0.9,
    coverProb: 0.14,
    saludCubrir: 0.3,
    pausaCobertura: [0.4, 0.8],
    asomo: [1.2, 1.9],
    asomoPaso: 1.2,
    flankProb: 0.08,
    flancoDur: [1.0, 1.7],
  },
  explorador: {
    etiqueta: 'Explorador',
    velocidad: 1.08,
    distFactor: 1.05,
    coverProb: 0.3,
    saludCubrir: 0.5,
    pausaCobertura: [0.35, 0.7],
    asomo: [0.9, 1.5],
    asomoPaso: 1.4,
    flankProb: 0.55,
    flancoDur: [1.3, 2.2],
  },
};

export function normalizarPerfilBot(perfil) {
  return PERFILES_BOT[perfil] ? perfil : 'asalto';
}

export function mulberry32(semilla) {
  let a = semilla >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function crearBot(id, x, y, z, opciones = {}) {
  const vida = opciones.vida ?? 140;
  const semilla = opciones.semilla ?? 1234;
  return {
    id,
    nombre: opciones.nombre ?? 'Unidad',
    estado: crearEstado(x, y, z),
    aparicion: { x, y, z },
    vida,
    vidaMax: vida,
    vivo: true,
    // Placas subdérmicas del implante: reducen el daño recibido.
    blindaje: opciones.blindaje ?? 0.2,
    error: opciones.error ?? 0.1,
    distMin: opciones.distMin ?? 4,
    distMax: opciones.distMax ?? 8,
    cadenciaFactor: opciones.cadenciaFactor ?? 0.4,
    danoFactor: opciones.danoFactor ?? 0.6,
    velocidadFactor: opciones.velocidadFactor ?? 0.6,
    enfriamiento: 0.8,
    tiempoStrafe: 0,
    strafe: 1,
    tiempoSaltar: 0,
    tiempoRespawn: 0,
    // Esquiva reactiva: al recibir un impacto el bot rompe la línea de fuego.
    esquivaTiempo: 0,
    esquivaDir: 1,
    esquivaEnfria: 0,
    tiempoEsquiva: 0.8 + (semilla % 7) * 0.11,
    saltoEsquiva: false,
    rng: mulberry32(semilla),
    // FSM: PATRULLAR -> PERSEGUIR -> ATACAR.
    fase: opciones.fase ?? 'PATRULLAR',
    patrulla: 0,
    ruta: opciones.ruta ?? opciones.patrulla ?? null,
    // Táctica de combate: 'ninguna' | 'cubrir' | 'cubierto' | 'asomar' | 'flanquear'.
    perfil: normalizarPerfilBot(opciones.perfil),
    tactica: 'ninguna',
    cobertura: null,
    asomoObjetivo: null,
    asomoDir: (semilla % 3) === 0 ? -1 : 1,
    tacticaTiempo: 0,
    tacticaEnfria: 0.55 + (semilla % 9) * 0.07,
  };
}

// Devuelve al bot a su estado táctico inicial (al reaparecer en partida).
export function reiniciarTacticaBot(bot) {
  if (!bot) return;
  bot.tactica = 'ninguna';
  bot.cobertura = null;
  bot.asomoObjetivo = null;
  bot.tacticaTiempo = 0;
  bot.tacticaEnfria = 0.55;
  bot.esquivaTiempo = 0;
  bot.esquivaEnfria = 0;
  bot.saltoEsquiva = false;
}

// Daño efectivo tras el blindaje subdérmico. Se usa en el juego y en el
// simulador para que el balance medido sea el mismo que se juega.
export function danoEfectivoBot(bot, dano) {
  const blindaje = Math.max(0, Math.min(0.75, Number(bot?.blindaje) || 0));
  return dano * (1 - blindaje);
}

// Un impacto hace que el bot reaccione: ráfaga lateral corta y, a veces,
// un salto para obligar a corregir la puntería.
export function reaccionarGolpeBot(bot) {
  if (!bot || !bot.vivo) return;
  if (bot.esquivaEnfria > 0) return;
  bot.esquivaEnfria = 0.5 + bot.rng() * 0.5;
  bot.esquivaTiempo = 0.26 + bot.rng() * 0.14;
  bot.esquivaDir = bot.rng() < 0.5 ? -1 : 1;
  bot.saltoEsquiva = bot.rng() < 0.35;
  bot.tiempoEsquiva = 0.9 + bot.rng() * 0.7;
}

function haySueloDelante(mapa, x, z, y) {
  for (const c of mapa.cajas) {
    if (
      x >= c.min[0] - 0.3 && x <= c.max[0] + 0.3 &&
      z >= c.min[2] - 0.3 && z <= c.max[2] + 0.3 &&
      c.max[1] <= y + 0.35 && c.max[1] >= y - 1.4
    ) return true;
  }
  return false;
}

// Segmento contra caja: devuelve t en [0, 1] o null.
function segmentoCaja(ax, ay, az, bx, by, bz, caja) {
  const a = [ax, ay, az];
  const b = [bx, by, bz];
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    const min = caja.min[i];
    const max = caja.max[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < min || a[i] > max) return null;
      continue;
    }
    let ta = (min - a[i]) / d;
    let tb = (max - a[i]) / d;
    if (ta > tb) {
      const aux = ta;
      ta = tb;
      tb = aux;
    }
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t0 > t1) return null;
  }
  return t0;
}

// Línea de visión pura contra las cajas del mapa.
export function hayLineaDeVision(mapa, ax, ay, az, bx, by, bz) {
  if (!mapa || !Array.isArray(mapa.cajas)) return true;
  for (const c of mapa.cajas) {
    const t = segmentoCaja(ax, ay, az, bx, by, bz, c);
    if (t !== null && t > 1e-4 && t < 1 - 1e-4) return false;
  }
  return true;
}

// --- Coberturas tácticas ----------------------------------------------------
// Las coberturas se derivan de las cajas del mapa: un obstáculo alto y apoyado
// en el suelo ofrece puntos a su alrededor desde los que el bot queda oculto
// (cabeza y torso) respecto a la posición actual del jugador. Todo es función
// pura del mapa y de las posiciones, sin estado global.

function rangoAleatorio(rango, rng) {
  return rango[0] + rng() * (rango[1] - rango[0]);
}

// Altura del suelo pisable en (x, z) más cercano a yRef, o null si no hay.
function sueloBajo(mapa, x, z, yRef) {
  let mejor = null;
  for (const c of mapa.cajas) {
    if (x < c.min[0] || x > c.max[0] || z < c.min[2] || z > c.max[2]) continue;
    if (c.max[1] <= yRef + 0.5 && (mejor === null || c.max[1] > mejor)) mejor = c.max[1];
  }
  return mejor;
}

// ¿Cabe un operativo (radio 0.38, altura 1.7) de pie en (x, y, z)?
function puntoLibre(mapa, x, y, z) {
  const r = 0.38;
  for (const c of mapa.cajas) {
    if (x + r <= c.min[0] || x - r >= c.max[0]) continue;
    if (z + r <= c.min[2] || z - r >= c.max[2]) continue;
    if (y + 1.65 <= c.min[1] || y + 0.08 >= c.max[1]) continue;
    return false;
  }
  return true;
}

// Puntos de cobertura válidos alrededor de los obstáculos del mapa, ordenados
// de mejor a peor para el bot (cerca del bot, cerca del jugador sin pegarse).
export function puntosDeCobertura(mapa, jugador, bot, maxDist = 14) {
  const puntos = [];
  if (!mapa || !Array.isArray(mapa.cajas) || !jugador || !bot || !bot.estado) return puntos;
  const e = bot.estado;
  // Nivel del suelo bajo el bot: si está saltando o cayendo, la cobertura se
  // evalúa respecto al piso al que volverá, no respecto a su altura en el aire.
  const piso = sueloBajo(mapa, e.x, e.z, e.y + 0.6);
  const baseY = piso !== null ? piso : e.y;
  const ojoX = jugador.x;
  const ojoY = (jugador.y ?? 0) + 1.5;
  const ojoZ = jugador.z;
  const margen = 0.72;
  for (const c of mapa.cajas) {
    const ancho = c.max[0] - c.min[0];
    const fondo = c.max[2] - c.min[2];
    if (ancho < 0.5 || fondo < 0.5) continue;
    // Debe ser un obstáculo vertical apoyado en el mismo suelo que el bot y
    // lo bastante alto para tapar a un operativo de pie.
    if (c.min[1] > baseY + 0.7 || c.max[1] < baseY + 1.75) continue;
    const cx = (c.min[0] + c.max[0]) / 2;
    const cz = (c.min[2] + c.max[2]) / 2;
    const radioCaja = Math.max(ancho, fondo);
    if (Math.hypot(cx - e.x, cz - e.z) > maxDist + radioCaja + margen) continue;
    if (Math.hypot(cx - jugador.x, cz - jugador.z) > 30 + radioCaja) continue;
    const caras = [
      { nx: 0, nz: -1, porZ: true, valor: c.min[2] - margen, a: c.min[0], b: c.max[0] },
      { nx: 0, nz: 1, porZ: true, valor: c.max[2] + margen, a: c.min[0], b: c.max[0] },
      { nx: -1, nz: 0, porZ: false, valor: c.min[0] - margen, a: c.min[2], b: c.max[2] },
      { nx: 1, nz: 0, porZ: false, valor: c.max[0] + margen, a: c.min[2], b: c.max[2] },
    ];
    for (const cara of caras) {
      const largo = cara.b - cara.a;
      if (largo < 0.2) continue;
      const muestras = Math.max(2, Math.min(6, Math.ceil(largo / 0.5)));
      for (let i = 0; i < muestras; i++) {
        const t = 0.12 + (0.76 * i) / (muestras - 1);
        const s = cara.a + largo * t;
        const x = cara.porZ ? s : cara.valor;
        const z = cara.porZ ? cara.valor : s;
        const dBot = Math.hypot(x - e.x, z - e.z);
        if (dBot > maxDist || dBot < 0.2) continue;
        const dJug = Math.hypot(x - jugador.x, z - jugador.z);
        if (dJug < 2.6) continue;
        const y = sueloBajo(mapa, x, z, baseY);
        if (y === null || Math.abs(y - baseY) > 0.8) continue;
        if (!puntoLibre(mapa, x, y, z)) continue;
        // Oculta de verdad: ni cabeza ni torso visibles desde los ojos del jugador.
        if (hayLineaDeVision(mapa, ojoX, ojoY, ojoZ, x, y + 1.55, z)) continue;
        if (hayLineaDeVision(mapa, ojoX, ojoY, ojoZ, x, y + 0.95, z)) continue;
        const score = dBot * 0.9 + dJug * 0.35 + (dJug < 3.6 ? 4 : 0);
        puntos.push({ x, y, z, nx: cara.nx, nz: cara.nz, dist: dBot, distJugador: dJug, score });
      }
    }
  }
  puntos.sort((a, b) => a.score - b.score || a.x - b.x || a.z - b.z);
  return puntos;
}

export function elegirCobertura(bot, jugador, mapa, maxDist = 9) {
  const puntos = puntosDeCobertura(mapa, jugador, bot, maxDist);
  return puntos.length ? puntos[0] : null;
}

// Dirección local (x lateral, z frontal) para avanzar hacia un punto del mundo
// mirando en `yaw`. El movimiento normaliza la dirección, así que solo importa
// la orientación relativa.
function moverHaciaLocal(yaw, e, tx, tz) {
  const dx = tx - e.x;
  const dz = tz - e.z;
  const largo = Math.hypot(dx, dz);
  if (largo < 1e-6) return { x: 0, z: 0 };
  const nx = dx / largo;
  const nz = dz / largo;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const derX = Math.cos(yaw);
  const derZ = -Math.sin(yaw);
  return { x: nx * derX + nz * derZ, z: nx * fwdX + nz * fwdZ };
}

// Elige el punto al que asomarse desde la cobertura actual: un paso lateral
// alrededor del obstáculo desde el que se recupere la línea de tiro.
function iniciarAsomo(bot, jugador, mapa, perfil) {
  bot.tactica = 'asomar';
  bot.tacticaTiempo = rangoAleatorio(perfil.asomo, bot.rng);
  const c = bot.cobertura;
  if (!c) {
    bot.asomoObjetivo = null;
    return;
  }
  const vx = jugador.x - c.x;
  const vz = jugador.z - c.z;
  const largo = Math.hypot(vx, vz) || 1;
  const perpX = -vz / largo;
  const perpZ = vx / largo;
  const orden = bot.asomoDir >= 0 ? [1, -1] : [-1, 1];
  const paso = perfil.asomoPaso ?? 1.25;
  let elegido = null;
  for (const dir of orden) {
    for (const d of [paso, paso * 1.35]) {
      const x = c.x + perpX * dir * d;
      const z = c.z + perpZ * dir * d;
      const y = sueloBajo(mapa, x, z, c.y);
      if (y === null || Math.abs(y - c.y) > 0.7 || !puntoLibre(mapa, x, y, z)) continue;
      // Desde ahí debe verse al menos el torso del jugador.
      if (hayLineaDeVision(mapa, x, y + 1.4, z, jugador.x, jugador.y + 0.9, jugador.z)) {
        elegido = { x, y, z, dir };
        break;
      }
    }
    if (elegido) break;
  }
  if (!elegido) {
    const dir = orden[0];
    const x = c.x + perpX * dir * 0.9;
    const z = c.z + perpZ * dir * 0.9;
    const y = sueloBajo(mapa, x, z, c.y);
    if (y !== null && Math.abs(y - c.y) <= 0.7 && puntoLibre(mapa, x, y, z)) {
      elegido = { x, y, z, dir };
    }
  }
  bot.asomoObjetivo = elegido;
  if (elegido) bot.asomoDir = elegido.dir;
}

// Máquina de estados táctica: decide cuándo cubrirse, asomarse o flanquear.
function actualizarTacticaBot(bot, jugador, mapa, visible, perfil, dt) {
  if (bot.tactica === 'cubierto') {
    if (!bot.cobertura) {
      bot.tactica = 'ninguna';
      bot.tacticaTiempo = 0;
      return;
    }
    // Si el jugador ha rodeado la cobertura, el bot ya no está a salvo: se asoma.
    if (visible) {
      iniciarAsomo(bot, jugador, mapa, perfil);
      return;
    }
    bot.tacticaTiempo -= dt;
    if (bot.tacticaTiempo <= 0) iniciarAsomo(bot, jugador, mapa, perfil);
    return;
  }
  if (bot.tactica === 'asomar') {
    bot.tacticaTiempo -= dt;
    if (bot.tacticaTiempo <= 0) {
      bot.asomoObjetivo = null;
      // A veces abandona la cobertura para volver a orbitar o flanquear.
      if (bot.cobertura && bot.rng() >= 0.45) {
        bot.tactica = 'cubrir';
        bot.tacticaTiempo = 0;
      } else {
        bot.tactica = 'ninguna';
        bot.cobertura = null;
        bot.tacticaEnfria = 0.8 + bot.rng() * 1.1;
      }
    }
    return;
  }
  if (bot.tactica === 'flanquear') {
    bot.tacticaTiempo -= dt;
    if (bot.tacticaTiempo <= 0) {
      bot.tactica = 'ninguna';
      bot.tacticaEnfria = 0.8 + bot.rng() * 1.2;
    }
    return;
  }
  if (bot.tactica === 'cubrir') {
    if (!bot.cobertura) {
      bot.tactica = 'ninguna';
      bot.tacticaTiempo = 0;
      return;
    }
    bot.tacticaTiempo += dt;
    // Si tarda demasiado en llegar (atasco, borde...), replantea.
    if (bot.tacticaTiempo > 2.4) {
      bot.cobertura = null;
      bot.tactica = 'ninguna';
      bot.tacticaTiempo = 0;
      bot.tacticaEnfria = 0.5 + bot.rng() * 0.6;
    }
    return;
  }
  // tactica === 'ninguna'
  if (bot.tacticaEnfria > 0) return;
  const salud = bot.vida / Math.max(1, bot.vidaMax);
  const quiereCubrir = salud <= perfil.saludCubrir || bot.rng() < perfil.coverProb;
  if (quiereCubrir) {
    const c = elegirCobertura(bot, jugador, mapa);
    if (c) {
      bot.cobertura = c;
      bot.asomoObjetivo = null;
      bot.tactica = 'cubrir';
      bot.tacticaTiempo = 0;
      return;
    }
  }
  if (perfil.flankProb > 0 && bot.rng() < perfil.flankProb) {
    bot.tactica = 'flanquear';
    bot.tacticaTiempo = rangoAleatorio(perfil.flancoDur, bot.rng);
    bot.asomoDir = bot.rng() < 0.5 ? -1 : 1;
    bot.cobertura = null;
    bot.asomoObjetivo = null;
    return;
  }
  bot.tacticaEnfria = 0.5 + bot.rng() * 0.8;
}

function esDistrito09(mapa) {
  if (!mapa || !Array.isArray(mapa.cajas)) return false;
  return mapa.cajas.some(
    (c) =>
      c.min[0] <= -13.9 && c.max[0] >= 13.9 &&
      c.min[1] > 5.1 && c.max[1] < 5.8 &&
      c.min[2] <= -29.9 && c.max[2] >= -26.1
  );
}

function rutaDePatrulla(bot, mapa) {
  if (bot.ruta) return bot.ruta;
  if (esDistrito09(mapa)) {
    let mejor = 0;
    let mejorDist = Infinity;
    RUTAS_PATRULLA_D09.forEach((ruta, i) => {
      const d = Math.hypot(ruta[0].x - bot.aparicion.x, ruta[0].z - bot.aparicion.z);
      if (d < mejorDist) {
        mejorDist = d;
        mejor = i;
      }
    });
    bot.ruta = RUTAS_PATRULLA_D09[mejor];
  } else {
    const a = bot.aparicion;
    bot.ruta = [
      { x: a.x + 2.5, y: a.y, z: a.z },
      { x: a.x, y: a.y, z: a.z + 2.5 },
      { x: a.x - 2.5, y: a.y, z: a.z },
      { x: a.x, y: a.y, z: a.z - 2.5 },
    ];
  }
  bot.patrulla = 0;
  return bot.ruta;
}

// Punto futuro del jugador: las balas tardan ~0,2-0,5 s en llegar.
function predecirPunto(jugador, ox, oz, arma) {
  const vx = Number.isFinite(jugador.vx) ? jugador.vx : 0;
  const vy = Number.isFinite(jugador.vy) ? jugador.vy : 0;
  const vz = Number.isFinite(jugador.vz) ? jugador.vz : 0;
  const velocidad = arma.velocidad || 58;
  let t = Math.hypot(jugador.x - ox, jugador.z - oz) / velocidad;
  let px = jugador.x;
  let py = jugador.y + 0.9;
  let pz = jugador.z;
  for (let i = 0; i < 2; i++) {
    px = jugador.x + vx * t;
    py = jugador.y + 0.9 + vy * t;
    pz = jugador.z + vz * t;
    t = Math.hypot(px - ox, pz - oz) / velocidad;
  }
  return { x: px, y: py, z: pz };
}

// Decide el input del bot y, si toca, un disparo. No mueve: main aplica `paso`.
export function pasoBot(bot, jugador, mapa, arma, dt) {
  const e = bot.estado;
  if (!bot.vivo) return { input: null, disparo: null };

  const dx = jugador.x - e.x;
  const dz = jugador.z - e.z;
  const dist = Math.hypot(dx, dz);
  const ojoY = e.y + 1.35;
  const objetivoY = jugador.y + 0.9;
  const visible = hayLineaDeVision(mapa, e.x, ojoY, e.z, jugador.x, objetivoY, jugador.z);
  const perfil = PERFILES_BOT[bot.perfil] ?? PERFILES_BOT.asalto;

  // --- FSM mínima: PATRULLAR -> PERSEGUIR -> ATACAR ---
  if (bot.fase === 'PATRULLAR') {
    if (visible && dist < 32) bot.fase = 'ATACAR';
    else if ((visible && dist <= 48) || dist <= 14) bot.fase = 'PERSEGUIR';
  } else if (bot.fase === 'PERSEGUIR') {
    if (visible && dist < 32) bot.fase = 'ATACAR';
    else if (!visible && dist > 40) bot.fase = 'PATRULLAR';
  } else if (bot.fase === 'ATACAR') {
    if (!visible || dist >= 32) bot.fase = (visible || dist <= 40) ? 'PERSEGUIR' : 'PATRULLAR';
  }

  bot.tiempoStrafe -= dt;
  if (bot.tiempoStrafe <= 0) {
    bot.strafe = bot.rng() < 0.5 ? -1 : 1;
    bot.tiempoStrafe = 0.55 + bot.rng() * 0.95;
  }
  bot.esquivaEnfria = Math.max(0, bot.esquivaEnfria - dt);
  let esquivando = false;
  if (bot.esquivaTiempo > 0) {
    bot.esquivaTiempo = Math.max(0, bot.esquivaTiempo - dt);
    esquivando = bot.esquivaTiempo > 0;
  }

  // Táctica de combate (coberturas, asomos y flancos). En patrulla se limpia.
  bot.tacticaEnfria = Math.max(0, bot.tacticaEnfria - dt);
  const enCombate = bot.fase === 'ATACAR' || bot.fase === 'PERSEGUIR';
  if (!enCombate) {
    bot.tactica = 'ninguna';
    bot.cobertura = null;
    bot.asomoObjetivo = null;
    bot.tacticaTiempo = 0;
  } else {
    actualizarTacticaBot(bot, jugador, mapa, visible, perfil, dt);
  }

  let yaw = Math.atan2(-dx, -dz);
  let x = 0;
  let z = 0;
  let waypoint = null;

  if (bot.fase === 'PATRULLAR') {
    const ruta = rutaDePatrulla(bot, mapa);
    waypoint = ruta[bot.patrulla % ruta.length];
    let pdx = waypoint.x - e.x;
    let pdz = waypoint.z - e.z;
    let pdy = waypoint.y - e.y;
    const pdist = Math.hypot(pdx, pdz);
    const radio = waypoint.y > 0.1 ? 0.7 : 1.4;
    const enAltura = waypoint.y > 0.1;
    if (pdist < radio && Math.abs(pdy) < (enAltura ? 0.45 : 1.2) &&
        (!enAltura || e.enSuelo)) {
      bot.patrulla = (bot.patrulla + 1) % ruta.length;
      waypoint = ruta[bot.patrulla];
      pdx = waypoint.x - e.x;
      pdz = waypoint.z - e.z;
      pdy = waypoint.y - e.y;
    }
    yaw = Math.atan2(-pdx, -pdz);
    // Si el punto está más alto, primero sube en vertical (sin meterse bajo
    // la plataforma) y solo avanza cuando supera su altura.
    if (waypoint.y > e.y + 0.02) {
      z = 0;
      x = 0;
    } else {
      z = bot.velocidadFactor;
      x = 0;
    }
  } else {
    // En combate el bot nunca se queda quieto salvo en cobertura: orbita,
    // cambia de lado, se cubre, se asoma a disparar o flanquea según su perfil.
    if (!esquivando) {
      bot.tiempoEsquiva -= dt;
      if (bot.tiempoEsquiva <= 0) {
        bot.tiempoEsquiva = 1.2 + bot.rng() * 1.4;
        bot.esquivaTiempo = 0.2 + bot.rng() * 0.18;
        bot.esquivaDir = bot.rng() < 0.5 ? -1 : 1;
        bot.saltoEsquiva = bot.rng() < 0.22;
        esquivando = true;
      }
    }
    const distMin = bot.distMin * perfil.distFactor;
    const distMax = bot.distMax * perfil.distFactor;
    if (esquivando) {
      x = bot.esquivaDir;
      z = dist > distMax ? 0.35 : dist < distMin ? -0.35 : 0;
    } else if (bot.tactica === 'cubrir' && bot.cobertura) {
      const c = bot.cobertura;
      const distC = Math.hypot(c.x - e.x, c.z - e.z);
      if (distC < 0.28 && Math.abs(c.y - e.y) < 0.75 && e.enSuelo) {
        bot.tactica = 'cubierto';
        bot.tacticaTiempo = rangoAleatorio(perfil.pausaCobertura, bot.rng);
        x = 0;
        z = 0;
      } else {
        // Si el jugador lo ve, retrocede/mantiene la mira en él; si no, corre
        // de frente hacia la cobertura.
        const yawMov = visible ? yaw : Math.atan2(-(c.x - e.x), -(c.z - e.z));
        if (!visible) yaw = yawMov;
        const mov = moverHaciaLocal(yawMov, e, c.x, c.z);
        x = mov.x;
        z = mov.z;
      }
    } else if (bot.tactica === 'cubierto') {
      x = 0;
      z = 0;
    } else if (bot.tactica === 'asomar') {
      const obj = bot.asomoObjetivo;
      if (obj) {
        const dObj = Math.hypot(obj.x - e.x, obj.z - e.z);
        if (dObj > 0.3) {
          const mov = moverHaciaLocal(yaw, e, obj.x, obj.z);
          x = mov.x;
          z = mov.z;
        }
      } else if (bot.cobertura) {
        // Sin punto de asomo claro: paso lateral corto.
        x = bot.asomoDir * 0.65;
      }
    } else if (bot.tactica === 'flanquear') {
      // Rodea al jugador por el flanco elegido manteniendo la distancia de ataque.
      const vx = e.x - jugador.x;
      const vz = e.z - jugador.z;
      const largo = Math.hypot(vx, vz) || 1;
      const perpX = -vz / largo;
      const perpZ = vx / largo;
      const radio = distMax + 1.5;
      const tx = jugador.x + perpX * bot.asomoDir * radio;
      const tz = jugador.z + perpZ * bot.asomoDir * radio;
      const mov = moverHaciaLocal(yaw, e, tx, tz);
      x = mov.x;
      z = mov.z;
    } else if (dist > distMax) {
      z = 1;
      x = bot.strafe * 0.45;
    } else if (dist < distMin) {
      z = -1;
      x = bot.strafe * 0.45;
    } else if (bot.vida < bot.vidaMax * 0.35) {
      z = -0.65;
      x = bot.strafe * 0.55;
    } else {
      x = bot.strafe;
    }
    x *= bot.velocidadFactor;
    z *= bot.velocidadFactor;
  }

  // Evitar caminar al vacío (en patrulla se permite si el punto está más alto,
  // más bajo o si el bot va en el aire buscando una plataforma/azotea).
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const derX = Math.cos(yaw);
  const derZ = -Math.sin(yaw);
  const wx = fwdX * z + derX * x;
  const wz = fwdZ * z + derZ * x;
  const buscaPlataforma =
    !!waypoint && waypoint.y > e.y + 0.3 || !!waypoint && waypoint.y < e.y - 1.0 || !e.enSuelo;
  if ((wx || wz) && !(bot.fase === 'PATRULLAR' && buscaPlataforma) &&
      !haySueloDelante(mapa, e.x + wx * 1.3, e.z + wz * 1.3, e.y)) {
    x = 0;
    z = 0;
  }

  // Saltar si el jugador está por encima o si lleva un rato encallado (nunca
  // mientras está cubierto o asomándose, para no delatarse).
  bot.tiempoSaltar -= dt;
  let saltar = false;
  const velocidad = Math.hypot(e.vx, e.vz);
  const enTactica = bot.tactica !== 'ninguna';
  if (bot.fase === 'PATRULLAR' && waypoint) {
    const pdy = waypoint.y - e.y;
    const hdx = waypoint.x - e.x;
    const hdz = waypoint.z - e.z;
    const wdist = Math.hypot(hdx, hdz);
    const alineado = velocidad < 0.8 || hdx * e.vx + hdz * e.vz > 0;
    if (
      e.enSuelo && bot.tiempoSaltar <= 0 && alineado &&
      (pdy > 0.5 || waypoint.salto)
    ) {
      saltar = true;
      bot.tiempoSaltar = 0.22;
    } else if (
      !e.enSuelo && bot.tiempoSaltar <= 0 && e.saltos > 0 &&
      e.vy < 1.4 && (pdy > 0.3 || waypoint.salto)
    ) {
      saltar = true;
      bot.tiempoSaltar = 0.22;
    }
  } else if (esquivando && bot.saltoEsquiva && e.enSuelo && bot.tiempoSaltar <= 0) {
    saltar = true;
    bot.saltoEsquiva = false;
    bot.tiempoSaltar = 0.9;
  } else if (!enTactica && e.enSuelo && bot.tiempoSaltar <= 0 &&
    (jugador.y > e.y + 1.4 || (velocidad < 1 && dist > 2))) {
    saltar = true;
    bot.tiempoSaltar = 1.4;
  }

  // Disparo con error de puntería, solo con línea de visión y apuntando al
  // punto futuro del jugador.
  bot.enfriamiento -= dt;
  let disparo = null;
  if (bot.fase === 'ATACAR' && visible && dist < 32 && bot.enfriamiento <= 0) {
    const objetivo = predecirPunto(jugador, e.x, e.z, arma);
    if (hayLineaDeVision(mapa, e.x, ojoY, e.z, objetivo.x, objetivo.y, objetivo.z)) {
      bot.enfriamiento = 1 / (arma.cadencia * bot.cadenciaFactor);
      const adx = objetivo.x - e.x;
      const adz = objetivo.z - e.z;
      const distAim = Math.hypot(adx, adz);
      const yawAim = Math.atan2(-adx, -adz);
      const errorYaw = (bot.rng() - 0.5) * bot.error * 2;
      const errorPitch = (bot.rng() - 0.5) * bot.error;
      disparo = {
        x: e.x + Math.sin(yawAim) * 0.5,
        y: ojoY,
        z: e.z + Math.cos(yawAim) * 0.5,
        yaw: yawAim + errorYaw,
        pitch: Math.atan2(objetivo.y - ojoY, Math.max(0.1, distAim)) + errorPitch,
      };
    }
  }

  return {
    input: { x, z, yaw, saltar, agacharse: false },
    disparo,
    fase: bot.fase,
    tactica: bot.tactica,
    velocidad: perfil.velocidad,
  };
}
