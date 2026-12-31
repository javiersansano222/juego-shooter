// Manual de campo: controles, movimiento, clases y modos. Overlay DOM que se
// abre desde el menú principal y desde la pausa.
import { CLASES } from '../logic/progresion.js';
import { HABILIDADES } from '../logic/habilidadesMovimiento.js';
import { armasDeClase } from '../logic/arsenal.js';
import { inyectarTokens } from './estilo.js';

const TECLAS = [
  ['WASD / ↑↓←→', 'Moverte por la arena'],
  ['Ratón', 'Mirar y apuntar'],
  ['ESPACIO', 'Saltar · doble salto · salto de pared'],
  ['SHIFT / Q / C', 'Deslizarte (slide) mientras corres'],
  ['E', 'Habilidad de tu clase'],
  ['CLIC IZQ.', 'Disparar el arma activa'],
  ['CLIC DER.', 'Apuntar con la mira (menos dispersión)'],
  ['R', 'Recargar el cargador'],
  ['X', 'Cambiar entre primaria y secundaria'],
  ['1 – 4', 'Gestos y bailes'],
  ['ESC', 'Pausa en campaña · ajustes y ayuda'],
  ['F3', 'Panel de rendimiento (opcional)'],
];

const MOVIMIENTO = [
  ['DOBLE SALTO', 'Pulsa ESPACIO otra vez en el aire para alcanzar plataformas altas.'],
  ['WALL-RUN', 'Corre contra una pared y sigue pulsando hacia ella para avanzar pegado.'],
  ['SLIDE', 'Con SHIFT, Q o C mientras corres: reduces tu altura y ganas velocidad.'],
];

const MODOS = [
  ['CAMPAÑA', 'Cinco misiones contra bots. El perfil, la XP y los camuflajes se guardan en este navegador.'],
  ['MULTIJUGADOR', 'Crea una sala o entra con su código de 4 letras en otra pestaña. Primero a 10 bajas.'],
  ['CAMUFLAJES', 'Diez diseños que se desbloquean por nivel y se equipan en el menú.'],
  ['SI TE DERRIBAN', 'En misiones de puntos el rival suma; en el resto repites desde el último punto.'],
];

