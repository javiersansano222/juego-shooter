// Pantalla de ajustes: audio, controles/cámara y calidad gráfica. Los cambios
// se aplican en caliente y los persiste main.js (vatio:ajustes:v1 + gráficos).
import { CALIDADES } from '../render/calidad.js';
import { LIMITES_AJUSTES } from '../logic/ajustes.js';
import { inyectarTokens } from './estilo.js';

const RANGOS = [
  { clave: 'volumenMaestro', etiqueta: 'VOLUMEN GENERAL', formato: (v) => `${Math.round(v)}%` },
  { clave: 'volumenMusica', etiqueta: 'MÚSICA', formato: (v) => `${Math.round(v)}%` },
  { clave: 'volumenEfectos', etiqueta: 'EFECTOS', formato: (v) => `${Math.round(v)}%` },
  { clave: 'sensibilidad', etiqueta: 'SENSIBILIDAD DEL RATÓN', formato: (v) => `${Number(v).toFixed(2)}×` },
  { clave: 'fov', etiqueta: 'CAMPO DE VISIÓN (FOV)', formato: (v) => `${Math.round(v)}°` },
];
const FORMATOS = Object.fromEntries(RANGOS.map((r) => [r.clave, r.formato]));

function filaRango({ clave, etiqueta }) {
  const l = LIMITES_AJUSTES[clave];
  return `
    <label class="cfg-fila">
      <span class="cfg-etiqueta">${etiqueta}</span>
      <output class="cfg-valor" data-valor="${clave}"></output>
      <input class="cfg-rango" type="range" data-ajuste="${clave}"
             min="${l.min}" max="${l.max}" step="${l.paso}" />
    </label>`;
}

function filaToggle(clave, titulo, ayuda) {
  return `
    <label class="cfg-toggle">
      <input class="cfg-check" type="checkbox" data-ajuste="${clave}" />
      <span class="cfg-toggle-texto"><b>${titulo}</b><small>${ayuda}</small></span>
    </label>`;
}

