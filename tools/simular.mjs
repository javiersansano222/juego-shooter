// Simulador de balance: partidas enteras sin navegador (regla 4).
// Mide la campaña completa: supervivencia, torneo y final.
import { crearMapa, crearEstado, paso } from '../src/logic/movimiento.js';
import { crearMision, pasoMision, anotarPunto } from '../src/logic/mision.js';
import {
  crearBot,
  pasoBot,
  danoEfectivoBot,
  reaccionarGolpeBot,
  reiniciarTacticaBot,
} from '../src/logic/bots.js';
import {
  ARMAS,
  crearProyectil,
  avanzarProyectiles,
  direccionDesdeAngulos,
} from '../src/logic/proyectiles.js';
import { CAJAS } from '../src/mundo/arena1.js';
import { CAMPANA } from '../src/mundo/campana.js';

const FIXED = 1 / 120;
const REAPARICION = 2.5;
const PROTECCION = 1.2;
const mapa = crearMapa(CAJAS);

// modo: 'quieto' (no se mueve ni dispara), 'movil' (se mueve, no dispara),
// 'activo' (se mueve, apunta y dispara). Los tres con el mismo RNG.
function simular(indice, { modo = 'activo', semilla = 1, maxT = 180 } = {}) {
  const cfg = CAMPANA[indice];
  const m = crearMision({ ...cfg, aparicion: cfg.aparicion });
  let estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z, cfg.aparicion.yaw);
  const bots = cfg.bots.map((b, i) =>
    crearBot(`bot${i}`, b.x, b.y, b.z, { ...b, semilla: semilla + i * 101 })
  );

  let vida = 100;
  let invulnerable = 0;
  let proyectiles = [];
  let t = 0;
  let enfriamiento = 0;
  let signo = semilla % 2 ? 1 : -1;
  let tCambio = 0.5;
  let bajas = 0;

  const reaparecen = cfg.tipo === 'sobrevivir' || cfg.tipo === 'puntos';
  const movil = modo !== 'quieto';
  const dispara = modo === 'activo';

  while (t < maxT) {
    // Objetivo vivo más cercano.
    let objetivo = null;
    let mejor = Infinity;
    for (const b of bots) {
      if (!b.vivo) continue;
      const d = Math.hypot(b.estado.x - estado.x, b.estado.z - estado.z);
      if (d < mejor) {
        mejor = d;
        objetivo = b;
      }
    }

    // Puntería con adelanto: las balas tardan (no hay hitscan).
    let yaw = estado.yaw;
    let pitch = 0;
    if (objetivo) {
      const tViaje = mejor / ARMAS.rifle.velocidad;
      const px = objetivo.estado.x + objetivo.estado.vx * tViaje;
      const pz = objetivo.estado.z + objetivo.estado.vz * tViaje;
      yaw = Math.atan2(-(px - estado.x), -(pz - estado.z));
      pitch = Math.atan2(
        objetivo.estado.y + 0.9 - (estado.y + 1.52),
        Math.max(0.1, Math.hypot(px - estado.x, pz - estado.z))
      );
    }

    let x = 0;
    let z = 0;
    if (movil) {
      tCambio -= FIXED;
      if (tCambio <= 0) {
        signo *= -1;
        tCambio = 0.5 + (semilla % 7) * 0.08;
      }
      x = signo;
      if (estado.x > 4.8) x = -1;
      if (estado.x < -4.8) x = 1;
      // No salirse de la plataforma: la puntería va con el ratón, pero el
      // movimiento se corrige hacia el centro cuando toca el borde.
      // La zona de duelo queda al sur de los contenedores de cobertura
      // (z ≤ 15,2), así que el jugador simulado se mueve entre z 15,8 y 23.
      if (estado.z > 23) z = 1;
      else if (estado.z < 15.8) z = -1;
    }
    const tick = Math.round(t / FIXED);
    const saltar = movil && tick % 220 === 0;
    estado = paso(estado, { x, z, yaw, saltar, agacharse: false }, mapa, FIXED);

    if (invulnerable > 0) invulnerable = Math.max(0, invulnerable - FIXED);

    if (dispara) {
      enfriamiento -= FIXED;
      if (enfriamiento <= 0 && objetivo) {
        enfriamiento = 1 / ARMAS.rifle.cadencia;
        const d = direccionDesdeAngulos(yaw, pitch);
        const ojo = estado.y + 1.52;
        proyectiles.push(
          crearProyectil(
            estado.x + d.x * 0.6,
            ojo + d.y * 0.6,
            estado.z + d.z * 0.6,
            d,
            ARMAS.rifle,
            'jugador'
          )
        );
      }
    }

    for (const b of bots) {
      if (!b.vivo) {
        if (reaparecen && b.tiempoRespawn > 0) {
          b.tiempoRespawn -= FIXED;
          if (b.tiempoRespawn <= 0) {
            b.vivo = true;
            b.vida = b.vidaMax;
            b.estado = crearEstado(b.aparicion.x, b.aparicion.y, b.aparicion.z, 0);
            b.enfriamiento = 1;
            reiniciarTacticaBot(b);
            b.fase = 'PATRULLAR';
          }
        }
        continue;
      }
      const decision = pasoBot(b, estado, mapa, ARMAS.rifle, FIXED);
      b.estado = paso(b.estado, decision.input, mapa, FIXED, { velocidad: decision.velocidad });
      if (b.estado.y < -10) {
        b.estado = crearEstado(b.aparicion.x, b.aparicion.y, b.aparicion.z, 0);
      }
      if (decision.disparo) {
        const d = direccionDesdeAngulos(decision.disparo.yaw, decision.disparo.pitch);
        const armaBot = { ...ARMAS.rifle, dano: ARMAS.rifle.dano * b.danoFactor };
        proyectiles.push(
          crearProyectil(
            decision.disparo.x + d.x * 0.5,
            decision.disparo.y + d.y * 0.5,
            decision.disparo.z + d.z * 0.5,
            d,
            armaBot,
            b.id
          )
        );
      }
    }

    const objetivos = [
      {
        id: 'jugador',
        x: estado.x,
        y: estado.y,
        z: estado.z,
        altura: 1.7,
        vivo: vida > 0 && invulnerable <= 0,
      },
      ...bots.filter((b) => b.vivo).map((b) => ({
        id: b.id,
        x: b.estado.x,
        y: b.estado.y,
        z: b.estado.z,
        altura: 1.7,
        vivo: true,
      })),
    ];
    const r = avanzarProyectiles(proyectiles, { cajas: mapa.cajas, objetivos }, FIXED);
    proyectiles = r.proyectiles;

    for (const g of r.golpes) {
      if (g.id === 'jugador') {
        vida -= g.dano;
      } else if (g.id) {
        const b = bots.find((x2) => x2.id === g.id);
        if (b && b.vivo) {
          b.vida = Math.max(0, b.vida - danoEfectivoBot(b, g.dano));
          if (b.vida <= 0) {
            b.vivo = false;
            b.tiempoRespawn = REAPARICION;
            bajas += 1;
            if (cfg.tipo === 'puntos') anotarPunto(m, 'jugador');
          } else {
            reaccionarGolpeBot(b);
          }
        }
      }
    }

    if (vida <= 0) {
      if (cfg.tipo === 'puntos') {
        anotarPunto(m, 'rival');
        m.derribos += 1;
        vida = 100;
        invulnerable = PROTECCION;
        estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z, cfg.aparicion.yaw);
        proyectiles = proyectiles.filter((p) => p.dueno === 'jugador');
      } else {
        return { gano: false, tiempo: t, bajas, marcador: null };
      }
    }

    // Reglas de la misión, también en la simulación: una caída cuenta.
    const evento = pasoMision(estado, m, FIXED, { bots });
    if (evento === 'respawn' && cfg.tipo === 'puntos') invulnerable = PROTECCION;
    if (m.completa) {
      return {
        gano: m.ganada,
        tiempo: m.tiempo,
        bajas,
        marcador: cfg.tipo === 'puntos' ? [m.puntosJugador, m.puntosRival] : null,
      };
    }

    t += FIXED;
  }

  return {
    gano: false,
    tiempo: t,
    bajas,
    marcador: cfg.tipo === 'puntos' ? [m.puntosJugador, m.puntosRival] : null,
  };
}