export function crearAyuda({ alCerrar = null } = {}) {
  inyectarTokens();
  const estilos = document.createElement('style');
  estilos.textContent = `
    #ayuda { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center;
             box-sizing: border-box; padding: 18px; color: var(--v-tinta);
             font-family: var(--v-mono); user-select: none;
             background: radial-gradient(ellipse at 50% 42%, rgba(10, 13, 33, 0.82), rgba(3, 4, 12, 0.95) 78%);
             backdrop-filter: blur(6px); }
    #ayuda.oculto { display: none; }
    .ayuda-panel { position: relative; box-sizing: border-box; width: min(960px, 95vw);
                   max-height: 94vh; overflow-y: auto; padding: 17px 24px 13px;
                   background: linear-gradient(155deg, rgba(18, 17, 46, 0.97), rgba(7, 8, 22, 0.98));
                   border: 1px solid rgba(125, 239, 255, 0.32);
                   clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
                   box-shadow: 0 24px 80px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.04);
                   animation: ayudaEntrada 0.24s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    .ayuda-panel::before { content: ''; position: absolute; left: 0; top: 0; width: 112px; height: 3px;
                           background: linear-gradient(90deg, var(--v-cian), var(--v-ambar));
                           box-shadow: 0 0 14px var(--v-cian); }
    @keyframes ayudaEntrada {
      from { opacity: 0; transform: translateY(10px) scale(0.99); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .ayuda-cabecera { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px;
                      padding-bottom: 8px; border-bottom: 1px solid rgba(125, 239, 255, 0.14); }
    .ayuda-kicker { display: inline-flex; align-items: center; gap: 9px; color: var(--v-cian);
                    font-size: 10px; letter-spacing: 0.24em; }
    .ayuda-kicker::before { content: ''; width: 6px; height: 6px; background: var(--v-cian);
                            box-shadow: 0 0 10px var(--v-cian); transform: rotate(45deg); }
    .ayuda-cabecera h1 { margin: 4px 0 0; font-size: clamp(28px, 3.5vw, 38px); line-height: 1;
                         letter-spacing: 0.12em; color: #d6fbff;
                         text-shadow: 0 0 28px rgba(41, 230, 255, 0.34); }
    .ayuda-sub { max-width: 330px; color: #8fa9d3; font-size: 10px; line-height: 1.55; text-align: right; }
    .ayuda-grid { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 10px;
                  margin-top: 10px; align-items: start; }
    .ayuda-bloque { box-sizing: border-box; padding: 10px 12px 9px;
                    background: linear-gradient(160deg, rgba(13, 17, 42, 0.82), rgba(7, 8, 22, 0.76));
                    border: 1px solid rgba(125, 239, 255, 0.16);
                    clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); }
    .ayuda-bloque.ayuda-ancho { grid-column: 1 / -1; }
    .ayuda-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
    .ayuda-titulo { display: flex; align-items: center; gap: 8px; margin: 0 0 6px;
                    color: var(--v-cian); font-size: 10px; font-weight: 700; letter-spacing: 0.22em; }
    .ayuda-titulo::before { content: ''; width: 14px; height: 2px; background: var(--v-ambar); }
    .ayuda-teclas { list-style: none; margin: 0; padding: 0; }
    .ayuda-teclas li { display: flex; align-items: baseline; gap: 10px; padding: 2px 0;
                       color: #b9cdea; font-size: 10px; line-height: 1.4;
                       border-bottom: 1px solid rgba(125, 239, 255, 0.06); }
    .ayuda-teclas li:last-child { border-bottom: 0; }
    .ayuda-teclas kbd { flex: 0 0 112px; padding: 1px 0; color: var(--v-ambar); font: inherit; font-weight: 700;
                        font-size: 9px; letter-spacing: 0.08em; white-space: nowrap; }
    .ayuda-fichas { display: flex; flex-direction: column; gap: 5px; }
    .ayuda-ficha { padding: 5px 8px; background: rgba(7, 10, 26, 0.62);
                   border-left: 2px solid rgba(125, 239, 255, 0.5); }
    .ayuda-ficha b { display: block; color: #d8ecff; font-size: 9px; letter-spacing: 0.16em; }
    .ayuda-ficha p { margin: 3px 0 0; color: #a9bddc; font-size: 9.5px; line-height: 1.45; }
    .ayuda-lista { list-style: none; margin: 0; padding: 0; }
    .ayuda-lista li { padding: 3.5px 0; color: #a9bddc; font-size: 9.5px; line-height: 1.42;
                      border-bottom: 1px solid rgba(125, 239, 255, 0.06); }
    .ayuda-lista li:last-child { border-bottom: 0; padding-bottom: 0; }
    .ayuda-lista b { color: #d8ecff; letter-spacing: 0.12em; font-size: 9px; margin-right: 4px; }
    .ayuda-clases { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; }
    .ayuda-clase { padding: 6px 9px 5px; background: rgba(7, 10, 26, 0.62);
                   border: 1px solid rgba(125, 239, 255, 0.12); }
    .ayuda-clase-cab { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .ayuda-clase-cab b { color: #e6f6ff; font-size: 11px; letter-spacing: 0.14em; }
    .ayuda-clase-cab span { color: var(--v-ambar); font-size: 8.5px; font-weight: 700; letter-spacing: 0.1em; }
    .ayuda-clase p { margin: 3px 0 4px; color: #91a9ce; font-size: 9px; line-height: 1.38; }
    .ayuda-clase ul { list-style: none; margin: 0; padding: 0; }
    .ayuda-clase li { padding: 3px 0; color: #b9cdea; font-size: 9px; line-height: 1.4;
                      border-top: 1px solid rgba(125, 239, 255, 0.07); }
    .ayuda-clase li span { color: var(--v-cian); font-weight: 700; letter-spacing: 0.08em; margin-right: 4px; }
    .ayuda-pie { display: flex; align-items: center; justify-content: space-between; gap: 12px;
                 margin-top: 10px; padding-top: 9px; border-top: 1px solid rgba(125, 239, 255, 0.14); }
    .ayuda-pista { color: #6d82a8; font-size: 9px; letter-spacing: 0.12em; line-height: 1.5; }
    .ayuda-volver { padding: 10px 22px; cursor: pointer; font: inherit; font-size: 11px; font-weight: 700;
                    letter-spacing: 0.16em; text-transform: uppercase; color: #03131b; border-color: #d6fdff;
                    background: linear-gradient(180deg, #b4fbff 0%, #58e6ff 45%, #22c8ea 100%);
                    border: 1px solid #d6fdff;
                    clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
                    box-shadow: 0 0 26px rgba(41, 230, 255, 0.3);
                    transition: filter 0.15s, transform 0.15s; }
    .ayuda-volver:hover { filter: brightness(1.06); transform: translateY(-1px); }
    @media (max-width: 720px) {
      .ayuda-grid { grid-template-columns: 1fr; }
      .ayuda-clases { grid-template-columns: 1fr; }
      .ayuda-bloque.ayuda-ancho { grid-column: auto; }
      .ayuda-sub { display: none; }
    }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.id = 'ayuda';
  raiz.className = 'oculto';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-labelledby', 'ayuda-titulo');
  raiz.innerHTML = `
    <div class="ayuda-panel" tabindex="-1">
      <div class="ayuda-cabecera">
        <div>
          <div class="ayuda-kicker">IRON VEIL · MANUAL DE CAMPO</div>
          <h1 id="ayuda-titulo">AYUDA</h1>
        </div>
        <div class="ayuda-sub">Controles, movimiento, clases y modos para sobrevivir al Sector 09.</div>
      </div>
      <div class="ayuda-grid">
        <section class="ayuda-bloque" aria-label="Controles">
          <div class="ayuda-titulo">CONTROLES</div>
          <ul class="ayuda-teclas">
            ${TECLAS.map(([tecla, texto]) => `<li><kbd>${tecla}</kbd><span>${texto}</span></li>`).join('')}
          </ul>
        </section>
        <div class="ayuda-col">
          <section class="ayuda-bloque" aria-label="Movimiento">
            <div class="ayuda-titulo">MOVIMIENTO</div>
            <div class="ayuda-fichas">
              ${MOVIMIENTO.map(([titulo, texto]) => `<div class="ayuda-ficha"><b>${titulo}</b><p>${texto}</p></div>`).join('')}
            </div>
          </section>
          <section class="ayuda-bloque" aria-label="Modos">
            <div class="ayuda-titulo">MODOS Y CONSEJOS</div>
            <ul class="ayuda-lista">
              ${MODOS.map(([titulo, texto]) => `<li><b>${titulo}</b>${texto}</li>`).join('')}
            </ul>
          </section>
        </div>
        <section class="ayuda-bloque ayuda-ancho" aria-label="Clases">
          <div class="ayuda-titulo">CLASES JUGABLES</div>
          <div class="ayuda-clases">
            ${CLASES.map((c) => {
              const armas = armasDeClase(c.id);
              const hab = HABILIDADES[c.id];
              return `<div class="ayuda-clase">
                <div class="ayuda-clase-cab"><b>${c.nombre.toUpperCase()}</b><span>${c.vida} VIDA</span></div>
                <p>${c.descripcion}</p>
                <ul>
                  <li><span>HABILIDAD</span>${hab.nombre} · ${hab.descripcion} Recarga ${hab.recarga} s.</li>
                  <li><span>ARMAS</span>${armas.primaria.nombre} + ${armas.secundaria.nombre}</li>
                </ul>
              </div>`;
            }).join('')}
          </div>
        </section>
      </div>
      <div class="ayuda-pie">
        <span class="ayuda-pista">ESC para volver</span>
        <button type="button" class="ayuda-volver">VOLVER</button>
      </div>
    </div>`;
  document.body.appendChild(raiz);

  const botonVolver = raiz.querySelector('.ayuda-volver');
  let visible = false;
  botonVolver.addEventListener('click', () => alCerrar?.());
  raiz.addEventListener('click', (e) => {
    if (e.target === raiz) alCerrar?.();
  });

  return {
    get visible() {
      return visible;
    },
    mostrar() {
      raiz.classList.remove('oculto');
      visible = true;
      const panel = raiz.querySelector('.ayuda-panel');
      if (panel) {
        panel.scrollTop = 0;
        setTimeout(() => panel.focus({ preventScroll: true }), 0);
      }
    },
    ocultar() {
      raiz.classList.add('oculto');
      visible = false;
    },
  };
}
