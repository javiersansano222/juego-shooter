import { HABILIDADES } from '../logic/habilidadesMovimiento.js';

export function crearIndicadorHabilidad() {
  const estilo = document.createElement('style');
  estilo.textContent = `
    #habilidad-mov { position:fixed; right:18px; bottom:204px; z-index:12; pointer-events:none;
      color:#d5eff6; font:600 11px ui-monospace,monospace; text-shadow:0 2px 6px #000; text-align:right; }
    #habilidad-mov[hidden] { display:none; }
    #habilidad-mov .estado-hab { padding:8px 12px; background:#101a25d9; border-right:2px solid #82d6e8; }
    #habilidad-mov .mano-hab { width:105px; height:125px; margin:0 0 8px auto; opacity:0;
      filter:drop-shadow(0 0 7px #78d6ed88); transform-origin:bottom right; }
    #habilidad-mov .dedo { transform-box:fill-box; transform-origin:bottom center; }
    #habilidad-mov.activa .mano-hab { animation:manoHab .9s ease both; }
    #habilidad-mov.activa .dedo { animation:dedoHab .65s ease both; }
    #habilidad-mov[data-clase="pesada"] .dedo { animation-delay:.08s !important; }
    #habilidad-mov[data-clase="explorador"] .mano-hab { transform:rotate(-18deg); }
    @keyframes manoHab { 0% { opacity:0; transform:translate(24px,35px) rotate(15deg); }
      24%,65% { opacity:1; transform:translate(0,0) rotate(0); }
      100% { opacity:0; transform:translate(14px,20px); } }
    @keyframes dedoHab { 0%,100% { transform:scaleY(1); } 40% { transform:scaleY(.72); } }
    @media(prefers-reduced-motion:reduce) {
      #habilidad-mov.activa .mano-hab { animation:none; opacity:1; }
      #habilidad-mov.activa .dedo { animation:none; }
    }
  `;
  document.head.appendChild(estilo);
  const raiz = document.createElement('div');
  raiz.id = 'habilidad-mov';
  raiz.hidden = true;
  raiz.innerHTML = '<svg class="mano-hab" viewBox="0 0 110 130" aria-hidden="true">' +
    '<g fill="#263743" stroke="#90c9d6" stroke-width="2" stroke-linejoin="round">' +
    '<path d="M37 78 L30 57 Q27 49 22 53 Q18 57 23 69 L30 91 Q34 103 43 107 L44 120 L83 120 L81 103 Q94 92 94 76 L89 62 L42 61 Z"/>' +
    '<g class="dedo"><rect x="36" y="27" width="13" height="43" rx="6"/><path d="M37 45 H48"/></g>' +
    '<g class="dedo"><rect x="50" y="17" width="13" height="51" rx="6"/><path d="M51 39 H62"/></g>' +
    '<g class="dedo"><rect x="64" y="23" width="13" height="46" rx="6"/><path d="M65 43 H76"/></g>' +
    '<g class="dedo"><rect x="78" y="34" width="12" height="37" rx="6"/><path d="M79 50 H89"/></g>' +
    '<path d="M43 73 L78 73 L84 88 L73 101 L45 98 L36 86 Z" fill="#435969"/>' +
    '<path d="M44 108 L82 108 L85 124 L42 124 Z" fill="#1d2b37"/>' +
    '<path d="M51 82 L69 82 L74 90 L53 91 Z" fill="#81cfe0"/>' +
    '</g></svg><div class="estado-hab" aria-live="polite"></div>';
  document.body.appendChild(raiz);
  const etiqueta = raiz.querySelector('.estado-hab');
  let anterior = 0, temporizador = null;
  return {
    actualizar(estado, clase, visible) {
      raiz.hidden = !visible;
      if (!visible || !estado) { anterior = 0; raiz.classList.remove('activa'); return; }
      const config = HABILIDADES[clase];
      if (!config) return;
      raiz.dataset.clase = clase;
      const espera = estado.habilidadEspera || 0;
      const texto = 'E · ' + config.nombre.toUpperCase() + ' · ' + (espera > 0 ? Math.ceil(espera) + ' s' : 'LISTA');
      if (etiqueta.textContent !== texto) etiqueta.textContent = texto;
      if (espera > anterior + 1) {
        raiz.classList.remove('activa');
        void raiz.offsetWidth;
        raiz.classList.add('activa');
        clearTimeout(temporizador);
        temporizador = setTimeout(() => raiz.classList.remove('activa'), 950);
      }
      anterior = espera;
    },
  };
}
