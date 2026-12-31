// Pruebas de ajustes (audio, controles, cámara y FOV) y su persistencia local,
// sin navegador: `npm run pruebas`.
import {
  AJUSTES_POR_DEFECTO,
  LIMITES_AJUSTES,
  fovDeAjustes,
  normalizarAjustes,
  restablecerAjustes,
  volumenesAudio,
} from '../src/logic/ajustes.js';
import { CLAVE_AJUSTES, crearAjustesLocal } from '../src/red/ajustesLocal.js';
import {
  ADAPTATIVO,
  CALIDADES,
  CLAVE_CALIDAD,
  escalonAdaptativo,
  guardarCalidad,
  leerCalidad,
  normalizarCalidad,
  pasoControlAdaptativo,
  presetCalidad,
} from '../src/render/calidad.js';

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

function almacenFalso() {
  const mapa = new Map();
  return {
    mapa,
    getItem(clave) {
      return mapa.has(clave) ? mapa.get(clave) : null;
    },
    setItem(clave, valor) {
      mapa.set(clave, String(valor));
    },
    removeItem(clave) {
      mapa.delete(clave);
    },
  };
}

prueba('los ajustes por defecto conservan audio, controles y cámara esperados', () => {
  afirmar(AJUSTES_POR_DEFECTO.volumenMaestro === 70, 'volumen general 70');
  afirmar(AJUSTES_POR_DEFECTO.volumenMusica === 60, 'música 60');
  afirmar(AJUSTES_POR_DEFECTO.volumenEfectos === 90, 'efectos 90');
  afirmar(AJUSTES_POR_DEFECTO.musicaMenu === true, 'música de menú activa');
  afirmar(AJUSTES_POR_DEFECTO.sensibilidad === 1, 'sensibilidad 1');
  afirmar(AJUSTES_POR_DEFECTO.invertirY === false, 'eje Y normal');
  afirmar(AJUSTES_POR_DEFECTO.fov === 76, 'FOV 76');
  afirmar(AJUSTES_POR_DEFECTO.sacudidaCamara === true, 'sacudida activa');
  afirmar(Object.isFrozen(AJUSTES_POR_DEFECTO), 'los valores por defecto están congelados');
});

prueba('normalizarAjustes completa huecos y rechaza basura', () => {
  afirmar(JSON.stringify(normalizarAjustes()) === JSON.stringify(AJUSTES_POR_DEFECTO), 'sin datos usa defaults');
  afirmar(JSON.stringify(normalizarAjustes(null)) === JSON.stringify(AJUSTES_POR_DEFECTO), 'null usa defaults');
  afirmar(JSON.stringify(normalizarAjustes([1, 2])) === JSON.stringify(AJUSTES_POR_DEFECTO), 'array usa defaults');
  const raro = normalizarAjustes({
    volumenMaestro: '55',
    volumenMusica: NaN,
    volumenEfectos: null,
    musicaMenu: 'no',
    sensibilidad: '1.20',
    invertirY: true,
    fov: '90',
    sacudidaCamara: false,
    extra: 'ignorado',
  });
  afirmar(raro.volumenMaestro === 55, 'acepta números en texto');
  afirmar(raro.volumenMusica === AJUSTES_POR_DEFECTO.volumenMusica, 'NaN vuelve al defecto');
  afirmar(raro.volumenEfectos === AJUSTES_POR_DEFECTO.volumenEfectos, 'null vuelve al defecto');
  afirmar(raro.musicaMenu === true, 'un booleano inválido usa el defecto');
  afirmar(raro.sensibilidad === 1.2, 'sensibilidad con paso 0.05');
  afirmar(raro.invertirY === true && raro.sacudidaCamara === false, 'respeta booleanos');
  afirmar(raro.fov === 90, 'FOV entero');
  afirmar(!('extra' in raro), 'descarta claves desconocidas');
});

