// Pruebas de la lógica pura, sin navegador: `npm run pruebas`.
import { crearMapa, crearEstado, paso, alturaJugador } from '../src/logic/movimiento.js';
import { crearMision, pasoMision } from '../src/logic/mision.js';
import { CAJAS, APARICION, ZONA, CHECKPOINTS } from '../src/mundo/arena1.js';

const mapa = crearMapa(CAJAS);
const FIXED = 1 / 120;
const CERO = { x: 0, z: 0, yaw: 0, saltar: false, agacharse: false };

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
function simular(estado, segundos, entrada) {
  const n = Math.round(segundos / FIXED);
  let e = estado;
  for (let i = 0; i < n; i++) {
    e = paso(e, { ...CERO, ...entrada }, mapa, FIXED);
  }
  return e;
}

console.log('Movimiento');

prueba('se queda quieto en el suelo', () => {
  const e = simular(crearEstado(0, 0.5, 18), 1.5, CERO);
  afirmar(e.enSuelo, 'debería estar en el suelo');
  afirmar(Math.abs(e.y) < 0.02, `y debería ser ~0, es ${e.y.toFixed(3)}`);
});

prueba('salto simple alcanza ~2 m', () => {
  let e = crearEstado(0, 0, 18);
  let maxY = 0;
  for (let i = 0; i < 240; i++) {
    e = paso(e, { ...CERO, saltar: i === 10 }, mapa, FIXED);
    maxY = Math.max(maxY, e.y);
  }
  afirmar(maxY > 1.9 && maxY < 2.6, `altura ${maxY.toFixed(2)}`);
});

prueba('doble salto sube más', () => {
  let e = crearEstado(0, 0, 18);
  let maxY = 0;
  for (let i = 0; i < 300; i++) {
    e = paso(e, { ...CERO, saltar: i === 10 || i === 48 }, mapa, FIXED);
    maxY = Math.max(maxY, e.y);
  }
  afirmar(maxY > 3.4, `altura ${maxY.toFixed(2)}`);
});

prueba('no hay tercer salto', () => {
  let e = crearEstado(0, 0, 18);
  let maxY = 0;
  for (let i = 0; i < 320; i++) {
    e = paso(e, { ...CERO, saltar: i === 10 || i === 48 || i === 90 }, mapa, FIXED);
    maxY = Math.max(maxY, e.y);
  }
  afirmar(maxY < 4.6, `altura ${maxY.toFixed(2)}`);
});

prueba('no atraviesa una pared', () => {
  const muro = crearMapa([
    { min: [-10, -2, -10], max: [10, 0, 10] },
    { min: [1, 0, -10], max: [2, 6, 10] },
  ]);
  let e = crearEstado(0, 0, 0);
  for (let i = 0; i < 120; i++) e = paso(e, { ...CERO, x: 1 }, muro, FIXED);
  afirmar(e.x <= 0.66, `x=${e.x.toFixed(2)}, debería pararse en 0.65`);
});

prueba('wall-run: se pega a la pared y avanza sin caer en picado', () => {
  let e = crearEstado(-3.8, 3.5, -9);
  const y0 = e.y;
  const z0 = e.z;
  let entro = false;
  let minY = 99;
  for (let i = 0; i < 144; i++) {
    e = paso(e, { ...CERO, x: -0.7, z: 1 }, mapa, FIXED);
    if (e.enPared) entro = true;
    minY = Math.min(minY, e.y);
  }
  afirmar(entro, 'debería entrar en wall-run');
  afirmar(minY > y0 - 3.5, `cae demasiado: ${minY.toFixed(2)}`);
  afirmar(z0 - e.z > 6, `no avanza por la pared: z=${e.z.toFixed(2)}`);
});

prueba('salto de pared: empuje hacia arriba y hacia fuera', () => {
  let e = crearEstado(-2.0, 7, -36);
  for (let i = 0; i < 90; i++) e = paso(e, { ...CERO, x: -1 }, mapa, FIXED);
  afirmar(!!e.pared, 'debería tocar la pared de la torre');
  e = paso(e, { ...CERO, x: -1, saltar: true }, mapa, FIXED);
  afirmar(e.vy > 8, `vy=${e.vy.toFixed(2)}`);
  afirmar(e.vx > 1, `empuje vx=${e.vx.toFixed(2)}`);
});

prueba('slide: baja la altura y conserva velocidad', () => {
  let e = crearEstado(0, 0, 22);
  e = simular(e, 0.4, { z: 1 });
  const vAntes = Math.hypot(e.vx, e.vz);
  afirmar(vAntes > 8, `debería llegar a tope de velocidad, ${vAntes.toFixed(2)}`);
  e = simular(e, 0.25, { z: 1, agacharse: true });
  afirmar(e.deslizando, 'debería estar deslizando');
  afirmar(alturaJugador(e) < 1, 'la altura debería bajar');
  afirmar(Math.hypot(e.vx, e.vz) > 4, `velocidad ${Math.hypot(e.vx, e.vz).toFixed(2)}`);
  afirmar(e.y < 0.05, `debería seguir en el suelo, y=${e.y.toFixed(2)}`);
});