export function crearAjustes({ alCambiar = null, alRestablecer = null, alCerrar = null } = {}) {
  inyectarTokens();
  const estilos = document.createElement('style');
  estilos.textContent = `
    #ajustes { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center;
               box-sizing: border-box; padding: 18px; color: var(--v-tinta);
               font-family: var(--v-mono); user-select: none;
               background: radial-gradient(ellipse at 50% 42%, rgba(10, 13, 33, 0.82), rgba(3, 4, 12, 0.95) 78%);
               backdrop-filter: blur(6px); }
    #ajustes.oculto { display: none; }
    .cfg-panel { position: relative; box-sizing: border-box; width: min(900px, 95vw);
                 max-height: 93vh; overflow-y: auto; padding: 22px 26px 18px;
                 background: linear-gradient(155deg, rgba(18, 17, 46, 0.97), rgba(7, 8, 22, 0.98));
                 border: 1px solid rgba(125, 239, 255, 0.32);
                 clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
                 box-shadow: 0 24px 80px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.04);
                 animation: cfgEntrada 0.24s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    .cfg-panel::before { content: ''; position: absolute; left: 0; top: 0; width: 112px; height: 3px;
                         background: linear-gradient(90deg, var(--v-cian), var(--v-ambar));
                         box-shadow: 0 0 14px var(--v-cian); }
    @keyframes cfgEntrada {
      from { opacity: 0; transform: translateY(10px) scale(0.99); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .cfg-cabecera { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px;
                    padding-bottom: 12px; border-bottom: 1px solid rgba(125, 239, 255, 0.14); }
    .cfg-kicker { display: inline-flex; align-items: center; gap: 9px; color: var(--v-cian);
                  font-size: 10px; letter-spacing: 0.24em; }
    .cfg-kicker::before { content: ''; width: 6px; height: 6px; background: var(--v-cian);
                          box-shadow: 0 0 10px var(--v-cian); transform: rotate(45deg); }
    .cfg-cabecera h1 { margin: 6px 0 0; font-size: clamp(30px, 4vw, 44px); line-height: 1;
                       letter-spacing: 0.12em; color: #d6fbff;
                       text-shadow: 0 0 28px rgba(41, 230, 255, 0.34); }
    .cfg-nota-cabecera { max-width: 300px; color: #7f97bd; font-size: 9px; line-height: 1.55;
                         letter-spacing: 0.08em; text-align: right; text-transform: uppercase; }
    .cfg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;
                margin-top: 14px; align-items: start; }
    .cfg-bloque { box-sizing: border-box; padding: 12px 14px 13px;
                  background: linear-gradient(160deg, rgba(13, 17, 42, 0.82), rgba(7, 8, 22, 0.76));
                  border: 1px solid rgba(125, 239, 255, 0.16);
                  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); }
    .cfg-bloque.cfg-ancho { grid-column: 1 / -1; }
    .cfg-titulo { display: flex; align-items: center; gap: 8px; margin: 0 0 9px;
                  color: var(--v-cian); font-size: 10px; font-weight: 700; letter-spacing: 0.22em; }
    .cfg-titulo::before { content: ''; width: 14px; height: 2px; background: var(--v-ambar); }
    .cfg-fila { display: grid; grid-template-columns: 1fr auto; align-items: center;
                column-gap: 10px; row-gap: 4px; margin-top: 9px; }
    .cfg-fila:first-of-type { margin-top: 0; }
    .cfg-etiqueta { color: #cfe2ff; font-size: 10px; letter-spacing: 0.12em; }
    .cfg-valor { min-width: 46px; color: var(--v-ambar); font-size: 11px; font-weight: 700;
                 letter-spacing: 0.05em; text-align: right; }
    .cfg-rango { grid-column: 1 / -1; width: 100%; height: 18px; margin: 0; cursor: pointer;
                 accent-color: #58e6ff; }
    .cfg-toggle { display: flex; align-items: flex-start; gap: 10px; margin-top: 10px; cursor: pointer;
                  padding-top: 9px; border-top: 1px solid rgba(125, 239, 255, 0.1); }
    .cfg-toggle:first-of-type { margin-top: 4px; border-top: 0; padding-top: 0; }
    .cfg-check { width: 16px; height: 16px; margin: 1px 0 0; flex: 0 0 auto; cursor: pointer;
                 accent-color: #58e6ff; }
    .cfg-toggle-texto { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .cfg-toggle-texto b { color: #d8e9ff; font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; }
    .cfg-toggle-texto small { color: #7a91b8; font-size: 9px; line-height: 1.4; }
    .cfg-calidades { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .cfg-calidad { padding: 9px 8px; cursor: pointer; font: inherit; font-size: 11px; font-weight: 700;
                   letter-spacing: 0.16em; color: #cfe2ff;
                   background: linear-gradient(160deg, rgba(18, 24, 56, 0.92), rgba(8, 9, 24, 0.92));
                   border: 1px solid rgba(125, 239, 255, 0.2);
                   clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
                   transition: border-color 0.15s, background 0.15s, color 0.15s, transform 0.15s; }
    .cfg-calidad:hover { border-color: rgba(125, 239, 255, 0.58); transform: translateY(-1px); }
    .cfg-calidad.activa { border-color: var(--v-ambar); color: #fff0c4;
                          background: linear-gradient(160deg, rgba(58, 42, 22, 0.88), rgba(18, 12, 28, 0.92));
                          box-shadow: inset 0 0 0 1px rgba(255, 209, 102, 0.24), 0 0 18px rgba(255, 209, 102, 0.14); }
    .cfg-nota { margin-top: 8px; color: #8fa9d3; font-size: 9.5px; line-height: 1.5; letter-spacing: 0.04em; }
    .cfg-pie { display: flex; align-items: center; justify-content: space-between; gap: 12px;
               margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(125, 239, 255, 0.14); }
    .cfg-pie-pista { color: #6d82a8; font-size: 9px; letter-spacing: 0.12em; line-height: 1.5; }
    .cfg-acciones { display: flex; align-items: center; gap: 9px; }
    .cfg-btn { padding: 10px 18px; cursor: pointer; font: inherit; font-size: 11px; font-weight: 700;
               letter-spacing: 0.16em; text-transform: uppercase; color: #cfe2ff;
               background: rgba(8, 10, 26, 0.72); border: 1px solid rgba(125, 239, 255, 0.26);
               clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
               transition: border-color 0.15s, color 0.15s, transform 0.15s, box-shadow 0.15s; }
    .cfg-btn:hover { border-color: var(--v-cian); color: #e6fbff; transform: translateY(-1px); }
    .cfg-btn.principal { color: #03131b; border-color: #d6fdff;
                         background: linear-gradient(180deg, #b4fbff 0%, #58e6ff 45%, #22c8ea 100%);
                         box-shadow: 0 0 26px rgba(41, 230, 255, 0.3); }
    .cfg-btn.principal:hover { color: #03131b; filter: brightness(1.06); }
    @media (max-width: 680px) {
      .cfg-grid { grid-template-columns: 1fr; }
      .cfg-bloque.cfg-ancho { grid-column: auto; }
      .cfg-nota-cabecera { display: none; }
      .cfg-pie { flex-direction: column; align-items: stretch; }
      .cfg-acciones { justify-content: flex-end; }
    }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.id = 'ajustes';
  raiz.className = 'oculto';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-labelledby', 'ajustes-titulo');
  const rango = (clave) => RANGOS.find((r) => r.clave === clave);
  raiz.innerHTML = `
    <div class="cfg-panel" tabindex="-1">
      <div class="cfg-cabecera">
        <div>
          <div class="cfg-kicker">IRON VEIL · CONFIGURACIÓN</div>
          <h1 id="ajustes-titulo">AJUSTES</h1>
        </div>
        <div class="cfg-nota-cabecera">Los cambios se aplican al instante y quedan guardados en este navegador.</div>
      </div>
      <div class="cfg-grid">
        <section class="cfg-bloque" aria-label="Sonido">
          <div class="cfg-titulo">SONIDO</div>
          ${filaRango(rango('volumenMaestro'))}
          ${filaRango(rango('volumenMusica'))}
          ${filaRango(rango('volumenEfectos'))}
          ${filaToggle('musicaMenu', 'MÚSICA EN LOS MENÚS', 'Ambiente sintetizado tras tu primer clic o tecla.')}
        </section>
        <section class="cfg-bloque" aria-label="Controles y cámara">
          <div class="cfg-titulo">CONTROLES Y CÁMARA</div>
          ${filaRango(rango('sensibilidad'))}
          ${filaRango(rango('fov'))}
          ${filaToggle('invertirY', 'INVERTIR EJE VERTICAL', 'Invierte el movimiento vertical del ratón.')}
          ${filaToggle('sacudidaCamara', 'SACUDIDA DE CÁMARA', 'Sacudida al recibir daño y cabeceo al correr.')}
        </section>
        <section class="cfg-bloque cfg-ancho" aria-label="Gráficos">
          <div class="cfg-titulo">GRÁFICOS</div>
          <div class="cfg-calidades" role="group" aria-label="Calidad gráfica">
            ${Object.values(CALIDADES)
              .map(
                (q) =>
                  `<button type="button" class="cfg-calidad" data-calidad="${q.id}" aria-pressed="false">${q.nombre}</button>`
              )
              .join('')}
          </div>
          <div class="cfg-nota"></div>
        </section>
      </div>
      <div class="cfg-pie">
        <span class="cfg-pie-pista">ESC o VOLVER para regresar · los ajustes no cambian las reglas de la partida.</span>
        <div class="cfg-acciones">
          <button type="button" class="cfg-btn cfg-restablecer">RESTABLECER</button>
          <button type="button" class="cfg-btn principal cfg-volver">VOLVER</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(raiz);

  const controles = new Map();
  for (const el of raiz.querySelectorAll('[data-ajuste]')) controles.set(el.dataset.ajuste, el);
  const salidas = new Map();
  for (const el of raiz.querySelectorAll('.cfg-valor')) salidas.set(el.dataset.valor, el);
  const botonesCalidad = [...raiz.querySelectorAll('.cfg-calidad')];
  const notaCalidad = raiz.querySelector('.cfg-nota');
  let visible = false;

  function refrescarSalida(clave, valor) {
    const salida = salidas.get(clave);
    if (!salida) return;
    const formato = FORMATOS[clave];
    salida.textContent = formato ? formato(valor) : String(valor);
  }

  function sincronizarCalidad(calidad = 'media') {
    const id = CALIDADES[calidad] ? calidad : 'media';
    for (const boton of botonesCalidad) {
      const activo = boton.dataset.calidad === id;
      boton.classList.toggle('activa', activo);
      boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
    }
    notaCalidad.textContent = CALIDADES[id].nota;
  }

  function sincronizar(ajustes = {}, calidad = 'media') {
    for (const [clave, el] of controles) {
      if (!(clave in ajustes)) continue;
      const valor = ajustes[clave];
      if (el.type === 'checkbox') el.checked = !!valor;
      else el.value = String(valor);
      refrescarSalida(clave, valor);
    }
    sincronizarCalidad(calidad);
  }

  function aplicarControl(el) {
    const clave = el.dataset.ajuste;
    if (!clave) return;
    const valor = el.type === 'checkbox' ? el.checked : Number(el.value);
    const aplicado = alCambiar ? alCambiar(clave, valor) : valor;
    if (el.type !== 'checkbox' && aplicado != null && Number.isFinite(Number(aplicado))) {
      el.value = String(aplicado);
      refrescarSalida(clave, Number(aplicado));
    } else {
      refrescarSalida(clave, el.type === 'checkbox' ? el.checked : Number(el.value));
    }
  }

  raiz.addEventListener('input', (e) => {
    if (e.target.matches && e.target.matches('.cfg-rango')) aplicarControl(e.target);
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.matches && e.target.matches('.cfg-check')) aplicarControl(e.target);
  });
  raiz.addEventListener('click', (e) => {
    const botonCalidad = e.target.closest('.cfg-calidad');
    if (botonCalidad) {
      const aplicado = alCambiar ? alCambiar('calidad', botonCalidad.dataset.calidad) : botonCalidad.dataset.calidad;
      sincronizarCalidad(aplicado ?? botonCalidad.dataset.calidad);
      return;
    }
    if (e.target.closest('.cfg-restablecer')) {
      alRestablecer?.();
      return;
    }
    if (e.target.closest('.cfg-volver') || e.target === raiz) {
      alCerrar?.();
    }
  });

  return {
    get visible() {
      return visible;
    },
    mostrar(ajustes = {}, calidad = 'media') {
      sincronizar(ajustes, calidad);
      raiz.classList.remove('oculto');
      visible = true;
      const panel = raiz.querySelector('.cfg-panel');
      if (panel) {
        panel.scrollTop = 0;
        setTimeout(() => panel.focus({ preventScroll: true }), 0);
      }
    },
    actualizar(ajustes = {}, calidad = 'media') {
      sincronizar(ajustes, calidad);
    },
    ocultar() {
      raiz.classList.add('oculto');
      visible = false;
    },
  };
}
