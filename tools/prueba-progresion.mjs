// Pruebas de progresión (XP, niveles, camuflajes y clases), sin navegador:
// `npm run pruebas`.
import { crearMapa, crearEstado, paso } from '../src/logic/movimiento.js';
import { ARMAS } from '../src/logic/proyectiles.js';
import {
  CAMUFLAJES,
  CLASES,
  NIVEL_MAX,
  armaConClase,
  calcularNivel,
  camuflajeDesbloqueado,
  camuflajesDesbloqueados,
  danoRecibidoClase,
  esCamuflajeValido,
  esClaseValida,
  normalizarCamuflaje,
  normalizarCamuflajeLibre,
  normalizarClase,
  normalizarPerfil,
  nuevosDesbloqueos,
  obtenerCamuflaje,
  obtenerClase,
  siguienteCamuflaje,
  vidaDeClase,
  xpDeMision,
  xpDePartidaRed,
  xpParaSiguienteNivel,
  xpTotalParaNivel,
} from '../src/logic/progresion.js';
import { CLAVE_PERFIL, crearPerfilLocal } from '../src/red/perfilLocal.js';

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

console.log('Niveles y XP');

prueba('los umbrales suben 50 XP por nivel y se detienen en el máximo', () => {
  afirmar(xpParaSiguienteNivel(1) === 100, 'nivel 1 -> 2 deberían ser 100 XP');
  afirmar(xpParaSiguienteNivel(2) === 150, 'nivel 2 -> 3 deberían ser 150 XP');
  afirmar(xpParaSiguienteNivel(3) === 200, 'nivel 3 -> 4 deberían ser 200 XP');
  afirmar(xpParaSiguienteNivel(NIVEL_MAX) === 0, 'en el máximo no se pide más XP');
  afirmar(xpTotalParaNivel(1) === 0, 'el nivel 1 empieza en 0 XP');
  afirmar(xpTotalParaNivel(2) === 100, 'el nivel 2 empieza en 100 XP');
  afirmar(xpTotalParaNivel(3) === 250, 'el nivel 3 empieza en 250 XP');
  afirmar(xpTotalParaNivel(99) === xpTotalParaNivel(NIVEL_MAX), 'no se pasa del máximo');
});

prueba('calcularNivel reparte XP en el nivel y detecta el máximo', () => {
  const cero = calcularNivel(0);
  afirmar(cero.nivel === 1 && cero.xpEnNivel === 0 && cero.xpNecesario === 100, 'nivel 1 a 0 XP');
  const justo = calcularNivel(100);
  afirmar(justo.nivel === 2 && justo.xpEnNivel === 0 && justo.xpNecesario === 150, '100 XP -> nivel 2');
  const medio = calcularNivel(175);
  afirmar(medio.nivel === 2 && medio.xpEnNivel === 75 && Math.abs(medio.progreso - 0.5) < 1e-9, '175 XP -> mitad del nivel 2');
  const maximo = calcularNivel(xpTotalParaNivel(NIVEL_MAX) + 9999);
  afirmar(maximo.nivel === NIVEL_MAX && maximo.maximo && maximo.xpNecesario === 0, 'pasado el máximo queda en el máximo');
  afirmar(maximo.progreso === 1, 'el progreso del máximo es 1');
  afirmar(calcularNivel(-50).nivel === 1 && calcularNivel('raro').nivel === 1, 'valores raros no rompen el nivel');
});

prueba('las recompensas de misión y partida red crecen con el desempeño', () => {
  const base = xpDeMision({ tipo: 'alcanzar' }, { bajas: 0, derribos: 0 });
  const conBajas = xpDeMision({ tipo: 'alcanzar' }, { bajas: 3, derribos: 1 });
  const final = xpDeMision({ tipo: 'sobrevivir' }, { bajas: 0 }, { esFinal: true });
  afirmar(base === 120, `alcanzar sin bajas debería dar 120, da ${base}`);
  afirmar(conBajas === 120 + 36 - 4, `con bajas y un derribo da ${conBajas}`);
  afirmar(final === 150 + 180, `la final debería añadir 180 XP, da ${final}`);
  const puntos = xpDeMision({ tipo: 'puntos' }, { puntosJugador: 10, derribos: 0 });
  afirmar(puntos === 120 + 60, `puntos debería pagar 6 XP por punto, da ${puntos}`);
  const ganada = xpDePartidaRed({ puntos: 5, muertes: 2 }, { gano: true });
  const perdida = xpDePartidaRed({ puntos: 0, muertes: 0 }, { gano: false });
  afirmar(ganada === 40 + 90 + 80 - 4, `victoria red da ${ganada}`);
  afirmar(perdida === 40 + 15, `derrota red da ${perdida}`);
  afirmar(xpDePartidaRed({}, {}) >= 10, 'la red siempre da algo de XP');
});

