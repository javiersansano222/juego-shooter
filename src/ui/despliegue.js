// Ceremonia de despliegue: pantalla negra con facción y voz, barrido de
// cámara hasta la aparición y entrega del control con el HUD ya visible.
// Sin assets externos: la voz se sintetiza en audio.js y el overlay es DOM.

export const FASES_DESPLIEGUE = Object.freeze({
  faccion: 2,
  camara: 2,
  control: 2,
});

export const DURACION_DESPLIEGUE =
  FASES_DESPLIEGUE.faccion + FASES_DESPLIEGUE.camara + FASES_DESPLIEGUE.control;

// cameraStartPoint es un desplazamiento local respecto a la aparición:
// +z queda detrás del jugador (que mira hacia -z con yaw 0) y +y es altura
// sobre el suelo. Así el mismo dato sirve para cualquier spawn de la ciudad.
export const DATOS_DESPLIEGUE = {
  campana: {
    factionName: 'CENTINELA',
    tagline: 'ESTACIÓN RELÁMPAGO · PROTOCOLO DE DESPLIEGUE',
    voiceClip: 'centinela-despliegue',
    voiceText: 'Unidad en línea. Despliegue autorizado. La arena te espera.',
    cameraStartPoint: { x: 0, y: 7, z: 11, yaw: 0, pitch: -0.26 },
  },
  red: {
    factionName: 'DISTRITO 09',
    tagline: 'SECTOR DE COMBATE · ELIMINACIÓN',
    voiceClip: 'distrito09-despliegue',
    voiceText: 'Distrito nueve. Combate de eliminación. Sincronizando unidades.',
    cameraStartPoint: { x: 0, y: 7, z: 11, yaw: 0, pitch: -0.26 },
  },
};

export const DESPLIEGUES = DATOS_DESPLIEGUE;

const NOMBRES_FASE = ['faccion', 'camara', 'control'];

