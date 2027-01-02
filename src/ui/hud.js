// HUD: briefing, objetivo, vida, marcador, cuenta atrás, avisos y pantalla final.
// Es DOM a resolución completa (el mundo va en 3D, el texto se lee).
import { CONTROLES } from '../historia/guion.js';
import { calcularNivel, obtenerCamuflaje, obtenerClase } from '../logic/progresion.js';
import { fondoCamuflaje, hex, inyectarTokens } from './estilo.js';

const INICIALES_CLASE = { asalto: 'AS', pesada: 'PE', explorador: 'EX' };

export function crearHUD({ alMenu = null } = {}) {
  inyectarTokens();
  const estilos = document.createElement('style');
  estilos.textContent = `
    .capa { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center;
            box-sizing: border-box; padding: 24px; color: var(--v-tinta); font-family: var(--v-mono);
            background: radial-gradient(ellipse at 50% 44%, rgba(9, 12, 32, 0.64), rgba(3, 4, 12, 0.93) 78%); }
    .capa.oculto { display: none; }
    .panel { position: relative; box-sizing: border-box; width: min(620px, 92vw); max-height: 90vh; overflow-y: auto;
             padding: 30px 34px 26px; border: 1px solid rgba(125, 239, 255, 0.32);
             background: linear-gradient(155deg, rgba(18, 17, 46, 0.97), rgba(7, 8, 22, 0.98));
             clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
             box-shadow: 0 24px 80px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.04); }
    .panel::before { content: ''; position: absolute; left: 0; top: 0; width: 112px; height: 3px;
                     background: linear-gradient(90deg, var(--v-cian), var(--v-ambar)); box-shadow: 0 0 14px var(--v-cian); }
    .sistema { display: inline-flex; align-items: center; gap: 9px; color: var(--v-cian); letter-spacing: 0.2em;
               font-size: 10px; text-transform: uppercase; }
    .sistema::before { content: ''; width: 6px; height: 6px; flex: 0 0 auto; background: var(--v-cian);
                       box-shadow: 0 0 10px var(--v-cian); transform: rotate(45deg); }
    .panel h1 { margin: 10px 0 16px; font-size: clamp(28px, 3.6vw, 40px); line-height: 1.08; letter-spacing: 0.04em;
                color: #d6fbff; text-shadow: 0 0 26px rgba(41, 230, 255, 0.32); }
    .lineas { display: flex; flex-direction: column; gap: 9px; }
    .linea { padding: 10px 14px; background: rgba(7, 10, 26, 0.58); border-left: 2px solid rgba(125, 239, 255, 0.5); }
    .linea b { display: block; color: var(--v-ambar); font-size: 10px; letter-spacing: 0.2em; }
    .linea p { margin: 5px 0 0; line-height: 1.6; font-size: 14px; color: #d3e4ff; }
    .panel-pie { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; margin-top: 22px; }
    .panel button { min-width: 230px; padding: 12px 26px; border: 1px solid #d6fdff; color: #03131b; cursor: pointer;
                    font: inherit; font-size: 14px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase;
                    background: linear-gradient(180deg, #b4fbff 0%, #58e6ff 45%, #22c8ea 100%);
                    clip-path: polygon(9px 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%, 0 9px);
                    box-shadow: 0 0 28px rgba(41, 230, 255, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.6);
                    transition: box-shadow 0.15s, transform 0.15s, filter 0.15s; }
    .panel button:hover { filter: brightness(1.08); transform: translateY(-1px); box-shadow: 0 0 38px rgba(41, 230, 255, 0.5); }
    .pista { color: #7f97bd; font-size: 10px; line-height: 1.55; letter-spacing: 0.02em; }

    /* --- Briefing tipo expediente ---------------------------------------- */
    .ayuda-panel:focus, .cfg-panel:focus, .pausa-panel:focus { outline: none; }
    .panel.panel-briefing { width: min(680px, 93vw); padding: 28px 32px 24px; }
    .panel-briefing .briefing-ficha { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
                                      gap: 8px; margin: 0 0 14px; }
    .panel-briefing .briefing-ficha.vacia { display: none; }
    .briefing-dato { padding: 9px 11px 10px; background: linear-gradient(160deg, rgba(14, 19, 45, 0.8), rgba(6, 8, 22, 0.7));
                     border: 1px solid rgba(125, 239, 255, 0.15); border-left: 2px solid var(--v-cian); }
    .briefing-dato.ancho { grid-column: 1 / -1; }
    .briefing-dato.acento { border-left-color: var(--v-ambar); }
    .briefing-dato span { display: block; color: var(--v-cian); font-size: 8px; font-weight: 700;
                          letter-spacing: 0.2em; text-transform: uppercase; }
    .briefing-dato.acento span { color: var(--v-ambar); }
    .briefing-dato b { display: block; margin-top: 4px; color: #eef8ff; font-size: 12px; font-weight: 600;
                       line-height: 1.45; letter-spacing: 0.03em; }
    .panel-briefing .lineas.vacio { display: none; }
    .panel-briefing .linea { padding: 9px 13px; }
    .briefing-consejo { margin-top: 12px; padding: 10px 13px 11px; background: rgba(255, 209, 102, 0.07);
                        border: 1px solid rgba(255, 209, 102, 0.2); border-left: 2px solid var(--v-ambar); }
    .briefing-consejo:empty { display: none; }
    .briefing-consejo b { display: block; color: var(--v-ambar); font-size: 8px; font-weight: 700;
                          letter-spacing: 0.22em; }
    .briefing-consejo p { margin: 4px 0 0; color: #d9e7ff; font-size: 12px; line-height: 1.55; }
    .briefing-dotacion { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 2px;
                         grid-column: 1 / -1; }
    .briefing-dotacion span { padding: 3px 7px; color: #bfe6ff; font-size: 8.5px; letter-spacing: 0.1em;
                              background: rgba(7, 10, 26, 0.7); border: 1px solid rgba(125, 239, 255, 0.16); }
    .briefing-dotacion span:first-child { color: #1a1206; background: var(--v-ambar); border-color: var(--v-ambar);
                                          font-weight: 700; }

    /* --- Objetivo (arriba a la izquierda) -------------------------------- */
    #hud-objetivo { position: fixed; top: 18px; left: 18px; z-index: 15; box-sizing: border-box;
                    width: min(330px, 36vw); padding: 11px 14px 12px; color: #eaf4ff; text-align: left;
                    font-family: var(--v-mono); text-shadow: 0 1px 3px #000;
                    background: linear-gradient(160deg, rgba(11, 15, 38, 0.86), rgba(6, 7, 20, 0.64));
                    border: 1px solid rgba(125, 239, 255, 0.22);
                    clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
                    box-shadow: inset 3px 0 0 rgba(125, 239, 255, 0.65); }
    #hud-objetivo .t { display: flex; align-items: center; gap: 7px; font-size: 9px; color: var(--v-cian);
                       letter-spacing: 0.2em; text-transform: uppercase; }
    #hud-objetivo .t::before { content: ''; width: 5px; height: 5px; background: var(--v-cian);
                               box-shadow: 0 0 8px var(--v-cian); transform: rotate(45deg); }
    #hud-objetivo .o { margin-top: 5px; font-size: 13px; line-height: 1.4; color: #f0f8ff; }
    #hud-objetivo .cron-fila { display: flex; align-items: baseline; justify-content: space-between;
                               margin-top: 8px; padding-top: 7px; border-top: 1px solid rgba(125, 239, 255, 0.14); }
    #hud-objetivo .cron-etiqueta { font-size: 8px; letter-spacing: 0.22em; color: #7f97bd; }
    #hud-objetivo .cron { font-size: 24px; line-height: 1; font-weight: 700; color: #c8f7ff;
                          letter-spacing: 0.06em; text-shadow: 0 0 14px rgba(41, 230, 255, 0.4); }
    #hud-objetivo.oculto, #hud-vida.oculto { display: none; }

    /* --- Vida (abajo a la izquierda) ------------------------------------- */
    #hud-vida { position: fixed; left: 18px; bottom: 18px; z-index: 15; box-sizing: border-box;
                width: min(310px, 34vw); padding: 11px 13px 10px; color: #eaf4ff;
                font-family: var(--v-mono); text-shadow: 0 1px 3px #000;
                background: linear-gradient(160deg, rgba(11, 15, 38, 0.88), rgba(6, 7, 20, 0.7));
                border: 1px solid rgba(125, 239, 255, 0.22);
                clip-path: polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
                box-shadow: inset 3px 0 0 var(--v-acento-clase, var(--v-cian)); }
    #hud-vida .vida-cabecera { display: flex; align-items: center; gap: 10px; }
    #hud-vida .vida-avatar { width: 34px; height: 34px; flex: 0 0 auto; display: grid; place-items: center;
                             font-size: 11px; font-weight: 800; letter-spacing: 0.04em; color: #06131c;
                             background: linear-gradient(160deg, var(--v-acento-clase, var(--v-cian)), #b6ff6a);
                             clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px));
                             box-shadow: 0 0 16px rgba(41, 230, 255, 0.28); }
    #hud-vida .vida-identidad { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    #hud-vida .vida-clase { font-size: 11px; font-weight: 700; letter-spacing: 0.16em; color: #f0f8ff; }
    #hud-vida .vida-camo { font-size: 8px; letter-spacing: 0.16em; color: #8fa9d3; text-transform: uppercase; }
    #hud-vida .vida-numero { display: flex; align-items: baseline; gap: 2px; }
    #hud-vida .vida-numero b { font-size: 23px; line-height: 1; color: #f4fcff; letter-spacing: 0.02em; }
    #hud-vida .vida-numero span { font-size: 10px; color: #8fa9d3; }
    #hud-vida .vida-numero.largo b { font-size: 16px; }
    #hud-vida .barra { position: relative; height: 11px; margin-top: 9px; overflow: hidden;
                       background: #0a0d20; border: 1px solid rgba(125, 239, 255, 0.24); }
    #hud-vida .barra::after { content: ''; position: absolute; inset: 0; pointer-events: none;
                              background: repeating-linear-gradient(90deg, transparent 0 22%, rgba(4, 6, 16, 0.55) 22% 23.2%); }
    #hud-vida .relleno { height: 100%; width: 100%; transition: width 0.16s ease-out, background 0.2s;
                         background: linear-gradient(90deg, #3df0a8, #b6ff6a); box-shadow: 0 0 12px rgba(61, 240, 168, 0.5); }
    #hud-vida .vida-pie { display: flex; justify-content: space-between; margin-top: 5px; font-size: 8px;
                          letter-spacing: 0.2em; color: #7f97bd; }
    #hud-vida .vida-estado { color: var(--v-verde); }
    #hud-vida.herida .vida-estado { color: var(--v-ambar); }
    #hud-vida.critica .vida-estado { color: var(--v-rojo); }

    /* --- Arma y munición (abajo a la derecha) ---------------------------- */
    #hud-arma { position: fixed; right: 18px; bottom: 62px; z-index: 15; box-sizing: border-box;
                width: min(252px, 36vw); padding: 11px 13px 10px; color: #eaf4ff; text-align: left;
                font-family: var(--v-mono); text-shadow: 0 1px 3px #000;
                background: linear-gradient(160deg, rgba(11, 15, 38, 0.88), rgba(6, 7, 20, 0.7));
                border: 1px solid rgba(125, 239, 255, 0.22);
                clip-path: polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
                box-shadow: inset 3px 0 0 var(--v-acento-arma, var(--v-ambar)); }
    #hud-arma.oculto { display: none; }
    #hud-arma .arma-cabecera { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    #hud-arma .arma-ranura { font-size: 8px; letter-spacing: 0.2em; color: var(--v-acento-arma, var(--v-ambar)); text-transform: uppercase; }
    #hud-arma .arma-tipo { font-size: 8px; letter-spacing: 0.1em; color: #7f97bd; text-transform: uppercase; text-align: right; }
    #hud-arma .arma-nombre { margin-top: 3px; font-size: 14px; font-weight: 700; letter-spacing: 0.1em; color: #f0f8ff; text-transform: uppercase; }
    #hud-arma .arma-municion { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 6px; }
    #hud-arma .arma-cifras { display: flex; align-items: baseline; gap: 4px; }
    #hud-arma .arma-cargador { font-size: 30px; line-height: 1; font-weight: 800; color: #c8f7ff; letter-spacing: 0.03em;
                               text-shadow: 0 0 14px rgba(41, 230, 255, 0.36); }
    #hud-arma .arma-reserva { font-size: 13px; color: #8fa9d3; }
    #hud-arma .arma-otra { font-size: 8px; letter-spacing: 0.1em; color: #8fa9d3; text-align: right; text-transform: uppercase; line-height: 1.45; }
    #hud-arma .arma-otra b { display: block; color: #b9d2f2; font-weight: 700; }
    #hud-arma.recargando .arma-cargador { color: var(--v-ambar); text-shadow: 0 0 14px rgba(255, 209, 102, 0.5); }
    #hud-arma .arma-barra { position: relative; height: 5px; margin-top: 8px; overflow: hidden; opacity: 0.25;
                            background: #0a0d20; border: 1px solid rgba(125, 239, 255, 0.2); transition: opacity 0.12s; }
    #hud-arma.recargando .arma-barra { opacity: 1; }
    #hud-arma .arma-relleno { height: 100%; width: 0%; background: linear-gradient(90deg, #ffd166, #ff9b5a);
                              box-shadow: 0 0 10px rgba(255, 179, 71, 0.6); transition: width 0.05s linear; }
    #hud-arma .arma-estado { display: flex; justify-content: space-between; margin-top: 5px; font-size: 8px;
                             letter-spacing: 0.18em; color: #7f97bd; }
    #hud-arma .arma-recarga { color: var(--v-ambar); opacity: 0; transition: opacity 0.12s; }
    #hud-arma.recargando .arma-recarga { opacity: 1; }

    /* --- Marcador y tabla (arriba a la derecha) -------------------------- */
    #hud-marcador { position: fixed; top: 18px; right: 18px; z-index: 15; min-width: 218px; box-sizing: border-box;
                    padding: 9px 18px 8px; color: #eaf4ff; font-family: var(--v-mono); text-align: center;
                    text-shadow: 0 1px 3px #000;
                    background: linear-gradient(160deg, rgba(20, 16, 44, 0.9), rgba(8, 7, 22, 0.7));
                    border: 1px solid rgba(255, 209, 102, 0.32);
                    clip-path: polygon(0 0, 100% 0, 100% calc(100% - 11px), calc(100% - 11px) 100%, 11px 100%, 0 calc(100% - 11px));
                    box-shadow: inset 0 2px 0 rgba(255, 209, 102, 0.55); }
    #hud-marcador.oculto { display: none; }
    #hud-marcador .fila { display: flex; align-items: center; justify-content: center; gap: 14px; }
    #hud-marcador .lado { display: flex; align-items: baseline; gap: 6px; }
    #hud-marcador .e { font-size: 9px; letter-spacing: 0.16em; color: #9db4d8; }
    #hud-marcador .n { font-size: 31px; line-height: 1; font-weight: 800; color: #c8f7ff;
                       text-shadow: 0 0 14px rgba(41, 230, 255, 0.42); }
    #hud-marcador .rival .n { color: #ffab8a; text-shadow: 0 0 14px rgba(255, 90, 60, 0.42); }
    #hud-marcador .guion { color: #6c5c8f; font-size: 18px; }
    #hud-marcador .meta { margin-top: 4px; font-size: 8px; letter-spacing: 0.2em; color: var(--v-ambar); }

    #hud-tabla { position: fixed; top: 112px; right: 18px; z-index: 15; width: 248px; box-sizing: border-box;
                 max-height: 44vh; overflow-y: auto;
                 padding: 10px 12px 9px; color: #eaf4ff; font-family: var(--v-mono); text-shadow: 0 1px 3px #000;
                 background: linear-gradient(160deg, rgba(11, 15, 38, 0.88), rgba(6, 7, 20, 0.68));
                 border: 1px solid rgba(125, 239, 255, 0.2);
                 clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%); }
    #hud-tabla.oculto { display: none; }
    #hud-tabla .tabla-titulo { margin-bottom: 5px; padding-bottom: 5px; border-bottom: 1px solid rgba(125, 239, 255, 0.14);
                               color: var(--v-cian); font-size: 8px; letter-spacing: 0.2em; }
    #hud-tabla .fila { display: flex; align-items: center; gap: 8px; padding: 4px 4px; font-size: 11px; }
    #hud-tabla .fila + .fila { border-top: 1px solid rgba(125, 239, 255, 0.07); }
    #hud-tabla .puesto { width: 16px; color: #7189b1; font-size: 9px; }
    #hud-tabla .quien { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #hud-tabla .puntos { color: var(--v-ambar); font-weight: 700; }
    #hud-tabla .fila.yo { background: rgba(125, 239, 255, 0.1); }
    #hud-tabla .fila.yo .quien { color: #9ffcff; }
    #hud-tabla .fila:first-child .puesto { color: var(--v-ambar); }
    #hud-tabla .equipo, .resultado .ranking .equipo,
    .resultado .equipo {
      padding: 1px 5px; font-size: 7.5px; font-weight: 700; letter-spacing: 0.08em; white-space: nowrap; }
    #hud-tabla .equipo.cian, .resultado .ranking .equipo.cian, .resultado .equipo.cian {
      color: #9ffcff; border: 1px solid rgba(125, 239, 255, 0.36); background: rgba(41, 230, 255, 0.12); }
    #hud-tabla .equipo.ambar, .resultado .ranking .equipo.ambar, .resultado .equipo.ambar {
      color: #ffc38a; border: 1px solid rgba(255, 154, 82, 0.42); background: rgba(255, 154, 82, 0.13); }
    #hud-tabla .puntos.equipo-total { color: #9ffcff; }

    /* --- Cuenta atrás ---------------------------------------------------- */
    #cuenta { position: fixed; inset: 0; z-index: 19; display: flex; align-items: center; justify-content: center;
              pointer-events: none; font-family: var(--v-mono); font-size: clamp(96px, 16vw, 168px); font-weight: 800;
              color: #d6fbff; text-shadow: 0 0 46px rgba(41, 230, 255, 0.7), 0 0 110px rgba(255, 95, 162, 0.35), 0 4px 8px #000;
              animation: latidoCuenta 0.9s ease-in-out infinite; }
    #cuenta.oculto { display: none; }
    @keyframes latidoCuenta { 50% { transform: scale(1.05); opacity: 0.86; } }

    /* --- Retícula -------------------------------------------------------- */
    #cruceta { position: fixed; left: 50%; top: 50%; z-index: 12; width: 26px; height: 26px;
               margin: -13px 0 0 -13px; pointer-events: none; opacity: 0.96;
               transition: transform 0.14s ease, opacity 0.14s ease; }
    #cruceta::before { content: ''; position: absolute; left: 50%; top: 50%; width: 4px; height: 4px;
                       margin: -2px 0 0 -2px; border-radius: 50%; background: #f2feff;
                       box-shadow: 0 0 8px var(--v-cian), 0 0 2px #fff; }
    #cruceta::after { content: ''; position: absolute; inset: 0;
                      background:
                        linear-gradient(#c8f7ff, #c8f7ff) 50% 0 / 2px 7px no-repeat,
                        linear-gradient(#c8f7ff, #c8f7ff) 50% 100% / 2px 7px no-repeat,
                        linear-gradient(#c8f7ff, #c8f7ff) 0 50% / 7px 2px no-repeat,
                        linear-gradient(#c8f7ff, #c8f7ff) 100% 50% / 7px 2px no-repeat;
                      filter: drop-shadow(0 0 4px rgba(41, 230, 255, 0.85)); }
    #cruceta.mira { transform: scale(0.72); }
    #cruceta.disparo { transform: scale(0.88); }
    #cruceta.mira.disparo { transform: scale(0.62); }
    #cruceta.disparo::before { background: #ffffff; box-shadow: 0 0 14px #ffffff, 0 0 24px var(--v-cian); }
    #cruceta.mira::before { background: #fff6d8; box-shadow: 0 0 10px var(--v-ambar); }
    #cruceta.mira::after { background:
                        linear-gradient(var(--v-ambar), var(--v-ambar)) 50% 0 / 2px 7px no-repeat,
                        linear-gradient(var(--v-ambar), var(--v-ambar)) 50% 100% / 2px 7px no-repeat,
                        linear-gradient(var(--v-ambar), var(--v-ambar)) 0 50% / 7px 2px no-repeat,
                        linear-gradient(var(--v-ambar), var(--v-ambar)) 100% 50% / 7px 2px no-repeat;
                      filter: drop-shadow(0 0 5px rgba(255, 209, 102, 0.9)); }
    #cruceta.golpe { transform: scale(1.22); }
    #cruceta.oculto { display: none; }

    /* --- Emote / avisos / ratón / menú ----------------------------------- */
    #hud-emote { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 17;
                 padding: 9px 18px; color: #fff3c4; font-family: var(--v-mono); font-size: 12px;
                 letter-spacing: 0.1em; white-space: nowrap; pointer-events: none; opacity: 0;
                 transition: opacity 0.2s ease;
                 background: linear-gradient(180deg, rgba(30, 18, 52, 0.9), rgba(10, 6, 22, 0.78));
                 border: 1px solid rgba(255, 209, 102, 0.44);
                 box-shadow: 0 0 26px rgba(255, 95, 162, 0.2);
                 clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px); }
    #hud-emote.visible { opacity: 1; }

    #aviso { position: fixed; left: 50%; top: 68%; transform: translateX(-50%); z-index: 14; pointer-events: none;
             padding: 8px 16px; color: #ffe9b8; font-family: var(--v-mono); font-size: 13px; letter-spacing: 0.04em;
             white-space: nowrap; opacity: 0; transition: opacity 0.22s ease, transform 0.22s ease;
             background: rgba(12, 9, 28, 0.82); border: 1px solid rgba(255, 209, 102, 0.32);
             border-left: 3px solid var(--v-ambar); text-shadow: 0 1px 3px #000; }
    #aviso.visible { opacity: 1; transform: translate(-50%, -4px); }
    #aviso.oculto { display: none; }

    #raton { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 13; pointer-events: none;
             padding: 5px 12px; color: #c4d7f5; font-family: var(--v-mono); font-size: 11px; letter-spacing: 0.1em;
             background: rgba(6, 8, 22, 0.62); border: 1px solid rgba(125, 239, 255, 0.18); text-shadow: 0 1px 2px #000; }
    #raton.oculto { display: none; }

    #hud-pistas { position: fixed; left: calc(50% + 14px); bottom: 62px; transform: translateX(-50%); z-index: 13;
                  display: flex; flex-wrap: wrap; justify-content: center; align-items: center;
                  column-gap: 10px; row-gap: 3px; pointer-events: none; max-width: calc(100vw - 660px);
                  padding: 5px 10px; color: #93abcf; font-family: var(--v-mono); font-size: 8px; letter-spacing: 0.08em;
                  background: rgba(6, 8, 22, 0.68); border: 1px solid rgba(125, 239, 255, 0.14);
                  transition: opacity 0.8s ease; }
    #hud-pistas span { white-space: nowrap; }
    #hud-pistas b { color: #d8fbff; font-weight: 700; }
    #hud-pistas.apagada { opacity: 0; }
    #hud-pistas.oculto { display: none; }

    #hud-menu { position: fixed; right: 18px; bottom: 18px; z-index: 18; padding: 9px 17px;
                background: linear-gradient(180deg, rgba(19, 15, 42, 0.9), rgba(8, 7, 22, 0.78));
                border: 1px solid rgba(125, 239, 255, 0.3); color: #a9c2e6; font-family: var(--v-mono);
                font-size: 11px; letter-spacing: 0.18em; cursor: pointer;
                clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
                transition: border-color 0.15s, color 0.15s, box-shadow 0.15s; }
    #hud-menu:hover { border-color: var(--v-cian); color: #d8fbff; box-shadow: 0 0 22px rgba(41, 230, 255, 0.22); }
    #hud-menu.oculto { display: none; }

    /* --- Viñeta, daño e impacto ------------------------------------------ */
    #vineta { position: fixed; inset: 0; pointer-events: none; z-index: 10;
              background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 54%, rgba(4, 2, 12, 0.44) 100%);
              transition: background 0.25s; }
    #vineta.peligro { background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 48%, rgba(120, 10, 18, 0.36) 100%);
                      animation: latidoPeligro 1.5s ease-in-out infinite; }
    @keyframes latidoPeligro { 50% { opacity: 0.62; } }
    #vineta.dano { animation: vinetaDano 0.5s ease-out; }
    @keyframes vinetaDano {
      0% { background: radial-gradient(ellipse at center, rgba(255, 60, 60, 0) 34%, rgba(255, 46, 46, 0.62) 100%); }
      100% { background: radial-gradient(ellipse at center, rgba(255, 60, 60, 0) 54%, rgba(4, 2, 12, 0.44) 100%); }
    }

    #impacto { position: fixed; left: 50%; top: 50%; z-index: 16; width: 34px; height: 34px;
               margin: -17px 0 0 -17px; pointer-events: none; opacity: 0; }
    #impacto.visible { animation: golpe 0.22s ease-out; }
    #impacto span { position: absolute; width: 11px; height: 2px; background: #fff7d6; box-shadow: 0 0 8px var(--v-ambar); }
    #impacto span:nth-child(1) { left: 2px; top: 6px; transform: rotate(45deg); }
    #impacto span:nth-child(2) { right: 2px; top: 6px; transform: rotate(-45deg); }
    #impacto span:nth-child(3) { left: 2px; bottom: 6px; transform: rotate(-45deg); }
    #impacto span:nth-child(4) { right: 2px; bottom: 6px; transform: rotate(45deg); }
    #impacto.baja span { background: #ff7b6a; box-shadow: 0 0 10px #ff3b30; }
    #impacto.baja.visible { animation: golpeBaja 0.34s ease-out; }
    @keyframes golpe { 0% { opacity: 1; transform: scale(0.65); } 100% { opacity: 0; transform: scale(1.45); } }
    @keyframes golpeBaja { 0% { opacity: 1; transform: scale(0.55) rotate(0deg); }
                           55% { opacity: 1; transform: scale(1.35) rotate(10deg); }
                           100% { opacity: 0; transform: scale(1.75) rotate(16deg); } }

    /* --- Resultado ------------------------------------------------------- */
    .panel.resultado { width: min(780px, 94vw); padding: 26px 30px 24px; }
    .resultado .r-cabecera { display: flex; align-items: center; gap: 16px; margin-bottom: 10px; }
    .resultado .r-medalla { width: 60px; height: 60px; flex: 0 0 auto; display: grid; place-items: center;
                            font-size: 9px; font-weight: 800; letter-spacing: 0.12em; color: #04121a; text-align: center;
                            background: linear-gradient(160deg, #9ffcff, #3df0a8);
                            clip-path: polygon(50% 0, 93% 24%, 93% 76%, 50% 100%, 7% 76%, 7% 24%);
                            filter: drop-shadow(0 0 18px rgba(61, 240, 168, 0.45)); }
    .resultado.derrota .r-medalla { background: linear-gradient(160deg, #ffb59b, #ff6b6b);
                                    filter: drop-shadow(0 0 18px rgba(255, 90, 90, 0.4)); }
    .resultado.epilogo .r-medalla { background: linear-gradient(160deg, #fff0b0, #ffb347);
                                    filter: drop-shadow(0 0 20px rgba(255, 179, 71, 0.5)); }
    .resultado h1 { margin: 2px 0 0; font-size: clamp(30px, 4vw, 46px); color: #7df2c4;
                    text-shadow: 0 0 28px rgba(61, 240, 168, 0.3); }
    .resultado.derrota h1 { color: #ff8585; text-shadow: 0 0 28px rgba(255, 90, 90, 0.3); }
    .resultado.epilogo h1 { color: #ffe08a; text-shadow: 0 0 28px rgba(255, 179, 71, 0.4); }
    .resultado .r-cuerpo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 268px); gap: 20px; align-items: start; }
    .resultado.sin-caja .r-cuerpo { grid-template-columns: 1fr; }
    .resultado.sin-caja .r-caja-der { display: none; }
    .resultado .r-izq { min-width: 0; }
    .resultado .parrafos { margin: 2px 0 14px; }
    .resultado .parrafos p { margin: 8px 0; line-height: 1.62; font-size: 13.5px; color: #d3e4ff; }
    .resultado .datos { display: grid; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 8px; margin-top: 10px; }
    .resultado .dato { padding: 8px 10px; background: rgba(7, 10, 26, 0.66); border: 1px solid rgba(125, 239, 255, 0.15);
                       border-left: 2px solid rgba(125, 239, 255, 0.55); }
    .resultado .dato span { display: block; font-size: 8px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--v-cian); }
    .resultado .dato b { display: block; margin-top: 3px; font-size: 14px; font-weight: 700; color: #f2faff; }
    .resultado .ranking { margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(125, 239, 255, 0.16); text-align: left; }
    .resultado .ranking .titulo { margin-bottom: 6px; color: var(--v-cian); font-size: 9px; letter-spacing: 0.2em; }
    .resultado .ranking .fila { display: flex; align-items: center; gap: 8px; padding: 5px 7px; font-size: 12px;
                                color: #cfe2ff; border-bottom: 1px solid rgba(125, 239, 255, 0.08); }
    .resultado .ranking .fila:nth-child(2) { background: linear-gradient(90deg, rgba(255, 209, 102, 0.14), transparent); }
    .resultado .ranking .puesto { width: 16px; color: #7189b1; font-size: 10px; }
    .resultado .ranking .quien { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .resultado .ranking .puntos { color: var(--v-ambar); font-weight: 700; }
    .resultado .ranking .podio { display: flex; align-items: flex-end; justify-content: center; gap: 10px;
                                  margin: 8px 0 14px; padding: 8px 6px 0; }
    .resultado .ranking .podio-puesto { flex: 1 1 0; max-width: 150px; min-width: 0; display: flex;
                                         flex-direction: column; align-items: center; text-align: center; }
    .resultado .ranking .podio-medalla { width: 30px; height: 30px; margin-bottom: 5px; border-radius: 50%;
                                          display: grid; place-items: center; font-size: 12px; font-weight: 800;
                                          color: #17130a; border: 2px solid rgba(255, 255, 255, 0.5);
                                          box-shadow: 0 0 18px rgba(255, 209, 102, 0.35); }
    .resultado .ranking .podio-nombre { max-width: 100%; overflow: hidden; text-overflow: ellipsis;
                                         white-space: nowrap; color: #f2faff; font-size: 12px; font-weight: 700; }
    .resultado .ranking .podio-puntos { margin-top: 1px; color: var(--v-ambar); font-size: 11px; font-weight: 700; }
    .resultado .ranking .podio-equipo { margin-top: 3px; }
    .resultado .ranking .podio-bloque { width: 100%; margin-top: 7px; border-radius: 7px 7px 0 0;
                                         display: grid; place-items: center; font-size: 18px; font-weight: 800;
                                         color: rgba(17, 15, 9, 0.72); border: 1px solid rgba(255, 255, 255, 0.28);
                                         border-bottom: 0; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45); }
    .resultado .ranking .podio-puesto.primero .podio-bloque { height: 78px;
      background: linear-gradient(180deg, #ffe89a, #ffc24a 55%, #c98a1c); }
    .resultado .ranking .podio-puesto.primero .podio-medalla {
      background: linear-gradient(160deg, #fff3b8, #ffc94d); color: #3a2704; }
    .resultado .ranking .podio-puesto.segundo .podio-bloque { height: 58px;
      background: linear-gradient(180deg, #eef4ff, #b9c7dd 55%, #7e8fa8); }
    .resultado .ranking .podio-puesto.segundo .podio-medalla {
      background: linear-gradient(160deg, #ffffff, #b8c7de); color: #263041; }
    .resultado .ranking .podio-puesto.tercero .podio-bloque { height: 44px;
      background: linear-gradient(180deg, #ffd0a6, #d98b55 55%, #9b5a2c); }
    .resultado .ranking .podio-puesto.tercero .podio-medalla {
      background: linear-gradient(160deg, #ffd6ad, #cc7e45); color: #3a1d08; }

    .resultado .r-caja-der { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
    .resultado .desbloqueos { padding: 14px 14px 13px; text-align: left; color: #d3e4ff; font-size: 11px; line-height: 1.5;
                              background: linear-gradient(160deg, rgba(14, 18, 44, 0.92), rgba(6, 8, 22, 0.86));
                              border: 1px solid rgba(125, 239, 255, 0.22);
                              clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px)); }
    .resultado .desbloqueos.oculto { display: none; }
    .resultado .desbloqueos .progreso { color: var(--v-cian); font-size: 10px; font-weight: 700; letter-spacing: 0.14em; }
    .resultado .progreso-barra { height: 8px; margin-top: 8px; overflow: hidden; background: #070a1c;
                                 border: 1px solid rgba(125, 239, 255, 0.22); }
    .resultado .progreso-relleno { height: 100%; width: 0; background: linear-gradient(90deg, #29e6ff, #7dffcf 50%, #ffd166);
                                   box-shadow: 0 0 14px rgba(41, 230, 255, 0.55);
                                   transition: width 1s cubic-bezier(0.2, 0.8, 0.2, 1); }
    .resultado .progreso-pie { display: flex; justify-content: space-between; margin-top: 5px; font-size: 9px;
                               letter-spacing: 0.08em; color: #7f97bd; }
    .resultado .desbloqueos .subida { margin-top: 10px; padding: 6px 9px; color: #1a1206; font-weight: 800;
                                      font-size: 10px; letter-spacing: 0.08em;
                                      background: linear-gradient(90deg, #ffd166, #ffb347); }
    .resultado .desbloqueos .desbloqueo { display: flex; align-items: center; gap: 10px; margin-top: 10px; padding: 8px;
                                          background: rgba(7, 10, 26, 0.72); border: 1px solid rgba(125, 239, 255, 0.2); }
    .resultado .desbloqueo-muestra { width: 46px; height: 46px; flex: 0 0 auto; border: 1px solid rgba(255, 255, 255, 0.24);
                                     box-shadow: inset 0 0 14px rgba(0, 0, 0, 0.3); }
    .resultado .desbloqueo-texto { min-width: 0; }
    .resultado .desbloqueo-texto span { display: block; font-size: 8px; letter-spacing: 0.16em; color: var(--v-ambar); }
    .resultado .desbloqueo-texto b { display: block; margin: 2px 0; font-size: 12px; color: #f2faff; letter-spacing: 0.08em; }
    .resultado .desbloqueo-texto small { display: block; font-size: 9px; line-height: 1.4; color: #91a9ce; }
    .resultado > button { margin-top: 18px; }
    /* Resultado de multijugador con podio 3D: panel a la izquierda y
       escenario de los operativos en la mitad derecha. */
    .capa.resultado.con-podio {
      justify-content: flex-start;
      align-items: center;
      padding: 18px 0 18px 3vw;
      background: linear-gradient(90deg, rgba(3, 5, 14, 0.9) 0%, rgba(3, 5, 14, 0.8) 34%,
                  rgba(3, 5, 14, 0.22) 55%, rgba(3, 5, 14, 0) 100%);
    }
    .capa.resultado.con-podio .panel.resultado {
      width: min(590px, 46vw);
      padding: 20px 22px 18px;
      max-height: 95vh;
      overflow-y: auto;
      background: linear-gradient(155deg, rgba(18, 17, 46, 0.94), rgba(7, 8, 22, 0.96));
    }
    .capa.resultado.con-podio .resultado h1 { font-size: clamp(26px, 3vw, 38px); }
    .capa.resultado.con-podio .resultado .r-caja-der { gap: 8px; }
    .capa.resultado.con-podio .resultado .ranking .podio { display: none; }
    .capa.resultado.con-podio .resultado .ranking .titulo:first-child { display: none; }
    .capa.resultado.con-podio .resultado .parrafos { margin-bottom: 8px; }
    .capa.resultado.con-podio .resultado .dato { padding: 6px 9px; }
    .capa.resultado.con-podio .resultado > button { margin-top: 12px; }
    @media (max-width: 980px) {
      .capa.resultado.con-podio {
        justify-content: center;
        padding: 24px;
        background: radial-gradient(ellipse at 50% 44%, rgba(9, 12, 32, 0.72), rgba(3, 4, 12, 0.94) 78%);
      }
      .capa.resultado.con-podio .panel.resultado { width: min(780px, 94vw); }
    }
    #hud-ejecucion {
      position: fixed; left: 50%; top: 21%; transform: translate(-50%, -50%) skewX(-8deg);
      z-index: 26; pointer-events: none; text-align: center; opacity: 0;
      transition: opacity 0.18s ease; font-family: var(--v-mono);
    }
    #hud-ejecucion.visible { opacity: 1; animation: ejec-pop 0.32s ease-out; }
    #hud-ejecucion span {
      display: block; font-size: 12px; font-weight: 800; letter-spacing: 0.42em;
      color: #ff7a66; text-shadow: 0 0 18px rgba(255, 90, 70, 0.85);
    }
    #hud-ejecucion b {
      display: block; margin-top: 4px; font-size: clamp(24px, 3.2vw, 42px); font-weight: 900;
      letter-spacing: 0.06em; color: #fff4ea;
      text-shadow: 0 0 26px rgba(255, 110, 80, 0.75), 0 2px 0 #421015;
    }
    @keyframes ejec-pop {
      0% { transform: translate(-50%, -50%) skewX(-8deg) scale(1.55); opacity: 0; }
      100% { transform: translate(-50%, -50%) skewX(-8deg) scale(1); opacity: 1; }
    }

    @media (max-width: 960px) {
      #hud-pistas { display: none; }
    }
    @media (max-width: 760px) {
      .resultado .r-cuerpo { grid-template-columns: 1fr; }
      .resultado.sin-caja .r-caja-der { display: none; }
      #hud-objetivo { width: min(280px, 48vw); }
      #hud-vida { width: min(270px, 46vw); }
    }
  `;
  document.head.appendChild(estilos);

  // --- Briefing ---
  const briefing = document.createElement('div');
  briefing.className = 'capa oculto';
  briefing.innerHTML = `
    <div class="panel panel-briefing">
      <div class="sistema"></div>
      <h1></h1>
      <div class="briefing-ficha"></div>
      <div class="lineas"></div>
      <div class="briefing-consejo"></div>
      <div class="panel-pie">
        <button type="button">Empezar</button>
        <div class="pista"></div>
      </div>
    </div>`;
  document.body.appendChild(briefing);
  const bSistema = briefing.querySelector('.sistema');
  const bTitulo = briefing.querySelector('h1');
  const bFicha = briefing.querySelector('.briefing-ficha');
  const bLineas = briefing.querySelector('.lineas');
  const bConsejo = briefing.querySelector('.briefing-consejo');
  const bBoton = briefing.querySelector('button');
  briefing.querySelector('.pista').textContent = CONTROLES;

  // --- HUD de partida ---
  const objetivoEl = document.createElement('div');
  objetivoEl.id = 'hud-objetivo';
  objetivoEl.innerHTML = `
    <div class="t"></div>
    <div class="o"></div>
    <div class="cron-fila"><span class="cron-etiqueta">TIEMPO</span><div class="cron">0:00</div></div>`;
  document.body.appendChild(objetivoEl);
  const oTitulo = objetivoEl.querySelector('.t');
  const oTexto = objetivoEl.querySelector('.o');
  const oCron = objetivoEl.querySelector('.cron');

  // Vida / identidad del operativo, abajo a la izquierda.
  const vidaEl = document.createElement('div');
  vidaEl.id = 'hud-vida';
  vidaEl.innerHTML = `
    <div class="vida-cabecera">
      <div class="vida-avatar"><span class="vida-iniciales">AS</span></div>
      <div class="vida-identidad">
        <span class="vida-clase">ASALTO</span>
        <span class="vida-camo">CHISPA</span>
      </div>
      <div class="vida-numero"><b class="vida-actual">100</b><span class="vida-max">/100</span></div>
    </div>
    <div class="barra"><div class="relleno"></div></div>
    <div class="vida-pie"><span>VIDA</span><span class="vida-estado">ESTABLE</span></div>`;
  document.body.appendChild(vidaEl);
  const vidaRelleno = vidaEl.querySelector('.relleno');
  const vidaActual = vidaEl.querySelector('.vida-actual');
  const vidaMaxEl = vidaEl.querySelector('.vida-max');
  const vidaNumero = vidaEl.querySelector('.vida-numero');
  const vidaEstado = vidaEl.querySelector('.vida-estado');
  const vidaClase = vidaEl.querySelector('.vida-clase');
  const vidaCamo = vidaEl.querySelector('.vida-camo');
  const vidaIniciales = vidaEl.querySelector('.vida-iniciales');

  // Arma activa, munición del cargador y progreso de recarga.
  const armaEl = document.createElement('div');
  armaEl.id = 'hud-arma';
  armaEl.className = 'oculto';
  armaEl.innerHTML = `
    <div class="arma-cabecera"><span class="arma-ranura">PRIMARIA</span><span class="arma-tipo"></span></div>
    <div class="arma-nombre"></div>
    <div class="arma-municion">
      <div class="arma-cifras"><span class="arma-cargador">30</span><span class="arma-reserva">/ 30</span></div>
      <div class="arma-otra"></div>
    </div>
    <div class="arma-barra"><div class="arma-relleno"></div></div>
    <div class="arma-estado"><span class="arma-estado-texto">CARGADOR</span><span class="arma-recarga">RECARGANDO</span></div>`;
  document.body.appendChild(armaEl);
  const armaRanuraEl = armaEl.querySelector('.arma-ranura');
  const armaTipoEl = armaEl.querySelector('.arma-tipo');
  const armaNombreEl = armaEl.querySelector('.arma-nombre');
  const armaCargadorEl = armaEl.querySelector('.arma-cargador');
  const armaReservaEl = armaEl.querySelector('.arma-reserva');
  const armaOtraEl = armaEl.querySelector('.arma-otra');
  const armaRelleno = armaEl.querySelector('.arma-relleno');

  // --- Marcador (solo misiones por puntos) ---
  const marcador = document.createElement('div');
  marcador.id = 'hud-marcador';
  marcador.className = 'oculto';
  marcador.innerHTML = `
    <div class="fila">
      <div class="lado"><span class="e jugador-e">TÚ</span><span class="n jugador">0</span></div>
      <span class="guion">:</span>
      <div class="lado rival"><span class="e rival-e">RIVAL</span><span class="n rival-n">0</span></div>
    </div>
    <div class="meta"></div>`;
  document.body.appendChild(marcador);
  const mJugador = marcador.querySelector('.jugador');
  const mJugadorEtiqueta = marcador.querySelector('.jugador-e');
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

  // Aviso grande de ejecución cuerpo a cuerpo.
  const ejecucionAviso = document.createElement('div');
  ejecucionAviso.id = 'hud-ejecucion';
  ejecucionAviso.innerHTML = '<span>EJECUCIÓN</span><b></b>';
  document.body.appendChild(ejecucionAviso);
  let ejecucionTimer = 0;

  const impacto = document.createElement('div');
  impacto.id = 'impacto';
  impacto.innerHTML = '<span></span><span></span><span></span><span></span>';
  document.body.appendChild(impacto);
  let impactoTimer = 0;
  let disparoTimer = 0;

  const aviso = document.createElement('div');
  aviso.id = 'aviso';
  document.body.appendChild(aviso);
  let avisoTimer = 0;

  const raton = document.createElement('div');
  raton.id = 'raton';
  raton.textContent = 'haz clic para capturar el ratón';
  document.body.appendChild(raton);

  // Pistas contextuales: aparecen al desplegar y se apagan solas.
  const pistas = document.createElement('div');
  pistas.id = 'hud-pistas';
  pistas.innerHTML = `
    <span><b>WASD</b> MOVER</span>
    <span><b>ESPACIO</b> SALTAR</span>
    <span><b>Q</b> DESLIZAR</span>
    <span><b>CLIC DER.</b> APUNTAR</span>
    <span><b>E</b> HABILIDAD</span>
    <span><b>R</b> RECARGAR</span>
    <span><b>X</b> CAMBIAR ARMA</span>
    <span><b>1-4</b> GESTOS</span>`;
  document.body.appendChild(pistas);
  let pistasTimer = 0;

  const botonMenu = document.createElement('button');
  botonMenu.type = 'button';
  botonMenu.id = 'hud-menu';
  botonMenu.className = 'oculto';
  botonMenu.textContent = 'MENÚ';
  botonMenu.title = 'Pausa (Esc)';
  botonMenu.addEventListener('click', () => { if (alMenu) alMenu(); });
  document.body.appendChild(botonMenu);

  // --- Resultado / final ---
  const resultado = document.createElement('div');
  resultado.className = 'capa oculto';
  resultado.innerHTML = `
    <div class="panel resultado">
      <div class="r-cabecera">
        <div class="r-medalla"><span></span></div>
        <div class="r-titulos">
          <div class="sistema"></div>
          <h1></h1>
        </div>
      </div>
      <div class="r-cuerpo">
        <div class="r-izq">
          <div class="parrafos"></div>
          <div class="datos"></div>
          <div class="ranking"></div>
        </div>
        <div class="r-caja-der">
          <div class="desbloqueos oculto"></div>
        </div>
      </div>
      <button type="button">Repetir</button>
    </div>`;
  document.body.appendChild(resultado);
  const rPanel = resultado.querySelector('.resultado');
  const rMedalla = resultado.querySelector('.r-medalla span');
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

  function pintarEstadoVida(p) {
    vidaEl.classList.toggle('herida', p <= 0.55 && p > 0.25);
    vidaEl.classList.toggle('critica', p <= 0.25);
    vineta.classList.toggle('peligro', p <= 0.25 && p > 0);
    vidaEstado.textContent = p > 0.55 ? 'ESTABLE' : p > 0.25 ? 'HERIDO' : 'CRÍTICO';
  }

  return {
    mostrarBriefing(guion, cb) {
      alEmpezar = cb;
      bSistema.textContent =
        guion.sistema ?? `IRON VEIL · MISIÓN ${guion.numero}`;
      bTitulo.textContent = guion.titulo;
      bBoton.textContent = guion.boton ?? 'Empezar';
      bLineas.innerHTML = '';
      bFicha.innerHTML = '';
      bConsejo.innerHTML = '';
      const ficha = Array.isArray(guion.ficha) ? guion.ficha.filter((d) => d && d[1]) : [];
      for (const dato of ficha) {
        const [etiqueta, valor, estilo] = dato;
        const div = document.createElement('div');
        div.className = `briefing-dato${estilo === 'ancho' ? ' ancho' : ''}${estilo === 'acento' ? ' acento' : ''}`;
        const span = document.createElement('span');
        span.textContent = etiqueta;
        const b = document.createElement('b');
        b.textContent = valor;
        div.append(span, b);
        bFicha.appendChild(div);
      }
      bFicha.classList.toggle('vacia', ficha.length === 0);
      const dotacion = guion.dotacion;
      if (dotacion && typeof dotacion === 'object') {
        const fila = document.createElement('div');
        fila.className = 'briefing-dotacion';
        const piezas = [
          dotacion.clase,
          dotacion.primaria,
          dotacion.secundaria,
          dotacion.habilidad ? `Habilidad: ${dotacion.habilidad}` : null,
        ].filter(Boolean);
        for (const texto of piezas) {
          const chip = document.createElement('span');
          chip.textContent = texto;
          fila.appendChild(chip);
        }
        bFicha.appendChild(fila);
      }
      // El diálogo de la misión se cuenta en la entrada cinematográfica; el
      // briefing resume el objetivo para que no se repita dos veces.
      const lineas = [...(guion.lineas ?? [])];
      if (!lineas.length && !ficha.length && guion.objetivo) {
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
      bLineas.classList.toggle('vacio', lineas.length === 0);
      const consejos = Array.isArray(guion.consejos)
        ? guion.consejos
        : guion.consejo
          ? [guion.consejo]
          : [];
      if (consejos.length) {
        const titulo = document.createElement('b');
        titulo.textContent = 'CONSEJO DE CAMPO';
        bConsejo.appendChild(titulo);
        for (const texto of consejos) {
          const p = document.createElement('p');
          p.textContent = texto;
          bConsejo.appendChild(p);
        }
      }
      briefing.classList.remove('oculto');
    },
    ocultarBriefing() {
      briefing.classList.add('oculto');
    },
    ponerPerfil(perfil = {}) {
      const clase = obtenerClase(perfil.clase);
      const camo = obtenerCamuflaje(perfil.camuflaje);
      vidaClase.textContent = clase.nombre.toUpperCase();
      vidaCamo.textContent = camo.nombre.toUpperCase();
      vidaIniciales.textContent = INICIALES_CLASE[clase.id] ?? clase.nombre.slice(0, 2).toUpperCase();
      vidaEl.style.setProperty('--v-acento-clase', hex(camo.acento));
    },
    ponerArma({ nombre = '—', tipo = '', ranura = 'primaria', otra = '', acento = null, municion = null } = {}) {
      armaNombreEl.textContent = String(nombre).toUpperCase();
      armaTipoEl.textContent = String(tipo).toUpperCase();
      armaRanuraEl.textContent = ranura === 'secundaria' ? 'SECUNDARIA' : 'PRIMARIA';
      armaOtraEl.innerHTML = '';
      const tecla = document.createElement('b');
      tecla.textContent = 'X · CAMBIAR';
      const otraEl = document.createElement('span');
      otraEl.textContent = String(otra).toUpperCase();
      armaOtraEl.append(tecla, otraEl);
      if (acento != null) armaEl.style.setProperty('--v-acento-arma', hex(acento));
      if (municion) {
        armaCargadorEl.textContent = String(municion.enCargador);
        armaReservaEl.textContent = `/ ${municion.capacidad}`;
        armaEl.dataset.arma = String(nombre);
        armaEl.dataset.municion = `${municion.enCargador}/${municion.capacidad}`;
      }
    },
    ponerRecarga(activa = false, progreso = 0) {
      armaEl.classList.toggle('recargando', !!activa);
      const p = Math.max(0, Math.min(1, Number(progreso) || 0));
      armaRelleno.style.width = `${Math.round(p * 100)}%`;
    },
    ponerObjetivo(texto, titulo) {
      oTexto.textContent = texto;
      if (titulo) oTitulo.textContent = titulo;
    },
    actualizarTiempo(seg) {
      oCron.textContent = formatearTiempo(seg);
    },
    ponerVida(vida, max) {
      const maxSeguro = Math.max(1, Number(max) || 1);
      const p = Math.max(0, Math.min(1, (Number(vida) || 0) / maxSeguro));
      vidaRelleno.style.width = `${p * 100}%`;
      const c1 = p > 0.55 ? '#3df0a8' : p > 0.25 ? '#ffd166' : '#ff5a5a';
      const c2 = p > 0.55 ? '#b6ff6a' : p > 0.25 ? '#fff1a8' : '#ff9b7a';
      vidaRelleno.style.background = `linear-gradient(90deg, ${c1}, ${c2})`;
      vidaRelleno.style.boxShadow = `0 0 12px ${c1}88`;
      vidaActual.textContent = String(Math.max(0, Math.round((Number(vida) || 0) * 10) / 10));
      vidaMaxEl.textContent = `/${Math.round(maxSeguro)}`;
      vidaNumero.classList.toggle('largo', String(Math.round(maxSeguro)).length >= 4);
      pintarEstadoVida(p);
    },
    marcarGolpe(baja = false) {
      impacto.classList.remove('visible', 'baja');
      void impacto.offsetWidth;
      if (baja) impacto.classList.add('baja');
      impacto.classList.add('visible');
      cruceta.classList.remove('golpe');
      void cruceta.offsetWidth;
      if (baja) cruceta.classList.add('golpe');
      clearTimeout(impactoTimer);
      impactoTimer = setTimeout(() => {
        impacto.classList.remove('visible', 'baja');
        cruceta.classList.remove('golpe');
      }, baja ? 340 : 230);
    },
    pulsoDisparo() {
      cruceta.classList.add('disparo');
      clearTimeout(disparoTimer);
      disparoTimer = setTimeout(() => cruceta.classList.remove('disparo'), 70);
    },
    marcarDano() {
      vineta.classList.remove('dano');
      void vineta.offsetWidth;
      vineta.classList.add('dano');
    },
    mostrarEjecucion(nombre) {
      const b = ejecucionAviso.querySelector('b');
      if (b) b.textContent = nombre ? `EJECUCIÓN · ${nombre}` : 'EJECUCIÓN';
      ejecucionAviso.classList.remove('visible');
      void ejecucionAviso.offsetWidth;
      ejecucionAviso.classList.add('visible');
      clearTimeout(ejecucionTimer);
      ejecucionTimer = setTimeout(() => ejecucionAviso.classList.remove('visible'), 1700);
    },
    ocultarEjecucion() {
      clearTimeout(ejecucionTimer);
      ejecucionAviso.classList.remove('visible');
    },
    avisar(texto, ms = 2600) {
      aviso.textContent = texto;
      aviso.classList.add('visible');
      aviso.classList.remove('oculto');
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
      pistas.classList.add('oculto');
    },
    ocultarEmote() {
      emoteEl.classList.remove('visible');
    },
    mostrarPartida() {
      objetivoEl.classList.remove('oculto');
      vidaEl.classList.remove('oculto');
      armaEl.classList.remove('oculto');
      cruceta.classList.remove('oculto');
      botonMenu.classList.remove('oculto');
      raton.classList.remove('oculto');
      pistas.classList.remove('oculto', 'apagada');
      clearTimeout(pistasTimer);
      pistasTimer = setTimeout(() => pistas.classList.add('apagada'), 9000);
    },
    ocultarPartida() {
      objetivoEl.classList.add('oculto');
      vidaEl.classList.add('oculto');
      armaEl.classList.add('oculto');
      cruceta.classList.add('oculto');
      emoteEl.classList.remove('visible');
      aviso.classList.add('oculto');
      aviso.classList.remove('visible');
      raton.classList.add('oculto');
      botonMenu.classList.add('oculto');
      marcador.classList.add('oculto');
      tabla.classList.add('oculto');
      pistas.classList.add('oculto', 'apagada');
      clearTimeout(pistasTimer);
    },
    mostrarMarcador(jugador, rival, limite, etiquetaRival = 'RIVAL', etiquetaJugador = 'TÚ') {
      mJugador.textContent = String(jugador);
      mRival.textContent = String(rival);
      mJugadorEtiqueta.textContent = etiquetaJugador;
      mRivalEtiqueta.textContent = etiquetaRival;
      mMeta.textContent = `PRIMERO A ${limite}`;
      marcador.classList.remove('oculto');
    },
    ponerMarcador(jugador, rival, limite = null, etiquetaRival = null, etiquetaJugador = null) {
      mJugador.textContent = String(jugador);
      mRival.textContent = String(rival);
      if (limite != null) mMeta.textContent = `PRIMERO A ${limite}`;
      if (etiquetaRival != null) mRivalEtiqueta.textContent = String(etiquetaRival);
      if (etiquetaJugador != null) mJugadorEtiqueta.textContent = String(etiquetaJugador);
      marcador.classList.remove('oculto');
    },
    ocultarMarcador() {
      marcador.classList.add('oculto');
    },
    mostrarTablaRed(jugadores = [], yoId = null, opciones = {}) {
      const modo = opciones?.modo === 'equipos' ? 'equipos' : 'todos';
      tabla.innerHTML = '';
      const titulo = document.createElement('div');
      titulo.className = 'tabla-titulo';
      titulo.textContent =
        modo === 'equipos'
          ? 'TABLA · DUELO POR EQUIPOS'
          : opciones?.mapa === 'vecindario'
            ? 'TABLA · VECINDARIO'
            : 'TABLA · DISTRITO 09';
      tabla.appendChild(titulo);
      const orden = [...jugadores].sort(
        (a, b) =>
          (modo === 'equipos' ? (a.equipo ?? 0) - (b.equipo ?? 0) : 0) ||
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
        fila.append(puesto, quien);
        if (modo === 'equipos' && (j.equipo === 0 || j.equipo === 1)) {
          const equipo = document.createElement('span');
          equipo.className = `equipo ${j.equipo === 0 ? 'cian' : 'ambar'}`;
          equipo.textContent = j.equipo === 0 ? 'CIAN' : 'ÁMBAR';
          fila.appendChild(equipo);
        }
        const puntos = document.createElement('span');
        puntos.className = 'puntos';
        puntos.textContent = String(j.puntos ?? 0);
        fila.appendChild(puntos);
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
      const clase = def.clase ? ` ${def.clase}` : '';
      resultado.className = `capa resultado${clase}${def.conPodio ? ' con-podio' : ''}`;
      const conProgreso = !!def.progreso;
      rPanel.classList.toggle('sin-caja', !conProgreso);
      rMedalla.textContent =
        def.clase === 'derrota' ? 'DERROTA' : def.clase === 'epilogo' ? 'CAMPEÓN' : 'MISIÓN';
      rParrafos.innerHTML = '';
      for (const texto of def.parrafos ?? []) {
        const p = document.createElement('p');
        p.textContent = texto;
        rParrafos.appendChild(p);
      }
      rDatos.innerHTML = '';
      for (const [etiqueta, valor] of def.datos ?? []) {
        const d = document.createElement('div');
        d.className = 'dato';
        const s = document.createElement('span');
        s.textContent = etiqueta;
        const b = document.createElement('b');
        b.textContent = valor;
        d.append(s, b);
        rDatos.appendChild(d);
      }
      rRanking.innerHTML = '';
      if (def.clasificacion?.length) {
        const crearChipEquipo = (j) => {
          if (j.equipo !== 0 && j.equipo !== 1) return null;
          const equipo = document.createElement('span');
          equipo.className = `equipo ${j.equipo === 0 ? 'cian' : 'ambar'}`;
          equipo.textContent = j.equipo === 0 ? 'CIAN' : 'ÁMBAR';
          return equipo;
        };
        const filaRanking = (j, i) => {
          const fila = document.createElement('div');
          fila.className = 'fila';
          const puesto = document.createElement('span');
          puesto.className = 'puesto';
          puesto.textContent = `${i + 1}.`;
          const quien = document.createElement('span');
          quien.className = 'quien';
          quien.textContent = j.nombre;
          fila.append(puesto, quien);
          const chip = crearChipEquipo(j);
          if (chip) fila.appendChild(chip);
          const puntos = document.createElement('span');
          puntos.className = 'puntos';
          puntos.textContent = `${j.puntos} pts`;
          fila.append(puntos);
          return fila;
        };
        // Podio con los tres mejores de la partida: 2.º a la izquierda, 1.º en
        // el centro sobre el bloque más alto y 3.º a la derecha.
        const tituloPodio = document.createElement('div');
        tituloPodio.className = 'titulo';
        tituloPodio.textContent = 'PODIO · TOP 3 DE LA PARTIDA';
        rRanking.appendChild(tituloPodio);
        const podio = document.createElement('div');
        podio.className = 'podio';
        const podium = Array.isArray(def.podio) && def.podio.length ? def.podio : def.clasificacion;
        const top = podium.slice(0, 3);
        const orden = top.length >= 3 ? [1, 0, 2] : top.map((_, i) => i);
        const ordinales = ['1.º', '2.º', '3.º'];
        const clasesPodio = ['primero', 'segundo', 'tercero'];
        for (const i of orden) {
          const j = top[i];
          const puesto = document.createElement('div');
          puesto.className = `podio-puesto ${clasesPodio[i]}`;
          puesto.dataset.puesto = String(i + 1);
          const medalla = document.createElement('div');
          medalla.className = 'podio-medalla';
          medalla.textContent = `${i + 1}`;
          const nombre = document.createElement('div');
          nombre.className = 'podio-nombre';
          nombre.textContent = j.nombre;
          const puntos = document.createElement('div');
          puntos.className = 'podio-puntos';
          puntos.textContent = `${j.puntos} pts`;
          puesto.append(medalla, nombre, puntos);
          const chip = crearChipEquipo(j);
          if (chip) {
            chip.classList.add('podio-equipo');
            puesto.appendChild(chip);
          }
          const bloque = document.createElement('div');
          bloque.className = 'podio-bloque';
          bloque.textContent = ordinales[i];
          puesto.appendChild(bloque);
          podio.appendChild(puesto);
        }
        rRanking.appendChild(podio);

        const tituloLista = document.createElement('div');
        tituloLista.className = 'titulo';
        tituloLista.textContent = 'CLASIFICACIÓN DE LA PARTIDA';
        rRanking.appendChild(tituloLista);
        def.clasificacion.forEach((j, i) => {
          rRanking.appendChild(filaRanking(j, i));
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

        // Barra de XP animada hacia el progreso actual.
        const barra = document.createElement('div');
        barra.className = 'progreso-barra';
        const relleno = document.createElement('div');
        relleno.className = 'progreso-relleno';
        barra.appendChild(relleno);
        rDesbloqueos.appendChild(barra);
        const info = p.maximo
          ? { ...calcularNivel(p.xpTotal ?? 0), porcentaje: 1 }
          : calcularNivel(p.xpTotal ?? 0);
        const antes = calcularNivel(Math.max(0, (p.xpTotal ?? 0) - (p.xpGanada ?? 0)));
        const inicio = Math.round((antes.progreso ?? 0) * 100);
        const fin = p.maximo
          ? 100
          : Math.round(Math.max(0, Math.min(1, (p.xpNecesario ? (p.xpEnNivel ?? info.xpEnNivel) / p.xpNecesario : info.progreso))) * 100);
        relleno.style.width = `${p.subioNivel ? inicio : 0}%`;
        requestAnimationFrame(() => requestAnimationFrame(() => { relleno.style.width = `${fin}%`; }));
        const pie = document.createElement('div');
        pie.className = 'progreso-pie';
        const pieIzq = document.createElement('span');
        pieIzq.textContent = p.maximo ? 'NIVEL MÁXIMO' : `NIVEL ${p.nivel}`;
        const pieDer = document.createElement('span');
        pieDer.textContent = p.maximo ? `${p.xpTotal ?? 0} XP` : `${p.xpEnNivel ?? 0} / ${p.xpNecesario ?? 0} XP`;
        pie.append(pieIzq, pieDer);
        rDesbloqueos.appendChild(pie);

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
          const muestra = document.createElement('span');
          muestra.className = 'desbloqueo-muestra';
          muestra.style.background = fondoCamuflaje(d);
          const texto = document.createElement('div');
          texto.className = 'desbloqueo-texto';
          const etiqueta = document.createElement('span');
          etiqueta.textContent = 'NUEVO CAMUFLAJE · DESBLOQUEADO';
          const nombre = document.createElement('b');
          nombre.textContent = d.nombre.toUpperCase();
          const desc = document.createElement('small');
          desc.textContent = d.descripcion;
          texto.append(etiqueta, nombre, desc);
          linea.append(muestra, texto);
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
