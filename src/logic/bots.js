// Bots de steering: persiguen, se alejan, hacen strafe y disparan con error.
// Deterministas (RNG con semilla) para que las simulaciones de balance se repitan.
import { crearEstado } from './movimiento.js';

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
  const vida = opciones.vida ?? 100;
  return {
    id,
    nombre: opciones.nombre ?? 'Unidad',
    estado: crearEstado(x, y, z),
    aparicion: { x, y, z },
    vida,
    vidaMax: vida,
    vivo: true,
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
    rng: mulberry32(opciones.semilla ?? 1234),
  };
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

// Decide el input del bot y, si toca, un disparo. No mueve: main aplica `paso`.
export function pasoBot(bot, jugador, mapa, arma, dt) {
  const e = bot.estado;
  if (!bot.vivo) return { input: null, disparo: null };

  const dx = jugador.x - e.x;
  const dz = jugador.z - e.z;
  const dist = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dx, -dz);

  bot.tiempoStrafe -= dt;
  if (bot.tiempoStrafe <= 0) {
    bot.strafe = bot.rng() < 0.5 ? -1 : 1;
    bot.tiempoStrafe = 0.7 + bot.rng() * 1.2;
  }

  let z = 0;
  if (dist > bot.distMax) z = 1;
  else if (dist < bot.distMin) z = -1;
  let x = bot.strafe * (z === 0 ? 0.8 : 0.35);
  x *= bot.velocidadFactor;
  z *= bot.velocidadFactor;

  // Evitar caminar al vacío.
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const derX = Math.cos(yaw);
  const derZ = -Math.sin(yaw);
  const wx = fwdX * z + derX * x;
  const wz = fwdZ * z + derZ * x;
  if ((wx || wz) && !haySueloDelante(mapa, e.x + wx * 1.3, e.z + wz * 1.3, e.y)) {
    x = 0;
    z = 0;
  }

  // Saltar si el jugador está por encima o si lleva un rato encallado.
  bot.tiempoSaltar -= dt;
  let saltar = false;
  const velocidad = Math.hypot(e.vx, e.vz);
  if (e.enSuelo && bot.tiempoSaltar <= 0 && (jugador.y > e.y + 1.4 || (velocidad < 1 && dist > 2))) {
    saltar = true;
    bot.tiempoSaltar = 1.4;
  }

  // Disparo con error de puntería.
  bot.enfriamiento -= dt;
  let disparo = null;
  if (dist < 32 && bot.enfriamiento <= 0) {
    bot.enfriamiento = 1 / (arma.cadencia * bot.cadenciaFactor);
    const ojoY = e.y + 1.35;
    const objetivoY = jugador.y + 0.9;
    const errorYaw = (bot.rng() - 0.5) * bot.error * 2;
    const errorPitch = (bot.rng() - 0.5) * bot.error;
    disparo = {
      x: e.x + Math.sin(yaw) * 0.5,
      y: ojoY,
      z: e.z + Math.cos(yaw) * 0.5,
      yaw: yaw + errorYaw,
      pitch: Math.atan2(objetivoY - ojoY, Math.max(0.1, dist)) + errorPitch,
    };
  }

  return {
    input: { x, z, yaw, saltar, agacharse: false },
    disparo,
  };
}
