// Vecindario — mapa multijugador de barrio residencial para el modo en red.
// Dato puro (sin Three, sin DOM): lo usan la lógica (colisión AABB y
// apariciones) y el render (`src/render/vecindario.js`).
//
// Un parque central con fuente, gazebo y juegos infantiles queda rodeado por
// una calle en anillo con cuatro calles de acceso, casas con porche y jardín,
// vallas blancas, setos, árboles y coches aparcados. Las cajas son
// [x1, y1, z1, x2, y2, z2].

const caja = (nombre, tipo, min, max, extra = {}) => ({ nombre, tipo, min, max, ...extra });

export const LIMITES_VECINDARIO = Object.freeze({
  minX: -60,
  maxX: 60,
  minZ: -60,
  maxZ: 60,
  ancho: 120,
  fondo: 120,
});

export const MAX_JUGADORES_VECINDARIO = 30;

// Modelos de casa exportados desde Blender (tools/blender_vecindario.py) y
// repetidos con instancing. `modelo` indica la plantilla y `giro` su rotación.
const CASAS = [
  // Cuatro casas grandes en las esquinas, mirando al parque central.
  { nombre: 'casa-nw', min: [-48, 0, -48], max: [-28, 5.6, -32], giro: 0, pared: 0, tejado: 0 },
  { nombre: 'casa-ne', min: [28, 0, -48], max: [48, 5.6, -32], giro: 0, pared: 1, tejado: 1 },
  { nombre: 'casa-sw', min: [-48, 0, 32], max: [-28, 5.6, 48], giro: Math.PI, pared: 2, tejado: 2 },
  { nombre: 'casa-se', min: [28, 0, 32], max: [48, 5.6, 48], giro: Math.PI, pared: 3, tejado: 0 },
  // Casas laterales (misma plantilla grande girada 90° hacia el centro).
  { nombre: 'casa-oeste', min: [-57, 0, -10], max: [-41, 5.6, 10], giro: Math.PI / 2, pared: 4, tejado: 1 },
  { nombre: 'casa-este', min: [41, 0, -10], max: [57, 5.6, 10], giro: -Math.PI / 2, pared: 5, tejado: 2 },
  // Casas pequeñas al norte y al sur del eje central.
  { nombre: 'casa-nw-peq', min: [-23, 0, -56], max: [-9, 3.8, -44], giro: 0, pared: 6, tejado: 2 },
  { nombre: 'casa-ne-peq', min: [9, 0, -56], max: [23, 3.8, -44], giro: 0, pared: 1, tejado: 0 },
  { nombre: 'casa-sw-peq', min: [-23, 0, 44], max: [-9, 3.8, 56], giro: Math.PI, pared: 3, tejado: 1 },
  { nombre: 'casa-se-peq', min: [9, 0, 44], max: [23, 3.8, 56], giro: Math.PI, pared: 0, tejado: 2 },
];

const casas = CASAS.map((c) =>
  caja(c.nombre, 'casa', c.min, c.max, { modelo: c.modelo ?? (c.max[1] > 4.5 ? 'casa_grande' : 'casa_pequena'), giro: c.giro, pared: c.pared, tejado: c.tejado })
);

// Porches: plataformas bajas de 0,36 m (se suben con el autopaso) delante de
// cada casa. El modelo de casa dibuja la tarima, los escalones y el toldo.
const PORCHES = [
  caja('porche-nw', 'porche', [-41, 0, -32], [-35, 0.36, -29.6], { giro: 0 }),
  caja('porche-ne', 'porche', [35, 0, -32], [41, 0.36, -29.6], { giro: 0 }),
  caja('porche-sw', 'porche', [-41, 0, 29.6], [-35, 0.36, 32], { giro: Math.PI }),
  caja('porche-se', 'porche', [35, 0, 29.6], [41, 0.36, 32], { giro: Math.PI }),
  caja('porche-oeste', 'porche', [-41, 0, -3], [-38.6, 0.36, 3], { giro: Math.PI / 2 }),
  caja('porche-este', 'porche', [38.6, 0, -3], [41, 0.36, 3], { giro: -Math.PI / 2 }),
  caja('porche-nw-peq', 'porche', [-18, 0, -44], [-14, 0.36, -41.9], { giro: 0 }),
  caja('porche-ne-peq', 'porche', [14, 0, -44], [18, 0.36, -41.9], { giro: 0 }),
  caja('porche-sw-peq', 'porche', [-18, 0, 41.9], [-14, 0.36, 44], { giro: Math.PI }),
  caja('porche-se-peq', 'porche', [14, 0, 41.9], [18, 0.36, 44], { giro: Math.PI }),
];

