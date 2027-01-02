import { iniciarPantallaTitulo } from './ui/pantallaTitulo.js';
import { VERSION } from './version.js';
import { crearIndicadorHabilidad } from './ui/indicadorHabilidad.js';
import * as THREE from 'three';
import { crearEscena } from './render/escena.js';
import { crearEntornos, cargarEntornosHDRI } from './render/entorno.js';
import { crearPixel, configurarRenderer } from './render/pixel.js';
import {
  leerCalidad,
  guardarCalidad,
  presetCalidad,
  escalonAdaptativo,
  pasoControlAdaptativo,
} from './render/calidad.js';
import { crearPrimeraPersona } from './render/primeraPersona.js';
import { crearCombate } from './render/combate.js';
import { crearArma } from './render/arma.js';
import { crearCamaraEntrada } from './render/camaraEntrada.js';
import { crearAudio } from './audio/audio.js';
import { animarPersonaje } from './render/personaje.js';
import { crearPanelF3 } from './ui/f3.js';
import { crearHUD } from './ui/hud.js';
import { crearMenu } from './ui/menu.js';
import { crearPausa } from './ui/pausa.js';
import { crearAjustes } from './ui/ajustes.js';
import { crearAyuda } from './ui/ayuda.js';
import { crearAjustesLocal } from './red/ajustesLocal.js';
import { AJUSTES_POR_DEFECTO, normalizarAjustes, volumenesAudio } from './logic/ajustes.js';
import { HABILIDADES, absorberDanoHabilidad } from './logic/habilidadesMovimiento.js';
import { crearEfectosHabilidad } from './render/efectosHabilidad.js';
import { crearMarcasPulso } from './ui/pulso.js';
import {
  crearDespliegue,
  DATOS_DESPLIEGUE,
  FASES_DESPLIEGUE,
  DURACION_DESPLIEGUE,
} from './ui/despliegue.js';
import { crearEntrada } from './ui/entrada.js';
import { crearMapa, crearEstado, paso } from './logic/movimiento.js';
import { crearMision, pasoMision, anotarPunto } from './logic/mision.js';
import {
  crearBot,
  pasoBot,
  danoEfectivoBot,
  reaccionarGolpeBot,
  reiniciarTacticaBot,
} from './logic/bots.js';
import { ARMAS, crearProyectil, avanzarProyectiles, direccionDesdeAngulos } from './logic/proyectiles.js';
import { APARICION, CAJAS } from './mundo/arena1.js';
import { CIUDAD, APARICIONES_RED } from './mundo/ciudad.js';
import { VECINDARIO, APARICIONES_VECINDARIO } from './mundo/vecindario.js';
import { CAMPANA } from './mundo/campana.js';
import { MISIONES, PROLOGO, EPILOGO, ENTRADA_RED } from './historia/guion.js';
import { generarCodigo, normalizarCodigo, ordenarJugadores } from './logic/salas.js';
import {
  EQUIPO_AMBAR,
  EQUIPO_CIAN,
  LIMITE_EQUIPOS_RED,
  MAX_JUGADORES_RED,
  MODOS_RED,
  MAPAS_RED,
  equipoDeIndice,
  nombreEquipo,
  normalizarMapaRed,
  normalizarModoRed,
} from './logic/modosRed.js';
import { EJECUCION, elegirObjetivoEjecucion } from './logic/ejecuciones.js';
import { crearSalaLocal } from './red/salaLocal.js';
import {
  LIMITE_RED,
  crearPartidaRed,
  iniciarPartidaRed,
  serializarPartidaRed,
  partidaDesdeSnapshotRed,
  registrarDisparoRed,
  ejecutarJugadorRed,
  pasoPartidaRed,
  agregarJugadorRed,
  quitarJugadorRed,
  resumenJugadorRed,
  crearEntradaRankingRed,
} from './logic/partidaRed.js';
import { crearRankingLocal } from './red/rankingLocal.js';
import { crearPerfilLocal } from './red/perfilLocal.js';
import {
  armaDeRanura,
  cancelarRecargaMunicion,
  dispararMunicion,
  iniciarRecargaMunicion,
  municionInicial,
  otraRanura,
  pasoRecargaMunicion,
  progresoRecarga,
  puedeDispararMunicion,
} from './logic/arsenal.js';
import {
  armaConClase,
  calcularNivel,
  danoRecibidoClase,
  obtenerCamuflaje,
  obtenerClase,
  vidaDeClase,
  xpDeMision,
  xpDePartidaRed,
} from './logic/progresion.js';
import {
  configurarSupabase,
  configurarSupabaseDesdeVentana,
  anotarRankingSupabase,
  puedeEscribirSupabase,
} from './red/rankingSupabase.js';

const lienzo = document.getElementById('lienzo');
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
let calidadGrafica = leerCalidad();
// Estado del preset AUTO: escalón actual y segundos acumulados por debajo de
// 55 fps o por encima de 58 fps. Se reinicia al cambiar de preset o de misión.
let adaptativo = { nivel: 0, bajo: 0, alto: 0 };
let fpsSuave = 0;
let ultimoEntorno = 'arena';
const ajustesLocal = crearAjustesLocal();
let ajustes = ajustesLocal.leer();
configurarRenderer(renderer, calidadGrafica);
const entornosIniciales = crearEntornos(renderer);
let entornosActivos = entornosIniciales;

const {
  escena,
  camara,
  actualizar,
  ponerLucesBajas,
  ponerEntornos,
  aplicarCalidad: aplicarCalidadEscena,
  avatarJugador,
  aplicarAspecto,
  vitrina,
  podio,
} = crearEscena({ entornos: entornosIniciales, calidad: calidadGrafica });
const vista = crearPrimeraPersona(lienzo, {
  sensibilidad: ajustes.sensibilidad,
  invertirY: ajustes.invertirY,
});
const combate = crearCombate(escena);
const arma = crearArma({ renderer, entorno: entornosIniciales.arena, calidad: calidadGrafica });
const pixel = crearPixel(renderer, { arma, calidad: calidadGrafica });
// Precarga en segundo plano el resto de armas para que el primer cambio de
// arma no provoque un tirón de carga/compilación.
setTimeout(() => arma.precargar?.(), 1500);
// Los HDRI 2K sustituyen a los entornos procedurales en cuanto están listos;
// si fallan, el juego sigue con los procedurales sin bloquear el arranque.
cargarEntornosHDRI(renderer).then((entornosHdri) => {
  if (!entornosHdri) return;
  entornosActivos = entornosHdri;
  ponerEntornos(entornosHdri);
});
const audio = crearAudio();
audio.aplicarVolumen(volumenesAudio(ajustes));
const f3 = crearPanelF3();
const hud = crearHUD({ alMenu: alPulsarMenuHud });
let pausaUI = null;
let ajustesUI = null;
let ayudaUI = null;
const indicadorHabilidad = crearIndicadorHabilidad();
const efectosHabilidad = crearEfectosHabilidad(escena);
const marcasPulso = crearMarcasPulso();
const _marcaPulsoVec = new THREE.Vector3();
let tiempoHabilidadAnterior = 0;
const despliegue = crearDespliegue({
  alFase: entrarFaseDespliegue,
  alTerminar: terminarDespliegue,
});
const entrada = crearEntrada();
const camaraEntrada = crearCamaraEntrada(camara);
const mapa = crearMapa(CAJAS);
const mapaRedDistrito = crearMapa(CIUDAD);
const mapaRedVecindario = crearMapa(VECINDARIO);
let mapaRedActual = 'distrito';

function mapaRedDeJuego() {
  return mapaRedActual === 'vecindario' ? mapaRedVecindario : mapaRedDistrito;
}

function aparicionesRedDeJuego() {
  return mapaRedActual === 'vecindario' ? APARICIONES_VECINDARIO : APARICIONES_RED;
}

function nombreMapaActual() {
  return (MAPAS_RED[normalizarMapaRed(mapaRedActual)] ?? MAPAS_RED.distrito).nombre;
}

const FIXED = 1 / 120;
const REAPARICION_BOT = 2.5;
const PROTECCION = 1.2;
const INTRO_RED_MS = (FASES_DESPLIEGUE.faccion + FASES_DESPLIEGUE.camara) * 1000;
const _eulerDespliegue = new THREE.Euler(0, 0, 0, 'YXZ');
const _quatInicio = new THREE.Quaternion();
const _quatFin = new THREE.Quaternion();

const APARICION_ARENA = CAMPANA[3].aparicion;

const EMOTES = {
  Digit1: { id: 'saludar', etiqueta: 'SALUDO', duracion: 2.8 },
  Digit2: { id: 'bailar', etiqueta: 'BAILE', duracion: Infinity },
  Digit3: { id: 'celebrar', etiqueta: 'CELEBRACIÓN', duracion: 3.2 },
  Digit4: { id: 'provocar', etiqueta: 'PROVOCACIÓN', duracion: 2.4 },
};

let indiceMision = 0;
let estado = null;
let mision = null;
let bots = [];
let proyectiles = [];
let jugador = { vida: 100, vidaMax: 100, invulnerable: 0 };
let jugando = false;
let enPrologo = false;
let lucesBajas = false;
let pantalla = 'titulo';
let enPausa = false;
let ajustesAbiertos = false;
let ayudaAbierta = false;
let modo = 'menu';
let sala = null;
let remotos = [];
const remotosInfo = new Map();
let redAcumulador = 0;
let tiempoSala = 0;
let esperaUnion = 0;
let saltarPendiente = false;
let habilidadPendiente = false;
let disparoPendiente = false;
let ratonAbajo = false;
let ratonDerechoAbajo = false;
let apuntando = false;
let emote = null;
let emoteTiempo = 0;
// Ejecución cuerpo a cuerpo activa (campaña o red) y petición pendiente de F.
let ejecucion = null;
let ejecucionPendiente = false;
let enfriamientoDisparo = 0;
// Arsenal del jugador: ranura activa y munición/recarga independiente por arma.
let ranuraActiva = 'primaria';
let municiones = { primaria: null, secundaria: null };
let ojoSuave = 1.52;
let estabaDeslizando = false;
let estabaEnPared = false;
let acumulador = 0;
let cuentaAtras = 0;
// Respuesta visual de la cámara y la retícula (no afecta a la lógica).
let retrocesoCamara = 0;
let guinadaCamara = 0;
let traumaCamara = 0;
let ladeoCamara = 0;
// Cabeceo al caminar y absorción al aterrizar: solo cámara, no tocan la lógica.
let faseCabeceo = 0;
let cabeceoSuave = 0;
let caidaCamara = 0;
let estabaEnSuelo = true;
let velVerticalAnterior = 0;
const _rayoVitrina = new THREE.Vector3();
const _centroVitrina = new THREE.Vector3();
let tiempo = 0;
let estadisticas = { tiempo: 0, bajas: 0, derribos: 0, caidas: 0 };
let despliegueTipo = null;
let despliegueDatos = null;
let despliegueInicioCamara = null;
let despliegueObjetivoCamara = null;

// Entrada cinematográfica: dura 8,6 s la primera vez y 3,6 s al repetir la
// misma misión o una revancha. Nunca depende del audio para terminar.
let entradaActiva = false;
let entradaTiempo = 0;
let entradaDatos = null;
const introduccionesVistas = new Set();

// Red de la sesión 6: el anfitrión simula reglas y balas; los clientes
// mandan su posición y sus disparos, y pintan el estado que llega a 5 Hz.
let partidaRed = null;
let snapshotRed = null;
let idAnfitrionRed = null;
let modoRedActual = 'todos';
let limiteRedActual = LIMITE_RED;
let redTickPartida = 0;
let redCuentaAtras = 0;
let redFinMostrado = false;
let redPropioVivo = true;
const rankingLocal = crearRankingLocal();
const perfilLocal = crearPerfilLocal();
let perfil = perfilLocal.leer();
configurarSupabaseDesdeVentana();

function claseJugador() {
  return perfil?.clase ?? 'asalto';
}

function armaJugador(ranura = ranuraActiva) {
  return armaDeRanura(claseJugador(), ranura);
}

function municionJugador() {
  return municiones[ranuraActiva];
}

function actualizarHudArma() {
  const municion = municionJugador();
  if (!municion) return;
  const actual = armaJugador();
  const otra = armaJugador(otraRanura(ranuraActiva));
  hud.ponerArma({
    nombre: actual.nombre,
    tipo: actual.tipo,
    ranura: ranuraActiva,
    otra: otra.nombre,
    acento: actual.acento,
    municion,
  });
}

function reiniciarMunicion() {
  ranuraActiva = 'primaria';
  const primaria = armaJugador('primaria');
  const secundaria = armaJugador('secundaria');
  municiones = {
    primaria: municionInicial(primaria),
    secundaria: municionInicial(secundaria),
  };
  arma.equipar(primaria.id, { acento: primaria.acento });
  actualizarHudArma();
}

function recargarArma() {
  const municion = municionJugador();
  if (!municion || municion.recargando || municion.enCargador >= municion.capacidad) return false;
  municiones[ranuraActiva] = iniciarRecargaMunicion(municion, armaJugador());
  audio.recarga();
  actualizarHudArma();
  return true;
}

function cambiarArma(ranura = null) {
  if (!municiones.primaria) return false;
  const destino = ranura === 'primaria' || ranura === 'secundaria' ? ranura : otraRanura(ranuraActiva);
  if (destino === ranuraActiva) return false;
  municiones[ranuraActiva] = cancelarRecargaMunicion(municiones[ranuraActiva]);
  ranuraActiva = destino;
  const datos = armaJugador();
  arma.equipar(datos.id, { acento: datos.acento });
  enfriamientoDisparo = Math.max(enfriamientoDisparo, 0.32);
  audio.cambioArma();
  actualizarHudArma();
  return true;
}

function pasoRecargaJugador(dt) {
  const municion = municionJugador();
  if (!municion?.recargando) return;
  const resultado = pasoRecargaMunicion(municion, dt);
  municiones[ranuraActiva] = resultado.municion;
  if (resultado.completada) {
    audio.recarga(1.4);
    hud.ponerRecarga(false, 1);
    actualizarHudArma();
  }
}

function reiniciarJugador() {
  const vidaMax = vidaDeClase(claseJugador());
  jugador = { vida: vidaMax, vidaMax, invulnerable: 0 };
  reiniciarMunicion();
  return jugador;
}

function aplicarAspectoPerfil() {
  const camo = obtenerCamuflaje(perfil?.camuflaje);
  arma.ponerAcento(camo.acento);
  hud.ponerPerfil(perfil);
  return aplicarAspecto({
    color: camo.color,
    acento: camo.acento,
    secundario: camo.secundario,
    patron: camo.patron,
    clase: claseJugador(),
  });
}

function progresoResultado(premio) {
  const info = calcularNivel(premio.perfil.xp);
  return {
    xpGanada: premio.xpGanada,
    xpTotal: premio.perfil.xp,
    nivel: info.nivel,
    nivelAntes: premio.nivelAntes,
    subioNivel: premio.subioNivel,
    xpEnNivel: info.xpEnNivel,
    xpNecesario: info.xpNecesario,
    maximo: info.maximo,
    desbloqueos: premio.desbloqueos,
  };
}

function elegirClase(id) {
  const resultado = perfilLocal.seleccionarClase(id);
  if (!resultado.ok) return false;
  perfil = resultado.perfil;
  aplicarAspectoPerfil();
  reiniciarJugador();
  if (sala) sala.cambiarAspecto?.({ clase: perfil.clase, camuflaje: perfil.camuflaje });
  menu.mostrarPerfil(perfil);
  return true;
}

function elegirCamuflaje(id) {
  const resultado = perfilLocal.seleccionarCamuflaje(id);
  if (!resultado.ok) return false;
  perfil = resultado.perfil;
  aplicarAspectoPerfil();
  if (sala) sala.cambiarAspecto?.({ clase: perfil.clase, camuflaje: perfil.camuflaje });
  menu.mostrarPerfil(perfil);
  return true;
}

reiniciarJugador();
aplicarAspectoPerfil();

// --- Entrada ------------------------------------------------------------
const teclas = new Set();

function controlesBloqueados() {
  return (
    enPausa ||
    ajustesAbiertos ||
    ayudaAbierta ||
    entradaActiva ||
    (!!despliegue && despliegue.activo && despliegue.fase < 2)
  );
}

function hudOcultoPorDespliegue() {
  return entradaActiva || (!!despliegue && despliegue.activo && despliegue.fase < 2);
}

function limpiarEntrada() {
  teclas.clear();
  habilidadPendiente = false;
  saltarPendiente = false;
  disparoPendiente = false;
  ratonAbajo = false;
  ratonDerechoAbajo = false;
  apuntando = false;
}

// Salidas de pointer lock pedidas por el propio juego: no deben confundirse
// con que el jugador pulse Escape o cambie de ventana.
let salidaBloqueoIntencional = false;
function liberarRaton() {
  if (!document.pointerLockElement) return;
  salidaBloqueoIntencional = true;
  document.exitPointerLock();
}

window.addEventListener('keydown', (e) => {
  // Con la pausa, ajustes o ayuda abiertos, el teclado pertenece al overlay:
  // ESC vuelve atrás y el resto de teclas no llega al juego (los botones y
  // deslizadores enfocados conservan su comportamiento nativo).
  if (enPausa || ajustesAbiertos || ayudaAbierta) {
    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault();
      if (ayudaAbierta) ocultarAyuda();
      else if (ajustesAbiertos) ocultarAjustes();
      else reanudarJuego();
    }
    return;
  }
  if (entradaActiva) {
    // La entrada se salta con Espacio, Enter o Escape; esas teclas no deben
    // convertirse en salto ni en gesto al recuperar el control.
    if (!e.repeat && ['Space', 'Enter', 'NumpadEnter', 'Escape'].includes(e.code)) {
      e.preventDefault();
      saltarEntrada();
      return;
    }
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (controlesBloqueados()) return;
  teclas.add(e.code);
  if (e.code === 'Space' && !e.repeat) saltarPendiente = true;
  if (e.code === 'KeyE' && !e.repeat && jugando) habilidadPendiente = true;
  if (e.code === 'KeyR' && !e.repeat) {
    if (mision && mision.completa) cargarMision(indiceMision);
    else if (jugando) recargarArma();
  }
  if (e.code === 'KeyX' && !e.repeat && jugando) cambiarArma();
  if (e.code === 'KeyF' && !e.repeat && jugando) ejecucionPendiente = true;
  if (e.code === 'Escape' && emote) terminarEmote();
  else if (e.code === 'Escape' && !e.repeat && jugando && modo === 'campana') {
    e.preventDefault();
    pausarJuego();
    return;
  }
  if (!e.repeat && EMOTES[e.code] && jugando) {
    e.preventDefault();
    iniciarEmote(EMOTES[e.code].id);
  }
});
window.addEventListener('keyup', (e) => teclas.delete(e.code));
window.addEventListener('blur', () => {
  teclas.clear();
  ratonAbajo = false;
  ratonDerechoAbajo = false;
});

