// Pruebas de combate y misiones 2-5, sin navegador: `npm run pruebas`.
import { crearMapa, crearEstado, paso } from '../src/logic/movimiento.js';
import { crearMision, pasoMision, anotarPunto } from '../src/logic/mision.js';
import {
  crearBot,
  pasoBot,
  hayLineaDeVision,
  danoEfectivoBot,
  reaccionarGolpeBot,
  puntosDeCobertura,
  elegirCobertura,
  reiniciarTacticaBot,
  normalizarPerfilBot,
  PERFILES_BOT,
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
import {
  HABILIDADES,
  absorberDanoHabilidad,
  esGolpeFrontal,
  factorVelocidadHabilidad,
} from '../src/logic/habilidadesMovimiento.js';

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

console.log('IA táctica: coberturas y flancos');

prueba('la arena tiene contenedores de cobertura altos fuera del carril central', () => {
  const coberturas = CAJAS.filter((c) => c.tipo === 'cobertura');
  afirmar(coberturas.length >= 2, `esperaba al menos 2 coberturas, hay ${coberturas.length}`);
  for (const c of coberturas) {
    afirmar(Math.abs(c.min[1]) < 0.05, `${c.nombre}: debe apoyarse en la plataforma`);
    afirmar(c.max[1] >= 1.8, `${c.nombre}: debe tapar a un operativo de pie (${c.max[1]})`);
    afirmar(c.min[0] > 2.5 || c.max[0] < -2.5, `${c.nombre}: no debe invadir el carril central`);
  }
  afirmar(hayLineaDeVision(mapa, 0, 1.35, 13.5, 0, 0.9, 18), 'el carril central debe quedar despejado');
  afirmar(hayLineaDeVision(mapa, 0, 1.35, 13.5, 0, 0.9, 22), 'el carril central debe seguir despejado hasta el spawn');
});

prueba('las coberturas se derivan de las cajas: ocultan cabeza y torso y no existen en campo abierto', () => {
  const bot = crearBot('bot0', 4.5, 0.02, 18, { semilla: 9 });
  const jugador = { x: 0, y: 0.02, z: 22, vida: 100 };
  const puntos = puntosDeCobertura(mapa, jugador, bot, 9);
  afirmar(puntos.length > 0, 'debería haber coberturas cerca del bot');
  for (const p of puntos) {
    afirmar(
      !hayLineaDeVision(mapa, jugador.x, jugador.y + 1.5, jugador.z, p.x, p.y + 1.55, p.z),
      'la cabeza debería quedar oculta'
    );
    afirmar(
      !hayLineaDeVision(mapa, jugador.x, jugador.y + 1.5, jugador.z, p.x, p.y + 0.95, p.z),
      'el torso debería quedar oculto'
    );
    afirmar(Math.abs(p.y - 0.02) < 0.5, `el punto debería estar en la plataforma (y=${p.y})`);
    afirmar(p.distJugador >= 2.6, 'no debería pegarse al jugador');
  }
  const elegida = elegirCobertura(bot, jugador, mapa);
  afirmar(
    elegida && elegida.dist <= 7 && elegida.x > 2.5 && Math.abs(elegida.y - 0.02) < 0.5,
    'debería preferir una cobertura cercana del lado este'
  );
  afirmar(
    elegida && !hayLineaDeVision(mapa, jugador.x, jugador.y + 1.5, jugador.z, elegida.x, elegida.y + 1.55, elegida.z),
    'la cobertura elegida debe ocultar al bot'
  );
  const abierto = crearMapa([{ min: [-20, -2, -20], max: [20, 0, 20] }]);
  afirmar(puntosDeCobertura(abierto, jugador, bot, 9).length === 0, 'en campo abierto no hay coberturas');
  const conMuro = crearMapa([
    { min: [-20, -2, -20], max: [20, 0, 20] },
    { min: [-4, 0, 10], max: [4, 2, 11] },
  ]);
  const enMuro = puntosDeCobertura(conMuro, { x: 0, y: 0, z: 16 }, crearBot('b', 0, 0, 5, { semilla: 3 }), 9);
  afirmar(enMuro.length > 0, 'un muro alto también ofrece cobertura');
  afirmar(
    enMuro.some((p) => p.z < 10),
    'debe haber puntos de cobertura detrás del muro respecto al jugador'
  );
});

prueba('un bot herido busca cobertura, llega y queda oculto', () => {
  const bot = crearBot('bot0', 4.5, 0.02, 18, { perfil: 'asalto', semilla: 21 });
  bot.vida = bot.vidaMax * 0.3;
  bot.fase = 'ATACAR';
  const jugador = { x: 0, y: 0.02, z: 22, vx: 0, vy: 0, vz: 0, vida: 100 };
  let camino = false;
  let cubierto = false;
  let oculto = false;
  for (let i = 0; i < 120 * 4; i++) {
    const d = pasoBot(bot, jugador, mapa, ARMAS.rifle, FIXED);
    if (d.tactica === 'cubrir' || bot.tactica === 'cubrir') camino = true;
    bot.estado = paso(bot.estado, d.input, mapa, FIXED, { velocidad: d.velocidad });
    if (bot.tactica === 'cubierto') {
      cubierto = true;
      oculto =
        !hayLineaDeVision(mapa, jugador.x, jugador.y + 1.5, jugador.z, bot.estado.x, bot.estado.y + 1.55, bot.estado.z) &&
        !hayLineaDeVision(mapa, jugador.x, jugador.y + 1.5, jugador.z, bot.estado.x, bot.estado.y + 0.95, bot.estado.z);
      break;
    }
  }
  afirmar(camino, 'debería empezar a moverse hacia una cobertura');
  afirmar(cubierto, 'debería llegar y quedar en estado cubierto');
  afirmar(oculto, 'en cobertura no debería ser visible desde el jugador');
  afirmar(Math.abs(bot.estado.y - 0.02) < 0.5, 'no debería caerse de la plataforma');
});

prueba('desde la cobertura se asoma, dispara y vuelve a cubrirse', () => {
  const bot = crearBot('bot0', 4.5, 0.02, 18, { perfil: 'asalto', semilla: 33 });
  bot.vida = bot.vidaMax * 0.3;
  bot.fase = 'ATACAR';
  const jugador = { x: 0, y: 0.02, z: 22, vx: 0, vy: 0, vz: 0, vida: 100 };
  let estuvoCubierto = false;
  let asomo = false;
  let volvio = false;
  let disparo = false;
  let disparoAsomado = false;
  for (let i = 0; i < 120 * 10; i++) {
    const d = pasoBot(bot, jugador, mapa, ARMAS.rifle, FIXED);
    if (d.tactica === 'asomar') {
      asomo = true;
      if (d.disparo) disparoAsomado = true;
    }
    if (d.disparo) disparo = true;
    if (bot.tactica === 'cubierto') estuvoCubierto = true;
    if (estuvoCubierto && asomo && (bot.tactica === 'cubrir' || bot.tactica === 'cubierto')) volvio = true;
    bot.estado = paso(bot.estado, d.input, mapa, FIXED, { velocidad: d.velocidad });
  }
  afirmar(estuvoCubierto, 'debería cubrirse primero');
  afirmar(asomo, 'debería asomarse al agotarse la pausa en cobertura');
  afirmar(volvio, 'debería volver a la cobertura tras asomarse');
  afirmar(disparo, 'debería disparar en algún momento');
  afirmar(disparoAsomado, 'debería disparar mientras está asomado');
});

prueba('el explorador flanquea más que la pesada y los perfiles se normalizan', () => {
  const abierto = crearMapa([{ min: [-20, -2, -20], max: [20, 0, 20] }]);
  const corre = (perfil) => {
    let flanqueo = 0;
    let maxDesvioX = 0;
    for (let semilla = 1; semilla <= 10; semilla++) {
      const bot = crearBot('bot0', 0, 0, 0, { perfil, semilla, error: 1 });
      bot.fase = 'ATACAR';
      const jugador = { x: 0, y: 0, z: 7, vx: 0, vy: 0, vz: 0, vida: 100 };
      for (let i = 0; i < 120 * 6; i++) {
        const d = pasoBot(bot, jugador, abierto, ARMAS.rifle, FIXED);
        if (d.tactica === 'flanquear') flanqueo += 1;
        bot.estado = paso(bot.estado, d.input, abierto, FIXED, { velocidad: d.velocidad });
        maxDesvioX = Math.max(maxDesvioX, Math.abs(bot.estado.x));
      }
    }
    return { flanqueo, maxDesvioX, perfil: normalizarPerfilBot(perfil) };
  };
  const exp = corre('explorador');
  const pes = corre('pesada');
  afirmar(exp.perfil === 'explorador' && pes.perfil === 'pesada', 'los perfiles deberían respetarse');
  afirmar(exp.flanqueo > 0, 'el explorador debería intentar flanquear');
  afirmar(exp.flanqueo > pes.flanqueo, `el explorador flanquea más (${exp.flanqueo} vs ${pes.flanqueo})`);
  afirmar(exp.maxDesvioX > 0.5 || pes.maxDesvioX > 0.5, 'debería desplazarse lateralmente');
  afirmar(normalizarPerfilBot('inventado') === 'asalto' && normalizarPerfilBot('pesada') === 'pesada', 'perfil desconocido → asalto');
  afirmar(PERFILES_BOT.pesada.velocidad < PERFILES_BOT.explorador.velocidad, 'la pesada es más lenta que el explorador');
});

prueba('la táctica es determinista con la misma semilla y se reinicia al reaparecer', () => {
  const correr = () => {
    const bot = crearBot('b', 4.5, 0.02, 18, { perfil: 'explorador', semilla: 77 });
    bot.vida = bot.vidaMax * 0.3;
    bot.fase = 'ATACAR';
    const jugador = { x: -1, y: 0.02, z: 22, vx: 2, vy: 0, vz: 0, vida: 100 };
    const rastro = [];
    for (let i = 0; i < 120 * 6; i++) {
      const d = pasoBot(bot, jugador, mapa, ARMAS.rifle, FIXED);
      bot.estado = paso(bot.estado, d.input, mapa, FIXED, { velocidad: d.velocidad });
      if (i % 30 === 0) rastro.push([+bot.estado.x.toFixed(3), +bot.estado.z.toFixed(3), bot.tactica]);
    }
    return JSON.stringify(rastro);
  };
  afirmar(correr() === correr(), 'dos ejecuciones con la misma semilla deben coincidir');
  const bot = crearBot('b', 0, 0, 18, { perfil: 'asalto', semilla: 5 });
  bot.tactica = 'cubierto';
  bot.cobertura = { x: 1, y: 0, z: 1 };
  bot.asomoObjetivo = { x: 2, y: 0, z: 2 };
  bot.tacticaTiempo = 2;
  bot.esquivaTiempo = 1;
  bot.esquivaEnfria = 1;
  reiniciarTacticaBot(bot);
  afirmar(
    bot.tactica === 'ninguna' && bot.cobertura === null && bot.asomoObjetivo === null &&
      bot.tacticaTiempo === 0 && bot.esquivaTiempo === 0 && bot.esquivaEnfria === 0 && bot.tacticaEnfria > 0,
    'debería limpiar cobertura, asomo y esquiva'
  );
});

console.log('Habilidades de clase');

const campoAbierto = crearMapa([{ min: [-40, -2, -40], max: [40, 0, 40] }]);
const SIN_HAB = { x: 0, z: 0, yaw: 0, saltar: false, agacharse: false };
const CON_HAB = { ...SIN_HAB, habilidad: true };

prueba('cada clase tiene habilidad con nombre, descripción, recarga y contrajuego', () => {
  for (const clase of ['asalto', 'pesada', 'explorador']) {
    const h = HABILIDADES[clase];
    afirmar(!!h && h.nombre.length > 2 && h.descripcion.length > 15, `${clase}: falta nombre o descripción`);
    afirmar(h.recarga >= 5 && h.duracion > 0, `${clase}: recarga o duración inválidas`);
  }
  afirmar(HABILIDADES.pesada.escudo === 55 && HABILIDADES.pesada.lentitud > 0, 'la Pesada debe tener escudo y lentitud');
  afirmar(HABILIDADES.explorador.pulso.radio === 20 && HABILIDADES.explorador.pulso.duracion === 4, 'el Explorador debe tener pulso 20 m / 4 s');
  afirmar(HABILIDADES.explorador.velocidad > HABILIDADES.asalto.velocidad, 'el paso del Explorador debe ser más rápido que el impulso');
});

prueba('Asalto: impulso hacia delante, recarga y bloqueo durante el enfriamiento', () => {
  let e = crearEstado(0, 0, 0, 0);
  e = paso(e, CON_HAB, campoAbierto, FIXED, { clase: 'asalto' });
  afirmar(e.habilidadTipo === 'asalto' && e.habilidadTiempo > 0, 'debería activar el impulso');
  afirmar(Math.abs(e.habilidadEspera - HABILIDADES.asalto.recarga) < 1e-9, `recarga ${e.habilidadEspera}`);
  afirmar(e.vz < -13.5 && Math.abs(e.vx) < 1e-6, `debería salir a ~14 m/s hacia delante (vz=${e.vz.toFixed(2)})`);
  const antes = e.habilidadEspera;
  e = paso(e, CON_HAB, campoAbierto, FIXED, { clase: 'asalto' });
  afirmar(e.habilidadEspera < antes && e.habilidadEspera > antes - 0.02, 'no debería reactivarse durante la recarga');
  for (let i = 0; i < Math.ceil(HABILIDADES.asalto.recarga / FIXED) + 4; i++) {
    e = paso(e, SIN_HAB, campoAbierto, FIXED, { clase: 'asalto' });
  }
  afirmar(e.habilidadEspera === 0, 'la recarga debería terminar');
  const xAntes = e.x;
  e = paso(e, CON_HAB, campoAbierto, FIXED, { clase: 'asalto' });
  afirmar(e.habilidadEspera > HABILIDADES.asalto.recarga - 0.01 && e.habilidadTiempo > 0, 'debería poder reactivarse');
  afirmar(Math.abs(e.x - xAntes) < 0.5, 'el impulso sin dirección lateral no debería desplazar en x');
});

prueba('Explorador: paso aéreo (mantiene altura) y pulso de rastreo de 4 s', () => {
  let e = crearEstado(0, 3, 0, 0);
  e.enSuelo = false;
  e.vy = -2;
  e.saltos = 1;
  e = paso(e, CON_HAB, campoAbierto, FIXED, { clase: 'explorador' });
  afirmar(e.habilidadTipo === 'explorador' && Math.abs(e.habilidadEspera - HABILIDADES.explorador.recarga) < 1e-9, 'debería activar el paso aéreo');
  afirmar(e.vz < -15.5 && e.vy >= 1.0, `impulso aéreo incorrecto (vz=${e.vz.toFixed(2)}, vy=${e.vy.toFixed(2)})`);
  afirmar(e.pulsoTiempo === 4 && e.pulsoRadio === 20 && e.pulsoVersion === 1, 'debería lanzar el pulso de 20 m / 4 s');
  for (let i = 0; i < 120 * 2; i++) e = paso(e, SIN_HAB, campoAbierto, FIXED, { clase: 'explorador' });
  afirmar(e.pulsoTiempo > 1.9 && e.pulsoTiempo < 2.1, `el pulso debería durar 4 s (quedan ${e.pulsoTiempo.toFixed(2)})`);
  for (let i = 0; i < 120 * 2 + 12; i++) e = paso(e, SIN_HAB, campoAbierto, FIXED, { clase: 'explorador' });
  afirmar(e.pulsoTiempo === 0, 'el pulso debería caducar');
});

prueba('Pesada: escudo cinético frontal, absorción limitada, rotura y lentitud', () => {
  let e = crearEstado(0, 0, 0, 0);
  e = paso(e, CON_HAB, campoAbierto, FIXED, { clase: 'pesada' });
  afirmar(e.habilidadTipo === 'pesada' && e.escudo === 55 && Math.abs(e.habilidadTiempo - 2.6) < 1e-9, 'debería desplegar el escudo de 55');
  afirmar(Math.abs(e.habilidadEspera - 14) < 1e-9, 'recarga del escudo incorrecta');
  afirmar(Math.abs(e.vx) < 1e-6 && Math.abs(e.vz) < 1e-6, 'el escudo no debe dar impulso');
  afirmar(Math.abs(factorVelocidadHabilidad(e) - 0.65) < 1e-9, 'el escudo debería ralentizar un 35 %');

  // Yaw 0 mira a -z: el disparo frontal viaja hacia +z.
  let r = absorberDanoHabilidad(e, 30, { yaw: 0, vx: 0, vz: 1 });
  afirmar(r.frontal && r.absorbido === 30 && r.dano === 0 && e.escudo === 25, 'debería absorber 30 de frente');
  r = absorberDanoHabilidad(e, 40, { yaw: 0, vx: 0, vz: 1 });
  afirmar(r.frontal && r.absorbido === 25 && r.dano === 15 && r.roto, 'al agotarse debería absorber 25 y pasar 15');
  afirmar(e.escudo === 0 && e.habilidadTiempo === 0, 'el escudo roto debería desactivarse');
  r = absorberDanoHabilidad(e, 20, { yaw: 0, vx: 0, vz: 1 });
  afirmar(!r.frontal && r.absorbido === 0 && r.dano === 20, 'roto el escudo, el daño pasa entero');

  // Escudo nuevo: por la espalda y por el lateral no absorbe.
  let e2 = crearEstado(0, 0, 0, 0);
  e2 = paso(e2, CON_HAB, campoAbierto, FIXED, { clase: 'pesada' });
  r = absorberDanoHabilidad(e2, 20, { yaw: 0, vx: 0, vz: -1 });
  afirmar(!r.frontal && r.absorbido === 0 && r.dano === 20 && e2.escudo === 55, 'por la espalda no debe absorber');
  r = absorberDanoHabilidad(e2, 20, { yaw: 0, vx: -1, vz: 0 });
  afirmar(!r.frontal && r.absorbido === 0 && e2.escudo === 55, 'por el lateral no debe absorber');

  // La lentitud se traduce en menos desplazamiento real con paso().
  const mover = (conEscudo) => {
    let s = crearEstado(0, 0, 0, 0);
    if (conEscudo) s = paso(s, CON_HAB, campoAbierto, FIXED, { clase: 'pesada' });
    for (let i = 0; i < 90; i++) s = paso(s, { ...SIN_HAB, x: 1 }, campoAbierto, FIXED, { clase: 'pesada' });
    return Math.abs(s.x);
  };
  const sin = mover(false);
  const con = mover(true);
  afirmar(con < sin * 0.8 && con > sin * 0.5, `el escudo debería frenar el desplazamiento (${con.toFixed(2)} vs ${sin.toFixed(2)})`);

  // Al expirar por tiempo se limpia y la velocidad vuelve a la normal.
  let e3 = crearEstado(0, 0, 0, 0);
  e3 = paso(e3, CON_HAB, campoAbierto, FIXED, { clase: 'pesada' });
  for (let i = 0; i < Math.ceil(HABILIDADES.pesada.duracion / FIXED) + 3; i++) {
    e3 = paso(e3, SIN_HAB, campoAbierto, FIXED, { clase: 'pesada' });
  }
  afirmar(e3.escudo === 0 && factorVelocidadHabilidad(e3) === 1, 'al caducar el escudo debería limpiarse');
});

prueba('el escudo solo afecta a la Pesada activa y solo a impactos frontales', () => {
  afirmar(esGolpeFrontal(0, 0, 1) && esGolpeFrontal(0, 0.2, 1), 'un disparo de frente es frontal');
  afirmar(!esGolpeFrontal(0, 0, -1) && !esGolpeFrontal(0, 1, 0), 'espalda y lateral no son frontales');
  afirmar(!esGolpeFrontal(0, 0, 0), 'sin dirección no se considera frontal');
  afirmar(esGolpeFrontal(Math.PI, 0, -1) && !esGolpeFrontal(Math.PI, 0, 1), 'girar 180° invierte el frente');

  const e = crearEstado(0, 0, 0, 0);
  e.habilidadTipo = 'asalto';
  e.habilidadTiempo = 0.2;
  e.escudo = 50;
  const r = absorberDanoHabilidad(e, 25, { yaw: 0, vx: 0, vz: 1 });
  afirmar(r.dano === 25 && r.absorbido === 0 && e.escudo === 50, 'solo la Pesada con escudo activo absorbe');
  const e2 = crearEstado(0, 0, 0, 0);
  e2.habilidadTipo = 'pesada';
  e2.habilidadTiempo = 0;
  e2.escudo = 50;
  const r2 = absorberDanoHabilidad(e2, 25, { yaw: 0, vx: 0, vz: 1 });
  afirmar(r2.dano === 25 && r2.absorbido === 0, 'sin tiempo activo no absorbe');
  afirmar(factorVelocidadHabilidad(crearEstado(0, 0, 0, 0)) === 1, 'sin escudo la velocidad es normal');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de combate pasan.');
