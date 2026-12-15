// Ranking: normalización y orden. Puro para poder probarlo sin navegador.
export const MAX_RANKING = 50;

export function normalizarEntradaRanking(entrada = {}) {
  const nombre = String(entrada.nombre ?? 'UNIDAD').trim().slice(0, 14) || 'UNIDAD';
  const puntos = Math.max(0, Math.floor(Number(entrada.puntos) || 0));
  const muertes = Math.max(0, Math.floor(Number(entrada.muertes) || 0));
  const limite = Math.max(1, Math.floor(Number(entrada.limite) || 10));
  const duracion = Math.max(0, Number(entrada.duracion) || 0);
  const fecha = Number.isFinite(Number(entrada.fecha)) ? Number(entrada.fecha) : Date.now();
  return { nombre, puntos, muertes, limite, duracion, fecha };
}

export function ordenarRanking(entradas = []) {
  return [...entradas]
    .map(normalizarEntradaRanking)
    .sort(
      (a, b) =>
        b.puntos - a.puntos ||
        a.muertes - b.muertes ||
        a.duracion - b.duracion ||
        a.fecha - b.fecha
    )
    .slice(0, MAX_RANKING);
}

export function puestoEnRanking(entradas, nombre) {
  const lista = ordenarRanking(entradas);
  const indice = lista.findIndex((e) => e.nombre === nombre);
  return indice < 0 ? null : indice + 1;
}