// Calles, aceras y caminos (solo visual: el suelo es plano).
export const CALLES_VECINDARIO = [
  { tipo: 'calle', min: [-28, -28], max: [28, -23] },
  { tipo: 'calle', min: [-28, 23], max: [28, 28] },
  { tipo: 'calle', min: [-28, -23], max: [-23, 23] },
  { tipo: 'calle', min: [23, -23], max: [28, 23] },
  { tipo: 'calle', min: [-3, -58], max: [3, -28] },
  { tipo: 'calle', min: [-3, 28], max: [3, 58] },
  { tipo: 'calle', min: [-58, -3], max: [-28, 3] },
  { tipo: 'calle', min: [28, -3], max: [58, 3] },
  { tipo: 'camino', min: [-1.7, -21], max: [1.7, 21] },
  { tipo: 'camino', min: [-21, -1.7], max: [21, 1.7] },
  { tipo: 'camino', min: [-48, -32], max: [-43.5, -28] },
  { tipo: 'camino', min: [43.5, -32], max: [48, -28] },
  { tipo: 'camino', min: [-48, 28], max: [-43.5, 32] },
  { tipo: 'camino', min: [43.5, 28], max: [48, 32] },
];

// Parque central (radio interior hasta los setos).
export const PARQUE_VECINDARIO = Object.freeze({ minX: -21, maxX: 21, minZ: -21, maxZ: 21 });

// Setos del parque con cuatro entradas en los ejes (se saltan o se rodean).
const SETOS = [
  caja('seto-n-o', 'seto', [-21.4, 0, -21.6], [-5.4, 1.25, -20.4]),
  caja('seto-n-e', 'seto', [5.4, 0, -21.6], [21.4, 1.25, -20.4]),
  caja('seto-s-o', 'seto', [-21.4, 0, 20.4], [-5.4, 1.25, 21.6]),
  caja('seto-s-e', 'seto', [5.4, 0, 20.4], [21.4, 1.25, 21.6]),
  caja('seto-o-n', 'seto', [-21.6, 0, -20.4], [-20.4, 1.25, -5.4]),
  caja('seto-o-s', 'seto', [-21.6, 0, 5.4], [-20.4, 1.25, 20.4]),
  caja('seto-e-n', 'seto', [20.4, 0, -20.4], [21.6, 1.25, -5.4]),
  caja('seto-e-s', 'seto', [20.4, 0, 5.4], [21.6, 1.25, 20.4]),
];

// Vallas blancas de los jardines (el render dibuja las tablillas en lote).
const VALLAS = [
  caja('valla-nw', 'valla', [-34.5, 0, -29.7], [-28.5, 1.05, -29.45]),
  caja('valla-ne', 'valla', [28.5, 0, -29.7], [34.5, 1.05, -29.45]),
  caja('valla-sw', 'valla', [-34.5, 0, 29.45], [-28.5, 1.05, 29.7]),
  caja('valla-se', 'valla', [28.5, 0, 29.45], [34.5, 1.05, 29.7]),
  caja('valla-nw-peq-a', 'valla', [-23, 0, -42.6], [-18.4, 1.05, -42.35]),
  caja('valla-nw-peq-b', 'valla', [-13.6, 0, -42.6], [-9, 1.05, -42.35]),
  caja('valla-ne-peq-a', 'valla', [9, 0, -42.6], [13.6, 1.05, -42.35]),
  caja('valla-ne-peq-b', 'valla', [18.4, 0, -42.6], [23, 1.05, -42.35]),
  caja('valla-sw-peq-a', 'valla', [-23, 0, 42.35], [-18.4, 1.05, 42.6]),
  caja('valla-sw-peq-b', 'valla', [-13.6, 0, 42.35], [-9, 1.05, 42.6]),
  caja('valla-se-peq-a', 'valla', [9, 0, 42.35], [13.6, 1.05, 42.6]),
  caja('valla-se-peq-b', 'valla', [18.4, 0, 42.35], [23, 1.05, 42.6]),
  caja('valla-oeste-a', 'valla', [-39.45, 0, -10], [-39.2, 1.05, -4.2]),
  caja('valla-oeste-b', 'valla', [-39.45, 0, 4.2], [-39.2, 1.05, 10]),
  caja('valla-este-a', 'valla', [39.2, 0, -10], [39.45, 1.05, -4.2]),
  caja('valla-este-b', 'valla', [39.2, 0, 4.2], [39.45, 1.05, 10]),
];

