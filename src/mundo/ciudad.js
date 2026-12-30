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

export const LIMITES_CIUDAD = Object.freeze({ minX: -140, maxX: 140, minZ: -140, maxZ: 140, ancho: 280, fondo: 280 });
export const MAX_JUGADORES_CIUDAD = 30;

export const CIUDAD = [
  // --- Suelo y límites del distrito -------------------------------------
  caja('asfalto', 'suelo', [-140, -2, -140], [140, 0, 140]),
  caja('limite-norte', 'muro', [-138, 0, -140], [138, 14, -134]),
  caja('limite-sur', 'muro', [-138, 0, 134], [138, 14, 140]),
  caja('limite-oeste', 'muro', [-140, 0, -134], [-134, 14, 134]),
  caja('limite-este', 'muro', [134, 0, -134], [140, 14, 134]),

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

  // --- Anillo exterior: Distrito 09 ampliado para 30 operativos ----------
  // Cuatro filas de manzanas alrededor del Distrito 09 original, separadas
  // por la avenida central (x ∈ [-18, 18] / z ∈ [-18, 18]) y por un anillo
  // de circunvalación de ~22 m que rodea el casco antiguo.
  // Fila norte (z -132..-90).
  caja('torre-nw-exterior', 'edificio', [-132, 0, -132], [-108, 20, -90], { variante: 2 }),
  caja('bloque-nw-exterior', 'edificio', [-104, 0, -132], [-62, 12, -94], { variante: 1 }),
  caja('oficina-nw-exterior', 'edificio', [-58, 0, -132], [-20, 16, -96], { variante: 0 }),
  caja('oficina-ne-exterior', 'edificio', [20, 0, -132], [58, 16, -96], { variante: 1 }),
  caja('bloque-ne-exterior', 'edificio', [62, 0, -132], [104, 13, -94], { variante: 2 }),
  caja('torre-ne-exterior', 'edificio', [108, 0, -132], [132, 24, -90], { variante: 0 }),
  // Fila sur (z 90..132).
  caja('almacen-sw-exterior', 'edificio', [-132, 0, 90], [-106, 10, 132], { variante: 0 }),
  caja('torre-sw-exterior', 'edificio', [-102, 0, 94], [-62, 20, 132], { variante: 2 }),
  caja('bloque-sw-exterior', 'edificio', [-58, 0, 96], [-20, 14, 132], { variante: 1 }),
  caja('deposito-se-exterior', 'edificio', [20, 0, 96], [58, 8, 132], { variante: 2 }),
  caja('bloque-se-exterior', 'edificio', [62, 0, 94], [102, 15, 132], { variante: 0 }),
  caja('torre-se-exterior', 'edificio', [106, 0, 90], [132, 19, 132], { variante: 1 }),
  // Laterales oeste y este, a ambos lados de la avenida horizontal.
  caja('torre-oeste-n', 'edificio', [-132, 0, -58], [-92, 18, -24], { variante: 1 }),
  caja('bloque-oeste-s', 'edificio', [-128, 0, 24], [-92, 13, 58], { variante: 0 }),
  caja('bloque-este-n', 'edificio', [92, 0, -58], [128, 13, -24], { variante: 2 }),
  caja('torre-este-s', 'edificio', [92, 0, 24], [132, 20, 58], { variante: 0 }),

  // Pasarelas elevadas que cruzan la avenida central en el anillo exterior.
  caja('puente-sur-exterior', 'puente', [-20, 5.4, 95], [20, 5.9, 99]),
  caja('pilar-puente-sur-o', 'pilar', [-10.4, 0, 96.2], [-9.6, 5.4, 98.2]),
  caja('pilar-puente-sur-e', 'pilar', [9.6, 0, 96.2], [10.4, 5.4, 98.2]),
  caja('puente-norte-exterior', 'puente', [-20, 5.4, -99], [20, 5.9, -95]),
  caja('pilar-puente-norte-o', 'pilar', [-10.4, 0, -98.2], [-9.6, 5.4, -96.2]),
  caja('pilar-puente-norte-e', 'pilar', [9.6, 0, -98.2], [10.4, 5.4, -96.2]),

  // Escalerillas de incendios exteriores para subir a dos azoteas del anillo.
  caja('escalera-oeste-s-1', 'plataforma', [-92, 3.0, 28], [-90.6, 3.4, 34]),
  caja('escalera-oeste-s-2', 'plataforma', [-92, 6.0, 32], [-90.6, 6.4, 38]),
  caja('escalera-oeste-s-3', 'plataforma', [-92, 9.0, 28], [-90.6, 9.4, 34]),
  caja('escalera-oeste-s-4', 'plataforma', [-92, 12.0, 32], [-90.6, 12.4, 38]),
  caja('escalera-este-n-1', 'plataforma', [90.6, 3.0, -54], [92, 3.4, -48]),
  caja('escalera-este-n-2', 'plataforma', [90.6, 6.0, -50], [92, 6.4, -44]),
  caja('escalera-este-n-3', 'plataforma', [90.6, 9.0, -54], [92, 9.4, -48]),
  caja('escalera-este-n-4', 'plataforma', [90.6, 12.0, -50], [92, 12.4, -44]),

  // Cobertura, contenedores y vehículos en el anillo exterior.
  caja('contenedor-anillo-s1', 'contenedor', [0, 0, 78], [6, 2.6, 82], { color: 0xff8a3c }),
  caja('contenedor-anillo-s2', 'contenedor', [-52, 0, 78], [-46, 2.6, 83], { color: 0x3c9a63 }),
  caja('contenedor-anillo-n1', 'contenedor', [-6, 0, -82], [0, 2.6, -78], { color: 0x2f8fb8 }),
  caja('contenedor-anillo-n2', 'contenedor', [46, 0, -83], [52, 2.6, -78], { color: 0xc9a23c }),
  caja('contenedor-anillo-e1', 'contenedor', [78, 0, 20], [82, 2.6, 26], { color: 0xb8473f }),
  caja('contenedor-anillo-o1', 'contenedor', [-82, 0, -26], [-78, 2.6, -20], { color: 0x7a4fb0 }),
  caja('contenedor-esquina-no', 'contenedor', [-68, 0, -68], [-62, 2.6, -62], { color: 0x3c9a63 }),
  caja('contenedor-esquina-ne', 'contenedor', [62, 0, -68], [68, 2.6, -62], { color: 0xff8a3c }),
  caja('contenedor-esquina-so', 'contenedor', [-68, 0, 62], [-62, 2.6, 68], { color: 0x2f8fb8 }),
  caja('contenedor-esquina-se', 'contenedor', [62, 0, 62], [68, 2.6, 68], { color: 0xb8473f }),

  caja('coche-anillo-s', 'coche', [30, 0, 78], [35, 1.5, 83], { color: 0xb8bec7 }),
  caja('coche-anillo-n', 'coche', [-35, 0, -83], [-30, 1.5, -78], { color: 0x3c4b63 }),
  caja('coche-anillo-e', 'coche', [78, 0, -12], [83, 1.5, -7], { color: 0x8a3f45 }),
  caja('coche-anillo-o', 'coche', [-83, 0, 6], [-78, 1.5, 11], { color: 0xd1a34a }),
  caja('coche-sur-avenida', 'coche', [9, 0, 116], [14, 1.5, 121], { color: 0x4d5f7a }),
  caja('coche-norte-avenida', 'coche', [-14, 0, -121], [-9, 1.5, -116], { color: 0x7b6b55 }),

  caja('barrera-sur-2', 'barrera', [-6, 0, 112], [6, 1.1, 113.2]),
  caja('barrera-norte-2', 'barrera', [-6, 0, -113.2], [6, 1.1, -112]),
  caja('barrera-este-2', 'barrera', [112, 0, -6], [113.2, 1.1, 6]),
  caja('barrera-oeste-2', 'barrera', [-113.2, 0, -6], [-112, 1.1, 6]),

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
  caja('tejado-oeste-s', 'prop', [-120, 13, 40], [-114, 14.2, 46]),
  caja('tejado-oeste-s2', 'prop', [-106, 13, 46], [-100, 13.8, 52]),
  caja('tejado-este-n', 'prop', [116, 13, -46], [122, 14.2, -40]),
  caja('tejado-este-n2', 'prop', [100, 13, -38], [106, 13.8, -32]),
  caja('tejado-sw-exterior', 'prop', [-86, 20, 104], [-80, 21.2, 110]),
  caja('tejado-se-exterior', 'prop', [80, 15, 102], [86, 16.2, 108]),
];

