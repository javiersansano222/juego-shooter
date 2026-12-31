import { actualizarHabilidad, factorVelocidadHabilidad } from './habilidadesMovimiento.js';
// Lógica pura del movimiento: SIN three, SIN DOM, SIN red (regla 2).
// Se testea con `npm run pruebas` y corre igual en el navegador y en node.
//
// Estado del jugador = AABB (radio 0.35, altura 1.7 / 0.95 deslizando).
// Colisión contra cajas AABB: robusta para una arena de bloques y determinista,
// que es lo que querrá el anfitrión de la red en la sesión 6.

export const CONST = {
  GRAVEDAD: 26,
  VEL_MAX_SUELO: 9.5,
  VEL_MAX_AIRE: 9.5,
  ACEL_SUELO: 80,
  ACEL_AIRE: 26,
  FRICCION: 55,
  SALTO_VY: 10.5,
  DOBLE_SALTO_VY: 10,
  SALTO_PARED_VY: 11,
  SALTO_PARED_EMPUJE: 8,
  WALL_GRAVEDAD: 2.2,
  WALL_VY_MIN: -2,
  WALL_ENTRADA_VY: 1.4,
  WALL_TANGENTE_MIN: 7,
  WALL_MAX_HORIZONTAL: 12,
  WALL_PEGAMENTO: 30,
  WALL_TIEMPO_MAX: 2.6,
  WALL_SALIDA_TOLERANCIA: 0.12,
  // Apoyo de mano: los primeros instantes sobre la pared agarran más y
  // frenan la caída; tras un salto de pared queda margen para encadenar.
  WALL_APOYO_TIEMPO: 0.36,
  WALL_APOYO_PEGAMENTO: 16,
  WALL_APOYO_GRAVEDAD: 0.32,
  WALL_APOYO_TANGENTE: 1.2,
  WALL_RECARGA_SALTO: 0.45,
  SLIDE_ENTRADA_VEL: 4.5,
  SLIDE_FRICCION: 2.2,
  SLIDE_ACEL: 9,
  SLIDE_VEL_MIN: 3,
  RADIO: 0.35,
  ALTURA: 1.7,
  ALTURA_SLIDE: 0.95,
  PASO: 0.42,
  EPS: 1e-4,
};

export function crearMapa(cajas) {
  return {
    cajas: cajas.map((c) => ({
      min: [c.min[0], c.min[1], c.min[2]],
      max: [c.max[0], c.max[1], c.max[2]],
    })),
  };
}

export function crearEstado(x = 0, y = 0, z = 0, yaw = 0) {
  return {
    x, y, z,
    vx: 0, vy: 0, vz: 0,
    yaw,
    enSuelo: true,
    saltos: 2,
    pared: null,          // normal de la última pared tocada: { nx, nz }
    paredEdad: 999,
    tiempoPared: CONST.WALL_TIEMPO_MAX,
    enPared: false,
    enParedAntes: false,
    apoyando: false,      // true mientras la mano sostiene la pared
    apoyoPared: 0,        // 0..1: fuerza del apoyo (1 al entrar, decae)
    ladoPared: 0,         // -1 pared a la izquierda, +1 a la derecha
    tiempoApoyo: 0,
    deslizando: false,
    tick: 0,
    // Habilidades de clase: recarga, duración, escudo de la Pesada y pulso del Explorador.
    habilidadEspera: 0,
    habilidadTiempo: 0,
    habilidadTipo: null,
    escudo: 0,
    pulsoTiempo: 0,
    pulsoRadio: 0,
    pulsoVersion: 0,
  };
}

export function alturaJugador(e) {
  return e.deslizando ? CONST.ALTURA_SLIDE : CONST.ALTURA;
}

function cajaJugador(x, y, z, altura) {
  const r = CONST.RADIO;
  return [x - r, y, z - r, x + r, y + altura, z + r];
}