// Al salir del pointer lock (Escape del navegador, cambiar de ventana…) la
// campaña se pausa sola; las salidas programáticas ya han puesto enPausa o
// jugando=false antes de liberar el ratón.
let bloqueoPrevio = false;
document.addEventListener('pointerlockchange', () => {
  const bloqueado = document.pointerLockElement === lienzo;
  const perdido = bloqueoPrevio && !bloqueado;
  bloqueoPrevio = bloqueado;
  if (perdido) {
    const intencional = salidaBloqueoIntencional;
    salidaBloqueoIntencional = false;
    if (!intencional && jugando && modo === 'campana' && !enPausa && !entradaActiva) {
      pausarJuego();
    }
  } else if (bloqueado) {
    salidaBloqueoIntencional = false;
  }
});
lienzo.addEventListener('contextmenu', (e) => e.preventDefault());
lienzo.addEventListener('mousedown', (e) => {
  if (entradaActiva) {
    if (e.button === 0) saltarEntrada();
    return;
  }
  if (controlesBloqueados()) return;
  if (e.button === 2) {
    ratonDerechoAbajo = true;
    return;
  }
  if (e.button !== 0) return;
  ratonAbajo = true;
  if (vista.control.bloqueado && jugando) disparoPendiente = true;
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 2) ratonDerechoAbajo = false;
  else if (e.button === 0) ratonAbajo = false;
});

function leerInput() {
  if (controlesBloqueados() || (ejecucion && ejecucion.activa)) {
    saltarPendiente = false;
    habilidadPendiente = false;
    return { x: 0, z: 0, yaw: vista.control.yaw, saltar: false, agacharse: false, habilidad: false };
  }
  let x = 0;
  let z = 0;
  if (teclas.has('KeyW') || teclas.has('ArrowUp')) z += 1;
  if (teclas.has('KeyS') || teclas.has('ArrowDown')) z -= 1;
  if (teclas.has('KeyD') || teclas.has('ArrowRight')) x += 1;
  if (teclas.has('KeyA') || teclas.has('ArrowLeft')) x -= 1;
  if (apuntando) {
    x *= 0.55;
    z *= 0.55;
  }
  const input = {
    x,
    z,
    yaw: vista.control.yaw,
    saltar: saltarPendiente,
    habilidad: habilidadPendiente,
    agacharse:
      teclas.has('ShiftLeft') ||
      teclas.has('ShiftRight') ||
      teclas.has('KeyC') ||
      teclas.has('KeyQ'),
  };
  saltarPendiente = false;
  habilidadPendiente = false;
  return input;
}

// --- Gestos y bailes -----------------------------------------------------
function etiquetaDeEmote(id) {
  return Object.values(EMOTES).find((e) => e.id === id)?.etiqueta ?? String(id).toUpperCase();
}

function iniciarEmote(id) {
  if (!jugando || !estado) return;
  if (emote === id) {
    terminarEmote();
    return;
  }
  emote = id;
  emoteTiempo = 0;
  disparoPendiente = false;
  ratonDerechoAbajo = false;
  apuntando = false;
  hud.mostrarCruceta(false);
  hud.ponerMira(false);
  hud.mostrarEmote(`${etiquetaDeEmote(id)} · 1-4 cambia · dispara o muévete para salir`);
  if (avatarJugador) {
    avatarJugador.visible = true;
    avatarJugador.position.set(estado.x, estado.y, estado.z);
    avatarJugador.rotation.y = vista.control.yaw + Math.PI;
  }
}

function terminarEmote() {
  if (!emote) return;
  emote = null;
  emoteTiempo = 0;
  if (avatarJugador) avatarJugador.visible = false;
  hud.ocultarEmote();
  if (jugando) hud.mostrarCruceta(true);
}

function actualizarEmote(dt) {
  if (!emote || !estado) return;
  emoteTiempo += dt;
  const duracion = Object.values(EMOTES).find((e) => e.id === emote)?.duracion ?? 0;
  const quiereMoverse =
    teclas.has('KeyW') ||
    teclas.has('KeyA') ||
    teclas.has('KeyS') ||
    teclas.has('KeyD') ||
    teclas.has('ArrowUp') ||
    teclas.has('ArrowDown') ||
    teclas.has('ArrowLeft') ||
    teclas.has('ArrowRight') ||
    teclas.has('Space') ||
    teclas.has('KeyQ') ||
    teclas.has('ShiftLeft') ||
    teclas.has('ShiftRight') ||
    teclas.has('KeyC') ||
    saltarPendiente ||
    ratonAbajo;
  if (quiereMoverse || (Number.isFinite(duracion) && emoteTiempo >= duracion)) {
    terminarEmote();
  }
}

// --- Respuesta de cámara y retícula ---------------------------------------
function impulsarDisparo() {
  retrocesoCamara = Math.min(0.06, retrocesoCamara + (apuntando ? 0.007 : 0.011));
  guinadaCamara = (Math.random() - 0.5) * (apuntando ? 0.002 : 0.0045);
  hud.pulsoDisparo();
}

function impulsarDano(fuerza = 0.5) {
  traumaCamara = Math.min(1, traumaCamara + fuerza);
  hud.marcarDano();
}

// Detecta la activación de la habilidad de clase (el tiempo activo salta de 0
// a la duración) para lanzar su firma sonora. Vale para campaña y red.
function notarHabilidadUsada() {
  const t = estado?.habilidadTiempo || 0;
  if (t > 0.1 && t > tiempoHabilidadAnterior + 0.1) {
    audio.habilidad(estado.habilidadTipo || perfil.clase);
  }
  tiempoHabilidadAnterior = t;
}

// Marcadores en pantalla del pulso de rastreo del Explorador: proyecta la
// posición de los enemigos dentro del radio sobre la pantalla.
function actualizarMarcasPulso() {
  const activo = !!(
    jugando && estado && (estado.pulsoTiempo || 0) > 0 && jugador.vida > 0 &&
    (modo !== 'red' || redPropioVivo)
  );
  if (!activo) {
    marcasPulso.actualizar([], false);
    return;
  }
  const radio = estado.pulsoRadio || 20;
  const restante = estado.pulsoTiempo || 0;
  const enEquipos = modo === 'red' && normalizarModoRed(modoRedActual) === 'equipos';
  const miEquipo = enEquipos
    ? equipoDeIndice(
        Math.max(0, jugadoresDeSala().findIndex((j) => String(j.id) === String(sala?.id))),
        'equipos'
      )
    : null;
  const objetivos = modo === 'red' ? remotos : bots;
  const marcas = [];
  for (const o of objetivos) {
    if (o.vivo === false || !o.estado) continue;
    if (enEquipos && o.equipo === miEquipo) continue;
    const dx = o.estado.x - estado.x;
    const dz = o.estado.z - estado.z;
    const distancia = Math.hypot(dx, dz);
    if (distancia > radio) continue;
    _marcaPulsoVec.set(o.estado.x, o.estado.y + 2.05, o.estado.z).project(camara);
    if (_marcaPulsoVec.z > 1 || _marcaPulsoVec.z < -1) continue;
    if (Math.abs(_marcaPulsoVec.x) > 1.08 || Math.abs(_marcaPulsoVec.y) > 1.08) continue;
    marcas.push({
      id: o.id,
      x: (_marcaPulsoVec.x * 0.5 + 0.5) * innerWidth,
      y: (-_marcaPulsoVec.y * 0.5 + 0.5) * innerHeight,
      distancia,
      restante,
    });
  }
  marcasPulso.actualizar(marcas, true);
}

// --- Disparo del jugador ------------------------------------------------
function dispararJugador() {
  if (enfriamientoDisparo > 0) return;
  const armaClase = armaJugador();
  const municion = municionJugador();
  if (!puedeDispararMunicion(municion)) {
    // Gatillo en vacío: si no se está recargando, arranca la recarga.
    if (municion && !municion.recargando && municion.enCargador <= 0) recargarArma();
    return;
  }
  municiones[ranuraActiva] = dispararMunicion(municion);
  enfriamientoDisparo = 1 / armaClase.cadencia;
  arma.disparar();
  impulsarDisparo();
  audio.disparo();
  const d = direccionDesdeAngulos(vista.control.yaw, vista.control.pitch);
  const disp = armaClase.dispersion * (apuntando ? 0.22 : 1);
  d.x += (Math.random() - 0.5) * disp;
  d.y += (Math.random() - 0.5) * disp;
  d.z += (Math.random() - 0.5) * disp;
  const l = Math.hypot(d.x, d.y, d.z);
  d.x /= l;
  d.y /= l;
  d.z /= l;
  const ojo = estado.y + (estado.deslizando ? 0.62 : 1.52);
  proyectiles.push(
    crearProyectil(estado.x + d.x * 0.6, ojo + d.y * 0.6, estado.z + d.z * 0.6, d, armaClase, 'jugador')
  );
  actualizarHudArma();
}

// --- Pantallas, menú y sala --------------------------------------------
function cancelarEntrada() {
  entradaActiva = false;
  entradaTiempo = 0;
  entradaDatos = null;
  entrada.ocultar();
  vista.permitirBloqueo(true);
}

function colocarEnArena() {
  cancelarEntrada();
  cancelarDespliegue();
  terminarEmote();
  limpiarEjecucion();
  const a = APARICION_ARENA;
  enPrologo = false;
  estado = crearEstado(a.x, a.y, a.z, a.yaw);
  vista.control.yaw = a.yaw;
  vista.control.pitch = 0;
  ojoSuave = 1.52;
  proyectiles = [];
  reiniciarJugador();
  bots = [];
  mision = null;
  tiempoSala = 0;
  redAcumulador = 0;
  remotos = [];
  remotosInfo.clear();
  estabaDeslizando = false;
  estabaEnPared = false;
  ponerLucesBajas(false);
}

// --- Red de la sesión 6 ------------------------------------------------
function jugadoresDeSala() {
  // Orden estable en todas las pestañas (el anfitrión más antiguo primero):
  // así los índices de equipo y de aparición coinciden en host y clientes.
  return sala ? ordenarJugadores(sala.yo, sala.jugadores) : [];
}

function equipoEnSala(id = sala?.id) {
  if (normalizarModoRed(sala?.modo) !== 'equipos') return null;
  const lista = jugadoresDeSala();
  const indice = lista.findIndex((j) => String(j.id) === String(id));
  return indice >= 0 ? equipoDeIndice(indice, 'equipos') : null;
}

function spawnDeJugador(id = sala?.id) {
  const lista = jugadoresDeSala();
  const indice = lista.findIndex((j) => String(j.id) === id);
  const apariciones = aparicionesRedDeJuego();
  return apariciones[(indice >= 0 ? indice : 0) % apariciones.length];
}

function colocarEnArenaRed() {
  cancelarEntrada();
  cancelarDespliegue();
  terminarEmote();
  limpiarEjecucion();
  const a = spawnDeJugador();
  enPrologo = false;
  estado = crearEstado(a.x, a.y, a.z, a.yaw);
  vista.control.yaw = a.yaw;
  vista.control.pitch = 0;
  ojoSuave = 1.52;
  proyectiles = [];
  reiniciarJugador();
  bots = [];
  mision = null;
  remotos = [];
  remotosInfo.clear();
  ponerLucesBajas(false);
  tiempoSala = 0;
  redAcumulador = 0;
  redTickPartida = 0;
  redPropioVivo = true;
}

function renacerPropio(indice = 0) {
  const apariciones = aparicionesRedDeJuego();
  const a = apariciones[Math.abs(Number(indice) || 0) % apariciones.length];
  estado = crearEstado(a.x, a.y, a.z, a.yaw);
  vista.control.yaw = a.yaw;
  vista.control.pitch = 0;
  jugador.vida = jugador.vidaMax;
  ojoSuave = 1.52;
  reiniciarMunicion();
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  hud.avisar(mapaRedActual === 'vecindario' ? 'De vuelta al vecindario' : 'De vuelta al distrito', 900);
}

function estadoPropioRed() {
  // El host manda: su copia de la partida es la verdad. Los clientes usan el
  // último snapshot que les llegó del anfitrión.
  const lista =
    partidaRed && sala?.esAnfitrion
      ? serializarPartidaRed(partidaRed).jugadores
      : (snapshotRed?.jugadores ?? []);
  return lista.find((j) => String(j.id) === String(sala?.id)) ?? null;
}

function actualizarHudRed(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.jugadores)) return;
  const oculto = hudOcultoPorDespliegue();
  const modo = normalizarModoRed(snapshot.modo ?? modoRedActual);
  const mapa = normalizarMapaRed(snapshot.mapa ?? mapaRedActual);
  const limite = Math.max(1, Math.floor(Number(snapshot.limite) || (modo === 'equipos' ? LIMITE_EQUIPOS_RED : LIMITE_RED)));
  modoRedActual = modo;
  mapaRedActual = mapa;
  limiteRedActual = limite;
  const nombreMapa = (MAPAS_RED[mapa] ?? MAPAS_RED.distrito).nombre;
  const yo = snapshot.jugadores.find((j) => String(j.id) === String(sala?.id)) ?? null;
  const orden = [...snapshot.jugadores].sort(
    (a, b) =>
      (b.puntos ?? 0) - (a.puntos ?? 0) ||
      (a.muertes ?? 0) - (b.muertes ?? 0) ||
      String(a.nombre).localeCompare(String(b.nombre))
  );
  const rival = orden.find((j) => String(j.id) !== String(sala?.id)) ?? null;
  if (yo) {
    jugador.vida = yo.vida;
    jugador.vidaMax = yo.vidaMax || vidaDeClase(claseJugador());
    redPropioVivo = yo.vivo;
    if (!oculto) hud.ponerVida(jugador.vida, jugador.vidaMax);
  }
  if (!oculto) {
    if (modo === 'equipos') {
      const puntos = Array.isArray(snapshot.puntosEquipo) ? snapshot.puntosEquipo : [0, 0];
      const miEquipo = yo?.equipo ?? equipoEnSala(sala?.id);
      const etiquetaCian = `${nombreEquipo(EQUIPO_CIAN)}${miEquipo === EQUIPO_CIAN ? ' · TÚ' : ''}`;
      const etiquetaAmbar = `${nombreEquipo(EQUIPO_AMBAR)}${miEquipo === EQUIPO_AMBAR ? ' · TÚ' : ''}`;
      hud.ponerMarcador(
        Number(puntos[EQUIPO_CIAN]) || 0,
        Number(puntos[EQUIPO_AMBAR]) || 0,
        limite,
        etiquetaAmbar,
        etiquetaCian
      );
      hud.mostrarTablaRed(snapshot.jugadores, sala?.id, { modo, mapa });
      hud.ponerObjetivo(
        `DUELO POR EQUIPOS · PRIMERO A ${limite}`,
        `${nombreMapa} · SALA ${sala?.codigo ?? ''}`
      );
    } else {
      hud.ponerMarcador(
        yo?.puntos ?? 0,
        rival?.puntos ?? 0,
        limite,
        rival?.nombre ?? 'LÍDER',
        'TÚ'
      );
      hud.mostrarTablaRed(snapshot.jugadores, sala?.id, { modo, mapa });
      hud.ponerObjetivo(
        `ELIMINACIÓN · PRIMERO A ${limite}`,
        `${nombreMapa} · SALA ${sala?.codigo ?? ''}`
      );
    }
    hud.actualizarTiempo(snapshot.tiempo ?? 0);
  }
  tiempoSala = snapshot.tiempo ?? tiempoSala;
}

function aplicarSnapshotRed(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.jugadores)) return;
  const anteriorVivo = redPropioVivo;
  snapshotRed = snapshot;
  // Mantén sincronizado el estado vital de los remotos aunque se pierda un evento.
  for (const j of snapshot.jugadores) {
    if (String(j.id) === String(sala?.id)) continue;
    const remoto = remotosInfo.get(String(j.id));
    if (remoto && !remoto.enEjecucion) remoto.vivo = j.vivo !== false;
  }
  const yo = snapshot.jugadores.find((j) => String(j.id) === String(sala?.id)) ?? null;
  actualizarHudRed(snapshot);
  if (yo && yo.vivo && !anteriorVivo) renacerPropio(yo.aparicion ?? 0);
  if (yo && !yo.vivo && anteriorVivo && !hudOcultoPorDespliegue()) {
    hud.avisar('Te derribaron · vuelves en unos segundos', 1500);
  }
  if (snapshot.estado === 'terminada') terminarPartidaRed(snapshot);
}

