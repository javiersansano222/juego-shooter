// Distrito 09 — mapa de ciudad para el multijugador.
// Dato puro: lo usan la lógica (colisión AABB) y el render.
//
// La planta es una cruz: una calle norte-sur y otra este-oeste que se cruzan en
// una plaza central. Alrededor hay cuatro manzanas de edificios con callejones
// de 4 m (perfectos para wall-run), azoteas conectadas por escalerillas y una
// pasarela elevada que cruza la avenida principal.
//
// Cajas como [x1, y1, z1, x2, y2, z2].

const caja = (nombre, tipo, min, max, extra = {}) => ({ nombre, tipo, min, max, ...extra });

export const CIUDAD = [
  // --- Suelo y límites del distrito -------------------------------------
  caja('asfalto', 'suelo', [-70, -2, -70], [70, 0, 70]),
  caja('limite-norte', 'muro', [-68, 0, -70], [68, 12, -64]),
  caja('limite-sur', 'muro', [-68, 0, 64], [68, 12, 70]),
  caja('limite-oeste', 'muro', [-70, 0, -64], [-64, 12, 64]),
  caja('limite-este', 'muro', [64, 0, -64], [70, 12, 64]),

  // --- Manzana noroeste --------------------------------------------------
  caja('torre-nw', 'edificio', [-58, 0, -58], [-38, 16, -38], { variante: 0 }),
  caja('bloque-n', 'edificio', [-34, 0, -58], [-14, 10, -42], { variante: 1 }),
  caja('oficina-nw', 'edificio', [-58, 0, -34], [-42, 7, -16], { variante: 2 }),
  caja('torre-nw2', 'edificio', [-38, 0, -34], [-14, 13, -14], { variante: 1 }),

  // --- Manzana noreste ---------------------------------------------------
  caja('torre-ne', 'edificio', [14, 0, -58], [38, 18, -36], { variante: 2 }),
  caja('bloque-ne', 'edificio', [42, 0, -58], [58, 8, -36], { variante: 0 }),
  caja('tienda-ne', 'edificio', [16, 0, -30], [36, 6, -14], { variante: 1 }),
  caja('torre-reloj', 'edificio', [40, 0, -30], [58, 15, -14], { variante: 2 }),

  // --- Manzana suroeste --------------------------------------------------
  caja('almacen-sw', 'edificio', [-58, 0, 14], [-38, 9, 34], { variante: 0 }),
  caja('torre-sw', 'edificio', [-34, 0, 16], [-14, 18, 38], { variante: 2 }),
  caja('bloque-sw', 'edificio', [-58, 0, 38], [-36, 12, 58], { variante: 1 }),
  caja('deposito-sw', 'edificio', [-32, 0, 42], [-14, 7, 58], { variante: 0 }),

  // --- Manzana sureste ---------------------------------------------------
  caja('torre-se', 'edificio', [14, 0, 14], [36, 14, 34], { variante: 1 }),
  caja('bloque-se', 'edificio', [40, 0, 16], [58, 20, 36], { variante: 0 }),
  caja('tienda-se', 'edificio', [16, 0, 38], [36, 7, 58], { variante: 2 }),
  caja('torre-se2', 'edificio', [40, 0, 40], [58, 11, 58], { variante: 1 }),

  // --- Plaza central -----------------------------------------------------
  caja('plaza-base', 'plaza', [-6, 0, -6], [6, 1.2, 6]),
  caja('plaza-alta', 'plaza', [-4, 1.2, -4], [4, 2.6, 4]),

  // --- Cobertura y vehículos en las calles -------------------------------
  caja('contenedor-sur', 'contenedor', [6, 0, 17], [12, 2.6, 23], { color: 0xff8a3c }),
  caja('contenedor-norte', 'contenedor', [-12, 0, -28], [-7, 2.6, -22], { color: 0x2f8fb8 }),
  caja('contenedor-norte-este', 'contenedor', [7, 0, -28], [12, 2.6, -22], { color: 0x3c9a63 }),
  caja('contenedor-este', 'contenedor', [20, 0, 6], [26, 2.6, 11], { color: 0xb8473f }),
  caja('contenedor-oeste', 'contenedor', [-26, 0, -8], [-20, 2.6, -3], { color: 0xc9a23c }),

  caja('coche-sur', 'coche', [-5, 0, 14], [-1, 1.5, 19], { color: 0xb8bec7 }),
  caja('coche-norte', 'coche', [2, 0, -20], [6, 1.5, -15], { color: 0x3c4b63 }),
  caja('coche-este', 'coche', [18, 0, -12], [23, 1.5, -8], { color: 0x8a3f45 }),
  caja('coche-oeste', 'coche', [-23, 0, 8], [-18, 1.5, 12], { color: 0xd1a34a }),

  caja('barrera-sur', 'barrera', [-4, 0, 10], [4, 1.1, 11.5]),
  caja('barrera-norte', 'barrera', [-4, 0, -11.5], [4, 1.1, -10]),
  caja('barrera-oeste', 'barrera', [-13, 0, -3], [-11.6, 1.1, 4]),
  caja('barrera-este', 'barrera', [11.6, 0, -4], [13, 1.1, 3]),

  // --- Pasarela elevada sobre la avenida principal -----------------------
  caja('pasarela-norte', 'puente', [-14, 5.2, -30], [14, 5.7, -26]),
  caja('pilar-pasarela-oeste', 'pilar', [-10.4, 0, -28.4], [-9.6, 5.2, -27.6]),
  caja('pilar-pasarela-este', 'pilar', [9.6, 0, -28.4], [10.4, 5.2, -27.6]),

  // --- Escalerillas de incendios: suben a las azoteas --------------------
  // Torre suroeste (azotea a 18 m).
  caja('escalera-sw-1', 'plataforma', [-14, 3.0, 18], [-12.6, 3.4, 24]),
  caja('escalera-sw-2', 'plataforma', [-14, 6.0, 22], [-12.6, 6.4, 28]),
  caja('escalera-sw-3', 'plataforma', [-14, 9.0, 18], [-12.6, 9.4, 24]),
  caja('escalera-sw-4', 'plataforma', [-14, 12.0, 22], [-12.6, 12.4, 28]),
  caja('escalera-sw-5', 'plataforma', [-14, 15.0, 18], [-12.6, 15.4, 24]),

  // Torre sureste (azotea a 14 m).
  caja('escalera-se-1', 'plataforma', [12.6, 3.0, 16], [14, 3.4, 22]),
  caja('escalera-se-2', 'plataforma', [12.6, 6.0, 20], [14, 6.4, 26]),
  caja('escalera-se-3', 'plataforma', [12.6, 9.0, 16], [14, 9.4, 22]),
  caja('escalera-se-4', 'plataforma', [12.6, 12.0, 20], [14, 12.4, 26]),

  // Torre noroeste (azotea a 16 m).
  caja('escalera-nw-1', 'plataforma', [-38, 3.0, -54], [-36.6, 3.4, -48]),
  caja('escalera-nw-2', 'plataforma', [-38, 6.0, -50], [-36.6, 6.4, -44]),
  caja('escalera-nw-3', 'plataforma', [-38, 9.0, -54], [-36.6, 9.4, -48]),
  caja('escalera-nw-4', 'plataforma', [-38, 12.0, -50], [-36.6, 12.4, -44]),
  caja('escalera-nw-5', 'plataforma', [-38, 14.0, -54], [-36.6, 14.4, -48]),

  // Torre noreste (azotea a 18 m).
  caja('escalera-ne-1', 'plataforma', [12.6, 3.0, -54], [14, 3.4, -48]),
  caja('escalera-ne-2', 'plataforma', [12.6, 6.0, -50], [14, 6.4, -44]),
  caja('escalera-ne-3', 'plataforma', [12.6, 9.0, -54], [14, 9.4, -48]),
  caja('escalera-ne-4', 'plataforma', [12.6, 12.0, -50], [14, 12.4, -44]),
  caja('escalera-ne-5', 'plataforma', [12.6, 15.0, -54], [14, 15.4, -48]),

  // --- Climatizadores y casetas en las azoteas ---------------------------
  caja('tejado-nw-1', 'prop', [-50, 16, -52], [-44, 17.2, -46]),
  caja('tejado-nw-2', 'prop', [-44, 16, -50], [-40, 16.8, -44]),
  caja('tejado-nw2', 'prop', [-30, 13, -28], [-24, 14, -22]),
  caja('tejado-ne-1', 'prop', [20, 18, -52], [26, 19.4, -46]),
  caja('tejado-ne-2', 'prop', [30, 18, -44], [34, 18.8, -40]),
  caja('tejado-sw', 'prop', [-30, 18, 22], [-24, 19, 28]),
  caja('tejado-se', 'prop', [24, 14, 20], [30, 15.2, 26]),
  caja('tejado-tienda-ne', 'prop', [20, 6, -26], [26, 7.2, -20]),
  caja('tejado-tienda-se', 'prop', [24, 7, 44], [30, 8.2, 50]),
];