function resumen(nombre, resultados, conMarcador = false) {
  const victorias = resultados.filter((r) => r.gano).length;
  const tiempo = resultados.reduce((a, r) => a + r.tiempo, 0) / resultados.length;
  const bajas = resultados.reduce((a, r) => a + r.bajas, 0) / resultados.length;
  let linea =
    `${nombre.padEnd(10)} gana ${String(Math.round((victorias / resultados.length) * 100)).padStart(3)}%` +
    `  ·  tiempo medio ${tiempo.toFixed(1).padStart(5)} s` +
    `  ·  bajas ${bajas.toFixed(1)}`;
  if (conMarcador) {
    const conMarcadorResultados = resultados.filter((r) => r.marcador);
    const j =
      conMarcadorResultados.reduce((a, r) => a + r.marcador[0], 0) / conMarcadorResultados.length;
    const rival =
      conMarcadorResultados.reduce((a, r) => a + r.marcador[1], 0) / conMarcadorResultados.length;
    linea += `  ·  marcador ${j.toFixed(1)}-${rival.toFixed(1)}`;
  }
  console.log(linea);
}

const MODOS = ['quieto', 'movil', 'activo'];
const N = 150;

console.log('Misión 3 · sobrevivir 45 s contra Trueno');
for (const modo of MODOS) {
  const resultados = [];
  for (let s = 0; s < N; s++) resultados.push(simular(2, { modo, semilla: s + 1 }));
  resumen(modo, resultados);
}

console.log('\nMisión 4 · primero a 10 · 3 unidades');
for (const modo of MODOS) {
  const resultados = [];
  for (let s = 0; s < N; s++) resultados.push(simular(3, { modo, semilla: s + 1 }));
  resumen(modo, resultados, true);
}

console.log('\nMisión 5 · primero a 15 · Trueno + 2 unidades (rival empieza 3)');
for (const modo of MODOS) {
  const resultados = [];
  for (let s = 0; s < N; s++) resultados.push(simular(4, { modo, semilla: s + 1 }));
  resumen(modo, resultados, true);
}
