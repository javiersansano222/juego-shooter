// Estado de pausa en campaña: congela la simulación y ofrece reanudar,
// reiniciar, ajustes, ayuda o salir al menú. Overlay DOM a pantalla completa.
import { inyectarTokens } from './estilo.js';

export function crearPausa({
  alReanudar = null,
  alReiniciar = null,
  alAjustes = null,
  alAyuda = null,
  alSalir = null,
} = {}) {
  inyectarTokens();
  const estilos = document.createElement('style');
  estilos.textContent = `
    #pausa { position: fixed; inset: 0; z-index: 55; display: grid; place-items: center;
             box-sizing: border-box; padding: 24px; color: var(--v-tinta);
             font-family: var(--v-mono); user-select: none;
             background: radial-gradient(ellipse at 50% 42%, rgba(9, 12, 32, 0.7), rgba(3, 4, 12, 0.9) 78%);
             backdrop-filter: blur(5px); }
    #pausa.oculto { display: none; }
    .pausa-panel { position: relative; box-sizing: border-box; width: min(430px, 92vw);
                   padding: 28px 30px 22px; text-align: center;
                   background: linear-gradient(155deg, rgba(18, 17, 46, 0.97), rgba(7, 8, 22, 0.98));
                   border: 1px solid rgba(125, 239, 255, 0.32);
                   clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
                   box-shadow: 0 24px 80px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.04);
                   animation: pausaEntrada 0.24s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    .pausa-panel::before { content: ''; position: absolute; left: 0; top: 0; width: 112px; height: 3px;
                           background: linear-gradient(90deg, var(--v-cian), var(--v-ambar));
                           box-shadow: 0 0 14px var(--v-cian); }
    @keyframes pausaEntrada {
      from { opacity: 0; transform: translateY(10px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .pausa-kicker { display: inline-flex; align-items: center; gap: 9px; color: var(--v-cian);
                    font-size: 10px; letter-spacing: 0.24em; }
    .pausa-kicker::before { content: ''; width: 6px; height: 6px; background: var(--v-cian);
                            box-shadow: 0 0 10px var(--v-cian); transform: rotate(45deg); }
    .pausa-panel h1 { margin: 12px 0 4px; font-size: clamp(40px, 6vw, 56px); line-height: 1;
                      letter-spacing: 0.16em; color: #d6fbff;
                      text-shadow: 0 0 30px rgba(41, 230, 255, 0.4); }
    .pausa-contexto { margin-top: 8px; color: var(--v-ambar); font-size: 10px; font-weight: 700;
                      letter-spacing: 0.16em; text-transform: uppercase; }
    .pausa-detalle { min-height: 16px; margin-top: 5px; color: #9db4d8; font-size: 11px; line-height: 1.5; }
    .pausa-botones { display: flex; flex-direction: column; gap: 9px; margin-top: 22px; }
    .pausa-fila { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
    .pausa-btn { box-sizing: border-box; width: 100%; padding: 11px 14px; cursor: pointer;
                 font: inherit; font-size: 11px; font-weight: 700; letter-spacing: 0.16em;
                 text-transform: uppercase; color: #cfe2ff;
                 background: linear-gradient(160deg, rgba(18, 24, 56, 0.92), rgba(8, 9, 24, 0.92));
                 border: 1px solid rgba(125, 239, 255, 0.22);
                 clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
                 transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s, color 0.15s; }
    .pausa-btn:hover { border-color: var(--v-cian); color: #e6fbff; transform: translateY(-1px);
                       box-shadow: 0 0 20px rgba(41, 230, 255, 0.2); }
    .pausa-btn.principal { padding: 13px 16px; color: #03131b; border-color: #d6fdff; font-size: 13px;
                           background: linear-gradient(180deg, #b4fbff 0%, #58e6ff 45%, #22c8ea 100%);
                           box-shadow: 0 0 28px rgba(41, 230, 255, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.6); }
    .pausa-btn.principal:hover { color: #03131b; filter: brightness(1.06); }
    .pausa-btn.pausa-salir { color: #ffb6a4; border-color: rgba(255, 132, 104, 0.3); }
    .pausa-btn.pausa-salir:hover { border-color: #ff8f76; color: #ffe6df;
                                   box-shadow: 0 0 20px rgba(255, 110, 86, 0.2); }
    .pausa-pie { margin-top: 16px; color: #6d82a8; font-size: 9px; letter-spacing: 0.14em; line-height: 1.5; }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.id = 'pausa';
  raiz.className = 'oculto';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-labelledby', 'pausa-titulo');
  raiz.innerHTML = `
    <div class="pausa-panel">
      <div class="pausa-kicker">IRON VEIL · SEÑAL EN ESPERA</div>
      <h1 id="pausa-titulo">PAUSA</h1>
      <div class="pausa-contexto"></div>
      <div class="pausa-detalle"></div>
      <div class="pausa-botones">
        <button type="button" class="pausa-btn principal pausa-reanudar">REANUDAR</button>
        <button type="button" class="pausa-btn pausa-reiniciar">REINICIAR MISIÓN</button>
        <div class="pausa-fila">
          <button type="button" class="pausa-btn pausa-ajustes">AJUSTES</button>
          <button type="button" class="pausa-btn pausa-ayuda">AYUDA</button>
        </div>
        <button type="button" class="pausa-btn pausa-salir">SALIR AL MENÚ</button>
      </div>
      <div class="pausa-pie">ESC para reanudar · la partida queda congelada</div>
    </div>`;
  document.body.appendChild(raiz);

  const contexto = raiz.querySelector('.pausa-contexto');
  const detalle = raiz.querySelector('.pausa-detalle');
  let visible = false;

  raiz.querySelector('.pausa-reanudar').addEventListener('click', () => alReanudar?.());
  raiz.querySelector('.pausa-reiniciar').addEventListener('click', () => alReiniciar?.());
  raiz.querySelector('.pausa-ajustes').addEventListener('click', () => alAjustes?.());
  raiz.querySelector('.pausa-ayuda').addEventListener('click', () => alAyuda?.());
  raiz.querySelector('.pausa-salir').addEventListener('click', () => alSalir?.());

  return {
    get visible() {
      return visible;
    },
    mostrar({ titulo = '', detalle: texto = '' } = {}) {
      contexto.textContent = titulo;
      detalle.textContent = texto;
      raiz.classList.remove('oculto');
      visible = true;
      // El foco entra en el botón principal para poder reanudar con Enter.
      setTimeout(() => raiz.querySelector('.pausa-reanudar')?.focus(), 0);
    },
    ocultar() {
      raiz.classList.add('oculto');
      visible = false;
    },
  };
}