// Coches aparcados en los caminos de las casas grandes.
const COCHES = [
  caja('coche-nw', 'coche', [-48, 0, -30.8], [-43.5, 1.55, -28.8], { color: 0xf25f5c, giro: 0 }),
  caja('coche-ne', 'coche', [43.5, 0, -30.8], [48, 1.55, -28.8], { color: 0x3d8bd9, giro: 0 }),
  caja('coche-sw', 'coche', [-48, 0, 28.8], [-43.5, 1.55, 30.8], { color: 0xffc857, giro: 0 }),
  caja('coche-se', 'coche', [43.5, 0, 28.8], [48, 1.55, 30.8], { color: 0x4caf7a, giro: 0 }),
];

// Fuente, gazebo y juegos del parque. Los modelos vienen de Blender y las
// colisiones se ajustan a su silueta jugable.
const PARQUE = [
  caja('fuente', 'fuente', [-2.6, 0, -2.6], [2.6, 0.8, 2.6]),
  caja('gazebo', 'gazebo', [-16.2, 0, 9.8], [-9.8, 0.36, 16.2]),
  // Torre de juegos y escalera de subida (peldaños de 0,35 m).
  caja('juegos-torre', 'juegos', [8.95, 0, -16], [14, 2.1, -12], { parte: 'torre' }),
  ...Array.from({ length: 6 }, (_, i) =>
    caja(`juegos-escalon-${i}`, 'juegos', [6.25 + i * 0.45, 0, -14.8], [6.7 + i * 0.45, 0.35 * (i + 1), -13.2], {
      parte: 'escalon',
    })
  ),
  // Bajada del tobogán como escalones descendentes.
  ...Array.from({ length: 5 }, (_, i) =>
    caja(`juegos-bajada-${i}`, 'juegos', [14, 0, -15.1], [14.45 + i * 0.45, 1.75 - i * 0.35, -13.7], {
      parte: 'tobogan',
    })
  ),
  caja('gazebo-escalon', 'juegos', [-13.8, 0, 16.5], [-12.2, 0.18, 17.4], { parte: 'escalon' }),
];

// Bancos alrededor de la plaza de la fuente.
const BANCOS = [
  caja('banco-no-1', 'banco', [-6.2, 0, -8.0], [-4.4, 0.9, -7.4], { giro: 0 }),
  caja('banco-no-2', 'banco', [4.4, 0, -8.0], [6.2, 0.9, -7.4], { giro: 0 }),
  caja('banco-so-1', 'banco', [-6.2, 0, 7.4], [-4.4, 0.9, 8.0], { giro: Math.PI }),
  caja('banco-so-2', 'banco', [4.4, 0, 7.4], [6.2, 0.9, 8.0], { giro: Math.PI }),
  caja('banco-o-1', 'banco', [-8.0, 0, 4.4], [-7.4, 0.9, 6.2], { giro: Math.PI / 2 }),
  caja('banco-o-2', 'banco', [-8.0, 0, -6.2], [-7.4, 0.9, -4.4], { giro: Math.PI / 2 }),
  caja('banco-e-1', 'banco', [7.4, 0, -6.2], [8.0, 0.9, -4.4], { giro: -Math.PI / 2 }),
  caja('banco-e-2', 'banco', [7.4, 0, 4.4], [8.0, 0.9, 6.2], { giro: -Math.PI / 2 }),
];

// Farolas de las esquinas del parque y de las casas.
const FAROLAS = [
  [-22.5, -22.5], [22.5, -22.5], [-22.5, 22.5], [22.5, 22.5],
  [-4.5, -22.5], [4.5, -22.5], [-4.5, 22.5], [4.5, 22.5],
  [-53.5, -22.5], [53.5, -22.5], [-53.5, 22.5], [53.5, 22.5],
].map(([x, z], i) =>
  caja(`farola-${i}`, 'farola', [x - 0.22, 0, z - 0.22], [x + 0.22, 3.4, z + 0.22], { x, z })
);

