// Tokens visuales compartidos por menú y HUD. Una sola fuente de verdad para
// paleta, tipografía, cristales y recortes; las pantallas solo componen.

export function hex(color) {
  return `#${(Number(color) || 0).toString(16).padStart(6, '0')}`;
}

// Fondo CSS que imita el patrón procedural del personaje para las muestras de
// camuflaje (tarjetas del menú y recompensas del resultado).
export function fondoCamuflaje(camo = {}) {
  const base = hex(camo.color ?? 0x2ec4d6);
  const acento = hex(camo.acento ?? 0xffd166);
  const sec = hex(camo.secundario ?? 0x15516b);
  switch (camo.patron) {
    case 'digital':
      return (
        `linear-gradient(135deg, ${acento} 0 6%, transparent 6%), ` +
        `repeating-conic-gradient(from 0deg at 50% 50%, ${base} 0 25%, ${sec} 0 50%) 0 0 / 14px 14px, ${base}`
      );
    case 'camuflaje':
      return (
        `radial-gradient(circle at 26% 30%, ${sec} 0 16%, transparent 17%), ` +
        `radial-gradient(circle at 74% 62%, ${base} 0 22%, transparent 23%), ` +
        `radial-gradient(circle at 40% 78%, ${acento} 0 8%, transparent 9%), ` +
        `radial-gradient(circle at 70% 20%, ${acento} 0 6%, transparent 7%), ${sec}`
      );
    case 'rayas':
      return (
        `repeating-linear-gradient(135deg, ${base} 0 9px, ${sec} 9px 14px, ${acento} 14px 16px, ${sec} 16px 22px)`
      );
    case 'hexagonal':
      return (
        `radial-gradient(circle at 50% 50%, ${sec} 0 44%, transparent 46%) 0 0 / 14px 12px, ` +
        `radial-gradient(circle at 50% 50%, ${base} 0 44%, transparent 46%) 7px 6px / 14px 12px, ${acento}`
      );
    case 'liso':
    default:
      return `linear-gradient(140deg, ${base} 0 52%, ${sec} 52% 62%, ${acento} 62% 76%, ${base} 76% 100%)`;
  }
}

const TOKENS = `
  :root {
    --v-bg: #070a17;
    --v-panel: rgba(12, 14, 34, 0.82);
    --v-panel-fuerte: rgba(9, 10, 26, 0.94);
    --v-borde: rgba(140, 225, 255, 0.22);
    --v-borde-fuerte: rgba(143, 252, 255, 0.62);
    --v-tinta: #eaf4ff;
    --v-tinta-suave: #a9bddc;
    --v-tinta-tenue: #6d82a8;
    --v-cian: #7defff;
    --v-cian-fuerte: #29e6ff;
    --v-ambar: #ffd166;
    --v-naranja: #ff9a52;
    --v-rosa: #ff6fae;
    --v-verde: #4df0b0;
    --v-rojo: #ff6b6b;
    --v-violeta: #a98bff;
    --v-mono: ui-monospace, "Cascadia Mono", "SF Mono", Consolas, monospace;
    --v-sombra: 0 24px 70px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.5);
    --v-recorte: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));
    --v-recorte-sm: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 9px 100%, 0 calc(100% - 9px));
  }
  .v-kicker {
    font-family: var(--v-mono);
    font-size: 11px;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: var(--v-cian);
  }
`;

export function inyectarTokens() {
  if (typeof document === 'undefined' || document.getElementById('vatio-tokens')) return;
  const estilo = document.createElement('style');
  estilo.id = 'vatio-tokens';
  estilo.textContent = TOKENS;
  document.head.appendChild(estilo);
}