console.log('Misión');

prueba('respawn al caer y contador de caídas', () => {
  const m = crearMision({ zona: ZONA, checkpoints: CHECKPOINTS, aparicion: APARICION });
  const e = crearEstado(0, 0.02, 18);
  pasoMision(e, m, FIXED);
  e.y = -20;
  const evento = pasoMision(e, m, FIXED);
  afirmar(evento === 'respawn', `evento ${evento}`);
  afirmar(e.y > -1, `debería volver arriba, y=${e.y}`);
  afirmar(m.caidas === 1, 'debería contar una caída');
});

prueba('completa al entrar en la zona de recarga', () => {
  const m = crearMision({ zona: ZONA, checkpoints: CHECKPOINTS, aparicion: APARICION });
  const e = crearEstado(0, 12, -37);
  const evento = pasoMision(e, m, FIXED);
  afirmar(evento === 'completa', `evento ${evento}`);
  afirmar(m.completa, 'la misión debería quedar completa');
});

console.log('Ruta de la misión 1');

prueba('la plataforma 1 es alcanzable con un salto', () => {
  let alcanzable = false;
  for (let t = 0; t < 50 && !alcanzable; t++) {
    let e = crearEstado(0, 0, 13.5);
    for (let i = 0; i < 220; i++) {
      e = paso(e, { ...CERO, z: 1, saltar: i === t }, mapa, FIXED);
      if (i > 30 && e.enSuelo && e.z < 8 && e.z > 2 && Math.abs(e.y - 1.2) < 0.06) {
        alcanzable = true;
        break;
      }
    }
  }
  afirmar(alcanzable, 'ningún tiempo de salto llega a la plataforma 1');
});

prueba('la plataforma 2 es alcanzable saltando desde la 1', () => {
  let alcanzable = false;
  for (let t1 = 40; t1 < 100 && !alcanzable; t1 += 2) {
    for (let t2 = t1 + 8; t2 < t1 + 70 && !alcanzable; t2 += 4) {
      let e = crearEstado(0, 1.2, 7.5);
      for (let i = 0; i < 300; i++) {
        e = paso(e, { ...CERO, z: 1, saltar: i === t1 || i === t2 }, mapa, FIXED);
        if (i > t2 + 10 && e.enSuelo && e.z < -2 && e.z > -8 && Math.abs(e.y - 2.8) < 0.06) {
          alcanzable = true;
          break;
        }
      }
    }
  }
  afirmar(alcanzable, 'ninguna combinación de saltos llega a la plataforma 2');
});

prueba('wall-run: cruza el vacío y aterriza en la plataforma 3', () => {
  let alcanzable = false;
  for (let saltoInicio = 0; saltoInicio < 50 && !alcanzable; saltoInicio += 2) {
    for (let saltoSalida = 60; saltoSalida < 220 && !alcanzable; saltoSalida += 4) {
      let e = crearEstado(-1.5, 2.82, -7, 0);
      for (let i = 0; i < 420; i++) {
        const entrada = {
          x: i < saltoSalida ? -0.7 : 0.7,
          z: 1,
          yaw: 0,
          saltar: i === saltoInicio || i === saltoSalida,
          agacharse: false,
        };
        e = paso(e, entrada, mapa, FIXED);
        if (i > saltoSalida + 20 && e.enSuelo && Math.abs(e.y - 1.5) < 0.06 && e.z < -24) {
          alcanzable = true;
          break;
        }
      }
    }
  }
  afirmar(alcanzable, 'el wall-run no llega a la plataforma 3');
});

prueba('la torre se sube encadenando saltos de pared', () => {
  let e = crearEstado(0, 1.52, -35.5, 0);
  let maxY = 0;
  for (let i = 0; i < 1500; i++) {
    let x;
    let saltar = false;
    if (e.enSuelo) {
      x = e.x >= 0 ? 1 : -1;
      saltar = true;
    } else if (e.pared) {
      x = e.pared.nx;
      saltar = true;
    } else {
      x = Math.sign(e.vx) || (e.x >= 0 ? 1 : -1);
    }
    e = paso(e, { x, z: 0, yaw: 0, saltar, agacharse: false }, mapa, FIXED);
    maxY = Math.max(maxY, e.y);
    if (maxY > 12.2) break;
  }
  afirmar(maxY > 12.2, `solo sube hasta y=${maxY.toFixed(2)}`);
});