// Árboles (colisión solo en el tronco). `copa` y `escala` alimentan el render.
const ARBOLES = [
  // Parque.
  [-13.5, -13.5, 1.1, 0], [14.8, 12.6, 1.25, 1], [-16.5, 5.4, 1.0, 0], [15.6, -3.8, 1.05, 1], [-5.5, 15.5, 0.9, 0],
  // Jardines.
  [-53, -23, 1.1, 1], [-32, -18.5, 0.95, 0], [32, -18.5, 1.0, 1], [53, -23, 1.15, 0],
  [-53, 23, 1.0, 0], [-32, 18.5, 0.95, 1], [32, 18.5, 1.05, 0], [53, 23, 1.15, 1],
  [-36, 0, 0.95, 0], [36, 0, 0.95, 1],
  [-29.5, -51.5, 0.85, 0], [29.5, -51.5, 0.9, 1], [-29.5, 51.5, 0.85, 1], [29.5, 51.5, 0.9, 0],
  [-53.5, -13, 0.8, 0], [53.5, -13, 0.85, 1],
  [-7.5, -27.5, 0.8, 1], [7.5, -27.5, 0.78, 0], [-7.5, 27.5, 0.78, 1], [7.5, 27.5, 0.82, 0],
].map(([x, z, escala, variante], i) =>
  caja(`arbol-${i}`, 'arbol', [x - 0.34, 0, z - 0.34], [x + 0.34, 2.4 * escala, z + 0.34], {
    x, z, escala, variante, tronco: 2.4 * escala, copa: 4.4 * escala,
  })
);

// Cápsulas técnicas (garajes/pods) en el jardín de cada casa.
const PODS = [
  caja('pod-nw', 'pod', [-56, 0, -38], [-52, 2.8, -35], { giro: 0 }),
  caja('pod-ne', 'pod', [52, 0, -38], [56, 2.8, -35], { giro: 0 }),
  caja('pod-sw', 'pod', [-56, 0, 35], [-52, 2.8, 38], { giro: Math.PI }),
  caja('pod-se', 'pod', [52, 0, 35], [56, 2.8, 38], { giro: Math.PI }),
  caja('pod-oeste', 'pod', [-56, 0, 11.5], [-52, 2.8, 14.5], { giro: 0 }),
  caja('pod-este', 'pod', [52, 0, 11.5], [56, 2.8, 14.5], { giro: Math.PI }),
  caja('pod-nw-peq', 'pod', [-8.5, 0, -53], [-4.5, 2.8, -50], { giro: 0 }),
  caja('pod-ne-peq', 'pod', [4.5, 0, -53], [8.5, 2.8, -50], { giro: 0 }),
  caja('pod-sw-peq', 'pod', [-8.5, 0, 50], [-4.5, 2.8, 53], { giro: Math.PI }),
  caja('pod-se-peq', 'pod', [4.5, 0, 50], [8.5, 2.8, 53], { giro: Math.PI }),
];

// Barreras de energía (cobertura baja) repartidas por el parque y las calles.
const barrera = (nombre, x, z, giro = 0) => {
  const hx = Math.abs(Math.sin(giro)) > 0.7 ? 0.22 : 1.2;
  const hz = Math.abs(Math.sin(giro)) > 0.7 ? 1.2 : 0.22;
  return caja(nombre, 'barrera', [x - hx, 0, z - hz], [x + hx, 1.4, z + hz], { x, z, giro });
};
const BARRERAS = [
  barrera('barrera-parque-no', -10, -5, 0),
  barrera('barrera-parque-ne', 10, -5, 0),
  barrera('barrera-parque-so', -10, 6, 0),
  barrera('barrera-parque-se', 10, 6, 0),
  barrera('barrera-calle-n-o', -10, -29.5, 0),
  barrera('barrera-calle-n-e', 10, -29.5, 0),
  barrera('barrera-calle-s-o', -10, 29.5, 0),
  barrera('barrera-calle-s-e', 10, 29.5, 0),
  barrera('barrera-calle-o-n', -29.5, -10, Math.PI / 2),
  barrera('barrera-calle-o-s', -29.5, 10, Math.PI / 2),
  barrera('barrera-calle-e-n', 29.5, -10, Math.PI / 2),
  barrera('barrera-calle-e-s', 29.5, 10, Math.PI / 2),
];

