// Pruebas del arsenal por clase, munición y recarga, sin navegador:
// `npm run pruebas`.
import { ARMAS } from '../src/logic/proyectiles.js';
import { CLASES, armaConClase, obtenerClase } from '../src/logic/progresion.js';
import {
  ARSENAL,
  DOTACION,
  RANURAS,
  armaBase,
  armaDeRanura,
  armasDeClase,
  cancelarRecargaMunicion,
  dispararMunicion,
  dotacionDeClase,
  esArmaDeClase,
  iniciarRecargaMunicion,
  municionInicial,
  otraRanura,
  pasoRecargaMunicion,
  progresoRecarga,
  puedeDispararMunicion,
  ranuraValida,
  resolverArmaRed,
} from '../src/logic/arsenal.js';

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
    console.log(`FALLO ${nombre} -> ${err.message}`);
  }
}
const cerca = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

console.log('Arsenal por clase');

prueba('cada clase tiene primaria y secundaria distintas y las seis armas son únicas', () => {
  afirmar(CLASES.length === 3, 'debería haber tres clases');
  afirmar(Object.keys(DOTACION).length === 3, 'debería haber dotación para tres clases');
  const usadas = new Set();
  for (const clase of CLASES) {
    const dotacion = dotacionDeClase(clase.id);
    afirmar(!!dotacion, `${clase.id} debería tener dotación`);
    afirmar(dotacion.primaria !== dotacion.secundaria, `${clase.id} debe tener primaria y secundaria distintas`);
    afirmar(!!ARSENAL[dotacion.primaria], `${clase.id}: primaria inexistente`);
    afirmar(!!ARSENAL[dotacion.secundaria], `${clase.id}: secundaria inexistente`);
    afirmar(ARSENAL[dotacion.primaria].ranura === 'primaria', `${clase.id}: la primaria debe ser de ranura primaria`);
    afirmar(ARSENAL[dotacion.secundaria].ranura === 'secundaria', `${clase.id}: la secundaria debe ser de ranura secundaria`);
    afirmar(esArmaDeClase(clase.id, dotacion.primaria), `${clase.id} debería reconocer su primaria`);
    afirmar(esArmaDeClase(clase.id, dotacion.secundaria), `${clase.id} debería reconocer su secundaria`);
    usadas.add(dotacion.primaria);
    usadas.add(dotacion.secundaria);
  }
  afirmar(usadas.size === 6, `deberían usarse seis armas distintas, se usan ${usadas.size}`);
  const nombres = new Set(Object.values(ARSENAL).map((a) => a.nombre));
  afirmar(nombres.size === 6, 'los seis nombres de arma deberían ser distintos');
  const ids = Object.keys(ARSENAL);
  ids.forEach((id) => {
    afirmar(ARSENAL[id].id === id, `${id}: el id interno debería coincidir`);
    afirmar(ARSENAL[id].cargador > 0 && ARSENAL[id].recarga > 0, `${id}: cargador y recarga positivos`);
    afirmar(ARSENAL[id].ranura === 'primaria' || ARSENAL[id].ranura === 'secundaria', `${id}: ranura válida`);
  });
});

prueba('el fusil VK-7 conserva las estadísticas base y no muta ARMAS.rifle', () => {
  const base = JSON.parse(JSON.stringify(ARMAS.rifle));
  afirmar(ARMAS.rifle.velocidad === 58, 'ARMAS.rifle.velocidad debe seguir siendo 58');
  afirmar(arsenalVk7().cadencia === base.cadencia, 'cadencia del VK-7');
  afirmar(arsenalVk7().dano === base.dano, 'daño del VK-7');
  afirmar(arsenalVk7().velocidad === base.velocidad, 'velocidad del VK-7');
  afirmar(arsenalVk7().dispersion === base.dispersion, 'dispersión del VK-7');
  afirmar(arsenalVk7().vida === base.vida, 'vida del VK-7');
  const copia = armaBase('vk7');
  copia.dano = 999;
  afirmar(ARSENAL.vk7.dano === base.dano, 'armaBase no debería exponer una referencia mutable');
  afirmar(JSON.stringify(ARMAS.rifle) === JSON.stringify(base), 'ARMAS.rifle queda intacta');
  void ARMAS;
  void base;

  function arsenalVk7() {
    const d = dotacionDeClase('asalto');
    return ARSENAL[d.primaria];
  }
});

