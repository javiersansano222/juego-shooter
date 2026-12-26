// Ajustes persistidos en localStorage (clave `vatio:ajustes:v1`). Sigue el
// mismo patrón que `perfilLocal.js`: normaliza al leer y tolera almacenamiento
// bloqueado o lleno sin romper el juego.
import { normalizarAjustes } from '../logic/ajustes.js';

export const CLAVE_AJUSTES = 'vatio:ajustes:v1';

function almacenPorDefecto() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function crearAjustesLocal({ almacen = almacenPorDefecto() } = {}) {
  function leer() {
    try {
      const texto = almacen?.getItem(CLAVE_AJUSTES);
      if (!texto) return normalizarAjustes({});
      return normalizarAjustes(JSON.parse(texto));
    } catch {
      return normalizarAjustes({});
    }
  }

  function guardar(ajustes) {
    const limpio = normalizarAjustes(ajustes);
    try {
      almacen?.setItem(CLAVE_AJUSTES, JSON.stringify(limpio));
    } catch {
      // localStorage puede estar lleno o bloqueado; el juego sigue.
    }
    return limpio;
  }

  function restablecer() {
    return guardar(normalizarAjustes({}));
  }

  return { leer, guardar, restablecer };
}
