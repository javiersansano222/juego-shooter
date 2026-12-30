// Proyectiles: balas con velocidad, no hitscan. Lógica pura (regla 2).
// Ventaja: el host puede simularlas sin lag compensation (ver diseno.md).

export const ARMAS = {
  rifle: {
    nombre: 'Fusil VK-7',
    cadencia: 8.5,     // disparos por segundo
    dano: 20,
    velocidad: 58,     // m/s (las balas se ven y se pueden esquivar)
    dispersion: 0.009,
    vida: 2,           // segundos
    color: 0x9fe8ff,
  },
};

export function direccionDesdeAngulos(yaw, pitch) {
  const cp = Math.cos(pitch);
  return { x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp };
}

export function crearProyectil(x, y, z, dir, arma, dueno) {
  return {
    x, y, z,
    vx: dir.x * arma.velocidad,
    vy: dir.y * arma.velocidad,
    vz: dir.z * arma.velocidad,
    vida: arma.vida,
    dano: arma.dano,
    dueno,
  };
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

// Avanza todas las balas un tick. Devuelve las que siguen y los golpes.
// En campaña, las balas de los bots solo pueden dar al jugador. En red se
// activa `todosContraTodos` para que cualquier bala valide contra cualquier
// jugador distinto de su dueño.
export function avanzarProyectiles(proyectiles, mundo, dt, opciones = {}) {
  const { todosContraTodos = false, puedeDaniar = null } = opciones;
  const vivos = [];
  const golpes = [];

  for (const p of proyectiles) {
    const ax = p.x;
    const ay = p.y;
    const az = p.z;
    const bx = ax + p.vx * dt;
    const by = ay + p.vy * dt;
    const bz = az + p.vz * dt;

    let tMin = Infinity;
    let golpe = null;

    for (const c of mundo.cajas) {
      const t = segmentoCaja(ax, ay, az, bx, by, bz, c);
      if (t !== null && t < tMin) {
        tMin = t;
        golpe = { tipo: 'pared', id: null, dano: 0 };
      }
    }

    for (const e of mundo.objetivos) {
      if (!e.vivo || e.id === p.dueno) continue;
      // En la campaña todos los bots disparan al jugador: una bala de bot no
      // puede dañar a otro bot (ni regalarle un punto al jugador).
      if (!todosContraTodos && p.dueno !== 'jugador' && e.id !== 'jugador') continue;
      // En duelos por equipos la bala atraviesa a los compañeros sin dañarlos.
      if (puedeDaniar && !puedeDaniar(p.dueno, e.id)) continue;
      const r = 0.45;
      const h = e.altura ?? 1.7;
      const caja = { min: [e.x - r, e.y, e.z - r], max: [e.x + r, e.y + h, e.z + r] };
      const t = segmentoCaja(ax, ay, az, bx, by, bz, caja);
      if (t !== null && t < tMin) {
        tMin = t;
        golpe = { tipo: 'entidad', id: e.id, dano: p.dano, dueno: p.dueno };
      }
    }

    if (golpe) {
      golpes.push({
        ...golpe,
        x: ax + (bx - ax) * tMin,
        y: ay + (by - ay) * tMin,
        z: az + (bz - az) * tMin,
        vx: p.vx,
        vy: p.vy,
        vz: p.vz,
      });
      continue;
    }

    p.x = bx;
    p.y = by;
    p.z = bz;
    p.vida -= dt;
    if (p.vida > 0) vivos.push(p);
  }

  return { proyectiles: vivos, golpes };
}