prueba('las primarias comparten la cadencia de clase y las secundarias disparan más lento', () => {
  for (const clase of CLASES) {
    const { primaria, secundaria } = armasDeClase(clase.id);
    const referencia = armaConClase(clase.id, ARMAS.rifle);
    afirmar(primaria.cadencia === referencia.cadencia, `${clase.id}: la primaria debe conservar la cadencia de clase`);
    afirmar(secundaria.cadencia < primaria.cadencia, `${clase.id}: la secundaria debería ser más lenta`);
    afirmar(primaria.cargador >= 8 && secundaria.cargador >= 6, `${clase.id}: cargadores razonables`);
  }
  const avispa = armaDeRanura('explorador', 'primaria');
  const halcon = armaDeRanura('explorador', 'secundaria');
  afirmar(avispa.id === 'avispa9' && halcon.id === 'halcon2', 'explorador usa Avispa-9 y Halcón-2');
  afirmar(avispa.cadencia === 9.35 && cerca(avispa.dano, 13.8), 'Avispa-9 con multiplicadores de explorador');
  afirmar(cerca(halcon.cadencia, 3.74) && cerca(halcon.dano, 40.48), 'Halcón-2 con multiplicadores de explorador');
  afirmar(cerca(halcon.dispersion, 0.0024, 1e-9), 'Halcón-2 afina dispersión al 80%');
});

prueba('las armas aplican los multiplicadores de su clase sin mutar el catálogo', () => {
  const pesada = armasDeClase('pesada');
  afirmar(pesada.primaria.id === 'titan12' && pesada.secundaria.id === 'colmillo50', 'pesada usa Titán-12 y Colmillo .50');
  afirmar(pesada.primaria.cadencia === 7.48, `Titán-12 pesada: cadencia 7.48, da ${pesada.primaria.cadencia}`);
  afirmar(cerca(pesada.primaria.dano, 28.35), `Titán-12 pesada: daño 28.35, da ${pesada.primaria.dano}`);
  afirmar(cerca(pesada.primaria.dispersion, 0.0138, 1e-9), 'Titán-12 pesada: dispersión 0.0138');
  afirmar(cerca(pesada.secundaria.cadencia, 2.11), `Colmillo .50 pesada: cadencia 2.11, da ${pesada.secundaria.cadencia}`);
  afirmar(cerca(pesada.secundaria.dano, 60.9), `Colmillo .50 pesada: daño 60.9, da ${pesada.secundaria.dano}`);
  afirmar(ARSENAL.titan12.dano === 27 && ARSENAL.titan12.cadencia === 8.5, 'el catálogo base no se muta');
  const asalto = armasDeClase('asalto');
  afirmar(asalto.primaria.id === 'vk7' && asalto.secundaria.id === 'k9', 'asalto usa VK-7 y P-9 Cóndor');
  afirmar(asalto.primaria.dano === 20 && asalto.secundaria.dano === 24, 'asalto conserva daño base');
  afirmar(asalto.secundaria.cadencia === 5.5 && asalto.secundaria.cargador === 15, 'P-9 con su cadencia y cargador');
  const copia = armaDeRanura('pesada', 'primaria');
  copia.dano = 1;
  afirmar(ARSENAL.titan12.dano === 27, 'armaDeRanura devuelve una copia');
  afirmar(armaDeRanura('rara', 'secundaria').id === 'k9', 'clase rara cae a asalto');
  afirmar(armaDeRanura('pesada', 'inventada').id === 'titan12', 'ranura inválida cae a primaria');
});

prueba('utilidades de ranura y resolución de arma en red', () => {
  afirmar(RANURAS.length === 2 && ranuraValida('primaria') && ranuraValida('secundaria') && !ranuraValida('tercera'), 'ranuras válidas');
  afirmar(otraRanura('primaria') === 'secundaria' && otraRanura('secundaria') === 'primaria' && otraRanura('rara') === 'secundaria', 'otraRanura alterna');
  afirmar(obtenerClase('asalto').id === 'asalto', 'clase base');
  const k9 = resolverArmaRed('asalto', 'k9');
  afirmar(k9.id === 'k9' && k9.dano === 24 && k9.cargador === 15, 'el host resuelve la secundaria de la clase');
  const colmillo = resolverArmaRed('pesada', 'colmillo50');
  afirmar(colmillo.id === 'colmillo50' && cerca(colmillo.dano, 60.9), 'el host resuelve el revólver de pesada');
  afirmar(resolverArmaRed('asalto', 'halcon2').id === 'vk7', 'un arma de otra clase cae a la primaria');
  afirmar(resolverArmaRed('asalto', 'inventada').id === 'vk7', 'un id inventado cae a la primaria');
  afirmar(resolverArmaRed('explorador', undefined).id === 'avispa9', 'sin arma cae a la primaria de la clase');
  afirmar(armaBase('nope') === null && armaBase('vk7')?.id === 'vk7', 'armaBase tolera ids raros');
});

