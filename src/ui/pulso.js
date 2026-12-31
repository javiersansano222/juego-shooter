// Marcadores en pantalla del pulso de rastreo del Explorador: señalan a los
// objetivos dentro del radio del pulso aunque estén detrás de coberturas.
export function crearMarcasPulso() {
  const estilo = document.createElement('style');
  estilo.textContent = `
    #pulso-marcas { position:fixed; inset:0; z-index:11; pointer-events:none; overflow:hidden; }
    #pulso-marcas[hidden] { display:none; }
    .pulso-marca { position:absolute; transform:translate(-50%,-50%); display:flex;
      flex-direction:column; align-items:center; gap:2px; color:#b8f7ff;
      font:700 10px ui-monospace,monospace; text-shadow:0 1px 5px #001018, 0 0 8px #24c9e688; }
    .pulso-marca i { width:11px; height:11px; border:2px solid #7ff2ff; transform:rotate(45deg);
      box-shadow:0 0 9px #46d9ffaa, inset 0 0 4px #9ff6ff88; background:rgba(30,170,210,0.18);
      animation:pulsoMarca 1.1s ease-in-out infinite; }
    .pulso-marca span { padding:0 4px; background:rgba(6,20,28,0.62); border-radius:2px; }
    @keyframes pulsoMarca { 0%,100% { opacity:.72; transform:rotate(45deg) scale(.92); }
      50% { opacity:1; transform:rotate(45deg) scale(1.12); } }
    @media(prefers-reduced-motion:reduce) { .pulso-marca i { animation:none; } }
  `;
  document.head.appendChild(estilo);
  const raiz = document.createElement('div');
  raiz.id = 'pulso-marcas';
  raiz.hidden = true;
  document.body.appendChild(raiz);
  const pool = [];
  return {
    actualizar(marcas = [], activo = false) {
      raiz.hidden = !activo && marcas.length === 0;
      while (pool.length < marcas.length) {
        const el = document.createElement('div');
        el.className = 'pulso-marca';
        el.innerHTML = '<i></i><span></span>';
        raiz.appendChild(el);
        pool.push(el);
      }
      for (let i = 0; i < pool.length; i++) {
        const el = pool[i];
        if (i >= marcas.length) {
          if (el.style.display !== 'none') el.style.display = 'none';
          continue;
        }
        const m = marcas[i];
        el.style.display = '';
        el.style.left = `${m.x.toFixed(1)}px`;
        el.style.top = `${m.y.toFixed(1)}px`;
        el.dataset.restante = String(Math.ceil(m.restante ?? 0));
        const texto = `${Math.max(1, Math.round(m.distancia))} m`;
        const span = el.querySelector('span');
        if (span.textContent !== texto) span.textContent = texto;
      }
    },
  };
}