function manejarEventoRed(evento) {
  if (!evento) return;
  if (evento.tipo === 'ejecucion') {
    const ex = evento.ejecucion;
    if (!ex) return;
    if (String(ex.atacante) === String(sala?.id)) {
      iniciarEjecucionRedLocal(ex);
    } else if (String(ex.victima) === String(sala?.id)) {
      traumaCamara = Math.min(1, traumaCamara + 0.5);
      hud.avisar(`${ex.nombreAtacante} te ejecutó`, 1800);
    } else {
      hud.avisar(`${ex.nombreAtacante} ejecutó a ${ex.nombreVictima}`, 1500);
    }
    return;
  }
  if (evento.tipo === 'golpe') {
    const golpe = evento.golpe;
    if (!golpe) return;
    const esEntidad = golpe.tipo === 'entidad';
    const victima = esEntidad
      ? (remotosInfo.get(String(golpe.id))?.estado ?? null)
      : null;
    combate.impacto(
      golpe.x,
      golpe.y,
      golpe.z,
      esEntidad ? 0xff5a3c : 0xffb347,
      {
        entidad: esEntidad,
        vx: golpe.vx,
        vy: golpe.vy,
        vz: golpe.vz,
        muerte: false,
        sueloY: victima ? victima.y + 0.03 : 0.03,
      }
    );
    if (esEntidad && (golpe.dueno === 'jugador' || String(golpe.dueno) === String(sala?.id))) hud.marcarGolpe();
    if (esEntidad && String(golpe.id) === String(sala?.id)) {
      if (golpe.absorbido > 0) {
        // El host ya descontó lo absorbido por el escudo cinético.
        estado.escudo = Math.max(0, Number(golpe.escudo) || 0);
        if (estado.escudo <= 0) estado.habilidadTiempo = 0;
        audio.escudoGolpe(estado.escudo <= 0);
        efectosHabilidad.impactoEscudo();
        hud.avisar(
          estado.escudo <= 0 ? 'Escudo roto' : `Escudo absorbe ${Math.round(golpe.absorbido)}`,
          650
        );
        impulsarDano(0.14);
      } else {
        impulsarDano(0.42);
        hud.avisar(`Te dieron · ${Math.max(0, Math.round(golpe.vida ?? 0))} de vida`, 700);
      }
    }
    return;
  }
  if (evento.tipo === 'baja') {
    const baja = evento.baja;
    if (!baja) return;
    // Si soy el atacante de una ejecución local, la muerte visual y el gore se
    // reproducen al terminar la animación (no aquí).
    if (
      baja.ejecucion &&
      String(baja.atacante) === String(sala?.id) &&
      ejecucion?.activa &&
      String(ejecucion.victimaId) === String(baja.victima)
    ) {
      return;
    }
    if (String(baja.victima) !== String(sala?.id)) {
      const remoto = remotosInfo.get(String(baja.victima));
      if (remoto?.estado) {
        remoto.vivo = false;
        combate.muerteBot(
          {
            id: remoto.id,
            estado: remoto.estado,
            nombre: remoto.nombre,
            camuflaje: remoto.camuflaje,
            clase: remoto.clase,
            color: remoto.color,
          },
          {
            sueloY: remoto.estado.y + 0.03,
            yaw: remoto.estado.yaw ?? 0,
          }
        );
      }
    }
    if (String(baja.victima) === String(sala?.id)) {
      traumaCamara = Math.min(1, traumaCamara + 0.7);
      hud.avisar(`${baja.ejecucion ? 'Te ejecutó' : 'Te derribó'} ${baja.nombreAtacante}`, 1700);
    } else if (normalizarModoRed(baja.modo) === 'equipos') {
      const miEquipo = equipoEnSala(sala?.id);
      const mio = baja.equipoAtacante === miEquipo;
      if (mio) hud.marcarGolpe(true);
      const marcador = `${baja.puntosEquipo?.[0] ?? 0}-${baja.puntosEquipo?.[1] ?? 0}`;
      hud.avisar(
        `${mio ? 'Baja de tu equipo' : 'Baja rival'} · ${baja.nombreAtacante} (${nombreEquipo(baja.equipoAtacante)}) · ${marcador}`,
        1500
      );
    } else {
      hud.marcarGolpe(true);
      hud.avisar(`${baja.nombreVictima} fuera · ${baja.nombreAtacante} ${baja.puntos}/${baja.limite}`, 1400);
    }
    return;
  }
  if (evento.tipo === 'renacer') {
    const r = evento.renacer;
    if (!r) return;
    if (String(r.id) === String(sala?.id)) {
      renacerPropio(r.aparicion ?? 0);
    } else {
      const remoto = remotosInfo.get(String(r.id));
      if (remoto) remoto.vivo = true;
    }
    return;
  }
  if (evento.tipo === 'fin') {
    if (snapshotRed) terminarPartidaRed(snapshotRed);
    else if (partidaRed) terminarPartidaRed(serializarPartidaRed(partidaRed));
  }
}

function procesarEventosHost(eventos) {
  if (!sala || !eventos) return;
  for (const golpe of eventos.golpes) {
    const ev = { tipo: 'golpe', golpe };
    sala.enviarEvento(ev);
    manejarEventoRed(ev);
  }
  for (const baja of eventos.bajas) {
    const ev = { tipo: 'baja', baja };
    sala.enviarEvento(ev);
    manejarEventoRed(ev);
  }
  for (const renacer of eventos.renacimientos) {
    const ev = { tipo: 'renacer', renacer };
    sala.enviarEvento(ev);
    manejarEventoRed(ev);
  }
  if (eventos.fin) {
    const snapshot = serializarPartidaRed(partidaRed);
    snapshotRed = snapshot;
    sala.enviarPartida(snapshot);
    sala.enviarEvento({ tipo: 'fin', fin: eventos.fin });
    manejarEventoRed({ tipo: 'fin', fin: eventos.fin });
  }
}

function sincronizarPartidaRed() {
  if (!partidaRed) return;
  const todos = jugadoresDeSala();
  const ids = new Set(todos.map((j) => String(j.id)));
  for (const j of todos) agregarJugadorRed(partidaRed, j, Date.now());
  for (const id of Object.keys(partidaRed.jugadores)) {
    if (!ids.has(id)) quitarJugadorRed(partidaRed, id);
  }
}

function comprobarAnfitrionRed() {
  if (!sala) return;
  const nuevo = sala.anfitrion?.id;
  if (!nuevo || nuevo === idAnfitrionRed) return;
  idAnfitrionRed = nuevo;
  if (nuevo === sala.id) {
    if (!partidaRed && snapshotRed && snapshotRed.estado !== 'terminada') {
      partidaRed = partidaDesdeSnapshotRed(snapshotRed);
      modoRedActual = partidaRed.modo;
      mapaRedActual = partidaRed.mapa;
      limiteRedActual = partidaRed.limite;
      sincronizarPartidaRed();
      redCuentaAtras = partidaRed.estado === 'espera' ? Math.max(redCuentaAtras, 2.5) : 0;
      if (pantalla === 'arena') hud.avisar('Heredaste el anfitrión: la partida sigue', 2200);
    }
  } else {
    partidaRed = null;
    if (pantalla === 'arena') hud.avisar('El anfitrión cambió; esperando estado…', 1800);
  }
  f3.poner('anfitrion', sala.anfitrion.nombre);
}

function alCambiarSala() {
  refrescarVestibulo();
  comprobarAnfitrionRed();
  if (sala?.esAnfitrion && partidaRed) {
    sincronizarPartidaRed();
    const snapshot = serializarPartidaRed(partidaRed);
    snapshotRed = snapshot;
    sala.enviarPartida(snapshot);
  }
}

function agregarProyectilVisual(tiro) {
  if (!tiro) return;
  if (![tiro.x, tiro.y, tiro.z, tiro.vx, tiro.vy, tiro.vz].every((n) => Number.isFinite(n))) return;
  proyectiles.push({ ...tiro, visual: true });
  if (!sala || String(tiro.dueno) !== String(sala.id)) {
    // Retroceso y fogonazo en el arma del remoto que dispara.
    combate.fuegoBot(tiro.dueno, { x: tiro.x, y: tiro.y, z: tiro.z, color: 0xff7a5c });
    const dist = estado ? Math.hypot(tiro.x - estado.x, tiro.y - (estado.y + 1.2), tiro.z - estado.z) : 0;
    audio.disparo(Math.max(0.12, 0.5 - dist * 0.012));
  }
}

function procesarDisparoEntrante(id, disparo) {
  if (!partidaRed) return;
  const resultado = registrarDisparoRed(partidaRed, id, disparo, Date.now());
  if (!resultado.ok) return;
  agregarProyectilVisual(resultado.bala);
  sala.enviarTiro(resultado.bala);
}

function alEventoSala(datos) {
  if (!sala || !datos) return;
  const anfitrionActual = sala.anfitrion?.id;
  if (datos.tipo === 'empezar') {
    if (datos.id !== anfitrionActual) return;
    entrarArenaRed({ modo: datos.modo, mapa: datos.mapa, limite: datos.limite, inicio: datos.inicio });
    return;
  }
  if (datos.tipo === 'modo') {
    // salaLocal ya actualiza su modo; refrescamos el vestíbulo si sigue abierto.
    if (datos.id === anfitrionActual) refrescarVestibulo();
    return;
  }
  if (datos.tipo === 'mapa') {
    // El anfitrión cambió el mapa: salaLocal ya lo actualizó.
    if (datos.id === anfitrionActual) refrescarVestibulo();
    return;
  }
  if (datos.tipo === 'ejecucion') {
    // Petición de ejecución de un cliente: la valida y aplica el anfitrión.
    if (sala.esAnfitrion) procesarSolicitudEjecucion(datos.id, datos);
    return;
  }
  if (datos.tipo === 'partida') {
    if (datos.id !== anfitrionActual) return;
    aplicarSnapshotRed(datos.snapshot);
    return;
  }
  if (datos.tipo === 'tiro') {
    if (datos.id !== anfitrionActual) return;
    if (datos.tiro && String(datos.tiro.dueno) !== String(sala.id)) {
      agregarProyectilVisual(datos.tiro);
    }
    return;
  }
  if (datos.tipo === 'evento') {
    if (datos.id !== anfitrionActual) return;
    manejarEventoRed(datos.evento);
    return;
  }
  if (datos.tipo === 'disparo') {
    if (!sala.esAnfitrion || !partidaRed) return;
    procesarDisparoEntrante(datos.id, datos.disparo);
  }
}

function pasoPartidaHost() {
  if (!sala?.esAnfitrion || !partidaRed) return;
  sincronizarPartidaRed();
  const posiciones = {
    [sala.id]: {
      x: estado.x,
      y: estado.y,
      z: estado.z,
      vx: estado.vx,
      vy: estado.vy,
      vz: estado.vz,
      yaw: vista.control.yaw,
      escudo: estado.escudo || 0,
    },
  };
  for (const j of sala.jugadores) if (j.pos) posiciones[j.id] = j.pos;

  const eventos = pasoPartidaRed(partidaRed, FIXED, {
    cajas: mapaRedDeJuego().cajas,
    posiciones,
    ahora: Date.now(),
  });
  procesarEventosHost(eventos);

  redTickPartida += FIXED;
  if (redTickPartida >= 0.2) {
    redTickPartida = 0;
    const snapshot = serializarPartidaRed(partidaRed);
    snapshotRed = snapshot;
    sala.enviarPartida(snapshot);
    actualizarHudRed(snapshot);
  }
}

function dispararJugadorRed() {
  if (enfriamientoDisparo > 0 || redCuentaAtras > 0 || !sala) return;
  const propio = estadoPropioRed();
  if (propio && !propio.vivo) return;

  const armaRed = armaJugador();
  const municion = municionJugador();
  if (!puedeDispararMunicion(municion)) {
    if (municion && !municion.recargando && municion.enCargador <= 0) recargarArma();
    return;
  }
  const d = direccionDesdeAngulos(vista.control.yaw, vista.control.pitch);
  const disp = armaRed.dispersion * (apuntando ? 0.22 : 1);
  d.x += (Math.random() - 0.5) * disp;
  d.y += (Math.random() - 0.5) * disp;
  d.z += (Math.random() - 0.5) * disp;
  const largo = Math.hypot(d.x, d.y, d.z);
  d.x /= largo;
  d.y /= largo;
  d.z /= largo;
  const ojo = estado.y + (estado.deslizando ? 0.62 : 1.52);
  const disparo = {
    x: estado.x + d.x * 0.6,
    y: ojo + d.y * 0.6,
    z: estado.z + d.z * 0.6,
    dir: d,
    armaId: armaRed.id,
  };

  if (sala.esAnfitrion) {
    const resultado = registrarDisparoRed(partidaRed, sala.id, disparo, Date.now());
    if (!resultado.ok) return;
    municiones[ranuraActiva] = dispararMunicion(municion);
    enfriamientoDisparo = 1 / armaRed.cadencia;
    arma.disparar();
    impulsarDisparo();
    audio.disparo();
    agregarProyectilVisual(resultado.bala);
    sala.enviarTiro(resultado.bala);
    actualizarHudArma();
    return;
  }

  municiones[ranuraActiva] = dispararMunicion(municion);
  enfriamientoDisparo = 1 / armaRed.cadencia;
  arma.disparar();
  impulsarDisparo();
  audio.disparo();
  const bala = crearProyectil(disparo.x, disparo.y, disparo.z, d, armaRed, sala.id);
  bala.armaId = armaRed.id;
  proyectiles.push(bala);
  sala.enviarDisparo(disparo);
  actualizarHudArma();
}

function terminarPartidaRed(fuente) {
  if (redFinMostrado) return;
  cancelarEntrada();
  cancelarDespliegue();
  limpiarEjecucion();
  const snapshot = fuente && Array.isArray(fuente.jugadores) ? fuente : snapshotRed;
  if (!snapshot) return;
  redFinMostrado = true;
  jugando = false;
  pantalla = 'resultadoRed';
  modo = 'red';
  liberarRaton();
  hud.ocultarPartida();
  hud.ocultarTablaRed();
  hud.ocultarMarcador();

  const resumen = resumenJugadorRed(snapshot, sala?.id);
  const modoPartida = normalizarModoRed(snapshot.modo ?? modoRedActual);
  const miEquipo =
    modoPartida === 'equipos' ? (resumen.equipo ?? equipoEnSala(sala?.id)) : null;
  const gano =
    modoPartida === 'equipos'
      ? miEquipo != null && snapshot.ganador?.equipo === miEquipo
      : !!(snapshot.ganador && sala && String(snapshot.ganador.id) === String(sala.id));
  const premio = perfilLocal.agregarXp(xpDePartidaRed(resumen, { gano }));
  perfil = premio.perfil;
  aplicarAspectoPerfil();
  menu.mostrarPerfil(perfil);
  if (sala) {
    // El ranking local lo escribe solo el anfitrión, con todos los jugadores
    // del snapshot final. Así dos pestañas no hacen un read-modify-write a la
    // vez sobre la misma clave de localStorage y se pierde una entrada.
    if (sala.esAnfitrion) {
      const ahora = Date.now();
      for (const jugador of snapshot.jugadores) {
        rankingLocal.anotar(crearEntradaRankingRed(snapshot, jugador.id, { ahora }));
      }
    }
    // Supabase sí es por jugador: cada sesión inserta su propia fila (RLS).
    configurarSupabaseDesdeVentana();
    if (puedeEscribirSupabase()) {
      const entrada = crearEntradaRankingRed(snapshot, sala.id, { ahora: Date.now() });
      anotarRankingSupabase(entrada).catch(() => {});
    }
  }
  menu.mostrarRanking(rankingLocal.leer());

  const esEquipos = modoPartida === 'equipos';
  const mapaPartida = normalizarMapaRed(snapshot.mapa ?? mapaRedActual);
  const nombreMapaPartida = (MAPAS_RED[mapaPartida] ?? MAPAS_RED.distrito).nombre;
  const clasificacion = [...snapshot.jugadores]
    .sort(
      (a, b) =>
        (esEquipos ? (a.equipo ?? 0) - (b.equipo ?? 0) : 0) ||
        (b.puntos ?? 0) - (a.puntos ?? 0) ||
        (a.muertes ?? 0) - (b.muertes ?? 0) ||
        String(a.nombre).localeCompare(String(b.nombre))
    )
    .map((j) => ({
      nombre: j.nombre,
      puntos: j.puntos ?? 0,
      equipo: esEquipos ? j.equipo ?? null : null,
    }));

  const podioTop = [...snapshot.jugadores]
    .sort(
      (a, b) =>
        (b.puntos ?? 0) - (a.puntos ?? 0) ||
        (a.muertes ?? 0) - (b.muertes ?? 0) ||
        String(a.nombre).localeCompare(String(b.nombre))
    )
    .slice(0, 3)
    .map((j) => ({
      id: j.id,
      nombre: j.nombre,
      puntos: j.puntos ?? 0,
      clase: j.clase ?? 'asalto',
      camuflaje: j.camuflaje ?? 'chispa',
      equipo: esEquipos ? j.equipo ?? null : null,
    }));
  podio.mostrar(podioTop, { idPropio: sala?.id });

  const eqPts = Array.isArray(snapshot.puntosEquipo) ? snapshot.puntosEquipo : [0, 0];
  const datosResultado = esEquipos
    ? [
        ['Equipo', miEquipo != null ? nombreEquipo(miEquipo) : '—'],
        ['Marcador', `${nombreEquipo(EQUIPO_CIAN)} ${Number(eqPts[0]) || 0} — ${Number(eqPts[1]) || 0} ${nombreEquipo(EQUIPO_AMBAR)}`],
        ['Bajas', String(resumen.puntos)],
        ['Muertes', String(resumen.muertes)],
        ['Tiempo', formatearTiempo(resumen.tiempo)],
        ['Ganador', snapshot.ganador?.equipo != null ? `EQUIPO ${nombreEquipo(snapshot.ganador.equipo)}` : '—'],
      ]
    : [
        ['Puesto', resumen.puesto ? `${resumen.puesto} de ${resumen.total}` : '—'],
        ['Puntos', `${resumen.puntos} / ${resumen.limite}`],
        ['Muertes', String(resumen.muertes)],
        ['Tiempo', formatearTiempo(resumen.tiempo)],
        ['Ganador', snapshot.ganador?.nombre ?? '—'],
      ];

  hud.mostrarResultado(
    {
      sistema: `${nombreMapaPartida} · ${esEquipos ? 'DUELO POR EQUIPOS' : 'ELIMINACIÓN'} · SALA ${sala?.codigo ?? ''}`,
      titulo: gano ? 'Victoria' : 'Derrota',
      clase: gano ? 'victoria' : 'derrota',
      clasificacion,
      podio: podioTop,
      conPodio: true,
      datos: datosResultado,
      progreso: progresoResultado(premio),
      boton: 'Volver al vestíbulo',
    },
    () => volverAlVestibuloRed()
  );
}

function volverAlVestibuloRed() {
  podio.ocultar();
  liberarRaton();
  jugando = false;
  pantalla = 'sala';
  modo = 'red';
  partidaRed = null;
  snapshotRed = null;
  redFinMostrado = false;
  redCuentaAtras = 0;
  colocarEnArena();
  hud.ocultarResultado();
  hud.ocultarMarcador();
  hud.ocultarTablaRed();
  hud.ocultarCuentaAtras();
  hud.ocultarPartida();
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  f3.mostrar(false);
  if (sala) {
    sala.volverAlVestibulo();
    refrescarVestibulo();
  } else {
    menu.mostrarPrincipal();
  }
}