console.log('Munición y recarga');

prueba('disparar gasta balas y con el cargador vacío no se puede disparar ni recargar de nuevo', () => {
  const arma = { cargador: 3, recarga: 2 };
  let m = municionInicial(arma);
  afirmar(m.enCargador === 3 && m.capacidad === 3 && !m.recargando && m.recargaTotal === 2, 'munición inicial llena');
  afirmar(puedeDispararMunicion(m), 'se puede disparar con balas');
  afirmar(iniciarRecargaMunicion(m, arma).recargando === false, 'no se recarga un cargador lleno');
  m = dispararMunicion(m);
  afirmar(m.enCargador === 2 && puedeDispararMunicion(m), 'un disparo gasta una bala');
  m = dispararMunicion(dispararMunicion(m));
  afirmar(m.enCargador === 0 && !puedeDispararMunicion(m), 'sin balas no se puede disparar');
  afirmar(dispararMunicion(m).enCargador === 0, 'el cargador no baja de cero');
  const recargando = iniciarRecargaMunicion(m, arma);
  afirmar(recargando.recargando && recargando.recargaRestante === 2 && recargando.recargaTotal === 2, 'inicia recarga desde vacío');
  const repetida = iniciarRecargaMunicion(recargando, arma);
  afirmar(repetida.recargando && repetida.recargaRestante === 2, 'no reinicia una recarga en curso');
  afirmar(!puedeDispararMunicion(recargando), 'no se dispara mientras se recarga');
  afirmar(municionInicial({}).enCargador === 1, 'arma sin cargador cae a 1');
});

prueba('la recarga avanza con el tiempo, completa el cargador y se puede cancelar', () => {
  const arma = { cargador: 4, recarga: 2 };
  let m = dispararMunicion(dispararMunicion(municionInicial(arma)));
  m = iniciarRecargaMunicion(m, arma);
  afirmar(progresoRecarga(m) === 0, 'la recarga empieza en 0');
  let r = pasoRecargaMunicion(m, 1);
  afirmar(!r.completada && r.municion.recargando && cerca(progresoRecarga(r.municion), 0.5), 'a mitad de recarga');
  afirmar(r.municion.enCargador === 2, 'mientras recarga no aparecen balas');
  const retroceso = pasoRecargaMunicion(r.municion, -5);
  afirmar(cerca(progresoRecarga(retroceso.municion), 0.5), 'un dt negativo no retrocede la recarga');
  r = pasoRecargaMunicion(r.municion, 1.2);
  afirmar(r.completada && !r.municion.recargando && r.municion.enCargador === 4 && r.municion.recargaRestante === 0, 'completa la recarga');
  afirmar(progresoRecarga(r.municion) === 1, 'progreso lleno al terminar');
  const cancelada = cancelarRecargaMunicion(iniciarRecargaMunicion(dispararMunicion(r.municion), arma));
  afirmar(!cancelada.recargando && cancelada.enCargador === 3 && cancelada.recargaRestante === 0, 'cancelar conserva las balas');
  const sinRecarga = pasoRecargaMunicion(r.municion, 1);
  afirmar(!sinRecarga.completada && sinRecarga.municion === r.municion, 'sin recarga activa no hace nada');
});

prueba('cada arma real dispara todo su cargador y recarga en su tiempo', () => {
  for (const clase of CLASES) {
    for (const ranura of RANURAS) {
      const arma = armaDeRanura(clase.id, ranura);
      let m = municionInicial(arma);
      let disparos = 0;
      while (puedeDispararMunicion(m)) {
        m = dispararMunicion(m);
        disparos += 1;
        afirmar(disparos <= 200, 'el bucle de disparo debe terminar');
      }
      afirmar(disparos === arma.cargador, `${arma.id}: debería disparar ${arma.cargador} balas, disparó ${disparos}`);
      m = iniciarRecargaMunicion(m, arma);
      afirmar(m.recargando, `${arma.id}: debería iniciar recarga`);
      let pasos = 0;
      let completada = false;
      while (!completada && pasos < 2000) {
        const res = pasoRecargaMunicion(m, 1 / 120);
        m = res.municion;
        completada = res.completada;
        pasos += 1;
      }
      afirmar(completada, `${arma.id}: la recarga debería completarse`);
      afirmar(m.enCargador === arma.cargador && !m.recargando, `${arma.id}: cargador lleno tras recargar`);
      afirmar(pasos >= Math.floor(arma.recarga * 120), `${arma.id}: debería tardar su tiempo de recarga`);
    }
  }
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas del arsenal pasan.');