prueba('los límites recortan volúmenes, sensibilidad y FOV', () => {
  const alto = normalizarAjustes({
    volumenMaestro: 999,
    volumenMusica: 1000,
    volumenEfectos: 120,
    sensibilidad: 99,
    fov: 500,
  });
  afirmar(alto.volumenMaestro === 100 && alto.volumenMusica === 100 && alto.volumenEfectos === 100, 'volúmenes al máximo');
  afirmar(alto.sensibilidad === LIMITES_AJUSTES.sensibilidad.max, 'sensibilidad al máximo');
  afirmar(alto.fov === LIMITES_AJUSTES.fov.max, 'FOV al máximo');
  const bajo = normalizarAjustes({
    volumenMaestro: -4,
    volumenMusica: -100,
    volumenEfectos: 0,
    sensibilidad: 0.01,
    fov: 1,
  });
  afirmar(bajo.volumenMaestro === 0 && bajo.volumenMusica === 0 && bajo.volumenEfectos === 0, 'volúmenes a cero');
  afirmar(bajo.sensibilidad === LIMITES_AJUSTES.sensibilidad.min, 'sensibilidad al mínimo');
  afirmar(bajo.fov === LIMITES_AJUSTES.fov.min, 'FOV al mínimo');
  afirmar(normalizarAjustes({ sensibilidad: 1.234 }).sensibilidad === 1.25, 'redondea la sensibilidad al paso de 0.05');
  afirmar(normalizarAjustes({ fov: 76.6 }).fov === 77, 'redondea el FOV a entero');
  afirmar(normalizarAjustes({ volumenMaestro: 42.7 }).volumenMaestro === 43, 'redondea el volumen a entero');
});

prueba('los atajos derivados convierten a niveles de audio y FOV', () => {
  const v = volumenesAudio({ volumenMaestro: 50, volumenMusica: 25, volumenEfectos: 0 });
  afirmar(v.maestro === 0.5 && v.musica === 0.25 && v.efectos === 0, 'porcentajes a 0..1');
  const defecto = volumenesAudio({});
  afirmar(defecto.maestro === 0.7 && defecto.musica === 0.6 && defecto.efectos === 0.9, 'defaults 70/60/90');
  afirmar(fovDeAjustes({ fov: 88 }) === 88 && fovDeAjustes({}) === 76, 'FOV normalizado');
});

prueba('restablecerAjustes devuelve una copia limpia', () => {
  const copia = restablecerAjustes();
  afirmar(JSON.stringify(copia) === JSON.stringify(AJUSTES_POR_DEFECTO), 'mismos valores');
  afirmar(copia !== AJUSTES_POR_DEFECTO, 'objeto nuevo');
  copia.fov = 99;
  afirmar(AJUSTES_POR_DEFECTO.fov === 76, 'mutar la copia no toca el catálogo');
});

prueba('el almacén local guarda, lee y restablece los ajustes', () => {
  const almacen = almacenFalso();
  const local = crearAjustesLocal({ almacen });
  afirmar(local.leer().fov === 76, 'sin guardado devuelve defaults');
  const guardado = local.guardar({ volumenMaestro: 35, sensibilidad: 1.5, invertirY: true, fov: 92 });
  afirmar(guardado.volumenMaestro === 35 && guardado.sensibilidad === 1.5 && guardado.invertirY, 'normaliza al guardar');
  afirmar(almacen.mapa.has(CLAVE_AJUSTES), 'usa la clave vatio:ajustes:v1');
  const leido = local.leer();
  afirmar(leido.volumenMaestro === 35 && leido.fov === 92 && leido.invertirY === true, 'recupera lo guardado');
  afirmar(leido.volumenEfectos === 90 && leido.sacudidaCamara === true, 'rellena el resto con defaults');
  almacen.mapa.set(CLAVE_AJUSTES, JSON.stringify({ fov: 9999, volumenMusica: 'x' }));
  const recortado = local.leer();
  afirmar(recortado.fov === 100 && recortado.volumenMusica === 60, 'sanea valores corruptos al leer');
  local.restablecer();
  afirmar(JSON.stringify(local.leer()) === JSON.stringify(AJUSTES_POR_DEFECTO), 'restablecer deja los defaults guardados');
});

prueba('el almacén local tolera JSON roto y almacenamiento bloqueado', () => {
  const almacen = almacenFalso();
  almacen.mapa.set(CLAVE_AJUSTES, '{roto');
  const local = crearAjustesLocal({ almacen });
  afirmar(local.leer().fov === 76, 'JSON roto devuelve defaults');
  const roto = crearAjustesLocal({
    almacen: {
      getItem() {
        throw new Error('bloqueado');
      },
      setItem() {
        throw new Error('lleno');
      },
    },
  });
  afirmar(roto.leer().volumenMaestro === 70, 'leer con almacén bloqueado no lanza');
  let fallo = false;
  let resultado = null;
  try {
    resultado = roto.guardar({ volumenMaestro: 20 });
    roto.restablecer();
  } catch {
    fallo = true;
  }
  afirmar(!fallo && resultado.volumenMaestro === 20, 'guardar con almacén lleno devuelve el ajuste normalizado');
});

console.log('Calidad gráfica adaptativa');

