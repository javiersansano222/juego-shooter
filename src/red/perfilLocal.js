// Perfil local persistido en localStorage: XP, nivel, clase y camuflaje
// equipado. Sigue el mismo patrón que `rankingLocal.js` (clave `vatio:...:v1`).
import {
  calcularNivel,
  camuflajesDesbloqueados,
  esCamuflajeValido,
  normalizarCamuflaje,
  normalizarPerfil,
  nuevosDesbloqueos,
} from '../logic/progresion.js';

export const CLAVE_PERFIL = 'vatio:perfil:v1';

function perfilVacio() {
  return normalizarPerfil({});
}

function almacenPorDefecto() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function crearPerfilLocal({ almacen = almacenPorDefecto() } = {}) {
  function leer() {
    try {
      const texto = almacen?.getItem(CLAVE_PERFIL);
      if (!texto) return perfilVacio();
      return normalizarPerfil(JSON.parse(texto));
    } catch {
      return perfilVacio();
    }
  }

  function guardar(perfil) {
    const limpio = normalizarPerfil(perfil);
    try {
      almacen?.setItem(CLAVE_PERFIL, JSON.stringify(limpio));
    } catch {
      // localStorage puede estar lleno o bloqueado; el juego sigue.
    }
    return limpio;
  }

  return {
    leer,
    guardar,
    agregarXp(cantidad) {
      const antes = leer();
      const nivelAntes = calcularNivel(antes.xp).nivel;
      const ganada = Math.max(0, Math.round(Number(cantidad) || 0));
      const despues = guardar({ ...antes, xp: antes.xp + ganada });
      const nivelDespues = calcularNivel(despues.xp).nivel;
      return {
        perfil: despues,
        xpGanada: ganada,
        nivelAntes,
        nivelDespues,
        subioNivel: nivelDespues > nivelAntes,
        desbloqueos: nuevosDesbloqueos(nivelAntes, nivelDespues),
        desbloqueados: camuflajesDesbloqueados(nivelDespues).map((c) => c.id),
      };
    },
    seleccionarClase(id) {
      const actual = leer();
      const clase = String(id ?? '');
      const prueba = normalizarPerfil({ ...actual, clase });
      if (prueba.clase !== clase) return { ok: false, perfil: actual };
      return { ok: true, perfil: guardar({ ...actual, clase }) };
    },
    seleccionarCamuflaje(id) {
      const actual = leer();
      const { nivel } = calcularNivel(actual.xp);
      const camuflaje = String(id ?? '');
      if (!esCamuflajeValido(camuflaje) || normalizarCamuflaje(camuflaje, nivel) !== camuflaje) {
        return { ok: false, perfil: actual };
      }
      return { ok: true, perfil: guardar({ ...actual, camuflaje }) };
    },
    reiniciar() {
      try {
        almacen?.removeItem(CLAVE_PERFIL);
      } catch {
        // nada
      }
      return perfilVacio();
    },
  };
}