// Pilas de cajas técnicas como cobertura.
const CAJAS_TECH = [
  [-32, -38], [32, -38], [-10, -34], [10, -34],
  [-32, 38], [32, 38], [-10, 34], [10, 34],
].map(([x, z], i) => caja(`cajas-${i}`, 'cajas', [x - 0.78, 0, z - 0.78], [x + 0.78, 1.7, z + 0.78], { x, z }));

// Jardineras futuristas flanqueando las cuatro entradas del parque.
const JARDINERAS = [];
for (const [cx, cz, giro] of [
  [-4.35, -22.25, 0], [4.35, -22.25, 0],
  [-4.35, 22.25, 0], [4.35, 22.25, 0],
  [-22.25, -4.35, Math.PI / 2], [-22.25, 4.35, Math.PI / 2],
  [22.25, -4.35, Math.PI / 2], [22.25, 4.35, Math.PI / 2],
]) {
  const hx = Math.abs(Math.sin(giro)) > 0.7 ? 0.45 : 1.0;
  const hz = Math.abs(Math.sin(giro)) > 0.7 ? 1.0 : 0.45;
  JARDINERAS.push(
    caja(`jardinera-${JARDINERAS.length}`, 'jardinera', [cx - hx, 0, cz - hz], [cx + hx, 1.15, cz + hz], { x: cx, z: cz, giro })
  );
}

// Kioscos holográficos en las esquinas interiores del anillo.
const KIOSKOS = [
  caja('kiosko-no', 'kiosko', [-31.8, 0, -14.4], [-30.2, 2.6, -13.6], { x: -31, z: -14, giro: 0 }),
  caja('kiosko-ne', 'kiosko', [30.2, 0, -14.4], [31.8, 2.6, -13.6], { x: 31, z: -14, giro: 0 }),
  caja('kiosko-so', 'kiosko', [-31.8, 0, 13.6], [-30.2, 2.6, 14.4], { x: -31, z: 14, giro: Math.PI }),
  caja('kiosko-se', 'kiosko', [30.2, 0, 13.6], [31.8, 2.6, 14.4], { x: 31, z: 14, giro: Math.PI }),
];

const LIMITES = [
  caja('limite-norte', 'limite', [-60, 0, -60], [60, 5.2, -58]),
  caja('limite-sur', 'limite', [-60, 0, 58], [60, 5.2, 60]),
  caja('limite-oeste', 'limite', [-60, 0, -58], [-58, 5.2, 58]),
  caja('limite-este', 'limite', [58, 0, -58], [60, 5.2, 58]),
];

export const VECINDARIO = [
  caja('suelo', 'suelo', [-60, -2, -60], [60, 0, 60]),
  ...LIMITES,
  ...casas,
  ...PORCHES,
  ...SETOS,
  ...VALLAS,
  ...COCHES,
  ...PODS,
  ...BARRERAS,
  ...CAJAS_TECH,
  ...JARDINERAS,
  ...KIOSKOS,
  ...PARQUE,
  ...BANCOS,
  ...FAROLAS,
  ...ARBOLES,
];

// Apariciones para 30 operativos: los pares (equipo CIAN) salen del sur y el
// este; los impares (equipo ÁMBAR) del norte y el oeste. `yaw` mira al centro.
function aparicion(x, z, equipo) {
  return { x, y: 0.02, z, yaw: Math.atan2(x, z), equipo };
}

export const APARICIONES_EQUIPO_VECINDARIO = [
  [
    [0, 51], [0, 56], [-25.5, 52], [-25.5, 56], [25.5, 52], [25.5, 56],
    [52, -22], [56, -22], [52, -27], [52, 22], [56, 22], [52, 27],
    [36, -14], [36, 14], [37, 26],
  ].map(([x, z]) => aparicion(x, z, 0)),
  [
    [0, -51], [0, -56], [-25.5, -52], [-25.5, -56], [25.5, -52], [25.5, -56],
    [-52, 22], [-56, 22], [-52, 27], [-52, -22], [-56, -22], [-52, -27],
    [-36, 14], [-36, -14], [-37, -26],
  ].map(([x, z]) => aparicion(x, z, 1)),
];

export const APARICIONES_VECINDARIO = [];
for (let i = 0; i < APARICIONES_EQUIPO_VECINDARIO[0].length; i++) {
  APARICIONES_VECINDARIO.push(
    APARICIONES_EQUIPO_VECINDARIO[0][i],
    APARICIONES_EQUIPO_VECINDARIO[1][i]
  );
}

export const NOMBRE_MAPA_VECINDARIO = 'VECINDARIO';