console.log('Camuflajes');

prueba('se desbloquean por nivel y normalizan según el nivel', () => {
  afirmar(CAMUFLAJES.length === 10, 'debería haber 10 camuflajes');
  afirmar(esCamuflajeValido('chispa') && !esCamuflajeValido('inventado'), 'valida ids');
  afirmar(obtenerCamuflaje('raro').id === 'chispa', 'id desconocido cae en chispa');
  afirmar(camuflajesDesbloqueados(1).length === 1, 'nivel 1 solo tiene chispa');
  afirmar(camuflajesDesbloqueados(2).length === 2, 'nivel 2 añade ceniza');
  afirmar(camuflajesDesbloqueados(NIVEL_MAX).length === CAMUFLAJES.length, 'nivel máximo tiene todos');
  afirmar(camuflajeDesbloqueado('ceniza', 1) === false && camuflajeDesbloqueado('ceniza', 2), 'ceniza se abre en nivel 2');
  afirmar(camuflajeDesbloqueado('oro', 14) === false && camuflajeDesbloqueado('oro', 15), 'oro se abre en nivel 15');
  afirmar(siguienteCamuflaje(1)?.id === 'ceniza', 'siguiente desde nivel 1 es ceniza');
  afirmar(siguienteCamuflaje(NIVEL_MAX) === null, 'en el máximo no hay siguiente');
  afirmar(normalizarCamuflaje('ceniza', 1) === 'chispa', 'ceniza bloqueada cae a chispa');
  afirmar(normalizarCamuflaje('ceniza', 2) === 'ceniza', 'ceniza desbloqueada se respeta');
  afirmar(normalizarCamuflaje('oro', 2) === 'chispa', 'oro bloqueado cae a chispa');
  afirmar(normalizarCamuflajeLibre('neon') === 'neon', 'la red valida solo id, no nivel');
  afirmar(normalizarCamuflajeLibre('nope') === 'chispa', 'id inválido cae a chispa');
  const subida = nuevosDesbloqueos(1, 2).map((c) => c.id);
  afirmar(subida.length === 1 && subida[0] === 'ceniza', 'subir 1 -> 2 desbloquea ceniza');
  const salto = nuevosDesbloqueos(4, 7).map((c) => c.id);
  afirmar(salto.includes('hielo') && salto.includes('magma') && salto.length === 2, 'subir 4 -> 7 desbloquea hielo y magma');
  afirmar(nuevosDesbloqueos(5, 5).length === 0, 'sin subir no hay desbloqueos');
});

console.log('Clases jugables');

prueba('cada clase tiene vida, blindaje y multiplicadores distintos', () => {
  afirmar(CLASES.length === 3, 'debería haber 3 clases');
  afirmar(esClaseValida('asalto') && esClaseValida('pesada') && esClaseValida('explorador'), 'ids válidos');
  afirmar(!esClaseValida('tanque'), 'tanque no existe');
  afirmar(normalizarClase('rara') === 'asalto', 'clase rara cae en asalto');
  afirmar(obtenerClase('rara').id === 'asalto', 'obtenerClase desconocida cae en asalto');
  afirmar(vidaDeClase('asalto') === 100 && vidaDeClase('pesada') === 140 && vidaDeClase('explorador') === 85, 'vidas 100/140/85');
  afirmar(obtenerClase('pesada').velocidad < 1 && obtenerClase('explorador').velocidad > 1, 'velocidad distinta');
  afirmar(obtenerClase('pesada').blindaje === 0.2, 'pesada tiene 20% de blindaje');
});

prueba('armaConClase aplica multiplicadores sin mutar el arma base', () => {
  const base = JSON.parse(JSON.stringify(ARMAS.rifle));
  const asalto = armaConClase('asalto', ARMAS.rifle);
  afirmar(asalto.cadencia === ARMAS.rifle.cadencia && asalto.dano === ARMAS.rifle.dano, 'asalto no cambia el arma');
  afirmar(asalto.dispersion === ARMAS.rifle.dispersion && asalto.velocidad === ARMAS.rifle.velocidad, 'asalto conserva dispersión y velocidad');
  const pesada = armaConClase('pesada', ARMAS.rifle);
  afirmar(pesada.cadencia === 7.48, `pesada debería tener cadencia 7.48, tiene ${pesada.cadencia}`);
  afirmar(pesada.dano === 21, `pesada debería hacer 21 de daño, hace ${pesada.dano}`);
  afirmar(pesada.dispersion === 0.0104, `pesada debería abrir dispersión a 0.0104, tiene ${pesada.dispersion}`);
  afirmar(pesada.velocidad === ARMAS.rifle.velocidad, 'la clase no cambia la velocidad de la bala');
  const explorador = armaConClase('explorador', ARMAS.rifle);
  afirmar(explorador.cadencia === 9.35, `explorador debería tener cadencia 9.35, tiene ${explorador.cadencia}`);
  afirmar(explorador.dano === 18.4, `explorador debería hacer 18.4 de daño, hace ${explorador.dano}`);
  afirmar(explorador.dispersion === 0.0072, `explorador debería cerrar dispersión a 0.0072, tiene ${explorador.dispersion}`);
  const copia = armaConClase('pesada', ARMAS.rifle);
  copia.cadencia = 1;
  afirmar(ARMAS.rifle.cadencia === base.cadencia, 'no debería mutar ARMAS.rifle');
  afirmar(JSON.stringify(ARMAS.rifle) === JSON.stringify(base), 'ARMAS.rifle queda intacta');
});