// Reparto de apariciones sobre las calles, mirando hacia la plaza central.
// Todas están lejos de fachadas, contenedores y vehículos.
export const APARICIONES_RED = [
  { x: 0, y: 0.02, z: 30, yaw: 0 },
  { x: 0, y: 0.02, z: -30, yaw: Math.PI },
  { x: 30, y: 0.02, z: 0, yaw: Math.PI / 2 },
  { x: -30, y: 0.02, z: 0, yaw: -Math.PI / 2 },
  { x: -8, y: 0.02, z: 30, yaw: 0 },
  { x: 8, y: 0.02, z: -30, yaw: Math.PI },
  { x: 30, y: 0.02, z: 8, yaw: Math.PI / 2 },
  { x: -30, y: 0.02, z: -8, yaw: -Math.PI / 2 },
];

// Rutas de patrulla por Distrito 09: callejones, escalerillas, azoteas y la
// pasarela. Los puntos con `salto: true` piden saltar al llegar al borde.
const ESCALERA_SW = [
  { x: -10.8, y: 0, z: 20.8 },
  { x: -13.3, y: 3.4, z: 19.8 },
  { x: -13.3, y: 6.4, z: 26 },
  { x: -13.3, y: 9.4, z: 19.8 },
  { x: -13.3, y: 12.4, z: 26 },
  { x: -13.3, y: 15.4, z: 19.8 },
  { x: -19, y: 18, z: 22 },
];
const ESCALERA_SE = [
  { x: 13.3, y: 0, z: 14.8 },
  { x: 13.3, y: 3.4, z: 17.2 },
  { x: 13.3, y: 6.4, z: 24.8 },
  { x: 13.3, y: 9.4, z: 17.2 },
  { x: 13.3, y: 12.4, z: 24.8 },
  { x: 19, y: 14, z: 22 },
];
export const RUTAS_PATRULLA_D09 = [
  [
    { x: 0, y: 0, z: 30 },
    ...ESCALERA_SW,
    { x: -28, y: 18, z: 31 },
    { x: -10, y: 0, z: 32 },
  ],
  [
    { x: 30, y: 0, z: 0 },
    { x: 16, y: 0, z: 5 },
    { x: 10, y: 0, z: 5 },
    ...ESCALERA_SE,
    { x: 28, y: 14, z: 28 },
    { x: 10, y: 0, z: 30 },
    { x: 13, y: 0, z: 30 },
    { x: 13, y: 0, z: 8 },
  ],
  [
    { x: 0, y: 0, z: -30 },
    { x: 0, y: 0, z: -20 },
    { x: -9.5, y: 0, z: -21 },
    { x: -9.5, y: 2.6, z: -24 },
    { x: -9.5, y: 5.7, z: -28 },
    { x: 8, y: 5.7, z: -28 },
    { x: 0, y: 0, z: -20 },
  ],
  [
    { x: -30, y: 0, z: 0 },
    { x: -30, y: 0, z: -12 },
    { x: -16, y: 0, z: -12 },
    { x: -8, y: 0, z: -10 },
    { x: -8, y: 0, z: 8 },
    { x: -8, y: 0, z: 20 },
    ...ESCALERA_SW,
    { x: -28, y: 18, z: 31 },
    { x: -10, y: 0, z: 32 },
    { x: -8, y: 0, z: 10 },
    { x: -16, y: 0, z: 0 },
  ],
];