function solapan(a, c) {
  return (
    a[0] < c.max[0] - CONST.EPS && a[3] > c.min[0] + CONST.EPS &&
    a[1] < c.max[1] - CONST.EPS && a[4] > c.min[1] + CONST.EPS &&
    a[2] < c.max[2] - CONST.EPS && a[5] > c.min[2] + CONST.EPS
  );
}

function colisionaAncho(e, mapa, x, y, z, altura) {
  const a = cajaJugador(x, y, z, altura);
  for (const c of mapa.cajas) if (solapan(a, c)) return true;
  return false;
}

function acercar(valor, objetivo, maxDelta) {
  const d = objetivo - valor;
  if (Math.abs(d) <= maxDelta) return objetivo;
  return valor + Math.sign(d) * maxDelta;
}

function acelerar(e, wx, wz, velMax, acel, dt) {
  const maxD = acel * dt;
  const vx = wx * velMax;
  const vz = wz * velMax;
  let dx = vx - e.vx;
  let dz = vz - e.vz;
  const d = Math.hypot(dx, dz);
  if (d > maxD && d > 0) {
    dx = (dx / d) * maxD;
    dz = (dz / d) * maxD;
  }
  e.vx += dx;
  e.vz += dz;
}

function friccion(e, cantidad, dt) {
  const v = Math.hypot(e.vx, e.vz);
  if (v < 1e-6) {
    e.vx = 0;
    e.vz = 0;
    return;
  }
  const nueva = Math.max(0, v - cantidad * dt);
  const f = nueva / v;
  e.vx *= f;
  e.vz *= f;
}

function moverEje(e, mapa, eje, dt) {
  const dir = eje === 'x' ? e.vx : eje === 'y' ? e.vy : e.vz;
  if (dir === 0) return;

  if (eje === 'x') e.x += e.vx * dt;
  else if (eje === 'y') e.y += e.vy * dt;
  else e.z += e.vz * dt;

  const altura = alturaJugador(e);

  for (let pasada = 0; pasada < 2; pasada++) {
    let tocado = false;
    for (const c of mapa.cajas) {
      if (!solapan(cajaJugador(e.x, e.y, e.z, altura), c)) continue;
      tocado = true;

      // Autopaso: subir escalones bajos sin pararse (solo en suelo).
      if (eje !== 'y' && e.enSuelo) {
        const subir = c.max[1] + CONST.EPS;
        if (subir > e.y && subir - e.y <= CONST.PASO && !colisionaAncho(e, mapa, e.x, subir, e.z, altura)) {
          e.y = subir;
          continue;
        }
      }

      if (eje === 'x') {
        if (dir > 0) {
          e.x = c.min[0] - CONST.RADIO - CONST.EPS;
          e.pared = { nx: -1, nz: 0 };
        } else {
          e.x = c.max[0] + CONST.RADIO + CONST.EPS;
          e.pared = { nx: 1, nz: 0 };
        }
        e.paredEdad = 0;
        e.vx = 0;
      } else if (eje === 'z') {
        if (dir > 0) {
          e.z = c.min[2] - CONST.RADIO - CONST.EPS;
          e.pared = { nx: 0, nz: -1 };
        } else {
          e.z = c.max[2] + CONST.RADIO + CONST.EPS;
          e.pared = { nx: 0, nz: 1 };
        }
        e.paredEdad = 0;
        e.vz = 0;
      } else if (dir > 0) {
        e.y = c.min[1] - altura - CONST.EPS;
        e.vy = 0;
      } else {
        e.y = c.max[1] + CONST.EPS;
        e.vy = 0;
        e.enSuelo = true;
        e.saltos = 2;
        e.tiempoPared = CONST.WALL_TIEMPO_MAX;
        e.pared = null;
        e.paredEdad = 999;
        e.enPared = false;
        e.apoyando = false;
        e.apoyoPared = 0;
        e.ladoPared = 0;
        e.tiempoApoyo = 0;
      }
    }
    if (!tocado) break;
  }
}

function huecoParaLevantarse(e, mapa) {
  return !colisionaAncho(e, mapa, e.x, e.y, e.z, CONST.ALTURA);
}

