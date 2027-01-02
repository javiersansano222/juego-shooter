// Pantallas de entrada: título, menú principal, multijugador y vestíbulo.
// DOM a resolución completa; el mundo sigue detrás en 3D.
import { nombreDeUnidad, normalizarCodigo, validarCodigo } from '../logic/salas.js';
import {
  CAMUFLAJES,
  CLASES,
  calcularNivel,
  camuflajeDesbloqueado,
  normalizarClase,
  obtenerCamuflaje,
  obtenerClase,
} from '../logic/progresion.js';
import { fondoCamuflaje, inyectarTokens } from './estilo.js';
import { armasDeClase } from '../logic/arsenal.js';
import { CALIDADES } from '../render/calidad.js';
import { MAPAS_RED, MAX_JUGADORES_RED, MODOS_RED, normalizarMapaRed, normalizarModoRed } from '../logic/modosRed.js';
import { VERSION } from '../version.js';

const RASGO_CLASE = {
  asalto: 'IMPULSO',
  pesada: 'ESCUDO CINÉTICO',
  explorador: 'PASO + PULSO',
};

function armasDeClaseTexto(claseId) {
  return Object.values(armasDeClase(claseId))
    .map((a) => a.nombre.toUpperCase())
    .join(' + ');
}

export function crearMenu(acciones = {}) {
  inyectarTokens();
  const estilos = document.createElement('style');
  estilos.textContent = `
    .menu { position: fixed; inset: 0; z-index: 40; overflow: hidden; color: var(--v-tinta);
            font-family: var(--v-mono); user-select: none;
            background: linear-gradient(90deg, rgba(5, 7, 20, 0.9) 0%, rgba(5, 7, 20, 0.56) 40%, rgba(5, 7, 20, 0.1) 68%, rgba(5, 7, 20, 0.26) 100%); }
    .menu.oculto { display: none; }
    .menu[data-pantalla="titulo"] {
      background:
        linear-gradient(90deg, rgba(4, 6, 18, 0.9) 0%, rgba(4, 6, 18, 0.68) 34%, rgba(4, 6, 18, 0.14) 62%, rgba(4, 6, 18, 0.04) 100%),
        linear-gradient(180deg, rgba(4, 6, 18, 0.4), transparent 30%, transparent 72%, rgba(4, 6, 18, 0.55)); }
    .menu[data-pantalla="principal"] {
      background:
        linear-gradient(90deg, rgba(4, 6, 18, 0.9) 0%, rgba(4, 6, 18, 0.66) 38%, rgba(4, 6, 18, 0.1) 62%, rgba(4, 6, 18, 0.08) 100%); }
    .menu[data-pantalla="multijugador"], .menu[data-pantalla="vestibulo"] {
      background:
        radial-gradient(ellipse at 50% 44%, rgba(9, 12, 32, 0.7) 0%, rgba(4, 5, 14, 0.93) 72%),
        linear-gradient(180deg, rgba(5, 8, 22, 0.6), rgba(4, 5, 14, 0.94)); }

    .menu-capa { display: none; position: absolute; inset: 0; box-sizing: border-box; }
    .menu-capa.activa { display: flex; animation: menuEntrada 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    @keyframes menuEntrada {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* --- Título ---------------------------------------------------------- */
    .menu-capa[data-pantalla="titulo"] {
      flex-direction: column; align-items: flex-start; justify-content: center;
      padding: 0 5vw 2vh 6vw; width: min(760px, 62vw); }
    .menu-kicker { display: inline-flex; align-items: center; gap: 12px; color: var(--v-cian);
                   font-size: 11px; letter-spacing: 0.3em; text-transform: uppercase;
                   text-shadow: 0 2px 12px rgba(0, 0, 0, 0.9); }
    .menu-kicker::before { content: ''; width: 26px; height: 2px; flex: 0 0 auto;
                           background: linear-gradient(90deg, var(--v-cian), rgba(125, 239, 255, 0.1));
                           box-shadow: 0 0 12px rgba(41, 230, 255, 0.6); }
    .menu-logo { margin: 18px 0 4px -4px; font-size: clamp(48px, 8.2vw, 116px); line-height: 0.82;
                 letter-spacing: 0.08em; font-weight: 800; color: #b6f7ff;
                 background: linear-gradient(180deg, #f4fdff 0%, #b6f7ff 42%, #5cc8ff 78%, #2f8cff 100%);
                 -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
                 filter: drop-shadow(0 0 34px rgba(41, 230, 255, 0.32)) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.65)); }
    .menu-lema { display: flex; align-items: center; gap: 14px; margin-top: 10px; color: var(--v-ambar);
                 font-size: 13px; letter-spacing: 0.4em; text-shadow: 0 2px 12px rgba(0, 0, 0, 0.9); }
    .menu-lema::after { content: ''; height: 1px; width: 132px;
                        background: linear-gradient(90deg, rgba(255, 209, 102, 0.85), transparent); }
    .menu-premisa { max-width: 540px; margin: 24px 0 0; padding-left: 16px; color: #d3e4ff;
                    line-height: 1.75; font-size: 14px; border-left: 2px solid rgba(125, 239, 255, 0.5);
                    text-shadow: 0 1px 10px rgba(0, 0, 0, 0.85); }
    .menu-mundo { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
    .menu-mundo span { padding: 5px 10px; font-size: 9px; letter-spacing: 0.16em; color: #b9d2f2;
                       background: rgba(10, 14, 34, 0.62); border: 1px solid rgba(125, 239, 255, 0.2);
                       clip-path: polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px)); }
    .menu-mundo span:first-child { color: #06131c; background: var(--v-ambar); border-color: var(--v-ambar); font-weight: 700; }
    .menu-botones { display: flex; flex-direction: column; gap: 12px; margin-top: 30px; width: min(350px, 80vw); }
    .menu-boton { position: relative; display: block; box-sizing: border-box; width: 100%; padding: 15px 22px;
                  background: linear-gradient(180deg, rgba(24, 20, 54, 0.92), rgba(9, 8, 26, 0.94));
                  border: 1px solid rgba(125, 239, 255, 0.3); color: #dff6ff; font: inherit; font-size: 14px;
                  letter-spacing: 0.14em; text-transform: uppercase; cursor: pointer; text-align: center;
                  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
                  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s, background 0.15s, color 0.15s; }
    .menu-boton:hover:not(:disabled) { border-color: var(--v-cian); color: #d8fbff; transform: translateY(-1px);
                                       box-shadow: 0 0 26px rgba(41, 230, 255, 0.22); }
    .menu-boton:active:not(:disabled) { transform: translateY(0); }
    .menu-boton:disabled { opacity: 0.58; cursor: default; }
    .menu-boton.principal { background: linear-gradient(180deg, #b4fbff 0%, #58e6ff 45%, #22c8ea 100%);
                            border-color: #d8fdff; color: #03131b; font-weight: 800;
                            box-shadow: 0 0 34px rgba(41, 230, 255, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.65); }
    .menu-boton.principal:hover:not(:disabled) { background: linear-gradient(180deg, #d9fdff 0%, #7deeff 45%, #3ad6f4 100%);
                                                 color: #03131b; box-shadow: 0 0 42px rgba(41, 230, 255, 0.52); }
    .menu-jugar { min-height: 58px; font-size: 17px; letter-spacing: 0.24em; padding-right: 54px; }
    .menu-jugar::after { content: '▸'; position: absolute; right: 22px; top: 50%; transform: translateY(-50%);
                         font-size: 20px; line-height: 1; }
    .menu-pie { display: flex; align-items: center; gap: 10px; margin-top: 28px; color: #5b7096;
                font-size: 10px; letter-spacing: 0.18em; }
    .menu-pie::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--v-verde);
                        box-shadow: 0 0 10px var(--v-verde); }

    /* --- Menú principal -------------------------------------------------- */
    .menu-capa[data-pantalla="principal"] {
      flex-direction: row; align-items: center; justify-content: space-between;
      gap: 30px; padding: 24px 40px 24px 5vw; overflow-y: auto; }
    .principal-col { flex: 1 1 auto; min-width: 0; max-width: 660px; display: flex; flex-direction: column; align-items: flex-start; }
    .menu-titulo { margin: 8px 0 4px; font-size: clamp(42px, 5.4vw, 70px); line-height: 0.95; font-weight: 800;
                   letter-spacing: 0.1em; color: #b6f7ff;
                   background: linear-gradient(180deg, #f2fdff, #9fe8ff 55%, #4fb4ff);
                   -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
                   filter: drop-shadow(0 0 24px rgba(41, 230, 255, 0.3)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.6)); }
    .menu-sub { color: #90abd4; font-size: 11px; letter-spacing: 0.22em; text-transform: uppercase;
                text-shadow: 0 1px 8px #000; }
    .menu-modos { width: min(520px, 100%); margin-top: 30px; gap: 16px; }
    .modo-opcion { display: flex; flex-direction: column; gap: 6px; }
    .modo-nota { color: #8ea7d0; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; padding-left: 6px; }
    .modo-nota::before { content: '› '; color: var(--v-cian); }
    .menu-boton.modo { display: flex; align-items: center; justify-content: flex-start; min-height: 94px;
                       width: 100%; padding: 0 26px 0 92px; font-size: clamp(21px, 2.1vw, 27px); font-weight: 800;
                       letter-spacing: 0.18em; text-align: left; overflow: hidden; }
    .menu-boton.modo::before { position: absolute; left: 24px; top: 50%; transform: translateY(-50%);
                               font-size: 30px; font-weight: 700; letter-spacing: 0.02em; opacity: 0.9; }
    .menu-boton.modo::after { position: absolute; right: 24px; top: 50%; transform: translateY(-50%);
                              font-size: 24px; opacity: 0.7; transition: transform 0.18s, opacity 0.18s; }
    .menu-boton.modo:hover:not(:disabled)::after { transform: translate(4px, -50%); opacity: 1; }
    .menu-campana { background: linear-gradient(115deg, rgba(18, 38, 74, 0.94), rgba(9, 10, 30, 0.94));
                    border-color: rgba(125, 239, 255, 0.36); box-shadow: inset 4px 0 0 var(--v-cian); }
    .menu-campana::before { content: '01'; color: rgba(125, 239, 255, 0.78); }
    .menu-campana::after { content: '▸'; color: var(--v-cian); }
    .menu-campana:hover:not(:disabled) { border-color: var(--v-cian); transform: translateX(5px);
                                         box-shadow: inset 4px 0 0 var(--v-cian), 0 0 34px rgba(41, 230, 255, 0.24); }
    .menu-multijugador { background: linear-gradient(115deg, rgba(62, 34, 32, 0.92), rgba(16, 10, 30, 0.94));
                         border-color: rgba(255, 154, 82, 0.42); box-shadow: inset 4px 0 0 var(--v-naranja); }
    .menu-multijugador::before { content: '02'; color: rgba(255, 178, 110, 0.85); }
    .menu-multijugador::after { content: '▸'; color: var(--v-naranja); }
    .menu-multijugador:hover:not(:disabled) { border-color: var(--v-naranja); color: #fff0dd; transform: translateX(5px);
                                              box-shadow: inset 4px 0 0 var(--v-naranja), 0 0 34px rgba(255, 154, 82, 0.24); }
    .menu-volver { align-self: flex-start; margin-top: 24px; padding: 9px 16px; background: rgba(8, 10, 26, 0.62);
                   border: 1px solid rgba(125, 239, 255, 0.18); color: #9db4d8; font: inherit; font-size: 11px;
                   letter-spacing: 0.14em; cursor: pointer; transition: color 0.15s, border-color 0.15s; }
    .menu-volver:hover { color: #c8f7ff; border-color: rgba(125, 239, 255, 0.55); }
    .menu-volver::before { content: '← '; opacity: 0.7; }
    .menu-utiles { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 24px; }
    .menu-utiles .menu-volver { margin-top: 0; }
    .menu-herramienta { padding: 9px 14px; background: rgba(8, 10, 26, 0.62);
                        border: 1px solid rgba(255, 209, 102, 0.26); color: #e8d5a6; font: inherit;
                        font-size: 11px; letter-spacing: 0.14em; cursor: pointer;
                        clip-path: polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px));
                        transition: color 0.15s, border-color 0.15s, box-shadow 0.15s, transform 0.15s; }
    .menu-herramienta:hover { color: #fff3cc; border-color: var(--v-ambar); transform: translateY(-1px);
                              box-shadow: 0 0 18px rgba(255, 209, 102, 0.16); }

    /* --- Opciones gráficas ----------------------------------------------- */
    .menu-graficos { width: min(520px, 100%); box-sizing: border-box; margin-top: 20px; padding: 11px 13px 10px;
                     background: linear-gradient(160deg, rgba(13, 17, 42, 0.8), rgba(7, 8, 22, 0.74));
                     border: 1px solid rgba(125, 239, 255, 0.16);
                     clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px)); }
    .menu-graficos .perfil-etiqueta { margin-bottom: 7px; }
    .menu-graficos-fila { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
    .menu-grafico { padding: 9px 8px; text-align: center; cursor: pointer; color: #cfe2ff; font: inherit;
                    font-size: 11px; font-weight: 700; letter-spacing: 0.16em;
                    background: linear-gradient(160deg, rgba(18, 24, 56, 0.92), rgba(8, 9, 24, 0.92));
                    border: 1px solid rgba(125, 239, 255, 0.2);
                    clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
                    transition: border-color 0.15s, background 0.15s, transform 0.15s, box-shadow 0.15s; }
    .menu-grafico:hover { border-color: rgba(125, 239, 255, 0.58); transform: translateY(-1px); }
    .menu-grafico.activa { border-color: var(--v-ambar); color: #fff0c4;
                           background: linear-gradient(160deg, rgba(58, 42, 22, 0.88), rgba(18, 12, 28, 0.92));
                           box-shadow: inset 0 0 0 1px rgba(255, 209, 102, 0.24), 0 0 18px rgba(255, 209, 102, 0.14); }
    .menu-graficos-nota { margin-top: 7px; color: #8199c1; font-size: 9px; line-height: 1.5; letter-spacing: 0.04em; }
    .menu-version { margin-top: 10px; color: #5b7096; font-size: 9px; letter-spacing: 0.18em; }

    /* --- Panel de perfil ------------------------------------------------- */
    .menu-perfil { flex: 0 0 auto; display: flex; flex-direction: column; gap: 10px;
                   width: clamp(390px, 34vw, 468px); align-self: center; }
    .perfil-bloque { position: relative; box-sizing: border-box; padding: 12px 14px;
                     background: linear-gradient(160deg, rgba(13, 17, 42, 0.9), rgba(7, 8, 22, 0.84));
                     border: 1px solid rgba(125, 239, 255, 0.2);
                     clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
                     box-shadow: 0 14px 38px rgba(0, 0, 0, 0.42); }
    .perfil-cabecera-bloque::before { content: ''; position: absolute; left: 0; top: 0; width: 88px; height: 2px;
                                      background: linear-gradient(90deg, var(--v-cian), var(--v-ambar)); }
    .perfil-cabecera { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
    .perfil-nivel { color: #f0f9ff; font-size: 17px; font-weight: 800; letter-spacing: 0.16em;
                    text-shadow: 0 0 18px rgba(125, 239, 255, 0.35); }
    .perfil-cabecera .perfil-xp { color: var(--v-ambar); font-size: 11px; letter-spacing: 0.12em; }
    .perfil-barra { position: relative; height: 6px; margin-top: 9px; overflow: hidden;
                    background: rgba(4, 6, 18, 0.88); border: 1px solid rgba(125, 239, 255, 0.16); }
    .perfil-relleno { height: 100%; width: 0; background: linear-gradient(90deg, #29e6ff, #7dffcf 48%, #ffd166);
                      box-shadow: 0 0 14px rgba(41, 230, 255, 0.5); transition: width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1); }

    /* Ventana transparente: detrás se ve al operativo real de la escena 3D. */
    .perfil-vitrina { position: relative; height: 172px; flex: 0 0 auto;
                      background: linear-gradient(180deg, rgba(5, 8, 22, 0.5) 0%, rgba(5, 8, 22, 0.06) 22%,
                                                  rgba(5, 8, 22, 0.02) 66%, rgba(5, 8, 22, 0.58) 100%); }
    .perfil-vitrina .v-esq { position: absolute; width: 16px; height: 16px; border: 2px solid rgba(125, 239, 255, 0.74); }
    .perfil-vitrina .v-esq.tl { left: 0; top: 0; border-right: 0; border-bottom: 0; }
    .perfil-vitrina .v-esq.tr { right: 0; top: 0; border-left: 0; border-bottom: 0; }
    .perfil-vitrina .v-esq.bl { left: 0; bottom: 0; border-right: 0; border-top: 0; }
    .perfil-vitrina .v-esq.br { right: 0; bottom: 0; border-left: 0; border-top: 0; }
    .vitrina-tag { position: absolute; left: 12px; top: 10px; display: inline-flex; align-items: center; gap: 7px;
                   padding: 4px 8px; font-size: 8px; letter-spacing: 0.18em; color: #c8f7ff;
                   background: rgba(5, 8, 22, 0.68); border: 1px solid rgba(125, 239, 255, 0.24); }
    .vitrina-tag::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: var(--v-verde);
                           box-shadow: 0 0 8px var(--v-verde); animation: latidoVivo 1.8s ease-in-out infinite; }
    @keyframes latidoVivo { 50% { opacity: 0.35; } }
    .vitrina-clase { position: absolute; left: 12px; bottom: 10px; color: #f2fbff; font-size: 13px; font-weight: 700;
                     letter-spacing: 0.18em; text-shadow: 0 2px 10px #000; }
    .vitrina-camo { position: absolute; right: 12px; bottom: 10px; color: var(--v-ambar); font-size: 9px;
                    letter-spacing: 0.16em; text-transform: uppercase; text-shadow: 0 2px 10px #000; }

    .perfil-etiqueta { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px;
                       color: var(--v-cian); font-size: 9px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; }
    .perfil-etiqueta .pista { color: #5f759c; font-weight: 400; letter-spacing: 0.12em; }
    .perfil-clases-fila { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .menu-clase { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; padding: 9px 9px 8px;
                  text-align: left; cursor: pointer; color: #cfe2ff; font: inherit;
                  background: linear-gradient(160deg, rgba(18, 24, 56, 0.92), rgba(8, 9, 24, 0.92));
                  border: 1px solid rgba(125, 239, 255, 0.16);
                  clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
                  transition: border-color 0.15s, background 0.15s, transform 0.15s, box-shadow 0.15s; }
    .menu-clase:hover { border-color: rgba(125, 239, 255, 0.58); transform: translateY(-2px); }
    .menu-clase.activa { border-color: var(--v-ambar);
                         background: linear-gradient(160deg, rgba(58, 42, 22, 0.88), rgba(18, 12, 28, 0.92));
                         box-shadow: inset 0 0 0 1px rgba(255, 209, 102, 0.24), 0 0 20px rgba(255, 209, 102, 0.14); }
    .clase-nombre { font-size: 11px; font-weight: 700; letter-spacing: 0.13em; color: #eaf4ff; }
    .menu-clase.activa .clase-nombre { color: #fff0c4; }
    .clase-vida { font-size: 9px; letter-spacing: 0.06em; color: #8fb0dc; }
    .clase-rasgo { font-size: 8px; letter-spacing: 0.08em; color: #60769f; text-transform: uppercase; }
    .menu-clase.activa .clase-rasgo { color: var(--v-ambar); }
    .clase-armas { margin-top: 2px; padding-top: 4px; border-top: 1px solid rgba(125, 239, 255, 0.12);
                   font-size: 7.5px; line-height: 1.4; letter-spacing: 0.04em; color: #7d97c2; text-transform: uppercase; }
    .menu-clase.activa .clase-armas { color: #e6d3a8; border-top-color: rgba(255, 209, 102, 0.24); }

    .perfil-camos-fila { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; }
    .menu-camuflaje { position: relative; display: flex; flex-direction: column; align-items: stretch; padding: 0;
                      overflow: hidden; cursor: pointer; color: #cfe2ff; font: inherit;
                      background: rgba(8, 10, 26, 0.9); border: 1px solid rgba(125, 239, 255, 0.14);
                      clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 0 100%);
                      transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s, opacity 0.15s; }
    .menu-camuflaje:hover:not(:disabled) { border-color: rgba(125, 239, 255, 0.62); transform: translateY(-2px); }
    .menu-camuflaje .muestra { display: block; width: 100%; height: 30px; flex: 0 0 auto;
                               border-bottom: 1px solid rgba(0, 0, 0, 0.55);
                               box-shadow: inset 0 0 14px rgba(0, 0, 0, 0.28); }
    .menu-camuflaje .nombre { padding: 4px 4px; font-size: 8px; letter-spacing: 0.05em; text-align: center;
                              text-transform: uppercase; color: #a9c3e8; white-space: nowrap; overflow: hidden;
                              text-overflow: ellipsis; }
    .menu-camuflaje.activa { border-color: var(--v-ambar);
                             box-shadow: 0 0 18px rgba(255, 209, 102, 0.22), inset 0 0 0 1px rgba(255, 209, 102, 0.35); }
    .menu-camuflaje.activa .nombre { color: #fff0c4; }
    .menu-camuflaje.activa::after { content: '✓'; position: absolute; left: 4px; top: 4px; width: 13px; height: 13px;
                                    display: grid; place-items: center; font-size: 8px; font-weight: 800; color: #1a1206;
                                    background: var(--v-ambar); border-radius: 50%; box-shadow: 0 0 8px rgba(255, 209, 102, 0.6); }
    .menu-camuflaje .requisito { position: absolute; right: 3px; top: 3px; padding: 1px 4px; font-size: 7px;
                                 font-weight: 700; letter-spacing: 0.05em; color: #0a0d1c; background: var(--v-ambar); }
    .menu-camuflaje:disabled { opacity: 0.48; cursor: default; filter: saturate(0.35); }
    .menu-camuflaje:disabled::after { content: '🔒'; position: absolute; left: 5px; top: 5px; font-size: 9px; opacity: 0.9; }
    .perfil-info { margin: 0; padding: 8px 11px; color: #a9c2e6; font-size: 9px; line-height: 1.55; letter-spacing: 0.03em;
                   background: linear-gradient(160deg, rgba(11, 15, 38, 0.86), rgba(6, 7, 20, 0.78));
                   border: 1px solid rgba(125, 239, 255, 0.16); border-left: 2px solid var(--v-ambar); }

    /* --- Multijugador y vestíbulo ---------------------------------------- */
    .menu-capa[data-pantalla="multijugador"], .menu-capa[data-pantalla="vestibulo"] {
      flex-direction: row; align-items: center; justify-content: center; gap: 32px;
      padding: 26px 5vw; overflow-y: auto; }
    .menu-col { display: flex; flex-direction: column; align-items: flex-start; width: min(460px, 48vw); min-width: 0; }
    .menu-col .menu-titulo { font-size: clamp(38px, 4.6vw, 58px); }
    .menu-campo { display: flex; flex-direction: column; gap: 7px; align-items: flex-start; width: 100%;
                  margin-top: 22px; color: var(--v-cian); font-size: 10px; letter-spacing: 0.18em; }
    .menu-campo input { box-sizing: border-box; width: 100%; padding: 12px 14px; color: #eef8ff; font: inherit;
                        font-size: 15px; letter-spacing: 0.14em; background: rgba(6, 9, 24, 0.88);
                        border: 1px solid rgba(125, 239, 255, 0.24); transition: border-color 0.15s, box-shadow 0.15s; }
    .menu-campo input::placeholder { color: #4d6389; }
    .menu-campo input:focus { outline: none; border-color: var(--v-cian); box-shadow: 0 0 20px rgba(41, 230, 255, 0.18); }
    .menu-campo.nombre input { text-transform: none; letter-spacing: 0.06em; }
    .menu-col .menu-botones { width: 100%; margin-top: 18px; gap: 10px; }
    .menu-sep { display: flex; align-items: center; gap: 12px; width: 100%; margin-top: 20px;
                color: #6c84ad; font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; }
    .menu-sep::before, .menu-sep::after { content: ''; height: 1px; flex: 1; background: rgba(125, 239, 255, 0.16); }
    .menu-fila { display: flex; gap: 10px; width: 100%; margin-top: 12px; }
    .menu-fila input { flex: 1; min-width: 0; padding: 13px 14px; background: rgba(6, 9, 24, 0.88);
                       border: 1px solid rgba(125, 239, 255, 0.24); color: #c8f7ff; font: inherit; font-size: 20px;
                       letter-spacing: 0.4em; text-align: center; text-transform: uppercase; }
    .menu-fila input:focus { outline: none; border-color: var(--v-cian); box-shadow: 0 0 20px rgba(41, 230, 255, 0.18); }
    .menu-fila .menu-boton { width: auto; flex: 0 0 auto; padding-left: 20px; padding-right: 20px; letter-spacing: 0.16em; }
    .menu-error { min-height: 16px; margin-top: 10px; color: #ff8f7a; font-size: 11px; letter-spacing: 0.06em; }
    .menu-ayuda { margin-top: 2px; max-width: 430px; color: #6f86ad; font-size: 10px; line-height: 1.6; }
    .menu-capa[data-pantalla="multijugador"] .menu-volver { margin-top: 18px; }

    .menu-ranking { box-sizing: border-box; width: min(440px, 42vw); max-height: calc(100vh - 52px); overflow-y: auto;
                    padding: 18px 18px 14px; text-align: left; background: linear-gradient(160deg, rgba(13, 17, 42, 0.92), rgba(6, 7, 20, 0.9));
                    border: 1px solid rgba(125, 239, 255, 0.2);
                    clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px)); }
    .menu-ranking::before { content: ''; display: block; width: 72px; height: 2px; margin-bottom: 10px;
                            background: linear-gradient(90deg, var(--v-ambar), rgba(255, 209, 102, 0.1)); }
    .menu-ranking-titulo { margin-bottom: 12px; color: var(--v-ambar); font-size: 11px; font-weight: 700; letter-spacing: 0.18em; }
    .menu-ranking-lista { list-style: none; margin: 0; padding: 0; counter-reset: ranking; }
    .menu-ranking-lista li { display: flex; align-items: center; gap: 10px; padding: 8px 8px; color: #cfe2ff;
                             font-size: 12px; border-bottom: 1px solid rgba(125, 239, 255, 0.09); }
    .menu-ranking-lista li:last-child { border-bottom: 0; }
    .menu-ranking-lista li:nth-child(1) { background: linear-gradient(90deg, rgba(255, 209, 102, 0.14), transparent);
                                          color: #fff3cc; }
    .menu-ranking-lista li:nth-child(1) .puesto { color: var(--v-ambar); }
    .menu-ranking-lista li.menu-ranking-vacio { display: block; padding: 10px 2px; color: #5c7196; font-size: 11px;
                                                border-bottom: 0; }
    .menu-ranking-lista .puesto { width: 20px; flex: 0 0 auto; color: #7189b1; font-size: 11px; }
    .menu-ranking-lista .quien { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .menu-ranking-lista .puntos { color: var(--v-ambar); font-weight: 700; font-size: 11px; }

    /* --- Vestíbulo ------------------------------------------------------- */
    .lobby-col { width: min(440px, 46vw); }
    .menu-codigo-grande { margin: 12px 0 4px; padding: 8px 16px 8px 22px; font-size: clamp(50px, 7vw, 82px);
                          font-weight: 800; letter-spacing: 0.26em; line-height: 1; color: #c8f7ff;
                          background: linear-gradient(180deg, rgba(13, 20, 46, 0.82), rgba(6, 8, 22, 0.6));
                          border: 1px solid rgba(125, 239, 255, 0.3);
                          text-shadow: 0 0 34px rgba(41, 230, 255, 0.45);
                          clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px)); }
    .menu-espera { margin-top: 10px; padding: 8px 12px; color: #8fa9d3; font-size: 10px; letter-spacing: 0.14em;
                   border: 1px dashed rgba(125, 239, 255, 0.24); }
    .menu-lista-col { width: min(420px, 42vw); }
    .menu-lista-titulo { margin-bottom: 10px; color: var(--v-cian); font-size: 10px; letter-spacing: 0.2em; }
    .menu-lista { list-style: none; width: 100%; box-sizing: border-box; margin: 0; padding: 0;
                  max-height: min(46vh, 392px); overflow-y: auto;
                  border: 1px solid rgba(125, 239, 255, 0.2);
                  background: linear-gradient(160deg, rgba(13, 17, 42, 0.9), rgba(6, 7, 20, 0.86));
                  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px)); }
    .menu-lista li { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 12px 14px;
                     border-bottom: 1px solid rgba(125, 239, 255, 0.1); font-size: 13px; text-align: left; }
    .menu-lista li:last-child { border-bottom: 0; }
    .menu-lista .quien { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .menu-lista .rol { padding: 2px 6px; font-size: 8px; letter-spacing: 0.12em; color: #1a1206; background: var(--v-ambar); }
    .menu-lista .estado { font-size: 8px; letter-spacing: 0.1em; color: #7189b1; }
    .menu-lista .estado.arena { color: var(--v-verde); }
    .menu-lista .yo { padding: 2px 6px; font-size: 8px; letter-spacing: 0.12em; color: #05131b; background: var(--v-cian); font-weight: 700; }
    .menu-lista .equipo { padding: 2px 6px; font-size: 8px; font-weight: 700; letter-spacing: 0.1em; }
    .menu-lista .equipo.cian { color: #9ffcff; border: 1px solid rgba(125, 239, 255, 0.38); background: rgba(41, 230, 255, 0.12); }
    .menu-lista .equipo.ambar { color: #ffc38a; border: 1px solid rgba(255, 154, 82, 0.42); background: rgba(255, 154, 82, 0.13); }
    .lobby-modo { width: 100%; margin-top: 16px; box-sizing: border-box; padding: 11px 12px 10px;
                  background: linear-gradient(160deg, rgba(13, 17, 42, 0.82), rgba(7, 8, 22, 0.78));
                  border: 1px solid rgba(125, 239, 255, 0.18);
                  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); }
    .lobby-modo .perfil-etiqueta { margin-bottom: 7px; }
    .lobby-modos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
    .lobby-modo-btn { padding: 9px 6px; cursor: pointer; font: inherit; font-size: 9px; font-weight: 700;
                      letter-spacing: 0.08em; color: #cfe2ff; text-align: center;
                      background: linear-gradient(160deg, rgba(18, 24, 56, 0.92), rgba(8, 9, 24, 0.92));
                      border: 1px solid rgba(125, 239, 255, 0.2);
                      clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px));
                      transition: border-color 0.15s, background 0.15s, color 0.15s, transform 0.15s; }
    .lobby-modo-btn:hover:not(:disabled) { border-color: rgba(125, 239, 255, 0.6); transform: translateY(-1px); }
    .lobby-modo-btn.activa { border-color: var(--v-ambar); color: #fff0c4;
                             background: linear-gradient(160deg, rgba(58, 42, 22, 0.88), rgba(18, 12, 28, 0.92));
                             box-shadow: inset 0 0 0 1px rgba(255, 209, 102, 0.24), 0 0 16px rgba(255, 209, 102, 0.13); }
    .lobby-modo-btn:disabled { cursor: default; opacity: 0.78; }
    .lobby-modo-btn.activa:disabled { opacity: 0.95; }
    .lobby-modo-nota { margin-top: 7px; color: #8199c1; font-size: 9px; line-height: 1.45; letter-spacing: 0.02em; }
    .lobby-capacidad { color: var(--v-ambar) !important; letter-spacing: 0.1em !important; }
    .lobby-nota { margin-top: 10px; color: #5f759c; font-size: 10px; line-height: 1.55; }
    .lobby-modo + .lobby-modo { margin-top: 10px; }
    .lobby-mapas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }

    @media (max-width: 1020px) {
      .menu-capa[data-pantalla="principal"] { gap: 20px; padding: 18px 24px 18px 4vw; }
      .menu-boton.modo { min-height: 82px; padding-left: 78px; font-size: 20px; }
      .menu-perfil { width: clamp(352px, 38vw, 420px); }
      .perfil-vitrina { height: 150px; }
    }
    @media (max-width: 860px) {
      .menu-capa[data-pantalla="titulo"] { width: 92vw; align-items: center; text-align: center; padding: 0 4vw; }
      .menu-capa[data-pantalla="titulo"] .menu-kicker, .menu-premisa { align-self: center; }
      .menu-capa[data-pantalla="titulo"] .menu-premisa { border-left: 0; border-top: 2px solid rgba(125, 239, 255, 0.5); padding: 14px 0 0; }
      .menu-capa[data-pantalla="principal"], .menu-capa[data-pantalla="multijugador"],
      .menu-capa[data-pantalla="vestibulo"] { flex-direction: column; align-items: center; justify-content: flex-start;
                                              gap: 20px; padding: 22px 5vw; }
      .principal-col, .menu-col, .menu-perfil, .menu-ranking, .lobby-col, .menu-lista-col { width: min(520px, 92vw); max-width: none; }
      .principal-col { align-items: center; text-align: center; }
      .principal-col .menu-modos { align-items: stretch; }
      .principal-col .menu-utiles { justify-content: center; }
      .perfil-vitrina { display: none; }
      .menu-capa[data-pantalla="multijugador"], .menu-capa[data-pantalla="vestibulo"] { align-items: center; }
    }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.className = 'menu';
  raiz.innerHTML = `
    <section class="menu-capa" data-pantalla="titulo">
      <div class="menu-kicker">SECTOR 09 · MEGACIUDAD</div>
      <h1 class="menu-logo">IRON VEIL</h1>
      <div class="menu-lema">ARCHIVOS DE LA CIUDAD</div>
      <p class="menu-premisa">
        VEIL gobierna la megaciudad y controla los recuerdos de sus habitantes. Un operativo sin identidad despierta en el sector nueve. Cada prueba lo acerca al archivo que la ciudad mantiene oculto.
      </p>
      <div class="menu-mundo">
        <span>WALL-RUN</span><span>DOBLE SALTO</span><span>SLIDE</span><span>3 CLASES</span><span>10 CAMUFLAJES</span>
      </div>
      <div class="menu-botones">
        <button type="button" class="menu-boton principal menu-jugar">Jugar</button>
      </div>
      <div class="menu-pie">IRON VEIL · v${VERSION}</div>
    </section>

    <section class="menu-capa" data-pantalla="principal">
      <div class="principal-col">
        <div class="menu-kicker">IRON VEIL</div>
        <h2 class="menu-titulo">MENÚ</h2>
        <div class="menu-sub">ELIGE CÓMO ENTRAR</div>
        <div class="menu-botones menu-modos">
          <div class="modo-opcion">
            <button type="button" class="menu-boton modo menu-campana">CAMPAÑA</button>
            <span class="modo-nota">5 misiones · historia · torneo final</span>
          </div>
          <div class="modo-opcion">
            <button type="button" class="menu-boton modo menu-multijugador">MULTIJUGADOR</button>
            <span class="modo-nota">Sala local · todos contra todos · ranking</span>
          </div>
        </div>
        <div class="menu-utiles">
          <button type="button" class="menu-volver menu-a-titulo">Volver al título</button>
          <button type="button" class="menu-herramienta menu-ajustes" title="Sonido, controles, cámara y gráficos">AJUSTES</button>
          <button type="button" class="menu-herramienta menu-ayuda" title="Controles, movimiento, clases y modos">AYUDA</button>
        </div>
        <div class="menu-graficos">
          <div class="perfil-etiqueta"><span>GRÁFICOS</span><span class="pista">CALIDAD</span></div>
          <div class="menu-graficos-fila" role="group" aria-label="Calidad gráfica">
            ${Object.values(CALIDADES)
              .map(
                (q) =>
                  `<button type="button" class="menu-grafico" data-calidad="${q.id}" aria-pressed="false">${q.nombre}</button>`
              )
              .join('')}
          </div>
          <div class="menu-graficos-nota"></div>
        </div>
        <div class="menu-version">IRON VEIL v${VERSION} · EDICIÓN 1.6</div>
      </div>

      <div class="menu-perfil">
        <div class="perfil-bloque perfil-cabecera-bloque">
          <div class="perfil-cabecera">
            <span class="perfil-nivel">NIVEL 1</span>
            <span class="perfil-xp">0 / 100 XP</span>
          </div>
          <div class="perfil-barra"><div class="perfil-relleno"></div></div>
        </div>
        <div class="perfil-vitrina" aria-hidden="true">
          <i class="v-esq tl"></i><i class="v-esq tr"></i><i class="v-esq bl"></i><i class="v-esq br"></i>
          <span class="vitrina-tag">VISTA EN VIVO</span>
          <span class="vitrina-clase">ASALTO</span>
          <span class="vitrina-camo">CHISPA</span>
        </div>
        <div class="perfil-bloque perfil-clases">
          <div class="perfil-etiqueta"><span>CLASE</span><span class="pista">EQUIPA TU ESTILO</span></div>
          <div class="perfil-clases-fila">
            ${CLASES.map(
              (c) =>
                `<button type="button" class="menu-clase" data-clase="${c.id}" title="${c.descripcion}">` +
                `<span class="clase-nombre">${c.nombre.toUpperCase()}</span>` +
                `<span class="clase-vida">${c.vida} VIDA</span>` +
                `<span class="clase-rasgo">${RASGO_CLASE[c.id] ?? c.resumen}</span>` +
                `<span class="clase-armas">${armasDeClaseTexto(c.id)}</span>` +
                `</button>`
            ).join('')}
          </div>
        </div>
        <div class="perfil-bloque perfil-camos">
          <div class="perfil-etiqueta"><span>CAMUFLAJE</span><span class="pista">CLIC PARA EQUIPAR</span></div>
          <div class="perfil-camos-fila">
            ${CAMUFLAJES.map(
              (c) =>
                `<button type="button" class="menu-camuflaje" data-camuflaje="${c.id}" title="${c.descripcion}">` +
                `<span class="muestra" style="background:${fondoCamuflaje(c)}"></span>` +
                `<span class="nombre">${c.nombre}</span>` +
                `<span class="requisito">NV ${c.nivel}</span>` +
                `</button>`
            ).join('')}
          </div>
        </div>
        <div class="perfil-info"></div>
      </div>
    </section>

    <section class="menu-capa" data-pantalla="multijugador">
      <div class="menu-col multi-col">
        <div class="menu-kicker">MULTIJUGADOR</div>
        <h2 class="menu-titulo">SALA</h2>
        <div class="menu-sub">CREA UNA SALA O ENTRA CON UN CÓDIGO</div>
        <label class="menu-campo nombre">
          <span>TU UNIDAD</span>
          <input class="menu-nombre" maxlength="14" autocomplete="off" spellcheck="false" />
        </label>
        <div class="menu-botones">
          <button type="button" class="menu-boton principal menu-crear">CREAR SALA</button>
        </div>
        <div class="menu-sep">O ENTRA CON UN CÓDIGO</div>
        <div class="menu-fila">
          <input class="menu-codigo" maxlength="4" placeholder="CÓDIGO" autocomplete="off" spellcheck="false" />
          <button type="button" class="menu-boton menu-unirse">UNIRSE</button>
        </div>
        <div class="menu-error" role="alert"></div>
        <div class="menu-ayuda">Abre otra pestaña del juego para probar la sala en el mismo navegador.</div>
        <button type="button" class="menu-volver menu-a-principal">Volver</button>
      </div>
      <div class="menu-ranking">
        <div class="menu-ranking-titulo">RANKING LOCAL · MEJORES PARTIDAS</div>
        <ol class="menu-ranking-lista"></ol>
      </div>
    </section>

    <section class="menu-capa" data-pantalla="vestibulo">
      <div class="menu-col lobby-col">
        <div class="menu-kicker">SALA DE ESPERA</div>
        <div class="menu-codigo-grande"></div>
        <div class="menu-sub">COMPARTE ESTE CÓDIGO</div>
        <div class="lobby-modo">
          <div class="perfil-etiqueta"><span>MODO DE PARTIDA</span><span class="pista lobby-capacidad"></span></div>
          <div class="lobby-modos" role="group" aria-label="Modo de partida">
            <button type="button" class="lobby-modo-btn" data-modo="todos">TODOS CONTRA TODOS</button>
            <button type="button" class="lobby-modo-btn" data-modo="equipos">DUELO POR EQUIPOS</button>
          </div>
          <div class="lobby-modo-nota"></div>
        </div>
        <div class="lobby-modo">
          <div class="perfil-etiqueta"><span>MAPA</span><span class="pista lobby-mapa-actual"></span></div>
          <div class="lobby-mapas" role="group" aria-label="Mapa de la partida">
            <button type="button" class="lobby-modo-btn lobby-mapa-btn" data-mapa="distrito">DISTRITO 09</button>
            <button type="button" class="lobby-modo-btn lobby-mapa-btn" data-mapa="vecindario">VECINDARIO</button>
          </div>
          <div class="lobby-modo-nota lobby-mapa-nota"></div>
        </div>
        <div class="menu-botones">
          <button type="button" class="menu-boton principal menu-a-arena">EMPEZAR PARTIDA</button>
        </div>
        <div class="menu-espera">ESPERANDO A QUE EL ANFITRIÓN EMPIECE</div>
        <div class="menu-error" role="alert"></div>
        <button type="button" class="menu-volver menu-salir">Salir de la sala</button>
      </div>
      <div class="menu-lista-col">
        <div class="menu-lista-titulo">OPERATIVOS EN SALA</div>
        <ul class="menu-lista"></ul>
        <div class="lobby-nota">Hasta 30 operativos. La partida empieza cuando el anfitrión lo decide. Mínimo dos.</div>
      </div>
    </section>`;
  document.body.appendChild(raiz);

  const capas = new Map();
  for (const capa of raiz.querySelectorAll('.menu-capa')) {
    capas.set(capa.dataset.pantalla, capa);
  }

  const entradaNombre = raiz.querySelector('.menu-nombre');
  const entradaCodigo = raiz.querySelector('.menu-codigo');
  const codigoGrande = raiz.querySelector('.menu-codigo-grande');
  const listaJugadores = raiz.querySelector('.menu-lista');
  const listaRanking = raiz.querySelector('.menu-ranking-lista');
  const botonArena = raiz.querySelector('.menu-a-arena');
  const esperaAnfitrion = raiz.querySelector('.menu-espera');
  const botonesModo = [...raiz.querySelectorAll('.lobby-modo-btn[data-modo]')];
  const botonesMapa = [...raiz.querySelectorAll('.lobby-mapa-btn')];
  const capacidadSala = raiz.querySelector('.lobby-capacidad');
  const notaModo = raiz.querySelector('.lobby-modo-nota:not(.lobby-mapa-nota)');
  const notaMapa = raiz.querySelector('.lobby-mapa-nota');
  const mapaActualEtiqueta = raiz.querySelector('.lobby-mapa-actual');
  const errorMulti = raiz.querySelector('[data-pantalla="multijugador"] .menu-error');
  const errorSala = raiz.querySelector('[data-pantalla="vestibulo"] .menu-error');
  const perfilNivel = raiz.querySelector('.perfil-nivel');
  const perfilXp = raiz.querySelector('.perfil-xp');
  const perfilRelleno = raiz.querySelector('.perfil-relleno');
  const perfilInfo = raiz.querySelector('.perfil-info');
  const vitrinaClase = raiz.querySelector('.vitrina-clase');
  const vitrinaCamo = raiz.querySelector('.vitrina-camo');
  const botonesClase = [...raiz.querySelectorAll('.menu-clase')];
  const botonesCamo = [...raiz.querySelectorAll('.menu-camuflaje')];
  const botonesGrafico = [...raiz.querySelectorAll('.menu-grafico')];
  const notaGrafico = raiz.querySelector('.menu-graficos-nota');

  raiz.querySelector('.menu-graficos').addEventListener('click', (e) => {
    const boton = e.target.closest('.menu-grafico');
    if (!boton || !acciones.alElegirCalidad) return;
    const resultado = acciones.alElegirCalidad(boton.dataset.calidad);
    if (resultado) pintarCalidad(resultado);
  });

  function pintarCalidad(valor = 'media') {
    const id = CALIDADES[String(valor)] ? String(valor) : 'media';
    const datos = CALIDADES[id];
    for (const boton of botonesGrafico) {
      const activo = boton.dataset.calidad === id;
      boton.classList.toggle('activa', activo);
      boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
    }
    if (notaGrafico) notaGrafico.textContent = datos.nota;
  }

  raiz.querySelector('.menu-perfil').addEventListener('click', (e) => {
    const bClase = e.target.closest('.menu-clase');
    if (bClase && !bClase.disabled) {
      if (acciones.alElegirClase) acciones.alElegirClase(bClase.dataset.clase);
      return;
    }
    const bCamo = e.target.closest('.menu-camuflaje');
    if (bCamo && !bCamo.disabled) {
      if (acciones.alElegirCamuflaje) acciones.alElegirCamuflaje(bCamo.dataset.camuflaje);
    }
  });

  let pantalla = 'titulo';
  let codigoActual = '';
  entradaNombre.value = nombreDeUnidad();

  function mostrar(nombre) {
    pantalla = nombre;
    raiz.classList.remove('oculto');
    raiz.dataset.pantalla = nombre;
    for (const [clave, capa] of capas) capa.classList.toggle('activa', clave === nombre);
    if (nombre === 'multijugador') {
      limpiarError();
      setTimeout(() => entradaCodigo.focus(), 0);
    }
    if (nombre === 'vestibulo') limpiarError();
  }

  function limpiarError() {
    errorMulti.textContent = '';
    errorSala.textContent = '';
  }

  function nombreValido() {
    const nombre = entradaNombre.value.trim().slice(0, 14);
    return nombre || 'UNIDAD';
  }

  raiz.querySelector('.menu-jugar').addEventListener('click', () => {
    if (acciones.alJugar) acciones.alJugar();
  });
  raiz.querySelector('.menu-campana').addEventListener('click', () => {
    if (acciones.alCampana) acciones.alCampana();
  });
  raiz.querySelector('.menu-multijugador').addEventListener('click', () => {
    if (acciones.alMultijugador) acciones.alMultijugador();
  });
  raiz.querySelector('.menu-a-titulo').addEventListener('click', () => mostrar('titulo'));
  raiz.querySelector('.menu-a-principal').addEventListener('click', () => mostrar('principal'));
  raiz.querySelector('.menu-ajustes').addEventListener('click', () => {
    if (acciones.alAbrirAjustes) acciones.alAbrirAjustes();
  });
  raiz.querySelector('.menu-ayuda').addEventListener('click', () => {
    if (acciones.alAbrirAyuda) acciones.alAbrirAyuda();
  });

  raiz.querySelector('.menu-crear').addEventListener('click', () => {
    limpiarError();
    if (acciones.alCrear) acciones.alCrear(nombreValido());
  });

  function unirse() {
    limpiarError();
    const codigo = normalizarCodigo(entradaCodigo.value);
    if (!validarCodigo(codigo)) {
      errorMulti.textContent = 'El código son 4 letras.';
      entradaCodigo.focus();
      return;
    }
    entradaCodigo.value = codigo;
    if (acciones.alUnirse) acciones.alUnirse(nombreValido(), codigo);
  }

  raiz.querySelector('.menu-unirse').addEventListener('click', unirse);
  entradaCodigo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') unirse();
  });
  entradaCodigo.addEventListener('input', () => {
    entradaCodigo.value = normalizarCodigo(entradaCodigo.value);
  });

  raiz.querySelector('.menu-a-arena').addEventListener('click', () => {
    if (acciones.alEntrarArena) acciones.alEntrarArena();
  });
  raiz.querySelector('.lobby-modos').addEventListener('click', (e) => {
    const boton = e.target.closest('.lobby-modo-btn[data-modo]');
    if (!boton || boton.disabled) return;
    if (acciones.alCambiarModo) acciones.alCambiarModo(boton.dataset.modo);
  });
  raiz.querySelector('.lobby-mapas').addEventListener('click', (e) => {
    const boton = e.target.closest('.lobby-mapa-btn');
    if (!boton || boton.disabled) return;
    if (acciones.alCambiarMapa) acciones.alCambiarMapa(boton.dataset.mapa);
  });
  raiz.querySelector('.menu-salir').addEventListener('click', () => {
    if (acciones.alSalirSala) acciones.alSalirSala();
  });

  return {
    get pantalla() {
      return pantalla;
    },
    get nombre() {
      return nombreValido();
    },
    mostrarTitulo() {
      mostrar('titulo');
    },
    mostrarPrincipal() {
      mostrar('principal');
    },
    mostrarPerfil(perfil = {}) {
      const info = calcularNivel(perfil.xp);
      const claseId = normalizarClase(perfil.clase);
      const clase = obtenerClase(claseId);
      const camo = obtenerCamuflaje(perfil.camuflaje);
      perfilNivel.textContent = `NIVEL ${info.nivel}`;
      perfilXp.textContent = info.maximo
        ? `NIVEL MÁX · ${info.xp} XP`
        : `${info.xpEnNivel} / ${info.xpNecesario} XP`;
      perfilRelleno.style.width = `${Math.round(info.progreso * 100)}%`;
      if (vitrinaClase) vitrinaClase.textContent = clase.nombre.toUpperCase();
      if (vitrinaCamo) vitrinaCamo.textContent = camo.nombre;
      for (const boton of botonesClase) {
        const id = boton.dataset.clase;
        const datos = obtenerClase(id);
        const activa = id === claseId;
        boton.classList.toggle('activa', activa);
        boton.setAttribute('aria-pressed', activa ? 'true' : 'false');
        const armas = armasDeClase(id);
        boton.title = `${datos.descripcion} (${datos.resumen}) — ${armas.primaria.nombre} + ${armas.secundaria.nombre}`;
      }
      for (const boton of botonesCamo) {
        const id = boton.dataset.camuflaje;
        const datos = obtenerCamuflaje(id);
        const desbloqueado = camuflajeDesbloqueado(id, info.nivel);
        boton.disabled = !desbloqueado;
        boton.classList.toggle('activa', id === camo.id);
        boton.classList.toggle('bloqueado', !desbloqueado);
        boton.setAttribute('aria-pressed', id === camo.id ? 'true' : 'false');
        boton.title = desbloqueado
          ? datos.descripcion
          : `${datos.descripcion} — se desbloquea en el nivel ${datos.nivel}`;
        const requisito = boton.querySelector('.requisito');
        if (requisito) {
          requisito.textContent = desbloqueado ? '' : `NV ${datos.nivel}`;
          requisito.style.display = desbloqueado ? 'none' : '';
        }
      }
      const armas = armasDeClase(claseId);
      perfilInfo.textContent =
        `${clase.nombre.toUpperCase()} · ${clase.descripcion.trim()} — ${armas.primaria.nombre} (${armas.primaria.tipo}) + ` +
        `${armas.secundaria.nombre} (${armas.secundaria.tipo}). Camuflaje ${camo.nombre}: ${camo.descripcion}`;
    },
    mostrarCalidad(valor = 'media') {
      pintarCalidad(valor);
    },
    mostrarMultijugador() {
      mostrar('multijugador');
    },
    mostrarRanking(entradas = []) {
      listaRanking.innerHTML = '';
      if (!entradas.length) {
        const li = document.createElement('li');
        li.className = 'menu-ranking-vacio';
        li.textContent = 'Aún no hay partidas terminadas.';
        listaRanking.appendChild(li);
        return;
      }
      entradas.slice(0, 8).forEach((entrada, i) => {
        const li = document.createElement('li');
        const puesto = document.createElement('span');
        puesto.className = 'puesto';
        puesto.textContent = `${i + 1}.`;
        const quien = document.createElement('span');
        quien.className = 'quien';
        quien.textContent = entrada.nombre;
        const puntos = document.createElement('span');
        puntos.className = 'puntos';
        puntos.textContent = `${entrada.puntos} pts`;
        li.append(puesto, quien, puntos);
        listaRanking.appendChild(li);
      });
    },
    mostrarVestibulo({
      codigo,
      yo,
      jugadores,
      anfitrion,
      esAnfitrion = false,
      modo = 'todos',
      mapa = 'distrito',
      maxJugadores = MAX_JUGADORES_RED,
    }) {
      codigoActual = codigo;
      mostrar('vestibulo');
      codigoGrande.textContent = codigo;
      const modoLimpio = normalizarModoRed(modo);
      const mapaLimpio = normalizarMapaRed(mapa);
      const maximo = Math.max(1, Math.floor(Number(maxJugadores) || MAX_JUGADORES_RED));
      listaJugadores.innerHTML = '';
      const todos = [yo, ...jugadores];
      for (const jugador of todos) {
        const li = document.createElement('li');
        const quien = document.createElement('span');
        quien.className = 'quien';
        quien.textContent = jugador.nombre;
        li.appendChild(quien);

        if (modoLimpio === 'equipos' && (jugador.equipo === 0 || jugador.equipo === 1)) {
          const equipo = document.createElement('span');
          equipo.className = `equipo ${jugador.equipo === 0 ? 'cian' : 'ambar'}`;
          equipo.textContent = jugador.equipo === 0 ? 'CIAN' : 'ÁMBAR';
          li.appendChild(equipo);
        }
        if (jugador.id === yo.id) {
          const marca = document.createElement('span');
          marca.className = 'yo';
          marca.textContent = 'TÚ';
          li.appendChild(marca);
        }
        if (anfitrion && jugador.id === anfitrion.id) {
          const rol = document.createElement('span');
          rol.className = 'rol';
          rol.textContent = 'ANFITRIÓN';
          li.appendChild(rol);
        }
        const estado = document.createElement('span');
        estado.className = `estado${jugador.enArena ? ' arena' : ''}`;
        estado.textContent = jugador.enArena ? 'EN EL DISTRITO' : 'EN EL VESTÍBULO';
        li.appendChild(estado);
        listaJugadores.appendChild(li);
      }

      for (const boton of botonesModo) {
        const activo = boton.dataset.modo === modoLimpio;
        boton.classList.toggle('activa', activo);
        boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
        boton.disabled = !esAnfitrion;
      }
      if (capacidadSala) capacidadSala.textContent = `${todos.length} / ${maximo} OPERATIVOS`;
      if (notaModo) notaModo.textContent = (MODOS_RED[modoLimpio] ?? MODOS_RED.todos).descripcion;
      for (const boton of botonesMapa) {
        const activo = boton.dataset.mapa === mapaLimpio;
        boton.classList.toggle('activa', activo);
        boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
        boton.disabled = !esAnfitrion;
      }
      const datosMapa = MAPAS_RED[mapaLimpio] ?? MAPAS_RED.distrito;
      if (notaMapa) notaMapa.textContent = datosMapa.descripcion;
      if (mapaActualEtiqueta) mapaActualEtiqueta.textContent = datosMapa.nombre;

      const total = 1 + jugadores.length;
      const lleno = total > maximo;
      botonArena.style.display = esAnfitrion ? '' : 'none';
      esperaAnfitrion.style.display = esAnfitrion ? 'none' : '';
      botonArena.disabled = total < 2 || lleno;
      botonArena.textContent =
        total < 2
          ? 'FALTA OTRO JUGADOR'
          : lleno
            ? 'SALA LLENA'
            : modoLimpio === 'equipos'
              ? 'EMPEZAR DUELO'
              : 'EMPEZAR PARTIDA';
    },
    actualizarCodigo(codigo) {
      codigoActual = codigo;
      codigoGrande.textContent = codigo;
    },
    get codigo() {
      return codigoActual;
    },
    error(texto, donde = 'multijugador') {
      const destino = donde === 'vestibulo' ? errorSala : errorMulti;
      destino.textContent = texto;
    },
    limpiarError,
    ocultar() {
      raiz.classList.add('oculto');
    },
    mostrarDeNuevo() {
      raiz.classList.remove('oculto');
    },
    ponerCodigo(codigo) {
      entradaCodigo.value = normalizarCodigo(codigo);
    },
    enfocarCodigo() {
      entradaCodigo.focus();
    },
  };
}