function empezarPartidaRed() {
  if (!sala || !sala.esAnfitrion) return;
  const jugadores = jugadoresDeSala();
  const total = jugadores.length;
  if (total < 2) {
    menu.error('Falta otro jugador para empezar.', 'vestibulo');
    return;
  }
  if (total > MAX_JUGADORES_RED) {
    menu.error(`La sala admite como máximo ${MAX_JUGADORES_RED} operativos.`, 'vestibulo');
    return;
  }
  const ahora = Date.now();
  const modoSala = normalizarModoRed(sala.modo);
  const mapaSala = normalizarMapaRed(sala.mapa);
  const limite = modoSala === 'equipos' ? LIMITE_EQUIPOS_RED : LIMITE_RED;
  modoRedActual = modoSala;
  mapaRedActual = mapaSala;
  limiteRedActual = limite;
  partidaRed = crearPartidaRed({
    limite,
    modo: modoSala,
    mapa: mapaSala,
    jugadores,
    ahora,
  });
  redFinMostrado = false;
  sala.iniciarPartida({ limite, inicio: ahora + INTRO_RED_MS, modo: modoSala, mapa: mapaSala });
  entrarArenaRed({ modo: modoSala, mapa: mapaSala, limite, inicio: ahora + INTRO_RED_MS });
}

function cerrarSalaSilenciosa() {
  podio?.ocultar();
  if (sala) {
    sala.salir();
    sala = null;
  }
  remotos = [];
  remotosInfo.clear();
  partidaRed = null;
  snapshotRed = null;
  idAnfitrionRed = null;
  modoRedActual = 'todos';
  mapaRedActual = 'distrito';
  limiteRedActual = LIMITE_RED;
  redCuentaAtras = 0;
  redFinMostrado = false;
  redPropioVivo = true;
}

// --- Pausa, ajustes y ayuda ----------------------------------------------
function aplicarAjustesEnVivo() {
  vista.configurar({ sensibilidad: ajustes.sensibilidad, invertirY: ajustes.invertirY });
  audio.aplicarVolumen(volumenesAudio(ajustes));
}

function ajustarAjuste(clave, valor) {
  if (clave === 'calidad') return cambiarCalidadGrafica(valor);
  if (!(clave in ajustes)) return undefined;
  ajustes = normalizarAjustes({ ...ajustes, [clave]: valor });
  ajustesLocal.guardar(ajustes);
  aplicarAjustesEnVivo();
  return ajustes[clave];
}

function restablecerTodosAjustes() {
  ajustes = ajustesLocal.restablecer();
  aplicarAjustesEnVivo();
  cambiarCalidadGrafica('media');
  ajustesUI?.actualizar(ajustes, calidadGrafica);
  return { ...ajustes };
}

function mostrarAjustes() {
  if (!ajustesUI) return false;
  if (ayudaAbierta) ocultarAyuda();
  if (jugando && modo === 'campana' && !enPausa) pausarJuego();
  ajustesAbiertos = true;
  ajustesUI.mostrar(ajustes, calidadGrafica);
  return true;
}

function ocultarAjustes() {
  const estaba = ajustesAbiertos;
  ajustesAbiertos = false;
  ajustesUI?.ocultar();
  return estaba;
}

function mostrarAyuda() {
  if (!ayudaUI) return false;
  if (ajustesAbiertos) ocultarAjustes();
  if (jugando && modo === 'campana' && !enPausa) pausarJuego();
  ayudaAbierta = true;
  ayudaUI.mostrar();
  return true;
}

function ocultarAyuda() {
  const estaba = ayudaAbierta;
  ayudaAbierta = false;
  ayudaUI?.ocultar();
  return estaba;
}

function limpiarPausa() {
  enPausa = false;
  ajustesAbiertos = false;
  ayudaAbierta = false;
  ajustesUI?.ocultar();
  ayudaUI?.ocultar();
  pausaUI?.ocultar();
}

function pausarJuego() {
  if (!jugando || modo !== 'campana' || !mision || mision.completa || entradaActiva || enPausa) {
    return false;
  }
  if (!estado || (despliegue.activo && despliegue.fase < 2)) return false;
  enPausa = true;
  jugando = false;
  pantalla = 'pausa';
  terminarEmote();
  limpiarEntrada();
  liberarRaton();
  vista.permitirBloqueo(false);
  hud.ocultarPartida();
  const cfg = CAMPANA[indiceMision];
  const guion = MISIONES[cfg.id];
  pausaUI?.mostrar({
    titulo: `MISIÓN ${guion.numero} · ${guion.titulo.toUpperCase()}`,
    detalle: guion.objetivo,
  });
  return true;
}

function reanudarJuego() {
  if (!enPausa) return false;
  enPausa = false;
  ajustesAbiertos = false;
  ayudaAbierta = false;
  ajustesUI?.ocultar();
  ayudaUI?.ocultar();
  pausaUI?.ocultar();
  pantalla = 'mision';
  jugando = true;
  acumulador = 0;
  limpiarEntrada();
  hud.mostrarPartida();
  hud.mostrarCruceta(!emote && jugador.vida > 0);
  vista.permitirBloqueo(true);
  vista.pedirBloqueo();
  return true;
}

function reiniciarDesdePausa() {
  if (!enPausa) return false;
  limpiarPausa();
  jugando = false;
  pantalla = 'mision';
  limpiarEntrada();
  vista.permitirBloqueo(false);
  cargarMision(indiceMision);
  return true;
}

function salirDesdePausa() {
  if (!enPausa) return false;
  limpiarPausa();
  volverAlMenu();
  return true;
}

function alPulsarMenuHud() {
  if (modo === 'campana' && jugando && estado && !entradaActiva) {
    if (pausarJuego()) return;
  }
  volverAlMenu();
}

function prepararFondo() {
  limpiarPausa();
  pantalla = 'titulo';
  modo = 'menu';
  jugando = false;
  liberarRaton();
  colocarEnArena();
  hud.ocultarResultado();
  hud.ocultarMarcador();
  hud.ocultarCuentaAtras();
  hud.ocultarPartida();
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  f3.mostrar(false);
  menu.mostrarTitulo();
}

function mostrarPrincipal() {
  limpiarPausa();
  cerrarSalaSilenciosa();
  pantalla = 'menu';
  modo = 'menu';
  jugando = false;
  liberarRaton();
  colocarEnArena();
  hud.ocultarResultado();
  hud.ocultarMarcador();
  hud.ocultarCuentaAtras();
  hud.ocultarPartida();
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  f3.mostrar(false);
  menu.mostrarPrincipal();
}

function iniciarCampana() {
  cerrarSalaSilenciosa();
  cancelarDespliegue();
  modo = 'campana';
  menu.ocultar();
  hud.mostrarPartida();
  cargarPrologo();
}

function abrirMultijugador() {
  limpiarPausa();
  cerrarSalaSilenciosa();
  pantalla = 'multijugador';
  modo = 'menu';
  jugando = false;
  liberarRaton();
  colocarEnArena();
  hud.ocultarPartida();
  hud.ocultarTablaRed();
  f3.mostrar(false);
  menu.mostrarRanking(rankingLocal.leer());
  menu.mostrarMultijugador();
}

function refrescarVestibulo() {
  if (!sala) return;
  // Si ya estamos en la arena, los cambios de los demás no reabren el vestíbulo.
  if (pantalla !== 'sala' || jugando) return;
  const modoSala = normalizarModoRed(sala.modo);
  const mapaSala = normalizarMapaRed(sala.mapa);
  const lista = ordenarJugadores(sala.yo, sala.jugadores);
  const conEquipo = lista.map((j, i) => ({
    ...j,
    equipo: modoSala === 'equipos' ? equipoDeIndice(i, modoSala) : null,
  }));
  const yo = conEquipo.find((j) => String(j.id) === String(sala.id)) ?? {
    ...sala.yo,
    equipo: modoSala === 'equipos' ? equipoEnSala(sala.id) : null,
  };
  const otros = conEquipo.filter((j) => String(j.id) !== String(sala.id));
  menu.mostrarVestibulo({
    codigo: sala.codigo,
    yo,
    jugadores: otros,
    anfitrion: conEquipo[0] ?? sala.anfitrion,
    esAnfitrion: sala.esAnfitrion,
    modo: modoSala,
    mapa: mapaSala,
    maxJugadores: MAX_JUGADORES_RED,
  });
}

function cambiarModoSala(nuevoModo) {
  if (!sala || !sala.esAnfitrion) return false;
  const modoSala = normalizarModoRed(nuevoModo);
  const ok = sala.cambiarModo(modoSala);
  if (!ok) return false;
  refrescarVestibulo();
  return true;
}

function cambiarMapaSala(nuevoMapa) {
  if (!sala || !sala.esAnfitrion) return false;
  const mapaSala = normalizarMapaRed(nuevoMapa);
  const ok = sala.cambiarMapa(mapaSala);
  if (!ok) return false;
  mapaRedActual = mapaSala;
  refrescarVestibulo();
  return true;
}

function conectarSala(codigo, nombre) {
  cerrarSalaSilenciosa();
  const nueva = crearSalaLocal({
    codigo,
    nombre,
    clase: perfil.clase,
    camuflaje: perfil.camuflaje,
    alCambiar: alCambiarSala,
    alEvento: alEventoSala,
  });
  sala = nueva;
  idAnfitrionRed = nueva.anfitrion.id;
  pantalla = 'sala';
  modo = 'red';
  jugando = false;
  partidaRed = null;
  snapshotRed = null;
  redFinMostrado = false;
  redCuentaAtras = 0;
  colocarEnArena();
  hud.ocultarPartida();
  refrescarVestibulo();
  nueva.entrar();
}

function crearSalaCon(nombre) {
  conectarSala(generarCodigo(), nombre);
}

function unirseSalaCon(nombre, codigo) {
  const limpio = normalizarCodigo(codigo);
  conectarSala(limpio, nombre);
  const recienLlegada = sala;
  // Si nadie contesta al saludo, el código no existe en esta máquina.
  setTimeout(() => {
    if (sala === recienLlegada && sala.jugadores.length === 0) {
      cerrarSalaSilenciosa();
      pantalla = 'multijugador';
      modo = 'menu';
      colocarEnArena();
      menu.mostrarMultijugador();
      menu.error('No hay ninguna sala con ese código. Revisa las letras.');
    }
  }, 2200);
}

function entrarArenaRed(info = {}) {
  if (!sala) return;
  // Primero la entrada cinematográfica y después la ceremonia de despliegue;
  // el control se entrega al terminar ambas (o al saltarlas).
  const modoSala = normalizarModoRed(
    info.modo ?? partidaRed?.modo ?? snapshotRed?.modo ?? sala.modo ?? 'todos'
  );
  const mapaSala = normalizarMapaRed(
    info.mapa ?? partidaRed?.mapa ?? snapshotRed?.mapa ?? sala.mapa ?? 'distrito'
  );
  const limite = Math.max(
    1,
    Math.floor(
      Number(info.limite) ||
        (modoSala === 'equipos' ? LIMITE_EQUIPOS_RED : LIMITE_RED)
    )
  );
  modoRedActual = modoSala;
  mapaRedActual = mapaSala;
  limiteRedActual = limite;
  const nombreMapa = (MAPAS_RED[mapaSala] ?? MAPAS_RED.distrito).nombre;
  jugando = false;
  pantalla = 'arena';
  modo = 'red';
  redFinMostrado = false;
  redTickPartida = 0;
  redCuentaAtras = 0;
  colocarEnArenaRed();
  menu.ocultar();
  hud.ocultarResultado();
  hud.ocultarCuentaAtras();
  hud.ocultarTablaRed();
  hud.mostrarPartida();
  hud.mostrarCruceta(false);
  if (modoSala === 'equipos') {
    const miEquipo = equipoEnSala(sala.id);
    const etiquetaCian = `${nombreEquipo(EQUIPO_CIAN)}${miEquipo === EQUIPO_CIAN ? ' · TÚ' : ''}`;
    const etiquetaAmbar = `${nombreEquipo(EQUIPO_AMBAR)}${miEquipo === EQUIPO_AMBAR ? ' · TÚ' : ''}`;
    hud.mostrarMarcador(0, 0, limite, etiquetaAmbar, etiquetaCian);
    hud.mostrarTablaRed([], sala.id, { modo: modoSala, mapa: mapaSala });
    hud.ponerObjetivo(
      `DUELO POR EQUIPOS · PRIMERO A ${limite}`,
      `${nombreMapa} · SALA ${sala.codigo}`
    );
  } else {
    hud.mostrarMarcador(0, 0, limite, 'LÍDER', 'TÚ');
    hud.mostrarTablaRed([], sala.id, { modo: 'todos', mapa: mapaSala });
    hud.ponerObjetivo(`ELIMINACIÓN · PRIMERO A ${limite}`, `${nombreMapa} · SALA ${sala.codigo}`);
  }
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  f3.mostrar(false);
  f3.poner('anfitrion', sala.anfitrion.nombre);
  sala.irALaArena();
  if (sala.esAnfitrion && partidaRed) {
    const snapshot = serializarPartidaRed(partidaRed);
    snapshotRed = snapshot;
    sala.enviarPartida(snapshot);
  }
  iniciarEntradaRed();
}

function salirDeSala() {
  cerrarSalaSilenciosa();
  liberarRaton();
  jugando = false;
  pantalla = 'multijugador';
  modo = 'menu';
  colocarEnArena();
  hud.ocultarResultado();
  hud.ocultarPartida();
  hud.ocultarTablaRed();
  hud.ocultarCuentaAtras();
  f3.mostrar(false);
  menu.mostrarRanking(rankingLocal.leer());
  menu.mostrarMultijugador();
}

function volverAlMenu() {
  limpiarPausa();
  cerrarSalaSilenciosa();
  liberarRaton();
  jugando = false;
  modo = 'menu';
  pantalla = 'menu';
  colocarEnArena();
  hud.ocultarResultado();
  hud.ocultarMarcador();
  hud.ocultarTablaRed();
  hud.ocultarCuentaAtras();
  hud.ocultarPartida();
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  f3.mostrar(false);
  menu.mostrarPrincipal();
}

function colorJugador(id) {
  const paleta = [0x29e6ff, 0xffd166, 0x8a5cf6, 0x3df0a8, 0xff9b7a, 0x7db4ff];
  let hash = 0;
  for (const letra of String(id)) hash = (hash * 31 + letra.charCodeAt(0)) >>> 0;
  return paleta[hash % paleta.length];
}