prueba('el blindaje reduce el daño recibido según la clase', () => {
  afirmar(danoRecibidoClase('asalto', 20) === 20, 'asalto recibe todo');
  afirmar(danoRecibidoClase('pesada', 20) === 16, 'pesada recibe 16 de 20');
  afirmar(Math.abs(danoRecibidoClase('explorador', 20) - 19.2) < 1e-9, 'explorador recibe 19.2 de 20');
  afirmar(danoRecibidoClase('pesada', 0) === 0 && danoRecibidoClase('pesada', -5) === 0, 'daño no negativo');
  afirmar(danoRecibidoClase('desconocida', 20) === 20, 'clase desconocida no da blindaje');
});

console.log('Movimiento por clase');

prueba('la velocidad de clase escala el desplazamiento con paso()', () => {
  const mapa = crearMapa([{ min: [-50, -2, -50], max: [50, 0, 50] }]);
  const FIXED = 1 / 120;
  const entrada = { x: 1, z: 0, yaw: 0, saltar: false, agacharse: false };
  const correr = (opciones) => {
    let e = crearEstado(0, 0.5, 0);
    for (let i = 0; i < 180; i++) e = paso(e, entrada, mapa, FIXED, opciones);
    return e.x;
  };
  const asalto = correr({ velocidad: obtenerClase('asalto').velocidad });
  const pesada = correr({ velocidad: obtenerClase('pesada').velocidad });
  const explorador = correr({ velocidad: obtenerClase('explorador').velocidad });
  const sinOpciones = correr(undefined);
  afirmar(Math.abs(sinOpciones - asalto) < 1e-9, 'sin opciones la velocidad es la de asalto');
  afirmar(pesada < asalto && asalto < explorador, `orden esperado pesada ${pesada.toFixed(2)} < asalto ${asalto.toFixed(2)} < explorador ${explorador.toFixed(2)}`);
  afirmar(Math.abs(pesada / asalto - 0.9) < 0.03, `pesada debería correr ~90%, ratio ${(pesada / asalto).toFixed(3)}`);
  afirmar(Math.abs(explorador / asalto - 1.12) < 0.03, `explorador debería correr ~112%, ratio ${(explorador / asalto).toFixed(3)}`);
});

console.log('Perfil local');

function almacenMemoria() {
  const mapa = new Map();
  return {
    mapa,
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k),
  };
}

prueba('normalizarPerfil corrige datos raros y bloquea camuflajes no ganados', () => {
  const vacio = normalizarPerfil({});
  afirmar(vacio.xp === 0 && vacio.clase === 'asalto' && vacio.camuflaje === 'chispa', 'perfil vacío por defecto');
  const raro = normalizarPerfil({ xp: -30, clase: 'nope', camuflaje: 'oro' });
  afirmar(raro.xp === 0 && raro.clase === 'asalto' && raro.camuflaje === 'chispa', 'negativos e inválidos se normalizan');
  const bloqueado = normalizarPerfil({ xp: 100, clase: 'pesada', camuflaje: 'oro' });
  afirmar(bloqueado.clase === 'pesada' && bloqueado.camuflaje === 'chispa', 'oro a nivel 2 cae a chispa');
  const desbloqueado = normalizarPerfil({ xp: xpTotalParaNivel(5), camuflaje: 'hielo' });
  afirmar(desbloqueado.camuflaje === 'hielo', 'hielo a nivel 5 se respeta');
  const decimal = normalizarPerfil({ xp: 145.9 });
  afirmar(decimal.xp === 145, 'la XP se trunca a entero');
});

