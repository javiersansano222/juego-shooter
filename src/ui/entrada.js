// Entrada cinematográfica antes de cada partida: rótulo del escenario,
// objetivo, rival y una o dos líneas de la transmisión. Es DOM puro; main.js
// mueve la cámara y decide cuándo se cede el control.
export function crearEntrada() {
  const estilos = document.createElement('style');
  estilos.textContent = `
    #entrada { position: fixed; inset: 0; z-index: 25; pointer-events: none;
               color: #e7f1ff; font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
               opacity: 0; transition: opacity 0.35s ease; }
    #entrada.activa { opacity: 1; }
    #entrada.oculto { display: none; }
    #entrada .banda { position: absolute; left: 0; right: 0; height: 12vh; background: #05040d;
                      box-shadow: 0 0 38px rgba(0, 0, 0, 0.85); }
    #entrada .banda.arriba { top: 0; transform: translateY(-100%);
                             transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
    #entrada .banda.abajo { bottom: 0; transform: translateY(100%);
                            transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
    #entrada.activa .banda { transform: translateY(0); }
    #entrada .rotulo { position: absolute; top: 14vh; left: 6vw; display: flex;
                       flex-direction: column; gap: 5px; text-shadow: 0 2px 10px #000; }
    #entrada .sistema { color: #74e9ff; font-size: 10px; letter-spacing: 0.22em; }
    #entrada .titulo { font-size: clamp(30px, 4.6vw, 54px); line-height: 1; letter-spacing: 0.1em;
                       text-transform: uppercase; color: #e7f1ff;
                       text-shadow: 0 0 26px rgba(41, 230, 255, 0.28), 0 2px 8px #000; }
    #entrada .lugar { color: #9db4d8; font-size: 11px; letter-spacing: 0.18em; }
    #entrada .ficha { position: absolute; bottom: 22vh; min-width: 220px; padding: 10px 16px 11px;
                      opacity: 0; transform: translateY(9px);
                      transition: opacity 0.35s ease, transform 0.35s ease;
                      background: linear-gradient(160deg, rgba(11, 9, 26, 0.88), rgba(8, 7, 20, 0.7));
                      border: 1px solid rgba(143, 252, 255, 0.34);
                      clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%,
                                         12px 100%, 0 calc(100% - 12px)); }
    #entrada .ficha.objetivo { left: 6vw; }
    #entrada .ficha.rival { right: 6vw; border-color: rgba(255, 155, 122, 0.42); }
    #entrada.objetivo-visible .ficha.objetivo,
    #entrada.rival-visible .ficha.rival { opacity: 1; transform: translateY(0); }
    #entrada .ficha span { display: block; margin-bottom: 4px; font-size: 9px;
                           letter-spacing: 0.2em; color: #74e9ff; }
    #entrada .ficha.rival span { color: #ff9b7a; }
    #entrada .ficha b { display: block; font-size: 15px; font-weight: 600;
                        letter-spacing: 0.06em; color: #e7f1ff; }
    #entrada .dialogo { position: absolute; left: 50%; bottom: 14vh; width: min(780px, 84vw);
                        padding: 10px 24px; text-align: center; transform: translateX(-50%);
                        opacity: 0; transition: opacity 0.3s ease; }
    #entrada.dialogo-visible .dialogo { opacity: 1; }
    #entrada .dialogo .quien { color: #74e9ff; font-size: 10px; letter-spacing: 0.2em; }
    #entrada .dialogo .texto { margin: 6px 0 0; color: #f2f8ff; font-size: clamp(14px, 1.5vw, 17px);
                               line-height: 1.55; text-shadow: 0 2px 8px #000, 0 0 22px #000; }
    #entrada .salto { position: absolute; right: 6vw; bottom: 4.6vh; color: #8fa3c4;
                      font-size: 10px; letter-spacing: 0.16em; opacity: 0.85; }
    #entrada .linea-tiempo { position: absolute; left: 0; right: 0; bottom: 3.2vh; height: 2px;
                             background: rgba(143, 252, 255, 0.14); }
    #entrada .linea-tiempo i { display: block; height: 100%; transform: scaleX(var(--p, 0));
                               transform-origin: left;
                               background: linear-gradient(90deg, #29e6ff, #ffb347);
                               box-shadow: 0 0 10px rgba(41, 230, 255, 0.5); }
    @media (max-width: 720px) {
      #entrada .ficha { bottom: 24vh; min-width: 0; max-width: 40vw; }
      #entrada .ficha b { font-size: 12px; }
      #entrada .dialogo { bottom: 16vh; }
    }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.id = 'entrada';
  raiz.className = 'entrada oculto';
  raiz.innerHTML = `
    <div class="banda arriba"></div>
    <div class="banda abajo"></div>
    <div class="rotulo">
      <span class="sistema"></span>
      <b class="titulo"></b>
      <span class="lugar"></span>
    </div>
    <div class="ficha objetivo"><span>OBJETIVO</span><b></b></div>
    <div class="ficha rival"><span>RIVAL</span><b></b></div>
    <div class="dialogo"><b class="quien"></b><p class="texto"></p></div>
    <div class="salto">ESPACIO O CLIC PARA SALTAR</div>
    <div class="linea-tiempo"><i></i></div>`;
  document.body.appendChild(raiz);

  const elSistema = raiz.querySelector('.sistema');
  const elTitulo = raiz.querySelector('.titulo');
  const elLugar = raiz.querySelector('.lugar');
  const fichaObjetivo = raiz.querySelector('.ficha.objetivo');
  const fichaRival = raiz.querySelector('.ficha.rival');
  const elQuien = raiz.querySelector('.dialogo .quien');
  const elTexto = raiz.querySelector('.dialogo .texto');

  let activa = false;
  let t = 0;
  let duracion = 8.6;
  let alAcabar = null;
  let lineas = [];
  let hayObjetivo = false;
  let hayRival = false;
  let indiceLinea = -2;

  function ponerLinea(indice) {
    indiceLinea = indice;
    const linea = indice >= 0 ? lineas[indice] : null;
    raiz.classList.toggle('dialogo-visible', !!linea);
    if (!linea) {
      elQuien.textContent = '';
      elTexto.textContent = '';
      return;
    }
    elQuien.textContent = linea.quien ?? 'CENTINELA';
    elTexto.textContent = linea.texto ?? '';
  }

  function terminar() {
    if (!activa) return;
    activa = false;
    raiz.classList.remove('activa');
    raiz.classList.add('oculto');
    const cb = alAcabar;
    alAcabar = null;
    if (cb) cb();
  }

  function mostrar(datos = {}, cb = null) {
    lineas = Array.isArray(datos.lineas) ? datos.lineas : [];
    duracion = Math.max(1.2, Number(datos.duracion) || 8.6);
    hayObjetivo = !!datos.objetivo;
    hayRival = !!datos.rival;
    t = 0;
    activa = true;
    alAcabar = typeof cb === 'function' ? cb : null;

    elSistema.textContent = datos.sistema ?? '';
    elTitulo.textContent = datos.titulo ?? '';
    elLugar.textContent = datos.lugar ?? '';
    fichaObjetivo.querySelector('b').textContent = datos.objetivo ?? '';
    fichaRival.querySelector('b').textContent = datos.rival ?? '';
    fichaObjetivo.style.display = hayObjetivo ? '' : 'none';
    fichaRival.style.display = hayRival ? '' : 'none';

    raiz.classList.remove('oculto', 'objetivo-visible', 'rival-visible', 'dialogo-visible');
    raiz.style.setProperty('--p', '0');
    void raiz.offsetWidth; // reinicia las transiciones al repetir una entrada
    raiz.classList.add('activa');
    ponerLinea(-1);
  }

  function actualizar(dt) {
    if (!activa) return;
    t = Math.min(duracion, t + Math.max(0, dt));
    raiz.style.setProperty('--p', (t / duracion).toFixed(3));

    if (hayObjetivo) raiz.classList.toggle('objetivo-visible', t >= duracion * 0.1);
    if (hayRival) raiz.classList.toggle('rival-visible', t >= duracion * 0.28);

    const inicio = duracion * 0.14;
    const fin = duracion * 0.9;
    let indice = -1;
    if (lineas.length && t >= inicio) {
      const tramo = (fin - inicio) / lineas.length;
      indice = Math.min(lineas.length - 1, Math.floor((t - inicio) / tramo));
    }
    if (indice !== indiceLinea) ponerLinea(indice);

    if (t >= duracion) terminar();
  }

  function ocultar() {
    activa = false;
    alAcabar = null;
    raiz.classList.remove('activa', 'objetivo-visible', 'rival-visible', 'dialogo-visible');
    raiz.classList.add('oculto');
  }

  return {
    mostrar,
    actualizar,
    ocultar,
    saltar() {
      if (activa) terminar();
    },
    get activa() {
      return activa;
    },
    get progreso() {
      return duracion > 0 ? Math.min(1, t / duracion) : 0;
    },
    get duracion() {
      return duracion;
    },
  };
}