export function crearDespliegue({ alFase = null, alTerminar = null } = {}) {
  const estilos = document.createElement('style');
  estilos.textContent = `
    .despliegue { position: fixed; inset: 0; z-index: 50; display: flex;
                  align-items: center; justify-content: center;
                  background: #020207; color: #e7f1ff;
                  font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
                  pointer-events: auto; user-select: none; }
    .despliegue.oculto { display: none; }
    .despliegue-marco { position: relative; max-width: 760px; padding: 24px 38px;
                        text-align: center; opacity: 1; }
    .despliegue-marco::before, .despliegue-marco::after {
      content: ''; position: absolute; left: 50%; width: 190px; height: 1px;
      transform: translateX(-50%);
      background: linear-gradient(90deg, transparent, rgba(41, 230, 255, 0.75), transparent);
      box-shadow: 0 0 16px rgba(41, 230, 255, 0.45); }
    .despliegue-marco::before { top: 0; }
    .despliegue-marco::after { bottom: 0; }
    .despliegue-kicker { color: #74e9ff; font-size: 10px; letter-spacing: 0.34em;
                         margin-bottom: 14px; }
    .despliegue-faccion { display: block; font-size: clamp(34px, 6vw, 68px);
                          font-weight: 700; letter-spacing: 0.24em; line-height: 1.05;
                          color: #d8fbff;
                          text-shadow: 0 0 34px rgba(41, 230, 255, 0.5),
                                       0 0 90px rgba(255, 95, 162, 0.25); }
    .despliegue-tagline { display: block; margin-top: 14px; color: #ffd166;
                          font-size: 12px; letter-spacing: 0.26em; }
    .despliegue-pie { margin-top: 18px; color: #5f7396; font-size: 10px;
                      letter-spacing: 0.22em; }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.id = 'despliegue';
  raiz.className = 'despliegue oculto';
  raiz.dataset.fase = '';
  raiz.setAttribute('aria-hidden', 'true');
  raiz.innerHTML = `
    <div class="despliegue-marco">
      <div class="despliegue-kicker">ENLACE DE DESPLIEGUE</div>
      <span class="despliegue-faccion"></span>
      <span class="despliegue-tagline"></span>
      <div class="despliegue-pie">SINCRONIZANDO UNIDAD…</div>
    </div>`;
  document.body.appendChild(raiz);

  const marco = raiz.querySelector('.despliegue-marco');
  const faccionEl = raiz.querySelector('.despliegue-faccion');
  const taglineEl = raiz.querySelector('.despliegue-tagline');

  let activo = false;
  let tipo = null;
  let datos = null;
  let tiempo = 0;
  let fase = -1;
  let inicioMs = 0;
  const timers = [];

  const ahoraMs = () =>
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  function limpiarTimers() {
    while (timers.length) clearTimeout(timers.pop());
  }

  function aplicarVisual() {
    if (!activo) return;
    if (fase <= 0) {
      raiz.classList.remove('oculto');
      raiz.style.opacity = '1';
      marco.style.opacity = '1';
      return;
    }
    if (fase === 1) {
      const u = Math.max(
        0,
        Math.min(1, (tiempo - FASES_DESPLIEGUE.faccion) / FASES_DESPLIEGUE.camara)
      );
      const suave = u * u * (3 - 2 * u);
      raiz.style.opacity = String(Math.max(0, 1 - suave));
      marco.style.opacity = String(Math.max(0, 1 - Math.min(1, u * 2.4)));
      raiz.classList.remove('oculto');
      return;
    }
    raiz.classList.add('oculto');
  }

  function cambiarFase(nueva) {
    if (nueva <= fase) return;
    fase = nueva;
    raiz.dataset.fase = NOMBRES_FASE[fase] ?? '';
    if (alFase) alFase(fase, { tipo, datos, tiempo });
  }

  function cerrar() {
    raiz.classList.add('oculto');
    raiz.style.opacity = '';
    marco.style.opacity = '';
    raiz.dataset.fase = '';
    raiz.setAttribute('aria-hidden', 'true');
  }

  function finalizar() {
    if (!activo) return;
    activo = false;
    limpiarTimers();
    cerrar();
    if (alTerminar) alTerminar({ tipo, datos, tiempo });
  }

  return {
    iniciar(nuevoTipo, nuevosDatos) {
      limpiarTimers();
      tipo = nuevoTipo;
      datos = nuevosDatos;
      tiempo = 0;
      fase = -1;
      activo = true;
      inicioMs = ahoraMs();
      faccionEl.textContent = datos.factionName;
      taglineEl.textContent = datos.tagline;
      raiz.classList.remove('oculto');
      raiz.style.opacity = '1';
      marco.style.opacity = '1';
      raiz.setAttribute('aria-hidden', 'false');
      cambiarFase(0);
      aplicarVisual();
      const trasFaccion = setTimeout(() => {
        if (!activo || fase >= 1) return;
        tiempo = Math.max(tiempo, FASES_DESPLIEGUE.faccion);
        cambiarFase(1);
        aplicarVisual();
      }, FASES_DESPLIEGUE.faccion * 1000);
      const trasCamara = setTimeout(() => {
        if (!activo || fase >= 2) return;
        tiempo = Math.max(tiempo, FASES_DESPLIEGUE.faccion + FASES_DESPLIEGUE.camara);
        cambiarFase(2);
        aplicarVisual();
      }, (FASES_DESPLIEGUE.faccion + FASES_DESPLIEGUE.camara) * 1000);
      const fin = setTimeout(() => {
        if (!activo) return;
        tiempo = DURACION_DESPLIEGUE;
        finalizar();
      }, DURACION_DESPLIEGUE * 1000);
      timers.push(trasFaccion, trasCamara, fin);
    },
    actualizar(dt) {
      if (!activo) return;
      const transcurrido = (ahoraMs() - inicioMs) / 1000;
      tiempo = Math.max(tiempo + Math.max(0, Number(dt) || 0), transcurrido);
      tiempo = Math.min(DURACION_DESPLIEGUE, tiempo);
      const nueva =
        tiempo < FASES_DESPLIEGUE.faccion
          ? 0
          : tiempo < FASES_DESPLIEGUE.faccion + FASES_DESPLIEGUE.camara
            ? 1
            : 2;
      if (nueva > fase) cambiarFase(nueva);
      aplicarVisual();
      if (tiempo >= DURACION_DESPLIEGUE) finalizar();
    },
    saltar() {
      if (!activo) return;
      limpiarTimers();
      if (fase < 2) cambiarFase(2);
      tiempo = DURACION_DESPLIEGUE;
      activo = false;
      cerrar();
      if (alTerminar) alTerminar({ tipo, datos, tiempo });
    },
    ocultar() {
      limpiarTimers();
      activo = false;
      tiempo = 0;
      fase = -1;
      cerrar();
    },
    get activo() {
      return activo;
    },
    get tipo() {
      return tipo;
    },
    get datos() {
      return datos;
    },
    get tiempo() {
      return tiempo;
    },
    get fase() {
      return fase;
    },
    get faseNombre() {
      return NOMBRES_FASE[fase] ?? null;
    },
    get duracion() {
      return DURACION_DESPLIEGUE;
    },
    get visible() {
      return activo && fase < 2 && !raiz.classList.contains('oculto');
    },
  };
}
