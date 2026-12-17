// Bots de steering: persiguen, se alejan, hacen strafe y disparan con error.
// Deterministas (RNG con semilla) para que las simulaciones de balance se repitan.
import { crearEstado } from './movimiento.js';
import { RUTAS_PATRULLA_D09 } from '../mundo/ciudad.js';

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
    tiempoEsquiva: 0.8 + (opciones.semilla ?? 1234) % 7 * 0.11,
    saltoEsquiva: false,
    rng: mulberry32(opciones.semilla ?? 1234),
    // FSM mínima: PATRULLAR -> PERSEGUIR -> ATACAR.
    fase: opciones.fase ?? 'PATRULLAR',
    patrulla: 0,
    ruta: opciones.ruta ?? opciones.patrulla ?? null,
  };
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
    // En combate el bot nunca se queda quieto: orbita, cambia de lado y hace
    // ráfagas de esquiva laterales (más aún si está herido).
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
    if (esquivando) {
      x = bot.esquivaDir;
      z = dist > bot.distMax ? 0.35 : dist < bot.distMin ? -0.35 : 0;
    } else if (dist > bot.distMax) {
      z = 1;
      x = bot.strafe * 0.45;
    } else if (dist < bot.distMin) {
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

  // Saltar si el jugador está por encima o si lleva un rato encallado.
  bot.tiempoSaltar -= dt;
  let saltar = false;
  const velocidad = Math.hypot(e.vx, e.vz);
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
  } else if (e.enSuelo && bot.tiempoSaltar <= 0 &&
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
  };
}
