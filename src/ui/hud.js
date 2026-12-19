// HUD: briefing, objetivo, vida, marcador, cuenta atrás, avisos y pantalla final.
// Es DOM a resolución completa (el mundo va en 3D, el texto se lee).
import { CONTROLES } from '../historia/guion.js';

export function crearHUD({ alMenu = null } = {}) {
  const estilos = document.createElement('style');
  estilos.textContent = `
    .capa { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
            background: radial-gradient(ellipse at 50% 45%, rgba(9, 6, 24, 0.55), rgba(3, 4, 12, 0.92) 78%);
            z-index: 30; backdrop-filter: blur(3px); }
    .capa.oculto { display: none; }
    .panel { position: relative; max-width: 580px; padding: 28px 34px; border: 1px solid rgba(143, 252, 255, 0.34);
             background: linear-gradient(160deg, rgba(17, 13, 38, 0.97), rgba(8, 8, 22, 0.98));
             color: #e7f1ff; font-family: ui-monospace, Consolas, monospace;
             box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.7), 0 22px 60px rgba(0, 0, 0, 0.65), 0 0 42px rgba(41, 230, 255, 0.08);
             clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px)); }
    .panel::before { content: ''; position: absolute; left: 0; top: 0; width: 86px; height: 3px;
                     background: linear-gradient(90deg, #29e6ff, #ffb347); box-shadow: 0 0 12px #29e6ff; }
    .sistema { color: #74e9ff; letter-spacing: 0.16em; font-size: 11px; }
    .panel h1 { margin: 10px 0 18px; font-size: 36px; letter-spacing: 0.04em; color: #b6f7ff;
                text-shadow: 0 0 22px rgba(41, 230, 255, 0.35); }
    .linea { margin: 12px 0; }
    .linea b { color: #ffd166; font-size: 12px; letter-spacing: 0.12em; }
    .linea p { margin: 5px 0 0; line-height: 1.55; font-size: 14px; color: #cfe2ff; }
    .panel button { margin-top: 20px; padding: 11px 22px; border: 1px solid rgba(143, 252, 255, 0.5);
                    background: linear-gradient(180deg, #7df3ff, #29d7f0); color: #04121a; border-radius: 3px;
                    font: inherit; font-weight: 700; cursor: pointer; box-shadow: 0 0 22px rgba(41, 230, 255, 0.28); }
    .panel button:hover { background: linear-gradient(180deg, #b6faff, #5cecff); box-shadow: 0 0 30px rgba(41, 230, 255, 0.5); }
    .pista { margin-top: 14px; color: #7086ad; font-size: 11px; }
    #hud-objetivo { position: fixed; top: 14px; right: 16px; text-align: right; color: #e7f1ff;
                    font-family: ui-monospace, Consolas, monospace; z-index: 15; text-shadow: 0 1px 3px #000;
                    padding: 9px 13px 10px; border: 1px solid rgba(143, 252, 255, 0.2);
                    background: linear-gradient(180deg, rgba(12, 8, 28, 0.72), rgba(10, 8, 24, 0.36));
                    clip-path: polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%); }
    #hud-objetivo .t { font-size: 10px; color: #74e9ff; letter-spacing: 0.16em; }
    #hud-objetivo .o { font-size: 13px; }
    #hud-objetivo .cron { font-size: 24px; color: #b6f7ff; margin-top: 2px;
                          text-shadow: 0 0 14px rgba(41, 230, 255, 0.35); }
    #hud-vida { margin-top: 10px; width: 200px; margin-left: auto; }
    #hud-vida .etiqueta { font-size: 9px; color: #74e9ff; letter-spacing: 0.16em; text-align: left; }
    #hud-vida .barra { height: 9px; background: #120f26; border: 1px solid rgba(143, 252, 255, 0.25); margin-top: 4px; }
    #hud-vida .relleno { height: 100%; width: 100%; background: linear-gradient(90deg, #3df0a8, #b6ff6a, #ffd166);
                         box-shadow: 0 0 12px rgba(61, 240, 168, 0.5); transition: width 0.12s; }
    #hud-marcador { position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
                    padding: 7px 18px 6px; border: 1px solid rgba(255, 209, 102, 0.34);
                    background: linear-gradient(180deg, rgba(20, 11, 38, 0.82), rgba(8, 6, 22, 0.58));
                    color: #e7f1ff; font-family: ui-monospace, Consolas, monospace; z-index: 15;
                    text-align: center; text-shadow: 0 1px 3px #000;
                    clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0 50%); }
    #hud-marcador.oculto { display: none; }
    #hud-marcador .fila { display: flex; align-items: center; justify-content: center; gap: 14px; }
    #hud-marcador .lado { display: flex; align-items: baseline; gap: 6px; }
    #hud-marcador .e { font-size: 9px; letter-spacing: 0.14em; color: #9db4d8; }
    #hud-marcador .n { font-size: 29px; line-height: 1; color: #b6f7ff; text-shadow: 0 0 12px rgba(41, 230, 255, 0.4); }
    #hud-marcador .rival .n { color: #ff9b7a; text-shadow: 0 0 12px rgba(255, 90, 60, 0.4); }
    #hud-marcador .guion { color: #5c4a78; }
    #hud-marcador .meta { margin-top: 3px; font-size: 9px; letter-spacing: 0.16em; color: #ffd166; }
    #hud-tabla { position: fixed; top: 118px; right: 16px; width: 218px; padding: 8px 11px;
                 border: 1px solid rgba(143, 252, 255, 0.18);
                 background: linear-gradient(160deg, rgba(13, 9, 30, 0.82), rgba(8, 6, 20, 0.55));
                 color: #e7f1ff; font-family: ui-monospace, Consolas, monospace; z-index: 15;
                 text-align: left; text-shadow: 0 1px 3px #000; }
    #hud-tabla.oculto { display: none; }
    #hud-tabla .fila { display: flex; gap: 8px; padding: 2px 0; font-size: 10px; }
    #hud-tabla .puesto { color: #6d7fa4; width: 14px; }
    #hud-tabla .quien { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #hud-tabla .puntos { color: #ffd166; }
    #hud-tabla .fila.yo .quien { color: #8ffcff; }
    #cuenta { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
              font-family: ui-monospace, Consolas, monospace; font-size: 122px; font-weight: 700;
              color: #b6f7ff; z-index: 19; pointer-events: none;
              text-shadow: 0 0 38px rgba(41, 230, 255, 0.7), 0 0 90px rgba(255, 95, 162, 0.35), 0 3px 6px #000; }
    #cuenta.oculto { display: none; }
    #cruceta { position: fixed; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px;
               border: 1px solid rgba(143, 252, 255, 0.55); border-radius: 50%;
               box-shadow: 0 0 8px rgba(41, 230, 255, 0.35), inset 0 0 5px rgba(41, 230, 255, 0.2);
               z-index: 12; pointer-events: none; }
    #cruceta::before { content: ''; position: absolute; left: 50%; top: 50%; width: 4px; height: 4px;
                       margin: -2px 0 0 -2px; border-radius: 50%; background: #e6ffff;
                       box-shadow: 0 0 8px #29e6ff; }
    #cruceta::after { content: ''; position: absolute; left: 50%; top: -5px; width: 1px; height: 4px;
                      margin-left: -0.5px; background: #8ffcff; box-shadow: 0 -8px 0 -0.2px #8ffcff,
                      0 26px 0 -0.2px #8ffcff; }
    #cruceta { transition: width 0.14s ease, height 0.14s ease, margin 0.14s ease, border-color 0.14s ease; }
    #cruceta.mira { width: 12px; height: 12px; margin: -6px 0 0 -6px;
                    border-color: rgba(255, 209, 102, 0.95);
                    box-shadow: 0 0 10px rgba(255, 209, 102, 0.55), inset 0 0 6px rgba(255, 209, 102, 0.35); }
    #cruceta.mira::before { width: 2px; height: 2px; margin: -1px 0 0 -1px;
                            background: #fff7d6; box-shadow: 0 0 9px #ffd166; }
    #cruceta.mira::after { display: none; }
    #hud-emote { position: fixed; left: 50%; bottom: 84px; transform: translateX(-50%);
                 padding: 9px 18px; color: #fff3c4; font-family: ui-monospace, Consolas, monospace;
                 font-size: 12px; letter-spacing: 0.1em; white-space: nowrap; z-index: 17;
                 pointer-events: none; opacity: 0; transition: opacity 0.2s ease;
                 background: linear-gradient(180deg, rgba(24, 14, 46, 0.86), rgba(10, 6, 22, 0.72));
                 border: 1px solid rgba(255, 209, 102, 0.4);
                 box-shadow: 0 0 22px rgba(255, 95, 162, 0.18); }
    #hud-emote.visible { opacity: 1; }
    #vineta { position: fixed; inset: 0; pointer-events: none; z-index: 10;
              background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 52%, rgba(5, 2, 14, 0.46) 100%); }
    #aviso { position: fixed; left: 50%; top: 64%; transform: translateX(-50%); color: #ffe6b0;
             font-family: ui-monospace, Consolas, monospace; font-size: 14px; text-shadow: 0 1px 3px #000;
             padding: 7px 14px; border: 1px solid rgba(255, 209, 102, 0.28);
             background: rgba(12, 8, 24, 0.7); opacity: 0; transition: opacity 0.25s;
             z-index: 14; pointer-events: none; white-space: nowrap; }
    #aviso.visible { opacity: 1; }
    #hud-menu { position: fixed; right: 16px; bottom: 16px; z-index: 18; padding: 9px 15px;
                background: linear-gradient(180deg, rgba(19, 13, 38, 0.88), rgba(9, 7, 22, 0.72));
                border: 1px solid rgba(143, 252, 255, 0.28); color: #a9bfdd;
                font: inherit; font-size: 11px; letter-spacing: 0.16em; cursor: pointer; }
    #hud-menu:hover { border-color: #29e6ff; color: #b6f7ff; box-shadow: 0 0 20px rgba(41, 230, 255, 0.2); }
    #hud-objetivo.oculto, #cruceta.oculto, #aviso.oculto, #hud-menu.oculto { display: none; }
    #impacto { position: fixed; left: 50%; top: 50%; width: 30px; height: 30px; margin: -15px 0 0 -15px;
               z-index: 16; pointer-events: none; opacity: 0; }
    #impacto.visible { animation: golpe 0.2s ease-out; }
    #impacto span { position: absolute; width: 11px; height: 2px; background: #fff7d6;
                    box-shadow: 0 0 7px #ffd166; }
    #impacto span:nth-child(1) { left: 1px; top: 3px; transform: rotate(45deg); }
    #impacto span:nth-child(2) { right: 1px; top: 3px; transform: rotate(-45deg); }
    #impacto span:nth-child(3) { left: 1px; bottom: 3px; transform: rotate(-45deg); }
    #impacto span:nth-child(4) { right: 1px; bottom: 3px; transform: rotate(45deg); }
    @keyframes golpe {
      0% { opacity: 1; transform: scale(0.7); }
      100% { opacity: 0; transform: scale(1.5); }
    }
    #raton { position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%); color: #9db4d8;
             font-family: ui-monospace, Consolas, monospace; font-size: 12px; z-index: 13; pointer-events: none;
             text-shadow: 0 1px 2px #000; }
    .resultado h1 { color: #3df0a8; }
    .resultado.derrota h1 { color: #ff6b6b; }
    .resultado .datos { color: #d8e8ff; font-size: 14px; line-height: 1.8; }
    .resultado .parrafos { margin: 2px 0 18px; }
    .resultado .parrafos p { margin: 9px 0; line-height: 1.6; font-size: 14px; }
    .resultado .ranking { margin-top: 12px; border-top: 1px solid rgba(143, 252, 255, 0.16); padding-top: 9px;
                           text-align: left; }
    .resultado .ranking .titulo { color: #74e9ff; font-size: 10px; letter-spacing: 0.16em;
                                  margin-bottom: 5px; }
    .resultado .ranking .fila { display: flex; gap: 8px; font-size: 12px; padding: 2px 0;
                                color: #cfe2ff; }
    .resultado .ranking .puesto { color: #6d7fa4; width: 16px; }
    .resultado .ranking .quien { flex: 1; overflow: hidden; text-overflow: ellipsis;
                                 white-space: nowrap; }
    .resultado .ranking .puntos { color: #ffd166; }
    .resultado .desbloqueos { margin-top: 12px; padding-top: 10px; text-align: left;
                              border-top: 1px solid rgba(143, 252, 255, 0.16);
                              color: #cfe2ff; font-size: 12px; line-height: 1.55; }
    .resultado .desbloqueos.oculto { display: none; }
    .resultado .desbloqueos .progreso { color: #74e9ff; font-size: 11px; letter-spacing: 0.14em; }
    .resultado .desbloqueos .subida { color: #ffd166; margin-top: 4px; letter-spacing: 0.06em; }
    .resultado .desbloqueos .desbloqueo { color: #b6ff6a; margin-top: 3px; }
  `;
  document.head.appendChild(estilos);

  // --- Briefing ---
  const briefing = document.createElement('div');
  briefing.className = 'capa oculto';
  briefing.innerHTML = `
    <div class="panel">
      <div class="sistema"></div>
      <h1></h1>
      <div class="lineas"></div>
      <button type="button">Empezar</button>
      <div class="pista"></div>
    </div>`;
  document.body.appendChild(briefing);
  const bSistema = briefing.querySelector('.sistema');
  const bTitulo = briefing.querySelector('h1');
  const bLineas = briefing.querySelector('.lineas');
  const bBoton = briefing.querySelector('button');
  briefing.querySelector('.pista').textContent = CONTROLES;

  // --- HUD de partida ---
  const objetivoEl = document.createElement('div');
  objetivoEl.id = 'hud-objetivo';
  objetivoEl.innerHTML = `
    <div class="t"></div>
    <div class="o"></div>
    <div class="cron">0:00</div>
    <div id="hud-vida">
      <div class="etiqueta">VIDA</div>
      <div class="barra"><div class="relleno"></div></div>
    </div>`;
  document.body.appendChild(objetivoEl);
  const oTitulo = objetivoEl.querySelector('.t');
  const oTexto = objetivoEl.querySelector('.o');
  const oCron = objetivoEl.querySelector('.cron');
  const vidaRelleno = objetivoEl.querySelector('#hud-vida .relleno');

  // --- Marcador (solo misiones por puntos) ---
  const marcador = document.createElement('div');
  marcador.id = 'hud-marcador';
  marcador.className = 'oculto';
  marcador.innerHTML = `
    <div class="fila">
      <div class="lado"><span class="e">TÚ</span><span class="n jugador">0</span></div>
      <span class="guion">—</span>
      <div class="lado rival"><span class="e rival-e">RIVAL</span><span class="n rival-n">0</span></div>
    </div>
    <div class="meta"></div>`;
  document.body.appendChild(marcador);
  const mJugador = marcador.querySelector('.jugador');
  const mRival = marcador.querySelector('.rival-n');
  const mRivalEtiqueta = marcador.querySelector('.rival-e');
  const mMeta = marcador.querySelector('.meta');

  // --- Tabla de red (todos contra todos) ---
  const tabla = document.createElement('div');
  tabla.id = 'hud-tabla';
  tabla.className = 'oculto';
  document.body.appendChild(tabla);

  // --- Cuenta atrás ---
  const cuenta = document.createElement('div');
  cuenta.id = 'cuenta';
  cuenta.className = 'oculto';
  document.body.appendChild(cuenta);

  const cruceta = document.createElement('div');
  cruceta.id = 'cruceta';
  document.body.appendChild(cruceta);

  const vineta = document.createElement('div');
  vineta.id = 'vineta';
  document.body.appendChild(vineta);

  const emoteEl = document.createElement('div');
  emoteEl.id = 'hud-emote';
  document.body.appendChild(emoteEl);

  const impacto = document.createElement('div');
  impacto.id = 'impacto';
  impacto.innerHTML = '<span></span><span></span><span></span><span></span>';
  document.body.appendChild(impacto);
  let impactoTimer = 0;

  const aviso = document.createElement('div');
  aviso.id = 'aviso';
  document.body.appendChild(aviso);
  let avisoTimer = 0;

  const raton = document.createElement('div');
  raton.id = 'raton';
  raton.textContent = 'haz clic para capturar el ratón';
  document.body.appendChild(raton);

  const botonMenu = document.createElement('button');
  botonMenu.type = 'button';
  botonMenu.id = 'hud-menu';
  botonMenu.className = 'oculto';
  botonMenu.textContent = 'MENÚ';
  botonMenu.addEventListener('click', () => { if (alMenu) alMenu(); });
  document.body.appendChild(botonMenu);

  // --- Resultado / final ---
  const resultado = document.createElement('div');
  resultado.className = 'capa oculto';
  resultado.innerHTML = `
    <div class="panel resultado">
      <div class="sistema"></div>
      <h1></h1>
      <div class="parrafos"></div>
      <div class="datos"></div>
      <div class="ranking"></div>
      <div class="desbloqueos oculto"></div>
      <button type="button">Repetir</button>
    </div>`;
  document.body.appendChild(resultado);
  const rSistema = resultado.querySelector('.sistema');
  const rTitulo = resultado.querySelector('h1');
  const rParrafos = resultado.querySelector('.parrafos');
  const rDatos = resultado.querySelector('.datos');
  const rRanking = resultado.querySelector('.ranking');
  const rDesbloqueos = resultado.querySelector('.desbloqueos');
  const rBoton = resultado.querySelector('button');

  let alEmpezar = null;
  let alReiniciar = null;
  bBoton.addEventListener('click', () => { if (alEmpezar) alEmpezar(); });
  rBoton.addEventListener('click', () => { if (alReiniciar) alReiniciar(); });

  function formatearTiempo(seg) {
    const m = Math.floor(seg / 60);
    const s = Math.floor(seg % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  return {
    mostrarBriefing(guion, cb) {
      alEmpezar = cb;
      bSistema.textContent =
        guion.sistema ?? `ESTACIÓN RELÁMPAGO · MISIÓN ${guion.numero}`;
      bTitulo.textContent = guion.titulo;
      bBoton.textContent = guion.boton ?? 'Empezar';
      bLineas.innerHTML = '';
      // El diálogo de la misión se cuenta en la entrada cinematográfica; el
      // briefing resume el objetivo para que no se repita dos veces.
      const lineas = [...(guion.lineas ?? [])];
      if (!lineas.length && guion.objetivo) {
        lineas.push({ quien: 'OBJETIVO', texto: guion.objetivo });
      }
      for (const l of lineas) {
        const div = document.createElement('div');
        div.className = 'linea';
        const b = document.createElement('b');
        b.textContent = l.quien;
        const p = document.createElement('p');
        p.textContent = l.texto;
        div.append(b, p);
        bLineas.appendChild(div);
      }
      briefing.classList.remove('oculto');
    },
    ocultarBriefing() {
      briefing.classList.add('oculto');
    },
    ponerObjetivo(texto, titulo) {
      oTexto.textContent = texto;
      if (titulo) oTitulo.textContent = titulo;
    },
    actualizarTiempo(seg) {
      oCron.textContent = formatearTiempo(seg);
    },
    ponerVida(vida, max) {
      const p = Math.max(0, Math.min(1, vida / max));
      vidaRelleno.style.width = `${p * 100}%`;
      const c1 = p > 0.55 ? '#3df0a8' : p > 0.25 ? '#ffd166' : '#ff5a5a';
      const c2 = p > 0.55 ? '#b6ff6a' : p > 0.25 ? '#fff1a8' : '#ff9b7a';
      vidaRelleno.style.background = `linear-gradient(90deg, ${c1}, ${c2})`;
      vidaRelleno.style.boxShadow = `0 0 12px ${c1}88`;
    },
    marcarGolpe() {
      impacto.classList.remove('visible');
      void impacto.offsetWidth;
      impacto.classList.add('visible');
      clearTimeout(impactoTimer);
      impactoTimer = setTimeout(() => impacto.classList.remove('visible'), 220);
    },
    avisar(texto, ms = 2600) {
      aviso.textContent = texto;
      aviso.classList.add('visible');
      clearTimeout(avisoTimer);
      avisoTimer = setTimeout(() => aviso.classList.remove('visible'), ms);
    },
    ponerRatonVisible(visible) {
      raton.style.display = visible ? 'block' : 'none';
    },
    ponerMira(activo) {
      cruceta.classList.toggle('mira', !!activo);
    },
    mostrarCruceta(visible) {
      cruceta.classList.toggle('oculto', !visible);
    },
    mostrarEmote(texto) {
      emoteEl.textContent = texto;
      emoteEl.classList.add('visible');
    },
    ocultarEmote() {
      emoteEl.classList.remove('visible');
    },
    mostrarPartida() {
      objetivoEl.classList.remove('oculto');
      cruceta.classList.remove('oculto');
      botonMenu.classList.remove('oculto');
      raton.classList.remove('oculto');
    },
    ocultarPartida() {
      objetivoEl.classList.add('oculto');
      cruceta.classList.add('oculto');
      emoteEl.classList.remove('visible');
      aviso.classList.add('oculto');
      raton.classList.add('oculto');
      botonMenu.classList.add('oculto');
      marcador.classList.add('oculto');
      tabla.classList.add('oculto');
    },
    mostrarMarcador(jugador, rival, limite, etiquetaRival = 'RIVAL') {
      mJugador.textContent = String(jugador);
      mRival.textContent = String(rival);
      mRivalEtiqueta.textContent = etiquetaRival;
      mMeta.textContent = `PRIMERO A ${limite}`;
      marcador.classList.remove('oculto');
    },
    ponerMarcador(jugador, rival) {
      mJugador.textContent = String(jugador);
      mRival.textContent = String(rival);
    },
    ocultarMarcador() {
      marcador.classList.add('oculto');
    },
    mostrarTablaRed(jugadores = [], yoId = null) {
      tabla.innerHTML = '';
      const orden = [...jugadores].sort(
        (a, b) =>
          (b.puntos ?? 0) - (a.puntos ?? 0) ||
          (a.muertes ?? 0) - (b.muertes ?? 0) ||
          String(a.nombre).localeCompare(String(b.nombre))
      );
      orden.forEach((j, i) => {
        const fila = document.createElement('div');
        fila.className = `fila${String(j.id) === String(yoId) ? ' yo' : ''}`;
        const puesto = document.createElement('span');
        puesto.className = 'puesto';
        puesto.textContent = `${i + 1}.`;
        const quien = document.createElement('span');
        quien.className = 'quien';
        quien.textContent = j.nombre;
        const puntos = document.createElement('span');
        puntos.className = 'puntos';
        puntos.textContent = String(j.puntos ?? 0);
        fila.append(puesto, quien, puntos);
        tabla.appendChild(fila);
      });
      tabla.classList.remove('oculto');
    },
    ocultarTablaRed() {
      tabla.classList.add('oculto');
    },
    ponerCuentaAtras(texto) {
      cuenta.textContent = texto;
      cuenta.classList.remove('oculto');
    },
    ocultarCuentaAtras() {
      cuenta.classList.add('oculto');
    },
    mostrarResultado(def, cb) {
      alReiniciar = cb;
      rSistema.textContent = def.sistema;
      rTitulo.textContent = def.titulo;
      resultado.className = `capa resultado${def.clase ? ` ${def.clase}` : ''}`;
      rParrafos.innerHTML = '';
      for (const texto of def.parrafos ?? []) {
        const p = document.createElement('p');
        p.textContent = texto;
        rParrafos.appendChild(p);
      }
      rDatos.innerHTML = '';
      for (const [etiqueta, valor] of def.datos ?? []) {
        const d = document.createElement('div');
        d.textContent = `${etiqueta}: ${valor}`;
        rDatos.appendChild(d);
      }
      rRanking.innerHTML = '';
      if (def.clasificacion?.length) {
        const titulo = document.createElement('div');
        titulo.className = 'titulo';
        titulo.textContent = 'CLASIFICACIÓN DE LA PARTIDA';
        rRanking.appendChild(titulo);
        def.clasificacion.forEach((j, i) => {
          const fila = document.createElement('div');
          fila.className = 'fila';
          const puesto = document.createElement('span');
          puesto.className = 'puesto';
          puesto.textContent = `${i + 1}.`;
          const quien = document.createElement('span');
          quien.className = 'quien';
          quien.textContent = j.nombre;
          const puntos = document.createElement('span');
          puntos.className = 'puntos';
          puntos.textContent = `${j.puntos} pts`;
          fila.append(puesto, quien, puntos);
          rRanking.appendChild(fila);
        });
      }
      rDesbloqueos.innerHTML = '';
      if (def.progreso) {
        const p = def.progreso;
        rDesbloqueos.classList.remove('oculto');
        const cab = document.createElement('div');
        cab.className = 'progreso';
        cab.textContent = `PROGRESO · NIVEL ${p.nivel} · +${p.xpGanada} XP`;
        rDesbloqueos.appendChild(cab);
        if (p.subioNivel) {
          const subida = document.createElement('div');
          subida.className = 'subida';
          subida.textContent = `¡SUBISTE DE NIVEL! · NIVEL ${p.nivelAntes} AL ${p.nivel}`;
          rDesbloqueos.appendChild(subida);
        } else if (p.maximo) {
          const maximo = document.createElement('div');
          maximo.className = 'subida';
          maximo.textContent = 'NIVEL MÁXIMO ALCANZADO';
          rDesbloqueos.appendChild(maximo);
        }
        for (const d of p.desbloqueos ?? []) {
          const linea = document.createElement('div');
          linea.className = 'desbloqueo';
          linea.textContent = `NUEVO CAMUFLAJE · ${d.nombre.toUpperCase()}: ${d.descripcion}`;
          rDesbloqueos.appendChild(linea);
        }
      } else {
        rDesbloqueos.classList.add('oculto');
      }
      rBoton.textContent = def.boton;
      resultado.classList.remove('oculto');
    },
    ocultarResultado() {
      resultado.classList.add('oculto');
    },
  };
}