function actualizarRemotos(dt) {
  const vistos = new Set();
  const modoEquipos = normalizarModoRed(modoRedActual) === 'equipos';
  const ordenSala = jugadoresDeSala();
  if (sala) {
    for (const jugadorRed of sala.jugadores) {
      if (!jugadorRed.enArena || !jugadorRed.pos) continue;
      vistos.add(jugadorRed.id);
      let remoto = remotosInfo.get(jugadorRed.id);
      if (!remoto) {
        remoto = {
          id: `remoto-${jugadorRed.id}`,
          nombre: jugadorRed.nombre,
          clase: jugadorRed.clase ?? 'asalto',
          camuflaje: jugadorRed.camuflaje ?? 'chispa',
          color: colorJugador(jugadorRed.id),
          equipo: null,
          acentoEquipo: null,
          vivo: true,
          estado: {
            x: jugadorRed.pos.x,
            y: jugadorRed.pos.y,
            z: jugadorRed.pos.z,
            yaw: jugadorRed.pos.yaw ?? 0,
          },
          gesto: jugadorRed.pos.gesto ?? null,
          objetivo: { x: 0, y: 0, z: 0, yaw: 0 },
        };
        remotosInfo.set(jugadorRed.id, remoto);
      }
      const indice = ordenSala.findIndex((j) => String(j.id) === String(jugadorRed.id));
      const equipo = modoEquipos ? equipoDeIndice(indice >= 0 ? indice : 0, 'equipos') : null;
      remoto.nombre = jugadorRed.nombre;
      remoto.clase = jugadorRed.clase ?? 'asalto';
      remoto.camuflaje = jugadorRed.camuflaje ?? 'chispa';
      remoto.equipo = equipo;
      remoto.acentoEquipo = equipo === EQUIPO_CIAN ? 0x29e6ff : equipo === EQUIPO_AMBAR ? 0xff9a52 : null;
      if (!remoto.enEjecucion) {
        remoto.gesto = jugadorRed.pos.gesto ?? null;
        remoto.objetivo.x = jugadorRed.pos.x;
        remoto.objetivo.y = jugadorRed.pos.y;
        remoto.objetivo.z = jugadorRed.pos.z;
        remoto.objetivo.yaw = jugadorRed.pos.yaw ?? 0;
      }
    }
  }
  for (const id of [...remotosInfo.keys()]) {
    if (!vistos.has(id)) remotosInfo.delete(id);
  }
  const k = Math.min(1, dt * 16);
  for (const remoto of remotosInfo.values()) {
    if (remoto.enEjecucion) continue;
    remoto.estado.x += (remoto.objetivo.x - remoto.estado.x) * k;
    remoto.estado.y += (remoto.objetivo.y - remoto.estado.y) * k;
    remoto.estado.z += (remoto.objetivo.z - remoto.estado.z) * k;
    const giro =
      ((remoto.objetivo.yaw - remoto.estado.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    remoto.estado.yaw += giro * k;
  }
  remotos = [...remotosInfo.values()];
}

// --- Historia -----------------------------------------------------------
function cargarPrologo() {
  limpiarPausa();
  cancelarEntrada();
  cancelarDespliegue();
  terminarEmote();
  enPrologo = true;
  jugando = false;
  pantalla = 'prologo';
  modo = 'campana';
  menu.ocultar();
  hud.mostrarPartida();
  f3.mostrar(false);
  liberarRaton();
  mision = null;
  bots = [];
  proyectiles = [];
  cuentaAtras = 0;
  indiceMision = 0;
  lucesBajas = false;
  ponerLucesBajas(false);
  estado = crearEstado(
    CAMPANA[0].aparicion.x,
    CAMPANA[0].aparicion.y,
    CAMPANA[0].aparicion.z,
    CAMPANA[0].aparicion.yaw
  );
  vista.control.yaw = CAMPANA[0].aparicion.yaw;
  vista.control.pitch = 0;
  estadisticas = { tiempo: 0, bajas: 0, derribos: 0, caidas: 0 };
  hud.ocultarResultado();
  hud.ocultarMarcador();
  hud.ocultarCuentaAtras();
  hud.ponerObjetivo('Registro de identidad', 'IRON VEIL');
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  hud.mostrarBriefing(
    {
      ...PROLOGO,
      ficha: [
        ['REGISTRO', 'IDENTIDAD CIVIL PENDIENTE', 'ancho'],
        ['PRUEBAS', '5 MISIONES · 1 TORNEO FINAL'],
        ['OPERATIVO', '3 CLASES · 10 CAMUFLAJES'],
      ],
      consejo:
        'Completa las cinco pruebas para recuperar tu identidad. Tu perfil, la XP y los camuflajes quedan guardados en este navegador.',
    },
    () => cargarMision(0)
  );
}

function cargarMision(indice) {
  limpiarPausa();
  cancelarEntrada();
  cancelarDespliegue();
  terminarEmote();
  enPrologo = false;
  jugando = false;
  pantalla = 'mision';
  modo = 'campana';
  menu.ocultar();
  hud.mostrarPartida();
  f3.mostrar(false);
  liberarRaton();
  indiceMision = indice;
  const cfg = CAMPANA[indice];
  const guion = MISIONES[cfg.id];

  estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z, cfg.aparicion.yaw);
  vista.control.yaw = cfg.aparicion.yaw;
  vista.control.pitch = 0;
  mision = crearMision({ ...cfg, aparicion: cfg.aparicion });
  bots = cfg.bots.map((b, j) => crearBot(`bot${j}`, b.x, b.y, b.z, b));
  proyectiles = [];
  reiniciarJugador();
  enfriamientoDisparo = 0;
  ojoSuave = 1.52;
  acumulador = 0;
  cuentaAtras = 0;
  lucesBajas = !!cfg.lucesBajas;
  ponerLucesBajas(lucesBajas);

  hud.ponerObjetivo(guion.objetivo, `MISIÓN ${guion.numero} · ${guion.titulo.toUpperCase()}`);
  hud.actualizarTiempo(0);
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  hud.ocultarResultado();
  hud.ocultarCuentaAtras();
  if (cfg.tipo === 'puntos') hud.mostrarMarcador(mision.puntosJugador, mision.puntosRival, cfg.limite);
  else hud.ocultarMarcador();
  const clase = obtenerClase(perfil.clase);
  const primaria = armaJugador('primaria');
  const secundaria = armaJugador('secundaria');
  const habilidad = HABILIDADES[perfil.clase];
  const ficha = [
    ['OBJETIVO', guion.objetivo, 'ancho'],
    ['LUGAR', guion.lugar],
    ['MODALIDAD', guion.modalidad ?? 'MISIÓN DE CAMPAÑA'],
  ];
  if (guion.rival) ficha.push(['RIVAL', guion.rival, 'acento']);
  hud.mostrarBriefing(
    {
      ...guion,
      lineas: [],
      ficha,
      dotacion: {
        clase: `${clase.nombre.toUpperCase()} · ${clase.vida} VIDA`,
        primaria: primaria.nombre,
        secundaria: secundaria.nombre,
        habilidad: habilidad?.nombre ?? null,
      },
      consejo: guion.consejo,
    },
    empezar
  );
}

// --- Entrada cinematográfica -------------------------------------------
function duracionDeEntrada(clave) {
  const repetida = introduccionesVistas.has(clave);
  introduccionesVistas.add(clave);
  return repetida ? 3.6 : 8.6;
}

function iniciarEntrada({
  tipo,
  clave,
  sistema,
  titulo,
  lugar,
  objetivo,
  rival,
  lineas,
  mision = 'm1',
  aparicion = null,
}) {
  const duracion = duracionDeEntrada(clave);
  entradaActiva = true;
  entradaTiempo = 0;
  entradaDatos = { tipo, duracion };
  jugando = false;
  acumulador = 0;
  saltarPendiente = false;
  disparoPendiente = false;
  ratonAbajo = false;
  hud.ocultarCuentaAtras();
  hud.ocultarPartida();
  hud.mostrarCruceta(false);
  liberarRaton();
  vista.permitirBloqueo(false);
  camaraEntrada.configurar({ tipo, mision, aparicion });
  entrada.mostrar(
    { sistema, titulo, lugar, objetivo, rival, lineas, duracion },
    terminarEntrada
  );
  audio.entrada();
}

function iniciarEntradaRed() {
  const otros = sala?.jugadores?.filter((j) => String(j.id) !== String(sala.id)) ?? [];
  const modoSala = normalizarModoRed(modoRedActual);
  let rival;
  let titulo;
  let objetivo;
  let sistema = `${nombreMapaActual()} · SALA ${sala?.codigo ?? ''}`;
  if (modoSala === 'equipos') {
    const miEquipo = equipoEnSala(sala?.id) ?? EQUIPO_CIAN;
    rival = `EQUIPO ${nombreEquipo(1 - miEquipo)}`;
    titulo = 'DUELO POR EQUIPOS';
    objetivo = `PRIMERO A ${limiteRedActual} BAJAS DE EQUIPO`;
    sistema += ` · EQUIPOS`;
  } else {
    rival =
      otros.length === 1
        ? otros[0].nombre
        : otros.length > 1
          ? `${otros.length} UNIDADES · TODOS CONTRA TODOS`
          : null;
    titulo = 'ELIMINACIÓN';
    objetivo = `PRIMERO A ${LIMITE_RED} BAJAS`;
  }
  iniciarEntrada({
    tipo: 'red',
    clave: modoSala === 'equipos' ? 'red-equipos' : 'red',
    sistema,
    titulo,
    lugar: mapaRedActual === 'vecindario' ? 'VECINDARIO · PARQUE CENTRAL' : ENTRADA_RED.lugar,
    objetivo,
    rival,
    lineas: ENTRADA_RED.lineas,
    aparicion: spawnDeJugador(),
  });
}

function terminarEntrada() {
  if (!entradaActiva) return;
  const datos = entradaDatos;
  entradaActiva = false;
  entradaTiempo = 0;
  entradaDatos = null;
  entrada.ocultar();

  jugando = false;
  acumulador = 0;
  saltarPendiente = false;
  disparoPendiente = false;
  ratonAbajo = false;
  hud.mostrarCruceta(false);
  vista.permitirBloqueo(true);
  iniciarDespliegue(datos?.tipo === 'red' ? 'red' : 'campana');
}

function saltarEntrada() {
  if (entradaActiva) entrada.saltar();
}

function empezar() {
  hud.ocultarBriefing();
  const cfg = CAMPANA[indiceMision];
  const guion = MISIONES[cfg.id];
  iniciarEntrada({
    tipo: 'campana',
    clave: cfg.id,
    sistema: `IRON VEIL · MISIÓN ${guion.numero}`,
    titulo: guion.titulo,
    lugar: guion.lugar,
    objetivo: guion.objetivo,
    rival: guion.rival,
    lineas: guion.lineas,
    mision: cfg.id,
  });
}

// --- Ceremonia de despliegue -------------------------------------------
function resolverInicioCamara(cp, objetivo, yaw) {
  const dx = Number(cp?.x) || 0;
  const dz = Number(cp?.z) || 0;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const suelo = estado ? estado.y : objetivo.y - 1.52;
  return {
    x: objetivo.x + dx * cos + dz * sin,
    y: suelo + (Number(cp?.y) || 0),
    z: objetivo.z - dx * sin + dz * cos,
    yaw: yaw + (Number(cp?.yaw) || 0),
    pitch: Number(cp?.pitch) || 0,
  };
}

function iniciarDespliegue(tipo) {
  if (!estado) return;
  const datos = DATOS_DESPLIEGUE[tipo];
  if (!datos) return;
  cancelarDespliegue();
  despliegueTipo = tipo;
  despliegueDatos = datos;
  despliegueObjetivoCamara = {
    x: estado.x,
    y: estado.y + 1.52,
    z: estado.z,
    yaw: vista.control.yaw,
    pitch: 0,
  };
  despliegueInicioCamara = resolverInicioCamara(
    datos.cameraStartPoint,
    despliegueObjetivoCamara,
    despliegueObjetivoCamara.yaw
  );
  jugando = false;
  acumulador = 0;
  limpiarEntrada();
  if (document.pointerLockElement && document.pointerLockElement !== lienzo) {
    document.exitPointerLock();
  }
  hud.ocultarCuentaAtras();
  hud.ocultarResultado();
  hud.ocultarPartida();
  hud.ocultarMarcador();
  hud.ocultarTablaRed();
  despliegue.iniciar(tipo, datos);
  aplicarCamaraDespliegue();
  audio.vozDespliegue(datos.voiceClip, {
    faccion: datos.factionName,
    texto: datos.voiceText ?? datos.tagline,
  });
  vista.pedirBloqueo();
}

function entrarFaseDespliegue(fase) {
  if (fase !== 2) return;
  const tipo = despliegue.tipo;
  jugando = true;
  acumulador = 0;
  if (estado) {
    camara.position.set(estado.x, estado.y + 1.52, estado.z);
    camara.rotation.set(vista.control.pitch, vista.control.yaw, 0);
  }
  if (tipo === 'campana') {
    if (!mision) return;
    const cfg = CAMPANA[indiceMision];
    const guion = MISIONES[cfg.id];
    hud.mostrarPartida();
    hud.ponerObjetivo(guion.objetivo, `MISIÓN ${guion.numero} · ${guion.titulo.toUpperCase()}`);
    hud.ponerVida(jugador.vida, jugador.vidaMax);
    hud.actualizarTiempo(mision.tiempo);
    if (cfg.tipo === 'puntos') {
      cuentaAtras = FASES_DESPLIEGUE.control;
      hud.mostrarMarcador(mision.puntosJugador, mision.puntosRival, cfg.limite);
      hud.ponerCuentaAtras(String(Math.ceil(cuentaAtras - 0.35)));
    } else {
      hud.ocultarMarcador();
      hud.ocultarCuentaAtras();
    }
    return;
  }
  if (tipo === 'red') {
    redCuentaAtras = 0;
    redAcumulador = 0;
    hud.ocultarCuentaAtras();
    hud.mostrarPartida();
    if (modoRedActual === 'equipos') {
      const miEquipo = equipoEnSala(sala?.id);
      const etiquetaCian = `${nombreEquipo(EQUIPO_CIAN)}${miEquipo === EQUIPO_CIAN ? ' · TÚ' : ''}`;
      const etiquetaAmbar = `${nombreEquipo(EQUIPO_AMBAR)}${miEquipo === EQUIPO_AMBAR ? ' · TÚ' : ''}`;
      hud.ponerObjetivo(
        `DUELO POR EQUIPOS · PRIMERO A ${limiteRedActual}`,
        `${nombreMapaActual()} · SALA ${sala?.codigo ?? ''}`
      );
      hud.ponerVida(jugador.vida, jugador.vidaMax);
      hud.actualizarTiempo(0);
      if (sala?.esAnfitrion && partidaRed && partidaRed.estado === 'espera') {
        iniciarPartidaRed(partidaRed, Date.now());
        const snapshot = serializarPartidaRed(partidaRed);
        snapshotRed = snapshot;
        sala.enviarPartida(snapshot);
      }
      if (snapshotRed) actualizarHudRed(snapshotRed);
      else {
        hud.mostrarMarcador(0, 0, limiteRedActual, etiquetaAmbar, etiquetaCian);
        hud.mostrarTablaRed([], sala?.id, { modo: 'equipos', mapa: mapaRedActual });
      }
    } else {
      hud.ponerObjetivo(
        `ELIMINACIÓN · PRIMERO A ${LIMITE_RED}`,
        `${nombreMapaActual()} · SALA ${sala?.codigo ?? ''}`
      );
      hud.ponerVida(jugador.vida, jugador.vidaMax);
      hud.actualizarTiempo(0);
      if (sala?.esAnfitrion && partidaRed && partidaRed.estado === 'espera') {
        iniciarPartidaRed(partidaRed, Date.now());
        const snapshot = serializarPartidaRed(partidaRed);
        snapshotRed = snapshot;
        sala.enviarPartida(snapshot);
      }
      if (snapshotRed) actualizarHudRed(snapshotRed);
      else {
        hud.mostrarMarcador(0, 0, LIMITE_RED, 'LÍDER', 'TÚ');
        hud.mostrarTablaRed([], sala?.id, { modo: 'todos', mapa: mapaRedActual });
      }
    }
    f3.poner('anfitrion', sala?.anfitrion.nombre ?? '—');
  }
}

function terminarDespliegue() {
  // El HUD y el control ya se entregaron al entrar en la fase de control.
}

function cancelarDespliegue() {
  if (!despliegue) return;
  if (despliegue.activo) despliegue.ocultar();
  despliegueTipo = null;
  despliegueDatos = null;
  despliegueInicioCamara = null;
  despliegueObjetivoCamara = null;
  audio.detenerVoz();
  limpiarEntrada();
}

function aplicarCamaraDespliegue() {
  if (!despliegueInicioCamara || !despliegueObjetivoCamara) return;
  const inicio = despliegueInicioCamara;
  const fin = despliegueObjetivoCamara;
  vista.control.yaw = fin.yaw;
  vista.control.pitch = fin.pitch;
  if (despliegue.fase <= 0) {
    camara.position.set(inicio.x, inicio.y, inicio.z);
    _eulerDespliegue.set(inicio.pitch, inicio.yaw, 0, 'YXZ');
    _quatInicio.setFromEuler(_eulerDespliegue);
    camara.quaternion.copy(_quatInicio);
    return;
  }
  const u = Math.max(
    0,
    Math.min(1, (despliegue.tiempo - FASES_DESPLIEGUE.faccion) / FASES_DESPLIEGUE.camara)
  );
  const suave = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  camara.position.set(
    inicio.x + (fin.x - inicio.x) * suave,
    inicio.y + (fin.y - inicio.y) * suave,
    inicio.z + (fin.z - inicio.z) * suave
  );
  _eulerDespliegue.set(inicio.pitch, inicio.yaw, 0, 'YXZ');
  _quatInicio.setFromEuler(_eulerDespliegue);
  _eulerDespliegue.set(fin.pitch, fin.yaw, 0, 'YXZ');
  _quatFin.setFromEuler(_eulerDespliegue);
  _quatInicio.slerp(_quatFin, suave);
  camara.quaternion.copy(_quatInicio);
}

function formatearTiempo(seg) {
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function datosDeMision() {
  const cfg = CAMPANA[indiceMision];
  const datos = [['Tiempo', formatearTiempo(mision.tiempo)]];
  if (cfg.tipo === 'puntos') {
    datos.unshift(['Marcador', `TÚ ${mision.puntosJugador} — ${mision.puntosRival} RIVAL`]);
  }
  if (mision.bajas > 0) datos.push(['Bajas', String(mision.bajas)]);
  if (mision.derribos > 0) datos.push(['Derribos', String(mision.derribos)]);
  if (mision.caidas > 0) datos.push(['Caídas', String(mision.caidas)]);
  return datos;
}

function completar() {
  if (!jugando) return;
  cancelarDespliegue();
  jugando = false;
  mision.completa = true;
  liberarRaton();

  const cfg = CAMPANA[indiceMision];
  const esFinal = indiceMision === CAMPANA.length - 1;
  const gano = mision.ganada;

  if (gano) {
    estadisticas.tiempo += mision.tiempo;
    estadisticas.bajas += mision.bajas;
    estadisticas.derribos += mision.derribos;
    estadisticas.caidas += mision.caidas;
  }

  if (!gano) {
    hud.mostrarResultado(
      {
        sistema: 'IRON VEIL · TORNEO',
        titulo: 'Derrota',
        clase: 'derrota',
        datos: datosDeMision(),
        boton: esFinal ? 'Reintentar la final' : 'Reintentar',
      },
      () => cargarMision(indiceMision)
    );
    return;
  }

  if (esFinal) {
    const premio = perfilLocal.agregarXp(xpDeMision(cfg, mision, { esFinal }));
    perfil = premio.perfil;
    aplicarAspectoPerfil();
    menu.mostrarPerfil(perfil);
    hud.mostrarResultado(
      {
        sistema: EPILOGO.sistema,
        titulo: EPILOGO.titulo,
        clase: 'epilogo',
        parrafos: EPILOGO.parrafos,
        datos: [
          ['Tiempo total', formatearTiempo(estadisticas.tiempo)],
          ['Bajas', String(estadisticas.bajas)],
          ['Derribos', String(estadisticas.derribos)],
          ['Caídas', String(estadisticas.caidas)],
        ],
        progreso: progresoResultado(premio),
        boton: EPILOGO.boton,
      },
      () => mostrarPrincipal()
    );
    return;
  }

  const premio = perfilLocal.agregarXp(xpDeMision(cfg, mision, { esFinal: false }));
  perfil = premio.perfil;
  aplicarAspectoPerfil();
  menu.mostrarPerfil(perfil);
  hud.mostrarResultado(
    {
      sistema: 'IRON VEIL · MISIÓN SUPERADA',
      titulo: 'Misión completada',
      datos: datosDeMision(),
      progreso: progresoResultado(premio),
      boton: 'Siguiente misión',
    },
    () => cargarMision(indiceMision + 1)
  );
}

function reiniciarMisionActual() {
  const cfg = CAMPANA[indiceMision];
  estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z, cfg.aparicion.yaw);
  vista.control.yaw = cfg.aparicion.yaw;
  vista.control.pitch = 0;
  mision = crearMision({ ...cfg, aparicion: cfg.aparicion });
  bots = cfg.bots.map((b, j) => crearBot(`bot${j}`, b.x, b.y, b.z, b));
  proyectiles = [];
  reiniciarJugador();
  enfriamientoDisparo = 0;
  cuentaAtras = 0;
  hud.ponerVida(jugador.vida, jugador.vidaMax);
  hud.ocultarCuentaAtras();
  hud.ponerObjetivo(MISIONES[cfg.id].objetivo);
  if (cfg.tipo === 'puntos') hud.mostrarMarcador(mision.puntosJugador, mision.puntosRival, cfg.limite);
  else hud.ocultarMarcador();
}

function respawnJugador() {
  const cfg = CAMPANA[indiceMision];
  estado = crearEstado(cfg.aparicion.x, cfg.aparicion.y, cfg.aparicion.z, cfg.aparicion.yaw);
  vista.control.yaw = cfg.aparicion.yaw;
  vista.control.pitch = 0;
  jugador.vida = jugador.vidaMax;
  jugador.invulnerable = PROTECCION;
  proyectiles = proyectiles.filter((p) => p.dueno === 'jugador');
  ojoSuave = 1.52;
  reiniciarMunicion();
  hud.ponerVida(jugador.vida, jugador.vidaMax);
}

function derribado() {
  const cfg = CAMPANA[indiceMision];
  if (cfg.tipo === 'puntos') {
    mision.derribos += 1;
    anotarPunto(mision, 'rival');
    hud.avisar(`Te derribaron · el rival suma (${mision.puntosRival})`, 1800);
    respawnJugador();
    return;
  }
  hud.avisar('Te han derribado. Repites la misión.', 2400);
  reiniciarMisionActual();
}

function alMorirBot(bot) {
  bot.vivo = false;
  bot.tiempoRespawn = REAPARICION_BOT;
  mision.bajas += 1;
  if (mision.tipo === 'puntos') {
    anotarPunto(mision, 'jugador');
    hud.avisar(`Baja · ${mision.puntosJugador}/${mision.limite}`, 900);
  }
}

// --- Ejecuciones cuerpo a cuerpo (estilo Titanfall) ------------------------
function limpiarEjecucion() {
  if (ejecucion?.tipo === 'red') {
    const remoto = remotosInfo.get(String(ejecucion.victimaId));
    if (remoto) {
      remoto.enEjecucion = false;
      if (ejecucion.activa) remoto.gesto = null;
    }
  }
  ejecucion = null;
  ejecucionPendiente = false;
  hud.ocultarEjecucion();
  if (avatarJugador) avatarJugador.visible = false;
}

function iniciarEjecucion({ tipo, victimaId, victimaNombre, x, y, z, dx, dz }) {
  terminarEmote();
  ratonAbajo = false;
  ratonDerechoAbajo = false;
  apuntando = false;
  disparoPendiente = false;
  const yawVictima = Math.atan2(dx, dz);
  const yawAtacante = Math.atan2(-dx, -dz);
  const atacanteX = x - dx * 0.95;
  const atacanteZ = z - dz * 0.95;
  ejecucion = {
    activa: true,
    tipo,
    tiempo: 0,
    duracion: EJECUCION.duracion,
    victimaId,
    victimaNombre: victimaNombre || 'OBJETIVO',
    xVictima: x,
    yVictima: y,
    zVictima: z,
    dirX: dx,
    dirZ: dz,
    atacanteX,
    atacanteZ,
    yawVictima,
    yawAtacante,
    impacto: false,
  };
  hud.mostrarCruceta(false);
  hud.ponerMira(false);
  hud.mostrarEjecucion(victimaNombre || 'OBJETIVO');
  if (estado) {
    estado.x = atacanteX;
    estado.z = atacanteZ;
    estado.y = y;
    estado.vx = 0;
    estado.vz = 0;
    estado.vy = 0;
    vista.control.yaw = yawAtacante;
    vista.control.pitch = 0;
  }
  jugador.invulnerable = Math.max(jugador.invulnerable || 0, EJECUCION.duracion + 0.5);
  if (avatarJugador) {
    avatarJugador.visible = true;
    avatarJugador.position.set(atacanteX, y, atacanteZ);
    avatarJugador.rotation.y = yawAtacante + Math.PI;
    avatarJugador.userData.t = 0;
  }
  if (tipo === 'campana') {
    const bot = bots.find((b) => b.id === victimaId);
    if (bot) {
      bot.estado.yaw = yawVictima;
      bot.estado.vx = 0;
      bot.estado.vy = 0;
      bot.estado.vz = 0;
      bot.gesto = { nombre: 'ejecutado', t: 0 };
    }
  } else {
    const remoto = remotosInfo.get(String(victimaId));
    if (remoto) {
      remoto.enEjecucion = true;
      remoto.estado.x = x;
      remoto.estado.y = y;
      remoto.estado.z = z;
      remoto.estado.yaw = yawVictima;
      remoto.objetivo.x = x;
      remoto.objetivo.y = y;
      remoto.objetivo.z = z;
      remoto.objetivo.yaw = yawVictima;
      remoto.gesto = { nombre: 'ejecutado', t: 0 };
    }
  }
}

function intentarEjecucionCampana() {
  if (!estado || !jugando || modo !== 'campana') return false;
  const atacante = { id: 'jugador', x: estado.x, y: estado.y, z: estado.z, yaw: vista.control.yaw, vivo: true };
  const candidatos = bots
    .filter((b) => b.vivo)
    .map((b) => ({
      id: b.id,
      x: b.estado.x,
      y: b.estado.y,
      z: b.estado.z,
      yaw: b.estado.yaw ?? 0,
      vida: b.vida,
      vidaMax: b.vidaMax,
      vivo: b.vivo,
    }));
  const objetivo = elegirObjetivoEjecucion(atacante, candidatos);
  if (!objetivo) return false;
  const bot = bots.find((b) => b.id === objetivo.id);
  if (!bot) return false;
  const dx = bot.estado.x - estado.x;
  const dz = bot.estado.z - estado.z;
  const largo = Math.hypot(dx, dz) || 1;
  iniciarEjecucion({
    tipo: 'campana',
    victimaId: bot.id,
    victimaNombre: bot.nombre,
    x: bot.estado.x,
    y: bot.estado.y,
    z: bot.estado.z,
    dx: dx / largo,
    dz: dz / largo,
  });
  return true;
}

function avanzarEjecucion(dt) {
  if (!ejecucion?.activa) return;
  ejecucion.tiempo += dt;
  const t = ejecucion.tiempo;
  if (ejecucion.tipo === 'campana') {
    const bot = bots.find((b) => b.id === ejecucion.victimaId);
    if (bot) {
      bot.gesto = { nombre: 'ejecutado', t };
      bot.estado.yaw = ejecucion.yawVictima;
      bot.estado.vx = 0;
      bot.estado.vz = 0;
    }
  } else {
    const remoto = remotosInfo.get(String(ejecucion.victimaId));
    if (remoto) {
      remoto.gesto = { nombre: 'ejecutado', t };
      remoto.estado.yaw = ejecucion.yawVictima;
    }
  }
  if (!ejecucion.impacto && t >= 0.58) {
    ejecucion.impacto = true;
    traumaCamara = Math.min(1, traumaCamara + 0.45);
    audio.ejecucion();
  }
  if (t >= ejecucion.duracion) finalizarEjecucion();
}

function finalizarEjecucion() {
  const ex = ejecucion;
  if (!ex) return;
  ejecucion = null;
  const { xVictima: x, yVictima: y, zVictima: z, dirX: dx, dirZ: dz, yawVictima } = ex;
  const muerteOpts = {
    x,
    y,
    z,
    vx: dx * 1.8,
    vy: 1.1,
    vz: dz * 1.8,
    sueloY: y + 0.03,
    golpeX: x,
    golpeY: y + 1.15,
    golpeZ: z,
    zona: 'torso',
    yaw: yawVictima,
  };
  if (ex.tipo === 'campana') {
    const bot = bots.find((b) => b.id === ex.victimaId);
    if (bot) {
      bot.gesto = null;
      bot.vida = 0;
      combate.muerteBot(bot, muerteOpts);
      hud.marcarGolpe(true);
      alMorirBot(bot);
    }
  } else {
    const remoto = remotosInfo.get(String(ex.victimaId));
    if (remoto) {
      remoto.gesto = null;
      remoto.enEjecucion = false;
      remoto.vivo = false;
      combate.muerteBot(
        {
          id: remoto.id,
          estado: remoto.estado,
          nombre: remoto.nombre,
          camuflaje: remoto.camuflaje,
          clase: remoto.clase,
          color: remoto.color,
        },
        muerteOpts
      );
    }
  }
  if (avatarJugador) avatarJugador.visible = false;
  hud.mostrarEjecucion(ex.victimaNombre);
  hud.mostrarCruceta(jugando);
  vista.control.yaw = ex.yawAtacante;
  vista.control.pitch = 0;
}

function colocarCamaraEjecucion(camara) {
  const ex = ejecucion;
  const sx = ex.dirZ;
  const sz = -ex.dirX;
  const avance = Math.min(1, ex.tiempo / 0.25);
  camara.position.set(
    ex.xVictima + ex.dirX * 1.55 + sx * 2.25 * avance,
    ex.yVictima + 1.62,
    ex.zVictima + ex.dirZ * 1.55 + sz * 2.25 * avance
  );
  camara.lookAt(ex.xVictima - ex.dirX * 0.35, ex.yVictima + 1.08, ex.zVictima - ex.dirZ * 0.35);
  if (ex.impacto && ex.tiempo < 0.84) {
    camara.position.x += (Math.random() - 0.5) * 0.07;
    camara.position.y += (Math.random() - 0.5) * 0.06;
  }
}

function datosJugadorRed(id) {
  if (partidaRed?.jugadores?.[String(id)]) return partidaRed.jugadores[String(id)];
  return (snapshotRed?.jugadores ?? []).find((j) => String(j.id) === String(id)) ?? null;
}

function intentarEjecucionRed() {
  if (!sala || !estado || !jugando || ejecucion?.activa) return false;
  const candidatos = [];
  for (const remoto of remotos) {
    if (!remoto || remoto.vivo === false || remoto.enEjecucion) continue;
    const rawId = String(remoto.id).replace(/^remoto-/, '');
    if (rawId === String(sala.id)) continue;
    const info = datosJugadorRed(rawId);
    candidatos.push({
      id: rawId,
      x: remoto.estado.x,
      y: remoto.estado.y,
      z: remoto.estado.z,
      yaw: remoto.estado.yaw ?? 0,
      vida: info?.vida ?? 100,
      vidaMax: info?.vidaMax ?? 100,
      vivo: true,
      proteccion: info?.proteccion ?? 0,
    });
  }
  const atacante = {
    id: sala.id,
    x: estado.x,
    y: estado.y,
    z: estado.z,
    yaw: vista.control.yaw,
    vivo: true,
  };
  const objetivo = elegirObjetivoEjecucion(atacante, candidatos);
  if (!objetivo) return false;
  if (sala.esAnfitrion) {
    procesarSolicitudEjecucion(sala.id, { victimaId: objetivo.id });
  } else {
    sala.solicitarEjecucion(objetivo.id, { x: estado.x, y: estado.y, z: estado.z, yaw: vista.control.yaw });
  }
  return true;
}

function iniciarEjecucionRedLocal(ex) {
  if (ejecucion?.activa) return;
  const dx = Number(ex.dx) || 0;
  const dz = Number(ex.dz) || 1;
  const largo = Math.hypot(dx, dz) || 1;
  iniciarEjecucion({
    tipo: 'red',
    victimaId: String(ex.victima),
    victimaNombre: ex.nombreVictima || 'OPERATIVO',
    x: Number(ex.x) || 0,
    y: Number(ex.y) || 0,
    z: Number(ex.z) || 0,
    dx: dx / largo,
    dz: dz / largo,
  });
}

function procesarSolicitudEjecucion(atacanteId, datos) {
  if (!sala?.esAnfitrion || !partidaRed || !datos || datos.victimaId == null) return false;
  const res = ejecutarJugadorRed(partidaRed, atacanteId, datos.victimaId, { ahora: Date.now() });
  if (!res.ok) return false;
  const atacante = partidaRed.jugadores[String(atacanteId)];
  const victima = partidaRed.jugadores[String(datos.victimaId)];
  const pA = atacante?.ultimaPos;
  const pV = victima?.ultimaPos;
  if (!pA || !pV) return true;
  const dx = pV.x - pA.x;
  const dz = pV.z - pA.z;
  const largo = Math.hypot(dx, dz) || 1;
  const ev = {
    tipo: 'ejecucion',
    ejecucion: {
      atacante: atacanteId,
      victima: String(datos.victimaId),
      nombreAtacante: atacante.nombre,
      nombreVictima: victima.nombre,
      x: pV.x,
      y: pV.y,
      z: pV.z,
      dx: dx / largo,
      dz: dz / largo,
    },
  };
  sala.enviarEvento(ev);
  manejarEventoRed(ev);
  for (const baja of res.eventos?.bajas ?? []) {
    const evb = { tipo: 'baja', baja };
    sala.enviarEvento(evb);
    manejarEventoRed(evb);
  }
  if (res.eventos?.fin) {
    const snapshot = serializarPartidaRed(partidaRed);
    snapshotRed = snapshot;
    sala.enviarPartida(snapshot);
    const evf = { tipo: 'fin', fin: res.eventos.fin };
    sala.enviarEvento(evf);
    manejarEventoRed(evf);
  }
  return true;
}

// --- Bucle --------------------------------------------------------------
const reloj = new THREE.Clock();
let frames = 0;
let acumMs = 0;

function redimensionar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
  pixel.ajustar(camara.aspect);
  arma.redimensionar(camara.aspect);
}
window.addEventListener('resize', redimensionar);
redimensionar();

