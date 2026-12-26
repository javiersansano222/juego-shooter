// Ajustes del jugador: audio, controles, cámara y fov. Lógica pura (sin DOM,
// sin three, sin red): se prueba con `npm run pruebas` y la usan el menú y el
// almacén local para persistir en `vatio:ajustes:v1`.

export const LIMITES_AJUSTES = Object.freeze({
  volumenMaestro: Object.freeze({ min: 0, max: 100, paso: 1 }),
  volumenMusica: Object.freeze({ min: 0, max: 100, paso: 1 }),
  volumenEfectos: Object.freeze({ min: 0, max: 100, paso: 1 }),
  sensibilidad: Object.freeze({ min: 0.4, max: 2.4, paso: 0.05 }),
  fov: Object.freeze({ min: 64, max: 100, paso: 1 }),
});

export const AJUSTES_POR_DEFECTO = Object.freeze({
  volumenMaestro: 70,
  volumenMusica: 60,
  volumenEfectos: 90,
  musicaMenu: true,
  sensibilidad: 1,
  invertirY: false,
  fov: 76,
  sacudidaCamara: true,
});

function entero(valor, defecto, min, max) {
  if (valor === null || valor === '' || typeof valor === 'boolean') return defecto;
  const n = Number(valor);
  if (!Number.isFinite(n)) return defecto;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function conPaso(valor, defecto, min, max, paso) {
  if (valor === null || valor === '' || typeof valor === 'boolean') return defecto;
  const n = Number(valor);
  if (!Number.isFinite(n)) return defecto;
  const limitado = Math.max(min, Math.min(max, n));
  return Math.round(Math.round(limitado / paso) * paso * 100) / 100;
}

function booleano(valor, defecto) {
  return typeof valor === 'boolean' ? valor : defecto;
}

// Devuelve siempre un objeto completo y válido, aunque el guardado esté
// corrupto, falte un campo o traiga valores fuera de rango.
export function normalizarAjustes(valor = {}) {
  const datos = valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  const d = AJUSTES_POR_DEFECTO;
  const l = LIMITES_AJUSTES;
  return {
    volumenMaestro: entero(datos.volumenMaestro, d.volumenMaestro, l.volumenMaestro.min, l.volumenMaestro.max),
    volumenMusica: entero(datos.volumenMusica, d.volumenMusica, l.volumenMusica.min, l.volumenMusica.max),
    volumenEfectos: entero(datos.volumenEfectos, d.volumenEfectos, l.volumenEfectos.min, l.volumenEfectos.max),
    musicaMenu: booleano(datos.musicaMenu, d.musicaMenu),
    sensibilidad: conPaso(
      datos.sensibilidad,
      d.sensibilidad,
      l.sensibilidad.min,
      l.sensibilidad.max,
      l.sensibilidad.paso
    ),
    invertirY: booleano(datos.invertirY, d.invertirY),
    fov: entero(datos.fov, d.fov, l.fov.min, l.fov.max),
    sacudidaCamara: booleano(datos.sacudidaCamara, d.sacudidaCamara),
  };
}

export function restablecerAjustes() {
  return normalizarAjustes(AJUSTES_POR_DEFECTO);
}

// Atajos derivados para no repetir conversiones en el motor.
export function volumenesAudio(ajustes = {}) {
  const a = normalizarAjustes(ajustes);
  return {
    maestro: a.volumenMaestro / 100,
    musica: a.volumenMusica / 100,
    efectos: a.volumenEfectos / 100,
  };
}

export function fovDeAjustes(ajustes = {}) {
  return normalizarAjustes(ajustes).fov;
}
