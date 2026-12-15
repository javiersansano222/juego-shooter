// Panel F3: llamadas de dibujo y estado del juego desde la primera escena
// (regla del proyecto 3 — "herramientas para que el agente vea").
const FILAS = [
  'fps',
  'ms',
  'llamadas',
  'triangulos',
  'vel',
  'sitio',
  'vida',
  'bots',
  'puntos',
  'mision',
  'tick',
  'rtt',
  'buffer',
  'anfitrion',
  'red',
  'partida',
];

export function crearPanelF3() {
  const panel = document.createElement('div');
  Object.assign(panel.style, {
    position: 'fixed',
    top: '10px',
    left: '12px',
    padding: '8px 12px',
    background: 'rgba(6, 10, 18, 0.82)',
    border: '1px solid #2a3b55',
    borderRadius: '6px',
    color: '#9fe8ff',
    fontSize: '12px',
    lineHeight: '1.55',
    minWidth: '230px',
    pointerEvents: 'none',
    zIndex: '20',
    whiteSpace: 'pre',
    display: 'none',
  });
  document.body.appendChild(panel);

  const celdas = {};
  for (const clave of FILAS) {
    const fila = document.createElement('div');
    const etiqueta = document.createElement('span');
    etiqueta.textContent = clave.padEnd(12, ' ');
    etiqueta.style.color = '#5f7396';
    const valor = document.createElement('span');
    valor.textContent = '—';
    fila.append(etiqueta, valor);
    panel.appendChild(fila);
    celdas[clave] = valor;
  }
  const pie = document.createElement('div');
  pie.textContent = 'sesion-06 · v0.6.0';
  pie.style.cssText = 'margin-top:6px;color:#44536f;border-top:1px solid #1d2942;padding-top:4px;';
  panel.appendChild(pie);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F3') {
      e.preventDefault();
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    }
  });

  return {
    poner(clave, valor) {
      if (celdas[clave]) celdas[clave].textContent = String(valor);
    },
    mostrar(visible) {
      panel.style.display = visible ? 'block' : 'none';
    },
  };
}
