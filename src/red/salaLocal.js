// Sala multijugador local: BroadcastChannel entre pestañas del mismo navegador.
// La interfaz es la que usará Supabase Realtime en la sesión 6/7:
// entrar / mover / irALaArena / disparar / enviarPartida / salir.
import { crearListaJugadores, normalizarCodigo, validarCodigo } from '../logic/salas.js';
import { normalizarCamuflajeLibre, normalizarClase } from '../logic/progresion.js';
import { normalizarMapaRed, normalizarModoRed } from '../logic/modosRed.js';

const PREFIJO = 'vatio:sala:';

function nuevoId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `j${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function crearSalaLocal({
  codigo,
  nombre,
  clase = null,
  camuflaje = null,
  modo = 'todos',
  mapa = 'distrito',
  alCambiar = null,
  alEvento = null,
}) {
  const codigoLimpio = normalizarCodigo(codigo);
  if (!validarCodigo(codigoLimpio)) throw new Error('Código de sala no válido');

  const id = nuevoId();
  const desde = Date.now();
  const lista = crearListaJugadores();
  const canal = new BroadcastChannel(PREFIJO + codigoLimpio);

  let nombreActual = String(nombre || 'UNIDAD').trim() || 'UNIDAD';
  let claseActual = normalizarClase(clase);
  let camuflajeActual = normalizarCamuflajeLibre(camuflaje);
  let modoActual = normalizarModoRed(modo);
  let mapaActual = normalizarMapaRed(mapa);
  let enArena = false;
  let cerrada = false;
  let ultimaPartida = null;
  let posicion = { x: 0, y: 0.02, z: 22, vx: 0, vy: 0, vz: 0, yaw: 0 };

  function enviar(tipo, extra = {}) {
    if (cerrada) return;
    const mensaje = {
      tipo,
      id,
      nombre: nombreActual,
      clase: claseActual,
      camuflaje: camuflajeActual,
      desde,
      enArena,
      pos: posicion,
      ...extra,
    };
    // Solo el anfitrión publica el modo de partida en su latido.
    if (anfitrion()?.id === id) {
      mensaje.modo = modoActual;
      mensaje.mapa = mapaActual;
    }
    canal.postMessage(mensaje);
  }

  function anfitrion() {
    const todos = ordenar([{ id, nombre: nombreActual, clase: claseActual, camuflaje: camuflajeActual, desde }]);
    return todos[0];
  }

  function ordenar(todos) {
    return [...todos, ...lista.listar()].sort(
      (a, b) => a.desde - b.desde || String(a.id).localeCompare(String(b.id))
    );
  }

  function notificar() {
    if (!alCambiar || cerrada) return;
    alCambiar({
      jugadores: lista.listar(),
      anfitrion: anfitrion(),
      esAnfitrion: anfitrion()?.id === id,
    });
  }

  function esDelAnfitrion(datos) {
    return datos.id === anfitrion()?.id;
  }

  function recibir(evento) {
    const datos = evento.data;
    if (!datos || datos.id === id || !datos.tipo) return;

    if (datos.tipo === 'adios') {
      if (lista.quitar(datos.id)) notificar();
      return;
    }

    if (datos.tipo === 'hola' || datos.tipo === 'estado') {
      if (!datos.pos) return;
      const previo = lista.obtener(datos.id);
      const eraNuevo = !previo;
      const clase = normalizarClase(datos.clase);
      const camuflaje = normalizarCamuflajeLibre(datos.camuflaje);
      lista.tocar(
        {
          id: datos.id,
          nombre: datos.nombre,
          clase,
          camuflaje,
          desde: datos.desde,
          enArena: !!datos.enArena,
          pos: datos.pos,
        },
        Date.now()
      );

      // Al recibir un saludo se responde para que el recién llegado nos vea.
      if (datos.tipo === 'hola' && eraNuevo) enviar('hola');

      const cambioModo = datos.modo != null && datos.id === anfitrion()?.id
        ? normalizarModoRed(datos.modo) !== modoActual
        : false;
      if (cambioModo) modoActual = normalizarModoRed(datos.modo);
      const cambioMapa = datos.mapa != null && datos.id === anfitrion()?.id
        ? normalizarMapaRed(datos.mapa) !== mapaActual
        : false;
      if (cambioMapa) mapaActual = normalizarMapaRed(datos.mapa);

      const cambioVisible =
        eraNuevo ||
        cambioModo ||
        cambioMapa ||
        previo.enArena !== !!datos.enArena ||
        previo.nombre !== datos.nombre ||
        previo.clase !== clase ||
        previo.camuflaje !== camuflaje;
      if (cambioVisible) notificar();
      return;
    }

    if (datos.tipo === 'modo') {
      if (!esDelAnfitrion(datos)) return;
      const nuevo = normalizarModoRed(datos.modo);
      if (nuevo !== modoActual) {
        modoActual = nuevo;
        notificar();
      }
      return;
    }

    if (datos.tipo === 'mapa') {
      if (!esDelAnfitrion(datos)) return;
      const nuevo = normalizarMapaRed(datos.mapa);
      if (nuevo !== mapaActual) {
        mapaActual = nuevo;
        notificar();
      }
      return;
    }

    if (datos.tipo === 'empezar') {
      if (!esDelAnfitrion(datos)) return;
      if (alEvento) alEvento(datos);
      return;
    }

    if (datos.tipo === 'partida') {
      if (!esDelAnfitrion(datos)) return;
      ultimaPartida = datos.snapshot ?? null;
      if (alEvento) alEvento(datos);
      return;
    }

    if (datos.tipo === 'tiro' || datos.tipo === 'evento') {
      if (!esDelAnfitrion(datos)) return;
      if (alEvento) alEvento(datos);
      return;
    }

    if (datos.tipo === 'disparo') {
      if (alEvento) alEvento(datos);
      return;
    }

    if (datos.tipo === 'ejecucion') {
      if (alEvento) alEvento(datos);
    }
  }

  function salir() {
    if (cerrada) return;
    enviar('adios');
    cerrada = true;
    clearInterval(latido);
    clearInterval(limpieza);
    canal.close();
    if (typeof window !== 'undefined') window.removeEventListener('pagehide', alSalirPagina);
  }

  function alSalirPagina() {
    salir();
  }

  canal.onmessage = recibir;
  if (typeof window !== 'undefined') window.addEventListener('pagehide', alSalirPagina);

  const latido = setInterval(() => enviar('estado'), 250);
  const limpieza = setInterval(() => {
    if (lista.purgar(Date.now()) > 0) notificar();
  }, 1000);

  return {
    id,
    nombre: nombreActual,
    codigo: codigoLimpio,
    entrar() {
      enviar('hola');
      notificar();
    },
    mover(nueva) {
      posicion = {
        x: nueva.x,
        y: nueva.y,
        z: nueva.z,
        vx: nueva.vx ?? 0,
        vy: nueva.vy ?? 0,
        vz: nueva.vz ?? 0,
        yaw: nueva.yaw ?? 0,
        gesto: nueva.gesto ?? null,
        // Escudo cinético activo (0 = sin escudo) para que el host lo aplique.
        escudo: Math.max(0, Number(nueva.escudo) || 0),
      };
      enviar('estado');
    },
    irALaArena() {
      enArena = true;
      enviar('estado');
      notificar();
    },
    volverAlVestibulo() {
      enArena = false;
      enviar('estado');
      notificar();
    },
    iniciarPartida({ limite = 10, inicio = Date.now() + 3350, modo = modoActual, mapa = mapaActual } = {}) {
      enviar('empezar', {
        limite,
        inicio,
        modo: normalizarModoRed(modo),
        mapa: normalizarMapaRed(mapa),
      });
    },
    cambiarModo(nuevo) {
      if (cerrada || anfitrion()?.id !== id) return false;
      const limpio = normalizarModoRed(nuevo);
      if (limpio === modoActual) return true;
      modoActual = limpio;
      enviar('modo', { modo: limpio });
      notificar();
      return true;
    },
    cambiarMapa(nuevo) {
      if (cerrada || anfitrion()?.id !== id) return false;
      const limpio = normalizarMapaRed(nuevo);
      if (limpio === mapaActual) return true;
      mapaActual = limpio;
      enviar('mapa', { mapa: limpio });
      notificar();
      return true;
    },
    get modo() {
      return modoActual;
    },
    get mapa() {
      return mapaActual;
    },
    enviarDisparo(disparo) {
      enviar('disparo', { disparo });
    },
    solicitarEjecucion(victimaId, datos = {}) {
      enviar('ejecucion', { victimaId, ...datos });
    },
    cambiarAspecto(aspecto = {}) {
      if (cerrada) return;
      claseActual = normalizarClase(aspecto.clase ?? claseActual);
      camuflajeActual = normalizarCamuflajeLibre(aspecto.camuflaje ?? camuflajeActual);
      enviar('estado');
      notificar();
    },
    enviarTiro(tiro) {
      enviar('tiro', { tiro });
    },
    enviarPartida(snapshot) {
      enviar('partida', { snapshot });
    },
    enviarEvento(evento) {
      enviar('evento', { evento });
    },
    get enArena() {
      return enArena;
    },
    get jugadores() {
      return lista.listar();
    },
    get anfitrion() {
      return anfitrion();
    },
    get esAnfitrion() {
      return !cerrada && anfitrion()?.id === id;
    },
    get ultimaPartida() {
      return ultimaPartida;
    },
    get yo() {
      return {
        id,
        nombre: nombreActual,
        clase: claseActual,
        camuflaje: camuflajeActual,
        desde,
        enArena,
      };
    },
    salir,
  };
}