prueba('el preset AUTO es válido, parte de la base media y se guarda como los demás', () => {
  afirmar(normalizarCalidad('auto') === 'auto', 'auto debería ser una calidad válida');
  afirmar(normalizarCalidad('inventada') === 'media', 'una calidad desconocida cae en media');
  const auto = presetCalidad('auto');
  const media = presetCalidad('media');
  afirmar(auto.adaptativo === true && media.adaptativo === undefined, 'solo AUTO es adaptativo');
  afirmar(
    auto.texturas === media.texturas && auto.sombra === media.sombra &&
      auto.pixelRatio === media.pixelRatio && auto.smaa === true && auto.bloom === true,
    'AUTO debe partir de la calidad media (1K, 2048, SMAA y bloom)'
  );
  afirmar(Object.keys(CALIDADES).join(',') === 'baja,media,alta,auto', 'orden de presets inesperado');
  const almacen = almacenFalso();
  afirmar(guardarCalidad('auto', { almacen }) === 'auto', 'guardar auto');
  afirmar(almacen.getItem(CLAVE_CALIDAD) === 'auto', 'se persiste en la clave de gráficos');
  afirmar(leerCalidad({ almacen }) === 'auto', 'leer auto');
});

prueba('los escalones adaptativos bajan primero resolución y después SMAA y bloom', () => {
  const n0 = escalonAdaptativo(0);
  const n1 = escalonAdaptativo(1);
  const n2 = escalonAdaptativo(2);
  afirmar(n0.pixelRatio === 1 && n0.smaa && n0.bloom, 'escalón 0: media nativa');
  afirmar(n1.pixelRatio < n0.pixelRatio && n1.smaa && n1.bloom, 'escalón 1: menos resolución, mantiene efectos');
  afirmar(n2.pixelRatio < n1.pixelRatio && !n2.smaa && !n2.bloom, 'escalón 2: menos resolución, sin SMAA ni bloom');
  afirmar(escalonAdaptativo(-3).nivel === 0 && escalonAdaptativo(99).nivel === 2, 'el nivel se limita a 0..2');
});

prueba('el control adaptativo baja tras 2 s por debajo de 55 fps y sube tras 6 s por encima de 58', () => {
  const avanzar = (estado, fps, segundos) => {
    let e = estado;
    const pasos = Math.round(segundos * 60);
    let cambios = 0;
    for (let i = 0; i < pasos; i++) {
      e = pasoControlAdaptativo(e, fps, 1 / 60);
      if (e.cambio !== 0) cambios += e.cambio;
    }
    return { estado: e, cambios };
  };
  let e = { nivel: 0, bajo: 0, alto: 0 };
  // 1,9 s a 50 fps todavía no basta para bajar.
  let r = avanzar(e, 50, 1.9);
  afirmar(r.estado.nivel === 0 && r.cambios === 0, 'no debería bajar antes de 2 s');
  // 0,2 s más completan la ventana de 2 s -> nivel 1.
  r = avanzar(r.estado, 50, 0.2);
  afirmar(r.estado.nivel === 1 && r.cambios === 1, `debería bajar a nivel 1 (${r.estado.nivel})`);
  // Otros 2,1 s a 50 fps -> nivel 2 (máximo).
  r = avanzar(r.estado, 50, 2.1);
  afirmar(r.estado.nivel === 2 && r.cambios === 1, `debería bajar a nivel 2 (${r.estado.nivel})`);
  r = avanzar(r.estado, 50, 4);
  afirmar(r.estado.nivel === 2 && r.cambios === 0, 'no debería bajar más allá del nivel 2');
  // A 60 fps estables: 5,8 s aún no suben; 6,1 s sí.
  r = avanzar(r.estado, 60, 5.8);
  afirmar(r.estado.nivel === 2 && r.cambios === 0, 'no debería subir antes de 6 s');
  r = avanzar(r.estado, 60, 0.4);
  afirmar(r.estado.nivel === 1 && r.cambios === -1, `debería subir a nivel 1 (${r.estado.nivel})`);
  r = avanzar(r.estado, 60, 6.2);
  afirmar(r.estado.nivel === 0 && r.cambios === -1, `debería volver a nivel 0 (${r.estado.nivel})`);
  r = avanzar(r.estado, 60, 8);
  afirmar(r.estado.nivel === 0 && r.cambios === 0, 'no debería subir más allá del nivel 0');
  // Entre 55 y 58 fps (zona muerta) no se acumula ninguna ventana.
  let medio = { nivel: 1, bajo: 0, alto: 0 };
  r = avanzar(medio, 56.5, 8);
  afirmar(r.estado.nivel === 1 && r.cambios === 0, 'la zona muerta 55-58 fps no cambia el escalón');
  afirmar(ADAPTATIVO.fpsBajar === 55 && ADAPTATIVO.fpsSubir === 58, 'umbrales esperados');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de ajustes pasan.');