export function paso(estado, input, mapa, dt, opciones = {}) {
  const e = { ...estado };
  e.tick += 1;
  // Multiplicador de velocidad para clases jugables (1 por defecto: bots y pruebas).
  const velFactor = Math.max(0.5, Math.min(1.5, Number(opciones.velocidad) || 1));

  if (typeof input.yaw === 'number') e.yaw = input.yaw;

  // dirección deseada en el plano
  const sen = Math.sin(e.yaw);
  const cos = Math.cos(e.yaw);
  const fx = -sen;
  const fz = -cos;
  const rx = cos;
  const rz = -sen;
  let wx = fx * (input.z || 0) + rx * (input.x || 0);
  let wz = fz * (input.z || 0) + rz * (input.x || 0);
  const largo = Math.hypot(wx, wz);
  if (largo > 1e-6) {
    wx /= largo;
    wz /= largo;
  } else {
    wx = 0;
    wz = 0;
  }

  actualizarHabilidad(e, input, opciones.clase, wx, wz, fx, fz, dt);
  // La Pesada se mueve más despacio mientras mantiene el escudo cinético.
  const factorHabilidad = factorVelocidadHabilidad(e);
  // la edad de la pared crece cada tick; a más de 120 ms se olvida
  e.paredEdad += dt;
  if (e.paredEdad > CONST.WALL_SALIDA_TOLERANCIA) {
    e.pared = null;
  }
  const paredCerca = !!e.pared && e.paredEdad <= CONST.WALL_SALIDA_TOLERANCIA;

  // --- salto (suelo → pared → aire) ---
  if (input.saltar) {
    if (e.enSuelo) {
      e.vy = CONST.SALTO_VY;
      e.enSuelo = false;
      e.saltos = 1;
      e.deslizando = false;
    } else if (paredCerca) {
      e.vx += e.pared.nx * CONST.SALTO_PARED_EMPUJE;
      e.vz += e.pared.nz * CONST.SALTO_PARED_EMPUJE;
      e.vy = CONST.SALTO_PARED_VY;
      e.saltos = 1;
      // El salto de pared deja margen para encadenar otra pared en el aire
      // sin tener que tocar suelo.
      e.tiempoPared = Math.max(
        e.tiempoPared,
        CONST.WALL_TIEMPO_MAX * CONST.WALL_RECARGA_SALTO
      );
      e.pared = null;
      e.paredEdad = 999;
      e.enPared = false;
      e.apoyando = false;
      e.apoyoPared = 0;
      e.ladoPared = 0;
      e.tiempoApoyo = 0;
    } else if (e.saltos > 0) {
      e.vy = CONST.DOBLE_SALTO_VY;
      e.saltos -= 1;
    }
    input = { ...input, saltar: false };
  }

  const velH = Math.hypot(e.vx, e.vz);

  // --- slide ---
  if (e.enSuelo && input.agacharse && !e.deslizando && velH > CONST.SLIDE_ENTRADA_VEL) {
    e.deslizando = true;
    e.vx *= 1.12;
    e.vz *= 1.12;
  }
  if (e.deslizando && (!input.agacharse || !e.enSuelo || Math.hypot(e.vx, e.vz) < CONST.SLIDE_VEL_MIN)) {
    if (huecoParaLevantarse(e, mapa)) e.deslizando = false;
  }

  // --- movimiento horizontal ---
  const impulsoActivo = e.habilidadTiempo > 0 && (e.habilidadTipo === 'asalto' || e.habilidadTipo === 'explorador');
  if (impulsoActivo) {
    const velocidad = e.habilidadTipo === 'asalto' ? 14 : 16;
    acelerar(e, e.habilidadX, e.habilidadZ, velocidad, 120, dt);
  } else if (e.enSuelo) {
    if (e.deslizando) {
      friccion(e, CONST.SLIDE_FRICCION, dt);
      acelerar(e, wx, wz, CONST.VEL_MAX_SUELO * velFactor * factorHabilidad, CONST.SLIDE_ACEL, dt);
    } else {
      if (largo < 0.1) friccion(e, CONST.FRICCION, dt);
      acelerar(e, wx, wz, CONST.VEL_MAX_SUELO * velFactor * factorHabilidad, CONST.ACEL_SUELO, dt);
    }
  } else {
    acelerar(e, wx, wz, CONST.VEL_MAX_AIRE * velFactor * factorHabilidad, CONST.ACEL_AIRE, dt);
  }

  // --- wall-run y gravedad ---
  e.enPared = false;
  e.apoyando = false;
  e.apoyoPared = 0;
  const paredCercaAhora = !!e.pared && e.paredEdad <= CONST.WALL_SALIDA_TOLERANCIA;
  if (!e.enSuelo && paredCercaAhora && e.tiempoPared > 0) {
    const hacia = wx * e.pared.nx + wz * e.pared.nz < 0.5;
    if (hacia && Math.hypot(e.vx, e.vz) > 2.5) {
      e.enPared = true;
      e.apoyando = true;
      e.tiempoPared -= dt;

      const nx = e.pared.nx;
      const nz = e.pared.nz;
      if (!e.enParedAntes) e.tiempoApoyo = 0;
      e.tiempoApoyo += dt;
      const apoyo = Math.max(0, 1 - e.tiempoApoyo / CONST.WALL_APOYO_TIEMPO);
      e.apoyoPared = apoyo;
      // Lado de la pared respecto a la vista (derecha +1, izquierda -1).
      const dotLado = -nx * Math.cos(e.yaw) + nz * Math.sin(e.yaw);
      e.ladoPared = dotLado >= 0 ? 1 : -1;

      const tx = -nz;
      const tz = nx;
      const vt = e.vx * tx + e.vz * tz;
      const sentido = Math.abs(vt) > 0.5 ? Math.sign(vt) : Math.sign(wx * tx + wz * tz) || 1;
      const objetivo =
        Math.max(Math.abs(vt), CONST.WALL_TANGENTE_MIN + CONST.WALL_APOYO_TANGENTE * apoyo) *
        sentido;
      e.vx += tx * (objetivo - vt);
      e.vz += tz * (objetivo - vt);

      // Apoyarse en la pared con la mano pega más el cuerpo durante el apoyo.
      const pegamento = CONST.WALL_PEGAMENTO + CONST.WALL_APOYO_PEGAMENTO * apoyo;
      e.vx -= nx * pegamento * dt;
      e.vz -= nz * pegamento * dt;

      // recortar la velocidad horizontal del wall-run
      const vh = Math.hypot(e.vx, e.vz);
      if (vh > CONST.WALL_MAX_HORIZONTAL) {
        e.vx *= CONST.WALL_MAX_HORIZONTAL / vh;
        e.vz *= CONST.WALL_MAX_HORIZONTAL / vh;
      }

      const gravedadPared = CONST.WALL_GRAVEDAD * (1 - (1 - CONST.WALL_APOYO_GRAVEDAD) * apoyo);
      e.vy -= gravedadPared * dt;
      if (e.vy < CONST.WALL_VY_MIN) e.vy = CONST.WALL_VY_MIN;
      if (!e.enParedAntes) e.vy = Math.max(e.vy, CONST.WALL_ENTRADA_VY);
    }
  }
  if (!e.enPared) {
    e.apoyando = false;
    e.apoyoPared = 0;
    e.ladoPared = 0;
    e.tiempoApoyo = 0;
    e.vy -= CONST.GRAVEDAD * dt * (e.habilidadTipo === 'pesada' && e.habilidadTiempo > 0 ? .4 : 1);
  }
  e.enParedAntes = e.enPared;

  // --- integrar con colisiones ---
  e.enSuelo = false;
  moverEje(e, mapa, 'x', dt);
  moverEje(e, mapa, 'z', dt);
  moverEje(e, mapa, 'y', dt);

  return e;
}

export { huecoParaLevantarse };