function pasoLogica(dt) {
  if (ejecucion && ejecucion.activa) {
    avanzarEjecucion(FIXED);
    return;
  }
  if (ejecucionPendiente) {
    ejecucionPendiente = false;
    if (intentarEjecucionCampana()) return;
  }
  estado = paso(estado, leerInput(), mapa, FIXED, {
    velocidad: obtenerClase(perfil.clase).velocidad,
    clase: perfil.clase,
  });
  notarHabilidadUsada();

  if (jugador.invulnerable > 0) {
    jugador.invulnerable = Math.max(0, jugador.invulnerable - FIXED);
  }

  if (ratonAbajo && vista.control.bloqueado) disparoPendiente = true;
  if (disparoPendiente && !emote) {
    dispararJugador();
    disparoPendiente = false;
  }
  enfriamientoDisparo = Math.max(0, enfriamientoDisparo - FIXED);
  pasoRecargaJugador(FIXED);

  // Bots: decidir, moverse, disparar y reaparecer si la partida lo permite.
  const reaparecen = mision.tipo === 'sobrevivir' || mision.tipo === 'puntos';
  for (const b of bots) {
    if (!b.vivo) {
      if (reaparecen && b.tiempoRespawn > 0) {
        b.tiempoRespawn -= FIXED;
        if (b.tiempoRespawn <= 0) {
          b.vivo = true;
          b.vida = b.vidaMax;
          b.estado = crearEstado(b.aparicion.x, b.aparicion.y, b.aparicion.z, 0);
          b.enfriamiento = 1;
          reiniciarTacticaBot(b);
          b.fase = 'PATRULLAR';
        }
      }
      continue;
    }
    const objetivo = {
      x: estado.x,
      y: estado.y,
      z: estado.z,
      vx: estado.vx,
      vy: estado.vy,
      vz: estado.vz,
      vida: jugador.vida,
    };
    const decision = pasoBot(b, objetivo, mapa, ARMAS.rifle, FIXED);
    b.estado = paso(b.estado, decision.input, mapa, FIXED, { velocidad: decision.velocidad });
    if (b.estado.y < -10) {
      b.estado = crearEstado(b.aparicion.x, b.aparicion.y, b.aparicion.z, 0);
    }
    if (decision.disparo) {
      const d = direccionDesdeAngulos(decision.disparo.yaw, decision.disparo.pitch);
      const armaBot = { ...ARMAS.rifle, dano: ARMAS.rifle.dano * b.danoFactor };
      proyectiles.push(
        crearProyectil(
          decision.disparo.x + d.x * 0.5,
          decision.disparo.y + d.y * 0.5,
          decision.disparo.z + d.z * 0.5,
          d,
          armaBot,
          b.id
        )
      );
      combate.fuegoBot(b.id, {
        x: decision.disparo.x + d.x * 0.5,
        y: decision.disparo.y + d.y * 0.5,
        z: decision.disparo.z + d.z * 0.5,
        color: 0xff9b5a,
      });
      const dist = Math.hypot(
        decision.disparo.x - estado.x,
        decision.disparo.y - (estado.y + 1.2),
        decision.disparo.z - estado.z
      );
      audio.disparo(Math.max(0.1, 0.5 - dist * 0.014));
    }
  }

  // Proyectiles contra el mundo y contra las entidades.
  const objetivos = [
    {
      id: 'jugador',
      x: estado.x,
      y: estado.y,
      z: estado.z,
      altura: 1.7,
      vivo: jugador.vida > 0 && jugador.invulnerable <= 0,
    },
    ...bots.filter((b) => b.vivo).map((b) => ({
      id: b.id,
      x: b.estado.x,
      y: b.estado.y,
      z: b.estado.z,
      altura: 1.7,
      vivo: true,
    })),
  ];
  const resultado = avanzarProyectiles(proyectiles, { cajas: mapa.cajas, objetivos }, FIXED);
  proyectiles = resultado.proyectiles;

  for (const golpe of resultado.golpes) {
    if (golpe.tipo !== 'entidad') {
      combate.impacto(golpe.x, golpe.y, golpe.z);
      continue;
    }
    if (golpe.dueno === 'jugador') hud.marcarGolpe();
    if (golpe.id === 'jugador') {
      combate.impacto(golpe.x, golpe.y, golpe.z, 0xff5a3c, {
        entidad: true,
        vx: golpe.vx,
        vy: golpe.vy,
        vz: golpe.vz,
        sueloY: estado.y + 0.03,
      });
      const danoBase = danoRecibidoClase(perfil.clase, golpe.dano);
      // Escudo cinético de la Pesada: solo absorbe impactos frontales.
      const escudo = absorberDanoHabilidad(estado, danoBase, {
        yaw: vista.control.yaw,
        vx: golpe.vx,
        vz: golpe.vz,
      });
      jugador.vida = Math.max(0, jugador.vida - escudo.dano);
      hud.ponerVida(jugador.vida, jugador.vidaMax);
      if (escudo.absorbido > 0) {
        audio.escudoGolpe(escudo.roto);
        efectosHabilidad.impactoEscudo();
        hud.avisar(
          escudo.roto ? 'Escudo roto' : `Escudo absorbe ${Math.round(escudo.absorbido)}`,
          650
        );
      }
      const fuerzaGolpe = escudo.absorbido > 0 ? 0.14 : jugador.vida <= 0 ? 0.85 : 0.42;
      impulsarDano(fuerzaGolpe);
      if (jugador.vida <= 0) {
        derribado();
        return;
      }
    } else {
      const bot = bots.find((b) => b.id === golpe.id);
      if (!bot || !bot.vivo) continue;
      const sueloY = bot.estado.y + 0.03;
      combate.impacto(golpe.x, golpe.y, golpe.z, 0xff5a3c, {
        entidad: true,
        vx: golpe.vx,
        vy: golpe.vy,
        vz: golpe.vz,
        sueloY,
      });
      // Las placas subdérmicas reducen el daño; el simulador usa la misma regla.
      const dano = danoEfectivoBot(bot, golpe.dano);
      bot.vida = Math.max(0, bot.vida - dano);
      if (bot.vida <= 0) {
        combate.muerteBot(bot, {
          vx: golpe.vx,
          vy: golpe.vy,
          vz: golpe.vz,
          sueloY,
          golpeX: golpe.x,
          golpeY: golpe.y,
          golpeZ: golpe.z,
        });
        hud.marcarGolpe(true);
        alMorirBot(bot);
      } else {
        // El impacto lo hace reaccionar: rompe la línea de fuego y esquiva.
        reaccionarGolpeBot(bot);
      }
    }
  }

  // Reglas de la misión.
  const evento = pasoMision(estado, mision, FIXED, { bots, jugador });
  if (evento === 'derrota') {
    completar();
    return;
  }
  if (evento === 'respawn') {
    if (mision.tipo === 'puntos') {
      const cfg = CAMPANA[indiceMision];
      vista.control.yaw = cfg.aparicion.yaw;
      vista.control.pitch = 0;
      jugador.invulnerable = PROTECCION;
      hud.avisar(`Te has caído · el rival suma (${mision.puntosRival})`, 1800);
    } else {
      hud.avisar('Te has caído. Vuelves al último punto.');
    }
  }
  if (mision.completa) {
    completar();
    return;
  }
  if (mision.tipo === 'puntos') hud.ponerMarcador(mision.puntosJugador, mision.puntosRival);
}