prueba('wall-run: apoyo de mano con lado correcto y agarre inicial', () => {
  const muro = crearMapa([
    { min: [-10, -2, -10], max: [10, 0, 10] },
    { min: [1, 0, -10], max: [2, 6, 10] },
  ]);
  let e = crearEstado(0, 2.2, 0, 0);
  let entro = false;
  let apoyoMax = 0;
  for (let i = 0; i < 120; i++) {
    e = paso(e, { ...CERO, x: 1, z: 1 }, muro, FIXED);
    if (e.enPared) {
      entro = true;
      apoyoMax = Math.max(apoyoMax, e.apoyoPared);
      if (e.apoyando && e.apoyoPared >= 0) break;
    }
  }
  afirmar(entro && e.enPared, 'debería entrar en wall-run');
  afirmar(e.apoyando && e.apoyoPared > 0.7, `debería apoyar la mano al entrar (${e.apoyoPared.toFixed(2)})`);
  afirmar(e.ladoPared === 1, `pared a la derecha debería dar lado +1, da ${e.ladoPared}`);
  afirmar(apoyoMax > 0.8, `el apoyo inicial debería ser fuerte (${apoyoMax.toFixed(2)})`);

  // Al soltar la pared y aterrizar, el apoyo se limpia.
  let salio = null;
  for (let i = 0; i < 240; i++) {
    e = paso(e, { ...CERO, x: -1, z: 0 }, muro, FIXED);
    if (e.enSuelo) {
      salio = e;
      break;
    }
  }
  afirmar(!!salio, 'debería aterrizar al soltar la pared');
  afirmar(!salio.apoyando && salio.apoyoPared === 0 && salio.ladoPared === 0, 'al aterrizar se limpia el apoyo');

  // La misma pared con el jugador mirando al revés queda a su izquierda.
  let e2 = crearEstado(0, 2.2, 0, Math.PI);
  let ladoIzq = 0;
  for (let i = 0; i < 120; i++) {
    e2 = paso(e2, { ...CERO, yaw: Math.PI, x: -1, z: 1 }, muro, FIXED);
    if (e2.enPared) {
      ladoIzq = e2.ladoPared;
      break;
    }
  }
  afirmar(ladoIzq === -1, `pared a la izquierda debería dar lado -1, da ${ladoIzq}`);
});

prueba('el apoyo frena la caída y el salto de pared permite encadenar paredes', () => {
  const pasillo = crearMapa([
    { min: [-10, -2, -10], max: [10, 0, 10] },
    { min: [1.2, 0, -10], max: [2, 6, 10] },
    { min: [-2, 0, -10], max: [-1.2, 6, 10] },
  ]);
  let e = crearEstado(0.8, 3.0, 0, 0);
  e.enSuelo = false;
  e.vx = 2;
  e.vz = -7;
  let yEntrada = null;
  let vyEntrada = null;
  for (let i = 0; i < 30 && !e.enPared; i++) {
    e = paso(e, { ...CERO, x: 1, z: 1 }, pasillo, FIXED);
    if (e.enPared) {
      yEntrada = e.y;
      vyEntrada = e.vy;
    }
  }
  afirmar(e.enPared, 'debería engancharse a la pared derecha');
  for (let i = 0; i < 24; i++) e = paso(e, { ...CERO, x: 1, z: 1 }, pasillo, FIXED);
  afirmar(e.enPared, 'debería seguir pegado durante el apoyo');
  afirmar(e.vy >= -0.4, `el apoyo frena la caída (vy=${e.vy.toFixed(2)})`);
  afirmar(Number.isFinite(yEntrada) && Number.isFinite(vyEntrada), 'debería registrar la entrada');
  afirmar(e.ladoPared === 1, 'la pared derecha queda a la derecha');

  const antesSalto = e.tiempoPared;
  e = paso(e, { ...CERO, x: 1, z: 1, saltar: true }, pasillo, FIXED);
  afirmar(e.vy > 8 && e.vx < 0, `el salto de pared empuja arriba y al centro (vx=${e.vx.toFixed(2)}, vy=${e.vy.toFixed(2)})`);
  afirmar(
    e.tiempoPared >= 2.6 * 0.45 - 0.001 && e.tiempoPared >= antesSalto - 0.001,
    `el salto recarga parte del tiempo de pared (${e.tiempoPared.toFixed(2)})`
  );
  const trasSalto = e.tiempoPared;

  let enParedIzq = false;
  for (let i = 0; i < 90 && !e.enSuelo; i++) {
    e = paso(e, { ...CERO, x: -1, z: 1 }, pasillo, FIXED);
    if (e.enPared && e.ladoPared === -1) {
      enParedIzq = true;
      break;
    }
  }
  afirmar(enParedIzq, 'debería encadenar la pared izquierda sin tocar el suelo');
  afirmar(e.tiempoPared > 0 && e.tiempoPared <= trasSalto + 0.001, 'el presupuesto de pared se conserva al encadenar');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas pasan.');
