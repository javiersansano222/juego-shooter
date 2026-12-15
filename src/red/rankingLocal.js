// Ranking local persistido en localStorage. Sin red: sirve para la sesión 6
// y como respaldo si Supabase no está configurado.
import { MAX_RANKING, normalizarEntradaRanking, ordenarRanking } from '../logic/ranking.js';

export const CLAVE_RANKING = 'vatio:ranking:v1';

export function crearRankingLocal({ almacen = globalThis.localStorage, max = MAX_RANKING } = {}) {
  function leer() {
    try {
      const texto = almacen?.getItem(CLAVE_RANKING);
      if (!texto) return [];
      const datos = JSON.parse(texto);
      return Array.isArray(datos) ? ordenarRanking(datos).slice(0, max) : [];
    } catch {
      return [];
    }
  }

  function guardar(entradas) {
    try {
      almacen?.setItem(CLAVE_RANKING, JSON.stringify(ordenarRanking(entradas).slice(0, max)));
    } catch {
      // localStorage puede estar lleno o bloqueado; el juego sigue.
    }
  }

  return {
    leer,
    anotar(entrada) {
      const lista = leer();
      lista.push(normalizarEntradaRanking(entrada));
      guardar(lista);
      return leer();
    },
    limpiar() {
      try {
        almacen?.removeItem(CLAVE_RANKING);
      } catch {
        // nada
      }
    },
  };
}