function pasoLogicaRed() {
  if (ejecucion && ejecucion.activa) avanzarEjecucion(FIXED);
  if (ejecucionPendiente) {
    ejecucionPendiente = false;
    if (!ejecucion?.activa) intentarEjecucionRed();
  }
  const propio = estadoPropioRed();
  const puedeJugar = redCuentaAtras <= 0 && (!propio || propio.vivo) && !(ejecucion && ejecucion.activa);
  if (puedeJugar) {
    estado = paso(estado, leerInput(), mapaRedDeJuego(), FIXED, {
      velocidad: obtenerClase(perfil.clase).velocidad,
      clase: perfil.clase,
    });
    notarHabilidadUsada();
    if (ratonAbajo && vista.control.bloqueado) disparoPendiente = true;
    if (disparoPendiente && !emote) {
      dispararJugadorRed();
      disparoPendiente = false;
    }
    if (estado.y < -12) {
      renacerPropio(propio?.aparicion ?? 0);
    }
  } else {
    disparoPendiente = false;
  }
  enfriamientoDisparo = Math.max(0, enfriamientoDisparo - FIXED);
  pasoRecargaJugador(FIXED);

  // Las balas visuales solo chocan con el mundo. El daño lo decide el host.
  const resultado = avanzarProyectiles(proyectiles, { cajas: mapaRedDeJuego().cajas, objetivos: [] }, FIXED);
  proyectiles = resultado.proyectiles;
  for (const golpe of resultado.golpes) combate.impacto(golpe.x, golpe.y, golpe.z);

  redAcumulador += FIXED;
  if (redAcumulador >= 1 / 15) {
    redAcumulador = 0;
    if (sala) {
      sala.mover({
        x: estado.x,
        y: estado.y,
        z: estado.z,
        vx: estado.vx,
        vy: estado.vy,
        vz: estado.vz,
        yaw: vista.control.yaw,
        gesto: emote,
        escudo: estado.escudo || 0,
      });
    }
  }

  if (sala?.esAnfitrion) pasoPartidaHost();
}

function bucle() {
  const dt = Math.min(reloj.getDelta(), 0.1);
  tiempo += dt;
  despliegue.actualizar(dt);
  if (despliegue.activo && despliegue.fase < 2 && modo === 'red' && redCuentaAtras > 0) {
    redCuentaAtras = Math.max(0, redCuentaAtras - dt);
  }

  const enMenu = !jugando && ['titulo', 'menu', 'multijugador', 'sala'].includes(pantalla);
  audio.musicaMenu(enMenu && ajustes.musicaMenu);
  indicadorHabilidad.actualizar(estado, perfil.clase, jugando && !controlesBloqueados());

  if (entradaActiva) {
    entradaTiempo += dt;
    entrada.actualizar(dt);
  }

  actualizarEmote(dt);
  apuntando =
    jugando &&
    ratonDerechoAbajo &&
    vista.control.bloqueado &&
    !emote &&
    !municionJugador()?.recargando;
  hud.ponerMira(apuntando);
  const municionPropia = municionJugador();
  hud.ponerRecarga(
    !!municionPropia?.recargando,
    municionPropia ? progresoRecarga(municionPropia) : 0
  );

  if (jugando) {
    if (modo === 'red') {
      if (redCuentaAtras > 0) {
        redCuentaAtras -= dt;
        if (redCuentaAtras > 0.35) hud.ponerCuentaAtras(String(Math.ceil(redCuentaAtras - 0.35)));
        else if (redCuentaAtras > 0) hud.ponerCuentaAtras('¡YA!');
        if (redCuentaAtras <= 0) {
          hud.ocultarCuentaAtras();
          if (sala?.esAnfitrion && partidaRed && partidaRed.estado === 'espera') {
            iniciarPartidaRed(partidaRed, Date.now());
            const snapshot = serializarPartidaRed(partidaRed);
            snapshotRed = snapshot;
            sala.enviarPartida(snapshot);
          }
        }
      }

      acumulador += dt;
      let pasos = 0;
      while (acumulador >= FIXED && pasos < 16 && jugando) {
        pasoLogicaRed();
        acumulador -= FIXED;
        pasos += 1;
      }
      if (partidaRed) tiempoSala = partidaRed.tiempo;
      else if (snapshotRed) tiempoSala = snapshotRed.tiempo;
      hud.actualizarTiempo(tiempoSala);
      hud.ponerRatonVisible(!vista.control.bloqueado);
    } else {
      if (cuentaAtras > 0) {
        cuentaAtras = Math.max(0, cuentaAtras - dt);
        if (cuentaAtras > 0.35) hud.ponerCuentaAtras(String(Math.ceil(cuentaAtras - 0.35)));
        else if (cuentaAtras > 0) hud.ponerCuentaAtras('¡YA!');
        if (cuentaAtras <= 0) hud.ocultarCuentaAtras();
      }
      const enControlDespliegue = despliegue.activo && despliegue.fase === 2;
      if (cuentaAtras <= 0 || enControlDespliegue) {
        acumulador += dt;
        let pasos = 0;
        while (acumulador >= FIXED && pasos < 16 && jugando) {
          pasoLogica(FIXED);
          acumulador -= FIXED;
          pasos += 1;
        }
      }
    }

    if (modo !== 'red' && mision) {
      if (mision.tipo === 'sobrevivir') {
        const quedan = Math.max(0, Math.ceil(mision.duracion - mision.tiempo));
        hud.ponerObjetivo(`${MISIONES[CAMPANA[indiceMision].id].objetivo} · quedan ${quedan} s`);
      }
      hud.actualizarTiempo(mision.tiempo);
      hud.ponerRatonVisible(!vista.control.bloqueado);
    }
  } else {
    acumulador = 0;
    hud.ponerRatonVisible(false);
  }

  if (estado) {
    if (estado.deslizando && !estabaDeslizando) audio.deslizarse();
    if (estado.enPared && !estabaEnPared) audio.pared();
    estabaDeslizando = !!estado.deslizando;
    estabaEnPared = !!estado.enPared;
  }

  const alturaOjo = estado && estado.deslizando ? 0.62 : 1.52;
  ojoSuave += (alturaOjo - ojoSuave) * Math.min(1, dt * 14);
  const enTitulo = enMenu && pantalla === 'titulo';
  const enRed = modo === 'red' || pantalla === 'multijugador' || pantalla === 'sala';
  const mapaVisible = normalizarMapaRed(sala ? sala.mapa : mapaRedActual);
  const entorno = enRed ? (mapaVisible === 'vecindario' ? 'vecindario' : 'ciudad') : 'arena';
  const enCiudad = entorno === 'ciudad';
  ultimoEntorno = entorno;

  // Efectos de cámara (solo presentación): cabeceo al caminar y absorción al
  // aterrizar. No alteran la posición simulada del jugador ni la lógica.
  const enPrimeraPersona =
    jugando && estado && !entradaActiva && !emote && !(ejecucion && ejecucion.activa) && !(despliegue.activo && despliegue.fase < 2);
  const velPlano = estado ? Math.hypot(estado.vx ?? 0, estado.vz ?? 0) : 0;
  const enSueloAhora = !estado || !!estado.enSuelo;
  if (estado && enSueloAhora && !estabaEnSuelo && velVerticalAnterior < -2.5 && ajustes.sacudidaCamara) {
    caidaCamara = Math.min(0.18, -velVerticalAnterior * 0.014);
  }
  estabaEnSuelo = enSueloAhora;
  velVerticalAnterior = estado?.vy ?? 0;
  caidaCamara *= Math.exp(-dt * 9.5);
  const objetivoCabeceo =
    enPrimeraPersona && estado.enSuelo && !estado.deslizando && ajustes.sacudidaCamara
      ? Math.min(1, velPlano / 6.5)
      : 0;
  cabeceoSuave += (objetivoCabeceo - cabeceoSuave) * Math.min(1, dt * 8);
  if (cabeceoSuave > 0.002) faseCabeceo += dt * (5.2 + velPlano * 0.85);
  const bobEscala = (apuntando ? 0.4 : 1) * cabeceoSuave;
  const bobY = Math.abs(Math.sin(faseCabeceo)) * 0.03 * bobEscala;
  const bobX = Math.sin(faseCabeceo * 0.5) * 0.017 * bobEscala;
  const bobRoll = Math.sin(faseCabeceo * 0.5) * 0.0038 * bobEscala;

  if (avatarJugador) {
    if (ejecucion && ejecucion.activa && estado) {
      avatarJugador.visible = true;
      avatarJugador.position.set(ejecucion.atacanteX, ejecucion.yVictima, ejecucion.atacanteZ);
      avatarJugador.rotation.y = ejecucion.yawAtacante + Math.PI;
      animarPersonaje(avatarJugador, dt, 0, { nombre: 'ejecucion', t: ejecucion.tiempo });
    } else if (emote && estado && !enMenu) {
      avatarJugador.visible = true;
      avatarJugador.position.set(estado.x, estado.y, estado.z);
      avatarJugador.rotation.y = vista.control.yaw + Math.PI;
      animarPersonaje(avatarJugador, dt, 0, emote);
    } else if (!ejecucion || !ejecucion.activa) {
      avatarJugador.visible = false;
    }
  }

  if (despliegue.activo && despliegue.fase < 2) {
    aplicarCamaraDespliegue();
  } else if (enTitulo) {
    // Cámara de presentación: la vitrina del título se ve detrás del menú.
    const vaiven = Math.sin(tiempo * 0.16) * 0.9;
    camara.position.set(-1.5 + vaiven, 3.25 + Math.sin(tiempo * 0.23) * 0.12, 19);
    camara.lookAt(0.5 + vaiven * 0.2, 4.05, 12);
  } else if (enMenu) {
    if (entorno === 'vecindario') {
      // Vista aérea del vecindario detrás de los menús de multijugador.
      const ang = tiempo * 0.05;
      camara.position.set(Math.sin(ang) * 56, 36, Math.cos(ang) * 56);
      camara.lookAt(0, 2.5, 0);
    } else if (enCiudad) {
      // Vista aérea del Distrito 09 detrás de los menús de multijugador.
      const ang = tiempo * 0.045;
      camara.position.set(Math.sin(ang) * 64, 46, Math.cos(ang) * 64);
      camara.lookAt(0, 2, 0);
    } else {
      // Vista general de la arena para el resto de menús.
      const ang = tiempo * 0.07;
      camara.position.set(Math.sin(ang) * 4.5, 8.6, 33);
      camara.lookAt(0, 4.2, -6);
    }
  } else if (podio.visible) {
    // Podio 3D con los personajes destacados de la partida.
    podio.colocarCamara(camara, tiempo);
  } else if (ejecucion && ejecucion.activa) {
    // Cámara cinematográfica de la ejecución cuerpo a cuerpo.
    colocarCamaraEjecucion(camara);
  } else if (entradaActiva && entradaDatos) {
    camaraEntrada.aplicar(entradaTiempo / (entradaDatos.duracion || 1), tiempo);
  } else if (emote && estado) {
    // Tercera persona en tres cuartos desde delante para que se vean los gestos.
    const orbita = emote === 'bailar' ? Math.sin(tiempo * 0.55) * 0.35 : 0;
    const ang = vista.control.yaw + Math.PI + 0.5 + orbita;
    camara.position.set(
      estado.x + Math.sin(ang) * 3.7,
      estado.y + 2.15,
      estado.z + Math.cos(ang) * 3.7
    );
    camara.lookAt(estado.x, estado.y + 1.3, estado.z);
  } else if (estado) {
    const caidaAplicada = enPrimeraPersona ? caidaCamara : 0;
    camara.position.set(
      estado.x + Math.cos(vista.control.yaw) * bobX,
      estado.y + ojoSuave + bobY - caidaAplicada,
      estado.z - Math.sin(vista.control.yaw) * bobX
    );
    camara.rotation.set(vista.control.pitch, vista.control.yaw, 0);
  }

  retrocesoCamara *= Math.exp(-dt * 13);
  guinadaCamara *= Math.exp(-dt * 13);
  traumaCamara = Math.max(0, traumaCamara - dt * 1.7);
  if (enPrimeraPersona) {
    // Inclinación al deslizarse o correr por la pared, más el golpe de cámara.
    let ladeoObjetivo = 0;
    if (estado.deslizando) ladeoObjetivo = -0.04;
    else if (estado.enPared && estado.pared) {
      const nx = estado.pared.nx ?? 0;
      const nz = estado.pared.nz ?? 0;
      const lado = nx * Math.cos(vista.control.yaw) - nz * Math.sin(vista.control.yaw);
      ladeoObjetivo = -0.09 * lado;
    }
    ladeoCamara += (ladeoObjetivo - ladeoCamara) * Math.min(1, dt * 9);
    const sacudida = ajustes.sacudidaCamara ? traumaCamara * traumaCamara : 0;
    camara.rotation.x += (apuntando ? 0.55 : 1) * retrocesoCamara + (Math.random() - 0.5) * 2 * sacudida * 0.022;
    camara.rotation.y += guinadaCamara + (Math.random() - 0.5) * 2 * sacudida * 0.022;
    camara.rotation.z += ladeoCamara + bobRoll + (Math.random() - 0.5) * 2 * sacudida * 0.03;
  } else {
    ladeoCamara += (0 - ladeoCamara) * Math.min(1, dt * 8);
  }

  // El campo de visión parte del ajuste del jugador; apuntar lo acerca y
  // correr/deslizarse lo abre un poco, como antes con el 76 por defecto.
  const fovNormal = ajustes.fov;
  const fovObjetivo = apuntando
    ? Math.max(45, fovNormal - 18)
    : enPrimeraPersona && estado.deslizando
      ? fovNormal + 6
      : enPrimeraPersona && estado.enPared
        ? fovNormal + 3
        : fovNormal;
  if (Math.abs(camara.fov - fovObjetivo) > 0.02) {
    camara.fov += (fovObjetivo - camara.fov) * Math.min(1, dt * 12);
    camara.updateProjectionMatrix();
  }

  // En el menú principal la vitrina se coloca delante de la cámara, dentro del
  // marco transparente del panel de perfil, para enseñar al operativo en vivo.
  const vitrinaEnMenu = enMenu && pantalla === 'menu' && !enRed;
  if (vitrinaEnMenu) {
    camara.updateMatrixWorld();
    _rayoVitrina.set(0.585, 0.37, 0.5).unproject(camara).sub(camara.position).normalize();
    _centroVitrina.copy(camara.position).addScaledVector(_rayoVitrina, 15.5);
    vitrina.position.set(_centroVitrina.x, _centroVitrina.y - 2.1, _centroVitrina.z);
  } else if (vitrina.position.x !== 2.2 || vitrina.position.y !== 0 || vitrina.position.z !== 12.5) {
    vitrina.position.set(2.2, 0, 12.5);
  }

  actualizar(dt, {
    vitrinaVisible: enTitulo || vitrinaEnMenu,
    vitrinaEnMenu,
    enMenu,
    entorno,
  });
  actualizarRemotos(dt);
  combate.actualizar({
    bots: modo === 'red' ? remotos : bots,
    proyectiles,
    // En pausa se congelan también animaciones, sangre y partículas.
    dt: enPausa ? 0 : dt,
    duenoLocal: modo === 'red' ? sala?.id : 'jugador',
  });

  const armaVisible =
    jugando && jugador.vida > 0 && (modo !== 'red' || redPropioVivo) && !emote &&
    !(ejecucion && ejecucion.activa);
  arma.mostrar(armaVisible);
  arma.ponerEntorno(
    entornosActivos[entorno] ?? entornosActivos.arena,
    entornosActivos.fuente === 'hdri' ? 0.68 : 1.1
  );
  arma.actualizar(dt, {
    velocidad: estado ? Math.hypot(estado.vx, estado.vz) : 0,
    enSuelo: estado ? estado.enSuelo : true,
    apuntando,
    recarga: {
      activa: !!municionPropia?.recargando,
      progreso: municionPropia ? progresoRecarga(municionPropia) : 0,
    },
    pared: estado
      ? {
          activo: !!estado.enPared && !!estado.apoyando,
          lado: estado.ladoPared || 0,
          intensidad: estado.apoyoPared || 0,
        }
      : null,
  });

  efectosHabilidad.actualizar(estado, camara, dt);
  actualizarMarcasPulso();
  const velocidadEfecto = enPrimeraPersona
    ? Math.min(1, velPlano / 10 + (estado?.deslizando ? 0.3 : 0) + (estado?.enPared ? 0.2 : 0))
    : 0;
  const metricas = pixel.render(escena, camara, dt, armaVisible, {
    velocidad: velocidadEfecto,
    entorno,
  });

  // Preset AUTO: vigila los fps en partida y ajusta el escalón de rendimiento.
  const enPartidaActiva =
    jugando && !enPausa && !!estado && document.visibilityState === 'visible';
  if (enPartidaActiva && dt > 0 && dt < 0.08) {
    const fpsAhora = 1 / dt;
    fpsSuave = fpsSuave > 0 ? fpsSuave * 0.9 + fpsAhora * 0.1 : fpsAhora;
    if (calidadGrafica === 'auto') {
      const r = pasoControlAdaptativo(adaptativo, fpsAhora, dt);
      adaptativo = { nivel: r.nivel, bajo: r.bajo, alto: r.alto };
      if (r.cambio !== 0) pixel.aplicarAdaptativo(r.escalon);
    }
  } else if (!enPartidaActiva) {
    fpsSuave = 0;
    if (adaptativo.bajo !== 0 || adaptativo.alto !== 0) {
      adaptativo = { ...adaptativo, bajo: 0, alto: 0 };
    }
  }

  frames += 1;
  acumMs += dt * 1000;
  if (acumMs >= 500) {
    const velocidad = estado ? Math.hypot(estado.vx, estado.vz) : 0;
    const sitio = !estado
      ? '—'
      : estado.deslizando
        ? 'slide'
        : estado.enPared
          ? 'pared'
          : estado.enSuelo
            ? 'suelo'
            : 'aire';
    f3.poner('fps', (frames * 1000 / acumMs).toFixed(0));
    f3.poner('ms', (acumMs / frames).toFixed(1) + ' ms');
    f3.poner('llamadas', metricas.llamadas);
    f3.poner('triangulos', metricas.triangulos.toLocaleString('es'));
    f3.poner('vel', velocidad.toFixed(1) + ' m/s');
    f3.poner('sitio', sitio);
    f3.poner('vida', `${jugador.vida}/${jugador.vidaMax}`);
    f3.poner('bots', modo === 'red' ? remotos.length : bots.filter((b) => b.vivo).length);
    const redYo = modo === 'red' ? estadoPropioRed() : null;
    f3.poner(
      'puntos',
      modo === 'red'
        ? `${redYo?.puntos ?? 0} / ${snapshotRed?.limite ?? LIMITE_RED}`
        : mision && mision.tipo === 'puntos'
          ? `${mision.puntosJugador} — ${mision.puntosRival}`
          : '—'
    );
    f3.poner(
      'mision',
      modo === 'red'
        ? `sala ${sala ? sala.codigo : '—'}`
        : mision
          ? mision.completa
            ? 'completada'
            : formatearTiempo(mision.tiempo)
          : '—'
    );
    f3.poner('tick', modo === 'red' ? '15 Hz' : '—');
    f3.poner('rtt', modo === 'red' ? 'local' : '—');
    f3.poner('buffer', modo === 'red' ? `${remotos.length} remoto(s)` : '—');
    f3.poner('anfitrion', modo === 'red' && sala ? sala.anfitrion.nombre : '—');
    f3.poner('red', modo === 'red' && sala ? (sala.esAnfitrion ? 'host' : 'cliente') : '—');
    f3.poner(
      'partida',
      modo === 'red' ? (snapshotRed?.estado ?? partidaRed?.estado ?? '—') : '—'
    );
    frames = 0;
    acumMs = 0;
  }

  if (!window.__listo) window.__listo = true;
  requestAnimationFrame(bucle);
}