prueba('el perfil local persiste clase, camuflaje y XP con subida de nivel', () => {
  const almacen = almacenMemoria();
  const perfilLocal = crearPerfilLocal({ almacen });
  const inicial = perfilLocal.leer();
  afirmar(inicial.xp === 0 && inicial.clase === 'asalto' && inicial.camuflaje === 'chispa', 'arranca por defecto');

  const primera = perfilLocal.agregarXp(55);
  afirmar(primera.xpGanada === 55 && primera.nivelDespues === 1 && !primera.subioNivel, '55 XP aún no suben de nivel');
  afirmar(primera.desbloqueos.length === 0, 'sin subir no hay desbloqueos');

  const subida = perfilLocal.agregarXp(50);
  afirmar(subida.perfil.xp === 105, `debería haber 105 XP, hay ${subida.perfil.xp}`);
  afirmar(subida.nivelAntes === 1 && subida.nivelDespues === 2 && subida.subioNivel, '105 XP suben a nivel 2');
  afirmar(subida.desbloqueos.length === 1 && subida.desbloqueos[0].id === 'ceniza', 'subir a nivel 2 desbloquea ceniza');
  afirmar(subida.desbloqueados.includes('ceniza') && subida.desbloqueados.includes('chispa'), 'desbloqueados incluye chispa y ceniza');

  const bloqueada = perfilLocal.seleccionarCamuflaje('oro');
  afirmar(!bloqueada.ok && bloqueada.perfil.camuflaje === 'chispa', 'no deja equipar un camuflaje bloqueado');
  const elegida = perfilLocal.seleccionarCamuflaje('ceniza');
  afirmar(elegida.ok && elegida.perfil.camuflaje === 'ceniza', 'deja equipar ceniza al nivel 2');
  const invalida = perfilLocal.seleccionarCamuflaje('inventado');
  afirmar(!invalida.ok && invalida.perfil.camuflaje === 'ceniza', 'rechaza camuflajes inexistentes');

  const clase = perfilLocal.seleccionarClase('pesada');
  afirmar(clase.ok && clase.perfil.clase === 'pesada', 'deja elegir pesada');
  const claseMala = perfilLocal.seleccionarClase('tanque');
  afirmar(!claseMala.ok && claseMala.perfil.clase === 'pesada', 'rechaza clases inexistentes');

  const recargado = crearPerfilLocal({ almacen }).leer();
  afirmar(recargado.xp === 105 && recargado.clase === 'pesada' && recargado.camuflaje === 'ceniza', 'se relee igual desde el almacén');
  afirmar(almacen.mapa.has(CLAVE_PERFIL), 'se guarda con la clave de perfil');

  const entero = perfilLocal.agregarXp(12.6);
  afirmar(entero.xpGanada === 13 && entero.perfil.xp === 118, 'la XP se redondea');
  const negativo = perfilLocal.agregarXp(-40);
  afirmar(negativo.xpGanada === 0 && negativo.perfil.xp === 118, 'no se pierde XP');

  const maximo = perfilLocal.agregarXp(100000);
  const info = calcularNivel(maximo.perfil.xp);
  afirmar(info.nivel === NIVEL_MAX && info.maximo, 'la XP enorme llega al nivel máximo');
  afirmar(maximo.desbloqueos.length === CAMUFLAJES.length - 2, 'desbloquea los camuflajes restantes');
});

prueba('el perfil tolera JSON corrupto, claves raras y almacenes que fallan', () => {
  const almacen = almacenMemoria();
  almacen.mapa.set(CLAVE_PERFIL, '{roto');
  const perfilLocal = crearPerfilLocal({ almacen });
  afirmar(perfilLocal.leer().xp === 0, 'JSON corrupto vuelve al perfil vacío');

  almacen.mapa.set(CLAVE_PERFIL, JSON.stringify({ xp: 100, clase: 'rara', camuflaje: 'oro' }));
  const sano = perfilLocal.leer();
  afirmar(sano.xp === 100 && sano.clase === 'asalto' && sano.camuflaje === 'chispa', 'normaliza lo guardado a mano');

  const roto = crearPerfilLocal({
    almacen: {
      getItem() {
        throw new Error('bloqueado');
      },
      setItem() {
        throw new Error('lleno');
      },
      removeItem() {
        throw new Error('bloqueado');
      },
    },
  });
  afirmar(roto.leer().xp === 0, 'si leer falla devuelve el perfil vacío');
  let fallo = false;
  try {
    roto.agregarXp(30);
    roto.reiniciar();
  } catch {
    fallo = true;
  }
  afirmar(!fallo, 'si el almacén falla el juego no lanza');

  perfilLocal.reiniciar();
  afirmar(!almacen.mapa.has(CLAVE_PERFIL) && perfilLocal.leer().xp === 0, 'reiniciar borra el perfil');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de progresión pasan.');