// --- Apariciones para 30 operativos ----------------------------------------
// El mapa se divide en dos mitades de equipo que se alternan en el array:
// índices pares = EQUIPO CIAN (sur + este), impares = EQUIPO ÁMBAR (norte +
// oeste). Así el duelo por equipos usa 15 apariciones por bando y el todos
// contra todos reparte las 30 por todo el anillo. `yaw` mira al centro.
function aparicion(x, z, equipo) {
  return { x, y: 0.02, z, yaw: Math.atan2(x, z), equipo };
}

export const APARICIONES_EQUIPO_RED = [
  [
    [-56, 72], [-40, 72], [-24, 72], [-8, 72], [8, 72], [24, 72], [40, 72], [56, 72],
    [-7, 96], [7, 108], [0, 122],
    [72, -40], [72, -16], [72, 8], [72, 32],
  ].map(([x, z]) => aparicion(x, z, 0)),
  [
    [-56, -72], [-40, -72], [-24, -72], [-8, -72], [8, -72], [24, -72], [40, -72], [56, -72],
    [7, -96], [-7, -108], [0, -122],
    [-72, -32], [-72, -8], [-72, 16], [-72, 40],
  ].map(([x, z]) => aparicion(x, z, 1)),
];

export const APARICIONES_RED = [];
for (let i = 0; i < APARICIONES_EQUIPO_RED[0].length; i++) {
  APARICIONES_RED.push(APARICIONES_EQUIPO_RED[0][i], APARICIONES_EQUIPO_RED[1][i]);
}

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