function cambiarCalidadGrafica(valor) {
  const preset = presetCalidad(valor);
  calidadGrafica = guardarCalidad(preset.id);
  pixel.aplicarCalidad(calidadGrafica);
  aplicarCalidadEscena(calidadGrafica);
  arma.aplicarCalidad(calidadGrafica);
  // AUTO empieza siempre en el escalón más alto de calidad (nivel 0).
  adaptativo = { nivel: 0, bajo: 0, alto: 0 };
  fpsSuave = 0;
  if (preset.adaptativo) pixel.aplicarAdaptativo(escalonAdaptativo(0));
  menu.mostrarCalidad(calidadGrafica);
  return calidadGrafica;
}

const menu = crearMenu({
  alJugar: mostrarPrincipal,
  alCampana: iniciarCampana,
  alMultijugador: abrirMultijugador,
  alCrear: crearSalaCon,
  alUnirse: unirseSalaCon,
  alEntrarArena: empezarPartidaRed,
  alSalirSala: salirDeSala,
  alCambiarModo: cambiarModoSala,
  alCambiarMapa: cambiarMapaSala,
  alElegirClase: elegirClase,
  alElegirCamuflaje: elegirCamuflaje,
  alElegirCalidad: cambiarCalidadGrafica,
  alAbrirAjustes: mostrarAjustes,
  alAbrirAyuda: mostrarAyuda,
});
menu.mostrarPerfil(perfil);
menu.mostrarCalidad(calidadGrafica);

pausaUI = crearPausa({
  alReanudar: reanudarJuego,
  alReiniciar: reiniciarDesdePausa,
  alAjustes: mostrarAjustes,
  alAyuda: mostrarAyuda,
  alSalir: salirDesdePausa,
});
ajustesUI = crearAjustes({
  alCambiar: ajustarAjuste,
  alRestablecer: restablecerTodosAjustes,
  alCerrar: ocultarAjustes,
});
ayudaUI = crearAyuda({ alCerrar: ocultarAyuda });

prepararFondo();
iniciarPantallaTitulo(mostrarPrincipal);
requestAnimationFrame(bucle);

// --- API de depuración (la usan tools/captura.mjs y tools/humo-navegador.mjs) ---
window.juego = {
  get version() { return VERSION; },
  get estado() { return estado; },
  get mision() { return mision; },
  get bots() { return bots; },
  get proyectiles() { return proyectiles; },
  get jugador() { return jugador; },
  get misionActual() { return indiceMision; },
  get enPrologo() { return enPrologo; },
  get cuentaAtras() { return cuentaAtras; },
  get lucesBajas() { return lucesBajas; },
  get calidadGrafica() { return calidadGrafica; },
  get presetGrafico() {
    const base = presetCalidad(calidadGrafica);
    return {
      ...base,
      fuenteEntorno: entornosActivos.fuente,
      adaptativo: {
        activo: !!base.adaptativo,
        nivel: adaptativo.nivel,
        escalon: escalonAdaptativo(adaptativo.nivel),
        fps: Math.round(fpsSuave || 0),
      },
    };
  },
  get armasPrecargadas() { return arma.armasListas; },
  cambiarCalidad(valor) { return cambiarCalidadGrafica(valor); },
  get enPausa() { return enPausa; },
  get pausaVisible() { return !!pausaUI?.visible; },
  get ajustes() { return { ...ajustes }; },
  get ajustesPorDefecto() { return { ...AJUSTES_POR_DEFECTO }; },
  get ajustesVisible() { return ajustesAbiertos; },
  get ayudaVisible() { return ayudaAbierta; },
  pausar() { return pausarJuego(); },
  reanudar() { return reanudarJuego(); },
  abrirAjustes() { return mostrarAjustes(); },
  cerrarAjustes() { return ocultarAjustes(); },
  abrirAyuda() { return mostrarAyuda(); },
  cerrarAyuda() { return ocultarAyuda(); },
  aplicarAjuste(clave, valor) { return ajustarAjuste(clave, valor); },
  restablecerAjustes() { return restablecerTodosAjustes(); },
  get jugando() { return jugando; },
  get controlesBloqueados() { return controlesBloqueados(); },
  get hudVisible() {
    const el = document.getElementById('hud-objetivo');
    return !!el && !el.classList.contains('oculto');
  },
  get camara() {
    return {
      x: camara.position.x,
      y: camara.position.y,
      z: camara.position.z,
      yaw: vista.control.yaw,
      pitch: vista.control.pitch,
    };
  },
  get despliegue() {
    return {
      activo: despliegue.activo,
      tipo: despliegue.tipo ?? despliegueTipo,
      fase: despliegue.fase,
      faseNombre: despliegue.faseNombre,
      tiempo: despliegue.tiempo,
      duracion: despliegue.duracion,
      visible: despliegue.visible,
      bloqueado: controlesBloqueados(),
      datos: despliegue.datos ?? despliegueDatos,
      inicio: despliegueInicioCamara ? { ...despliegueInicioCamara } : null,
      objetivo: despliegueObjetivoCamara ? { ...despliegueObjetivoCamara } : null,
    };
  },
  get pantalla() { return pantalla; },
  get modo() { return modo; },
  get enSala() { return !!sala; },
  get codigoSala() { return sala ? sala.codigo : null; },
  get jugadoresRed() { return sala ? sala.jugadores : []; },
  get yoRed() { return sala ? sala.yo : null; },
  get anfitrionRed() { return sala ? sala.anfitrion.nombre : null; },
  get remotosRed() { return remotos.length; },
  get modoSala() { return sala?.modo ?? null; },
  get mapaSala() { return sala?.mapa ?? null; },
  get entornoVisible() { return ultimoEntorno; },
  get podioVisible() { return podio.visible; },
  get podioPersonajes() { return podio.cantidad; },
  get ejecucionActiva() { return !!(ejecucion && ejecucion.activa); },
  get ejecucionTiempo() { return ejecucion?.tiempo ?? 0; },
  get ejecucionVictima() { return ejecucion?.victimaId ?? null; },
  get ejecucionTipo() { return ejecucion?.tipo ?? null; },
  get modoRed() { return normalizarModoRed(snapshotRed?.modo ?? partidaRed?.modo ?? modoRedActual); },
  get mapaRed() { return normalizarMapaRed(snapshotRed?.mapa ?? partidaRed?.mapa ?? mapaRedActual); },
  get puntosEquipoRed() { return snapshotRed?.puntosEquipo ?? partidaRed?.puntosEquipo ?? null; },
  get maxJugadoresRed() { return MAX_JUGADORES_RED; },
  get equipoRed() {
    const lista = snapshotRed?.jugadores ?? [];
    const yo = lista.find((j) => String(j.id) === String(sala?.id));
    return yo?.equipo ?? equipoEnSala(sala?.id);
  },
  get partidaRed() { return partidaRed ? serializarPartidaRed(partidaRed) : null; },
  get snapshotRed() { return snapshotRed; },
  get esAnfitrionRed() { return !!sala?.esAnfitrion; },
  get cuentaAtrasRed() { return redCuentaAtras; },
  get entrada() {
    return {
      activa: entradaActiva,
      progreso: entradaActiva ? entrada.progreso : 1,
      duracion: entradaActiva ? entrada.duracion : 0,
    };
  },
  get ranking() { return rankingLocal.leer(); },
  get perfil() { return perfil; },
  get progreso() {
    const info = calcularNivel(perfil.xp);
    return { ...info, clase: obtenerClase(perfil.clase), camuflaje: obtenerCamuflaje(perfil.camuflaje) };
  },
  elegirClase(id) { return elegirClase(id); },
  elegirCamuflaje(id) { return elegirCamuflaje(id); },
  get audio() { return audio; },
  get apuntando() { return apuntando; },
  get emote() { return emote; },
  get fov() { return camara.fov; },
  get enfriamientoDisparo() { return enfriamientoDisparo; },
  get ranuraActiva() { return ranuraActiva; },
  get municion() {
    const m = municionJugador();
    return m ? { ...m, progresoRecarga: progresoRecarga(m) } : null;
  },
  get armaActual() {
    const a = armaJugador();
    return {
      id: a.id,
      nombre: a.nombre,
      tipo: a.tipo,
      ranura: ranuraActiva,
      cadencia: a.cadencia,
      dano: a.dano,
      dispersion: a.dispersion,
      cargador: a.cargador,
      recarga: a.recarga,
      primaria: armaJugador('primaria').nombre,
      secundaria: armaJugador('secundaria').nombre,
    };
  },
  get recargando() { return !!municionJugador()?.recargando; },
  get progresoRecarga() { const m = municionJugador(); return m ? progresoRecarga(m) : 1; },
  get armaVisual() { return arma.armaId; },
  get armaGLB() { return arma.modeloGLB; },
  recargar() {
    return recargarArma();
  },
  cambiarArma(ranura = null) {
    return cambiarArma(ranura);
  },
  get avatarVisible() { return !!avatarJugador?.visible; },
  configurarSupabase(config) {
    return configurarSupabase(config);
  },
  get menuVisible() { return !document.querySelector('.menu').classList.contains('oculto'); },
  cerrarBriefing() {
    if (!mision) {
      iniciarCampana();
      return;
    }
    if (enPrologo) cargarMision(0);
    hud.ocultarBriefing();
    empezar();
  },
  volverAlMenu() {
    volverAlMenu();
  },
  irACampana() {
    iniciarCampana();
  },
  irAMultijugador() {
    abrirMultijugador();
  },
  crearSala(codigo = null) {
    if (codigo) conectarSala(normalizarCodigo(codigo), menu.nombre);
    else crearSalaCon(menu.nombre);
  },
  unirseSala(codigo) {
    unirseSalaCon(menu.nombre, codigo);
  },
  entrarArena() {
    if (!sala) return;
    const modoSala = normalizarModoRed(sala.modo);
    const mapaSala = normalizarMapaRed(sala.mapa);
    mapaRedActual = mapaSala;
    if (!partidaRed && sala.esAnfitrion) {
      partidaRed = crearPartidaRed({
        limite: modoSala === 'equipos' ? LIMITE_EQUIPOS_RED : LIMITE_RED,
        modo: modoSala,
        mapa: mapaSala,
        jugadores: jugadoresDeSala(),
        ahora: Date.now(),
      });
    }
    entrarArenaRed({ modo: modoSala, mapa: mapaSala });
  },
  cambiarMapaSala(mapa) { return cambiarMapaSala(mapa); },
  iniciarPartidaRed() {
    empezarPartidaRed();
  },
  saltarDespliegue() {
    if (despliegue.activo) despliegue.saltar();
  },
  saltarCuentaAtrasRed() {
    if (entradaActiva) saltarEntrada();
    if (despliegue.activo) despliegue.saltar();
    redCuentaAtras = 0;
    hud.ocultarCuentaAtras();
    if (sala?.esAnfitrion && partidaRed && partidaRed.estado === 'espera') {
      iniciarPartidaRed(partidaRed, Date.now());
      const snapshot = serializarPartidaRed(partidaRed);
      snapshotRed = snapshot;
      sala.enviarPartida(snapshot);
    }
  },
  volverAlVestibuloRed() {
    volverAlVestibuloRed();
  },
  anotarPuntosRed(n = 1) {
    if (!sala?.esAnfitrion || !partidaRed || partidaRed.estado !== 'jugando') return;
    const yo = partidaRed.jugadores[sala.id];
    if (!yo) return;
    const suma = Math.max(0, Math.floor(n));
    const modoPartida = normalizarModoRed(partidaRed.modo);
    yo.puntos = Math.min(partidaRed.limite, yo.puntos + suma);
    if (modoPartida === 'equipos') {
      const equipo = yo.equipo === EQUIPO_AMBAR ? EQUIPO_AMBAR : EQUIPO_CIAN;
      if (!Array.isArray(partidaRed.puntosEquipo)) partidaRed.puntosEquipo = [0, 0];
      partidaRed.puntosEquipo[equipo] = Math.min(partidaRed.limite, partidaRed.puntosEquipo[equipo] + suma);
      if (partidaRed.puntosEquipo[equipo] >= partidaRed.limite) {
        partidaRed.estado = 'terminada';
        partidaRed.ganador = {
          id: null,
          tipo: 'equipo',
          equipo,
          nombre: nombreEquipo(equipo),
          puntos: partidaRed.puntosEquipo[equipo],
        };
        const snapshot = serializarPartidaRed(partidaRed);
        snapshotRed = snapshot;
        sala.enviarPartida(snapshot);
        manejarEventoRed({ tipo: 'fin' });
      } else {
        const snapshot = serializarPartidaRed(partidaRed);
        snapshotRed = snapshot;
        sala.enviarPartida(snapshot);
        actualizarHudRed(snapshot);
      }
      return;
    }
    if (yo.puntos >= partidaRed.limite) {
      partidaRed.estado = 'terminada';
      partidaRed.ganador = { id: yo.id, nombre: yo.nombre, puntos: yo.puntos };
      const snapshot = serializarPartidaRed(partidaRed);
      snapshotRed = snapshot;
      sala.enviarPartida(snapshot);
      manejarEventoRed({ tipo: 'fin' });
    } else {
      const snapshot = serializarPartidaRed(partidaRed);
      snapshotRed = snapshot;
      sala.enviarPartida(snapshot);
      actualizarHudRed(snapshot);
    }
  },
  salirDeSala() {
    salirDeSala();
  },
  saltarCuentaAtras() {
    if (entradaActiva) saltarEntrada();
    if (despliegue.activo) despliegue.saltar();
    cuentaAtras = 0;
    hud.ocultarCuentaAtras();
  },
  saltarEntrada: () => saltarEntrada(),
  disparar() {
    disparoPendiente = true;
  },
  ejecutar() {
    ejecucionPendiente = true;
  },
  anotarPuntos(n = 1) {
    if (!mision || mision.tipo !== 'puntos') return;
    mision.puntosJugador = Math.min(mision.limite, mision.puntosJugador + n);
    hud.ponerMarcador(mision.puntosJugador, mision.puntosRival);
  },
  anotarRival(n = 1) {
    if (!mision || mision.tipo !== 'puntos') return;
    mision.puntosRival = Math.min(mision.limite, mision.puntosRival + n);
    hud.ponerMarcador(mision.puntosJugador, mision.puntosRival);
  },
  irAMision(indice) {
    cargarMision(indice);
    hud.ocultarBriefing();
    empezar();
    this.saltarCuentaAtras();
  },
  reiniciarMision() {
    cargarMision(indiceMision);
  },
  saltarA(x, y, z, yaw, pitch) {
    estado.x = x;
    estado.y = y;
    estado.z = z;
    estado.vx = 0;
    estado.vy = 0;
    estado.vz = 0;
    if (typeof yaw === 'number') vista.control.yaw = yaw;
    if (typeof pitch === 'number') vista.control.pitch = pitch;
  },
};
