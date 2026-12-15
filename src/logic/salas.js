// Lógica pura de salas: códigos de 4 letras y lista de jugadores.
// Sin DOM, sin red y sin three (regla 2): se prueba con `npm run pruebas`.

// Sin I ni O: se confunden con 1 y 0 al leer el código en voz alta.
export const LETRAS_SALA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const LARGO_CODIGO = 4;
export const CADUCIDAD_JUGADOR = 5000;

export function generarCodigo(aleatorio = Math.random) {
  let codigo = '';
  for (let i = 0; i < LARGO_CODIGO; i++) {
    codigo += LETRAS_SALA[Math.floor(aleatorio() * LETRAS_SALA.length)];
  }
  return codigo;
}

export function normalizarCodigo(texto) {
  return String(texto ?? '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, LARGO_CODIGO);
}

export function validarCodigo(texto) {
  return new RegExp(`^[A-Z]{${LARGO_CODIGO}}$`).test(String(texto ?? '').toUpperCase());
}

export function nombreDeUnidad(aleatorio = Math.random) {
  let sufijo = '';
  for (let i = 0; i < 3; i++) {
    sufijo += LETRAS_SALA[Math.floor(aleatorio() * LETRAS_SALA.length)];
  }
  return `UNIDAD-${sufijo}`;
}

// Lista de los otros jugadores de la sala. Cada uno late con su posición;
// si deja de latir durante CADUCIDAD_JUGADOR se le quita de la lista.
// El anfitrión es el más antiguo (y, a igualdad, el id menor): así todos
// calculan lo mismo sin preguntar a nadie.
export function crearListaJugadores({ caducidad = CADUCIDAD_JUGADOR } = {}) {
  const porId = new Map();

  function tocar(jugador, ahora = Date.now()) {
    const previo = porId.get(jugador.id);
    const siguiente = {
      ...(previo ?? {}),
      ...jugador,
      desde: previo?.desde ?? jugador.desde ?? ahora,
      ultimo: ahora,
    };
    porId.set(jugador.id, siguiente);
    return siguiente;
  }

  function purgar(ahora = Date.now()) {
    let quitados = 0;
    for (const [id, jugador] of porId) {
      if (ahora - jugador.ultimo > caducidad) {
        porId.delete(id);
        quitados += 1;
      }
    }
    return quitados;
  }

  return {
    tocar,
    purgar,
    obtener(id) {
      return porId.get(id) ?? null;
    },
    tiene(id) {
      return porId.has(id);
    },
    quitar(id) {
      return porId.delete(id);
    },
    listar(ahora = Date.now()) {
      purgar(ahora);
      return [...porId.values()].sort(
        (a, b) => a.desde - b.desde || String(a.id).localeCompare(String(b.id))
      );
    },
    get tamano() {
      return porId.size;
    },
  };
}

// Orden estable de la sala: el primero es el anfitrión.
export function ordenarJugadores(yo, otros) {
  return [yo, ...otros].sort(
    (a, b) => (a.desde ?? 0) - (b.desde ?? 0) || String(a.id).localeCompare(String(b.id))
  );
}
