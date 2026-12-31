// Habilidades de clase con contrajuego. El estado se integra con las
// colisiones normales (lógica pura: sin Three.js, sin DOM, sin red).
//
// - Asalto · Impulso: embestida horizontal breve (0,28 s) y lineal; 8,5 s de recarga.
// - Pesada · Escudo cinético: 2,6 s de escudo frontal (~109° de arco) que absorbe
//   hasta 55 de daño; ralentiza un 35 % mientras está activo y tiene 14 s de recarga.
//   Los golpes por la espalda o los laterales lo ignoran y al agotarse se rompe.
// - Explorador · Paso aéreo: impulso de 16 m/s (0,34 s; en el aire mantiene altura)
//   y pulso de rastreo que marca objetivos a 20 m durante 4 s; 7,5 s de recarga.
export const HABILIDADES = {
  asalto: {
    nombre: 'Impulso',
    descripcion: 'Embestida horizontal breve y lineal.',
    recarga: 8.5,
    duracion: 0.28,
    velocidad: 14,
    tipo: 'impulso',
  },
  pesada: {
    nombre: 'Escudo cinético',
    descripcion: 'Escudo frontal de 2,6 s que absorbe hasta 55 de daño; ralentiza un 35 %.',
    recarga: 14,
    duracion: 2.6,
    escudo: 55,
    lentitud: 0.35,
    tipo: 'escudo',
  },
  explorador: {
    nombre: 'Paso aéreo',
    descripcion: 'Paso rápido (16 m/s) y pulso que marca objetivos a 20 m durante 4 s.',
    recarga: 7.5,
    duracion: 0.34,
    velocidad: 16,
    pulso: { radio: 20, duracion: 4 },
    tipo: 'paso',
  },
};

export function actualizarHabilidad(e, input, clase, wx, wz, fx, fz, dt) {
  e.habilidadEspera = Math.max(0, (e.habilidadEspera || 0) - dt);
  e.habilidadTiempo = Math.max(0, (e.habilidadTiempo || 0) - dt);
  e.pulsoTiempo = Math.max(0, (e.pulsoTiempo || 0) - dt);
  // Al terminar el escudo (por tiempo o por rotura) no queda nada que absorba.
  if ((e.habilidadTiempo || 0) <= 0 && e.habilidadTipo === 'pesada') e.escudo = 0;

  const config = HABILIDADES[clase];
  if (!input.habilidad || !config || e.habilidadEspera > 0) return;

  e.habilidadTipo = clase;
  e.habilidadEspera = config.recarga;
  e.habilidadTiempo = config.duracion;
  e.habilidadX = wx || wz ? wx : fx;
  e.habilidadZ = wx || wz ? wz : fz;

  if (config.tipo === 'escudo') {
    // Sin impulso: la placa se despliega y frena el movimiento mientras dura.
    e.escudo = config.escudo;
    return;
  }

  e.vx = e.habilidadX * config.velocidad;
  e.vz = e.habilidadZ * config.velocidad;
  if (config.tipo === 'paso') {
    // Paso aéreo: si se usa en el aire, sostiene la altura durante el impulso.
    if (!e.enSuelo) e.vy = Math.max(e.vy || 0, 1.4);
    if (config.pulso) {
      e.pulsoTiempo = config.pulso.duracion;
      e.pulsoRadio = config.pulso.radio;
      e.pulsoVersion = (e.pulsoVersion || 0) + 1;
    }
  }
}

// Multiplicador de velocidad por habilidad activa (la Pesada se ralentiza con
// el escudo desplegado). El resto del tiempo devuelve 1.
export function factorVelocidadHabilidad(e) {
  if (!e || (e.habilidadTiempo || 0) <= 0 || e.habilidadTipo !== 'pesada' || (e.escudo || 0) <= 0) {
    return 1;
  }
  const config = HABILIDADES.pesada;
  return Math.max(0.3, 1 - config.lentitud);
}

// ¿El ataque llega de frente? `yaw` es la orientación del defensor (yaw 0 mira
// a -z) y (vx, vz) la velocidad del proyectil que viaja hacia él. Un disparo
// frontal viaja en sentido contrario a la mirada (producto escalar ≤ -0,3).
export function esGolpeFrontal(yaw, vx = 0, vz = 0, umbral = -0.3) {
  const v = Math.hypot(vx, vz);
  if (v < 1e-6) return false;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  return (vx * fx + vz * fz) / v <= umbral;
}

// Aplica el escudo de la Pesada al daño entrante. Muta `e` (escudo y, si se
// rompe, habilidadTiempo) y devuelve el daño que pasa, lo absorbido y si el
// golpe era frontal. Fuera del escudo o por la espalda el daño pasa íntegro.
export function absorberDanoHabilidad(e, dano, opciones = {}) {
  const total = Math.max(0, Number(dano) || 0);
  const escudoActual = Math.max(0, Number(e?.escudo) || 0);
  const activo =
    !!e && (e.habilidadTiempo || 0) > 0 && e.habilidadTipo === 'pesada' && escudoActual > 0;
  if (!activo) {
    return { dano: total, absorbido: 0, escudo: escudoActual, roto: false, frontal: false };
  }
  const { yaw = 0, vx = 0, vz = 0 } = opciones;
  if (!esGolpeFrontal(yaw, vx, vz)) {
    return { dano: total, absorbido: 0, escudo: escudoActual, roto: false, frontal: false };
  }
  const absorbido = Math.min(escudoActual, total);
  e.escudo = escudoActual - absorbido;
  const roto = e.escudo <= 0;
  if (roto) {
    e.escudo = 0;
    e.habilidadTiempo = 0;
  }
  return { dano: total - absorbido, absorbido, escudo: e.escudo, roto, frontal: true };
}
