// Modelos procedurales de las seis armas del arsenal de IRON VEIL.
// Convención: cañón hacia -Z, arriba +Y, derecha +X. Cada constructor devuelve
// el grupo del arma, el cargador extraíble, la pieza móvil de acerrojado y los
// puntos donde nacen el fogonazo, el humo y los casquillos.
// Los modelos se construyen con perfiles laterales extruidos y biselados,
// piezas torneadas, raíles Picatinny con dientes, tornillería, calados oscuros
// y rótulos grabados; tools/exportar-armas.mjs los funde por material en GLB.
import * as THREE from 'three';
import { cajaRedondeada, cilindroSuave, esferaSuave } from './geometria.js';

function nodo(padre, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  padre.add(g);
  return g;
}

function malla(padre, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  padre.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// Utilidades de modelado realista (chaflanes mecanizados, extrusiones con
// perfil lateral, piezas torneadas, raíles, tornillos y huecos).
// Convención: cañón hacia -Z, arriba +Y, derecha +X.
// ---------------------------------------------------------------------------

// Caja con chaflán fino (radio pequeño) para aristas mecanizadas creíbles.
function cajaChaflan(padre, mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, radio = null, seg = 2) {
  const r = radio ?? Math.min(0.0032, Math.min(w, h, d) * 0.2);
  return malla(padre, cajaRedondeada(w, h, d, r, seg), mat, x, y, z, rx, ry, rz);
}

// Caja nítida para detalles minúsculos (dientes de raíl, estrías, ranuras).
function cajaSimple(padre, mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  return malla(padre, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
}

// Perfil lateral (puntos [z, y]) extruido en X con chaflán. Muy útil para
// receptores, culatas, cargadores, guardamonte y piezas con silueta propia.
function perfil(padre, mat, puntos, grosor, x = 0, bevel = 0.0022, y = 0, z = 0) {
  const b = Math.max(0, Math.min(bevel, grosor * 0.28, 0.003));
  const forma = new THREE.Shape();
  forma.moveTo(puntos[0][0], puntos[0][1]);
  for (let i = 1; i < puntos.length; i++) forma.lineTo(puntos[i][0], puntos[i][1]);
  forma.closePath();
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: Math.max(0.0004, grosor - b * 2),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b * 0.75,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 8,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(grosor / 2 - b, 0, 0);
  return malla(padre, geo, mat, x, y, z);
}

// Perfil lateral con un hueco interior (ventana del tambor, culata esqueletada).
function perfilConHueco(padre, mat, puntos, hueco, grosor, x = 0, bevel = 0.0022, y = 0, z = 0) {
  const b = Math.max(0, Math.min(bevel, grosor * 0.28, 0.003));
  const forma = new THREE.Shape();
  forma.moveTo(puntos[0][0], puntos[0][1]);
  for (let i = 1; i < puntos.length; i++) forma.lineTo(puntos[i][0], puntos[i][1]);
  forma.closePath();
  const agujero = new THREE.Path();
  agujero.moveTo(hueco[0][0], hueco[0][1]);
  for (let i = 1; i < hueco.length; i++) agujero.lineTo(hueco[i][0], hueco[i][1]);
  agujero.closePath();
  forma.holes.push(agujero);
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: Math.max(0.0004, grosor - b * 2),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b * 0.75,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 8,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(grosor / 2 - b, 0, 0);
  return malla(padre, geo, mat, x, y, z);
}

// Sección (puntos [x, y]) extruida a lo largo de Z (centrada en zCentro).
function extruirZ(padre, mat, puntos, largo, x = 0, y = 0, zCentro = 0, bevel = 0.002) {
  const b = Math.max(0, Math.min(bevel, largo * 0.2, 0.003));
  const forma = new THREE.Shape();
  forma.moveTo(puntos[0][0], puntos[0][1]);
  for (let i = 1; i < puntos.length; i++) forma.lineTo(puntos[i][0], puntos[i][1]);
  forma.closePath();
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: Math.max(0.0004, largo - b * 2),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b * 0.75,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -(largo / 2 - b));
  return malla(padre, geo, mat, x, y, zCentro);
}

// Pieza torneada (lathe) alrededor de Z. `puntos` = [[z, radio], ...] de
// delante (-Z) hacia atrás (+Z); los radios a 0 cierran tapas.
function torneado(padre, mat, puntos, seg = 18, x = 0, y = 0, z = 0, rx = Math.PI / 2, ry = 0, rz = 0) {
  const pts = puntos.map(([pz, radio]) => new THREE.Vector2(Math.max(0.00008, radio), pz));
  const geo = new THREE.LatheGeometry(pts, Math.max(8, seg));
  return malla(padre, geo, mat, x, y, z, rx, ry, rz);
}

// Cilindro rápido para tornillos, pasadores y ejes (con extremos suaves).
function cilindroEje(padre, mat, radio, largo, x, y, z, eje = 'x', seg = 12) {
  const geo = new THREE.CylinderGeometry(radio, radio, largo, Math.max(8, seg), 1);
  if (eje === 'x') return malla(padre, geo, mat, x, y, z, 0, 0, Math.PI / 2);
  if (eje === 'z') return malla(padre, geo, mat, x, y, z, Math.PI / 2, 0, 0);
  return malla(padre, geo, mat, x, y, z);
}

// Tornillo/pasador con cabeza ligeramente más ancha.
function tornillo(padre, mat, x, y, z, radio = 0.005, largo = 0.008, eje = 'x', matCabeza = null) {
  cilindroEje(padre, mat, radio, largo, x, y, z, eje, 10);
  if (matCabeza) {
    if (eje === 'x') cilindroEje(padre, matCabeza, radio * 1.25, Math.min(0.0025, largo * 0.4), x + Math.sign(x || 1) * largo * 0.5, y, z, eje, 10);
    else if (eje === 'y') cilindroEje(padre, matCabeza, radio * 1.25, 0.0025, x, y + largo * 0.5, z, eje, 10);
    else cilindroEje(padre, matCabeza, radio * 1.25, 0.0025, x, y, z - largo * 0.5, eje, 10);
  }
}

// Raíl Picatinny: barra base con flancos inclinados y dientes transversales.
function railPicatinny(padre, matBase, matDiente, x, yBase, z0, z1, ancho = 0.021, alto = 0.0088) {
  const largo = z1 - z0;
  const zc = (z0 + z1) / 2;
  // Cuerpo trapezoidal del raíl (base estrecha, cabeza más ancha).
  extruirZ(padre, matBase, [
    [-ancho * 0.36, 0],
    [ancho * 0.36, 0],
    [ancho * 0.42, alto * 0.34],
    [ancho * 0.5, alto * 0.48],
    [ancho * 0.5, alto * 0.62],
    [-ancho * 0.5, alto * 0.62],
    [-ancho * 0.5, alto * 0.48],
    [-ancho * 0.42, alto * 0.34],
  ], largo, x, yBase, zc, 0.0008);
  // Dientes (ranuras transversales) con el paso estándar de 10 mm a escala.
  const paso = 0.0105;
  const n = Math.max(1, Math.floor(largo / paso));
  const inicio = z0 + (largo - (n - 1) * paso) / 2;
  for (let i = 0; i < n; i++) {
    cajaSimple(padre, matDiente, ancho, alto * 0.42, paso * 0.52, x, yBase + alto * 0.79, inicio + i * paso, 0, 0, 0);
  }
}

// Ranura/hueco oscuro aplicado sobre una superficie (para leerse como calado).
function ranura(padre, matHueco, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  return malla(padre, cajaRedondeada(w, h, d, Math.min(0.003, Math.min(w, h, d) * 0.38), 2), matHueco, x, y, z, rx, ry, rz);
}

function aro(padre, mat, radio, tubo, x, y, z, rx = 0, ry = 0, rz = 0) {
  return malla(padre, new THREE.TorusGeometry(radio, tubo, 8, 26), mat, x, y, z, rx, ry, rz);
}

function tornilloPasante(padre, mat, matHueco, y, z, radio, ancho, xCentro = 0) {
  cilindroEje(padre, mat, radio, ancho, xCentro, y, z, 'x', 12);
  cilindroEje(padre, matHueco, radio * 0.42, 0.0012, xCentro - ancho / 2 - 0.0004, y, z, 'x', 8);
  cilindroEje(padre, matHueco, radio * 0.42, 0.0012, xCentro + ancho / 2 + 0.0004, y, z, 'x', 8);
}

// --- Fusil de asalto VK-7 (asalto · primaria) ------------------------------
// Carabina AR de servicio: receptor de aluminio anodizado, guardamanos
// tubular M-LOK, raíl Picatinny continuo, óptica holográfica, linterna
// táctica, cargador de polímero curvo y culata regulable.
function construirVk7(m) {
  const r = new THREE.Group();
  const A = m.acero, O = m.aceroOscuro, C = m.aceroClaro;
  const P = m.polimero, G = m.polimeroGrip, H = m.hueco, RUB = m.goma;
  const Y = 0.048; // eje del cañón

  // --- Receptor superior e inferior ---------------------------------------
  perfil(r, A, [
    [-0.268, 0.024], [-0.268, 0.076], [-0.252, 0.090], [0.132, 0.090], [0.158, 0.078],
    [0.186, 0.052], [0.186, 0.018], [0.155, 0.004], [-0.06, 0.004], [-0.10, 0.012], [-0.24, 0.012],
  ], 0.082, 0, 0.0026);
  perfil(r, A, [
    [-0.196, 0.022], [-0.070, 0.022], [-0.046, 0.006], [0.104, 0.006], [0.118, -0.010],
    [0.118, -0.030], [0.092, -0.046], [0.070, -0.056], [-0.060, -0.056], [-0.078, -0.052],
    [-0.096, -0.088], [-0.170, -0.092], [-0.196, -0.064], [-0.210, -0.020],
  ], 0.072, 0, 0.0024);
  // Boca del cajón de cargador (reborde biselado) y refuerzo delantero.
  cajaChaflan(r, A, 0.079, 0.016, 0.112, 0, -0.087, -0.147, -0.10, 0, 0, 0.0045);
  cajaChaflan(r, O, 0.060, 0.007, 0.014, 0, 0.002, -0.070, 0, 0, 0, 0.002);
  // Rótulo grabado en el lateral izquierdo del cajón de cargador.
  malla(r, new THREE.PlaneGeometry(0.084, 0.042), m.marca_vk7, -0.0374, -0.041, -0.147, 0, -Math.PI / 2, 0);
  // Ventana de expulsión (derecha), deflector de latón y ayudador de cierre.
  ranura(r, H, 0.0035, 0.032, 0.082, 0.0405, 0.048, -0.004, 0, 0, 0);
  cajaChaflan(r, O, 0.006, 0.010, 0.090, 0.0418, 0.070, 0.000, 0, 0, 0, 0.0018);
  cajaChaflan(r, O, 0.010, 0.024, 0.026, 0.043, 0.058, 0.078, 0, 0.35, 0, 0.003);
  torneado(r, O, [[0.118, 0.009], [0.128, 0.010], [0.140, 0.010], [0.146, 0.0085], [0.150, 0.0085]], 12, 0.045, 0.048, 0);
  // Pasadores de desmontaje, retén del cerrojo, liberador y selector (izq.).
  tornilloPasante(r, C, H, 0.006, -0.170, 0.0062, 0.083);
  tornilloPasante(r, C, H, 0.004, 0.102, 0.0062, 0.075);
  cajaChaflan(r, O, 0.004, 0.026, 0.016, -0.0415, 0.014, -0.028, 0, 0, 0, 0.0015);
  cajaChaflan(r, O, 0.004, 0.010, 0.034, -0.0415, 0.000, -0.016, 0.35, 0, 0, 0.0015);
  cilindroEje(r, O, 0.009, 0.007, -0.040, -0.014, -0.070, 'x', 14);
  aro(r, A, 0.0115, 0.0018, -0.0415, -0.014, -0.070, 0, Math.PI / 2, 0);
  cilindroEje(r, O, 0.0105, 0.008, -0.040, -0.022, 0.086, 'x', 14);
  cajaChaflan(r, C, 0.004, 0.008, 0.030, -0.044, -0.022, 0.100, -0.25, 0, 0, 0.0015);
  cilindroEje(r, O, 0.003, 0.0015, -0.0422, -0.016, 0.073, 'x', 8);
  cilindroEje(r, O, 0.003, 0.0015, -0.0422, -0.028, 0.073, 'x', 8);
  // Guardamonte, disparador y su eje.
  perfilConHueco(r, O, [
    [-0.066, -0.052], [-0.066, -0.100], [0.090, -0.100], [0.090, -0.052],
  ], [
    [-0.048, -0.060], [-0.048, -0.084], [0.072, -0.084], [0.072, -0.060],
  ], 0.016, 0, 0.0016);
  perfil(r, C, [
    [-0.030, -0.054], [-0.018, -0.058], [-0.010, -0.070], [-0.012, -0.084],
    [-0.022, -0.087], [-0.022, -0.076], [-0.026, -0.064], [-0.034, -0.058],
  ], 0.009, 0, 0.0012);
  tornilloPasante(r, C, H, -0.050, -0.028, 0.0045, 0.070);

  // --- Raíl Picatinny superior (receptor + guardamanos) -------------------
  railPicatinny(r, O, A, 0, 0.090, -0.262, 0.186, 0.021, 0.0090);
  railPicatinny(r, O, A, 0, 0.088, -0.604, -0.262, 0.021, 0.0090);

  // --- Guardamanos M-LOK de aluminio --------------------------------------
  perfil(r, A, [
    [-0.606, 0.030], [-0.606, 0.072], [-0.590, 0.088], [-0.282, 0.088],
    [-0.262, 0.078], [-0.262, 0.020], [-0.280, 0.010], [-0.590, 0.010], [-0.606, 0.030],
  ], 0.084, 0, 0.0034);
  // Ranuras M-LOK laterales e inferiores.
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      ranura(r, H, 0.0016, 0.012, 0.046, sx * 0.0422, 0.050, -0.318 - i * 0.057, 0, 0, 0);
    }
  }
  for (let i = 0; i < 4; i++) {
    ranura(r, H, 0.014, 0.0016, 0.046, 0, 0.0108, -0.318 - i * 0.057, 0, 0, 0);
  }
  // Anclaje QD y tornillos de fijación.
  aro(r, C, 0.0065, 0.0017, -0.0425, 0.074, -0.288, 0, Math.PI / 2, 0);
  cilindroEje(r, H, 0.004, 0.0014, -0.0422, 0.074, -0.288, 'x', 10);
  for (const z of [-0.292, -0.575]) {
    tornillo(r, C, 0.0425, 0.030, z, 0.0035, 0.003, 'x');
    tornillo(r, C, -0.0425, 0.030, z, 0.0035, 0.003, 'x');
  }
  // Empuñadura angular inferior (AFG).
  perfil(r, G, [
    [-0.398, 0.011], [-0.404, -0.014], [-0.438, -0.032], [-0.474, -0.028], [-0.492, 0.011],
  ], 0.034, 0, 0.0032);
  for (const z of [-0.415, -0.458]) tornillo(r, C, 0.0, 0.001, z, 0.004, 0.010, 'y', C);
  // Banda de refuerzo delantera del guardamanos.
  cajaChaflan(r, O, 0.087, 0.070, 0.012, 0, 0.049, -0.600, 0, 0, 0, 0.005);

  // --- Bloque de gas, tubo y cañón ----------------------------------------
  perfil(r, O, [
    [-0.668, 0.030], [-0.668, 0.080], [-0.650, 0.087], [-0.634, 0.080], [-0.634, 0.030],
  ], 0.032, 0, 0.0028);
  cilindroEje(r, C, 0.0034, 0.028, 0, 0.081, -0.650, 'x', 8);
  cilindroEje(r, O, 0.0030, 0.370, 0, 0.082, -0.445, 'z', 8);
  torneado(r, O, [[-0.634, 0.023], [-0.626, 0.024], [-0.618, 0.022], [-0.606, 0.022]], 18, 0, Y, 0);
  torneado(r, O, [
    [-1.006, 0.0100], [-0.995, 0.0108], [-0.985, 0.0112], [-0.976, 0.0100], [-0.966, 0.0108],
    [-0.700, 0.0122], [-0.690, 0.0158], [-0.672, 0.0158], [-0.664, 0.0200], [-0.630, 0.0200], [-0.622, 0.0170],
  ], 18, 0, Y, 0);
  // Freno de boca con puertos laterales y bore hueco.
  torneado(r, O, [
    [-1.098, 0.0182], [-1.082, 0.0188], [-1.078, 0.0164], [-1.014, 0.0164], [-1.008, 0.0188], [-1.000, 0.0188],
  ], 16, 0, Y, 0);
  for (const sx of [-1, 1]) {
    for (const z of [-1.064, -1.040]) {
      ranura(r, H, 0.004, 0.009, 0.013, sx * 0.0152, Y, z, 0, 0, 0);
    }
  }
  for (const z of [-1.058, -1.034]) {
    ranura(r, H, 0.011, 0.004, 0.012, 0, Y + 0.0152, z, 0, 0, 0);
  }
  // Corona y boca del cañón.
  malla(r, new THREE.CircleGeometry(0.0082, 18), H, 0, Y, -1.0985, 0, Math.PI, 0);
  aro(r, C, 0.0082, 0.0012, 0, Y, -1.0982, 0, 0, 0);

  // --- Linterna táctica montada a la izquierda (lado visible) -------------
  const LX = -0.061, LY = 0.049;
  torneado(r, O, [
    [-0.640, 0.0160], [-0.632, 0.0186], [-0.616, 0.0186], [-0.610, 0.0166], [-0.600, 0.0166],
    [-0.596, 0.0150], [-0.588, 0.0168], [-0.584, 0.0150], [-0.574, 0.0168], [-0.570, 0.0150],
    [-0.500, 0.0150], [-0.492, 0.0128], [-0.478, 0.0128],
  ], 18, LX, LY, 0);
  malla(r, new THREE.CircleGeometry(0.0138, 20), m.luzFria, LX, LY, -0.6405, 0, Math.PI, 0);
  aro(r, C, 0.0148, 0.0012, LX, LY, -0.639, 0, 0, 0);
  cilindroEje(r, RUB, 0.0085, 0.008, LX, LY, -0.471, 'z', 12);
  // Abrazadera al guardamanos con tornillos.
  cajaChaflan(r, O, 0.018, 0.036, 0.044, -0.049, LY, -0.532, 0, 0, 0, 0.003);
  tornillo(r, C, -0.0585, LY + 0.012, -0.520, 0.0035, 0.022, 'x');
  tornillo(r, C, -0.0585, LY - 0.012, -0.544, 0.0035, 0.022, 'x');

  // --- Óptica holográfica --------------------------------------------------
  const OZ = -0.075; // centro longitudinal de la ventana
  // Base y abrazadera al raíl.
  cajaChaflan(r, O, 0.044, 0.014, 0.082, 0, 0.106, OZ, 0, 0, 0, 0.003);
  cajaChaflan(r, O, 0.012, 0.018, 0.028, 0.028, 0.104, OZ + 0.012, 0, 0, 0, 0.0025);
  tornillo(r, C, 0.030, 0.104, OZ + 0.012, 0.0042, 0.040, 'x');
  cajaChaflan(r, C, 0.008, 0.006, 0.036, 0.038, 0.096, OZ + 0.026, 0.35, 0, 0, 0.002);
  // Caja inferior, techo y laterales con frontal inclinado.
  cajaChaflan(r, O, 0.046, 0.007, 0.088, 0, 0.119, OZ, 0, 0, 0, 0.0024);
  cajaChaflan(r, O, 0.047, 0.006, 0.054, 0, 0.182, OZ + 0.014, 0, 0, 0, 0.0022);
  for (const sx of [-1, 1]) {
    perfil(r, O, [
      [-0.116, 0.142], [-0.104, 0.186], [-0.034, 0.186], [-0.034, 0.119], [-0.104, 0.119],
    ], 0.0042, sx * 0.0215, 0.0014);
  }
  // Compartimento de pilas a la derecha y botones traseros.
  torneado(r, A, [[-0.098, 0.0095], [-0.094, 0.0110], [-0.040, 0.0110], [-0.034, 0.0102], [-0.028, 0.0102]], 14, 0.0295, 0.136, 0);
  cilindroEje(r, C, 0.0098, 0.0030, 0.0295, 0.136, -0.0275, 'z', 14);
  for (const by of [0.130, 0.142]) {
    cilindroEje(r, G, 0.0034, 0.0045, -0.010, by, -0.0325, 'z', 10);
  }
  // Tornillos de la carcasa.
  for (const sx of [-1, 1]) {
    for (const z of [-0.102, -0.050]) {
      tornillo(r, C, sx * 0.0222, 0.170, z, 0.0026, 0.002, 'x');
    }
  }
  // Cristales tintados y retícula proyectada.
  malla(r, new THREE.PlaneGeometry(0.039, 0.054), m.lente, 0, 0.152, -0.0385);
  malla(r, new THREE.PlaneGeometry(0.036, 0.052), m.lente, 0, 0.152, -0.110);
  const retY = 0.152, retZ = -0.074;
  aro(r, m.ret, 0.0088, 0.00065, 0, retY, retZ);
  malla(r, esferaSuave(0.00125, 10, 8), m.ret, 0, retY, retZ + 0.0006);
  for (const [ox, oy] of [[0.0125, 0], [-0.0125, 0], [0, 0.0125], [0, -0.0125]]) {
    malla(r, new THREE.BoxGeometry(ox === 0 ? 0.0008 : 0.0032, oy === 0 ? 0.0008 : 0.0032, 0.0006), m.ret, ox, retY + oy, retZ);
  }
  // Miras de respaldo plegadas.
  cajaChaflan(r, O, 0.030, 0.008, 0.034, 0, 0.103, 0.160, 0, 0, 0, 0.0022);
  cajaChaflan(r, O, 0.030, 0.008, 0.034, 0, 0.103, -0.570, 0, 0, 0, 0.0022);
  cilindroEje(r, C, 0.003, 0.032, 0, 0.106, 0.152, 'x', 8);
  cilindroEje(r, C, 0.003, 0.032, 0, 0.106, -0.578, 'x', 8);

  // --- Cargador de polímero curvo (30 cartuchos) ---------------------------
  const cargador = nodo(r, 0, -0.062, -0.148, 0);
  perfil(cargador, P, [
    [-0.053, 0.014], [-0.055, -0.030], [-0.059, -0.075], [-0.067, -0.125], [-0.076, -0.175],
    [-0.084, -0.212], [-0.076, -0.230], [-0.030, -0.234], [-0.006, -0.224], [-0.002, -0.175],
    [0.008, -0.125], [0.018, -0.075], [0.026, -0.030], [0.030, 0.014],
  ], 0.056, 0, 0.0038);
  // Costillas laterales y grabado de agarre.
  for (const sx of [-1, 1]) {
    for (const [rz, ry] of [[-0.040, -0.070], [-0.028, -0.135], [-0.052, -0.115]]) {
      cajaChaflan(cargador, P, 0.0036, 0.052, 0.012, sx * 0.0286, ry, rz, -0.18, 0, 0, 0.0016);
    }
    cajaChaflan(cargador, G, 0.0030, 0.030, 0.056, sx * 0.0290, -0.190, -0.052, 0, 0, 0, 0.0014);
  }
  // Suela del cargador con lengüeta.
  cajaChaflan(cargador, O, 0.062, 0.014, 0.088, 0, -0.236, -0.049, -0.12, 0, 0, 0.004);
  cajaChaflan(cargador, P, 0.064, 0.009, 0.036, 0, -0.244, -0.036, -0.12, 0, 0, 0.003);

  // --- Empuñadura de polímero texturizado ----------------------------------
  const empune = nodo(r, 0, -0.056, 0.120, -0.30);
  perfil(empune, G, [
    [-0.036, 0.004], [0.024, 0.004], [0.034, -0.020], [0.042, -0.072], [0.046, -0.118],
    [0.036, -0.150], [0.004, -0.160], [-0.028, -0.154], [-0.042, -0.126], [-0.043, -0.082], [-0.037, -0.038],
  ], 0.052, 0, 0.0038);
  for (const sx of [-1, 1]) {
    cajaChaflan(empune, G, 0.003, 0.092, 0.052, sx * 0.0262, -0.084, 0.004, 0, 0, 0, 0.002);
  }
  for (const gy of [-0.045, -0.080, -0.115]) {
    cajaChaflan(empune, P, 0.026, 0.006, 0.012, 0, gy, -0.039, 0, 0, 0, 0.002);
  }
  cajaChaflan(empune, G, 0.048, 0.016, 0.034, 0, 0.006, 0.030, 0, 0, 0, 0.005);
  cajaChaflan(empune, O, 0.046, 0.008, 0.074, 0, -0.166, 0.000, 0, 0, 0, 0.0025);
  tornillo(empune, C, -0.0265, -0.100, 0.006, 0.0052, 0.003, 'x');

  // --- Cerrojo, portacerrojos y palanca de carga (móviles) -----------------
  const cerrojo = nodo(r);
  cajaChaflan(cerrojo, C, 0.020, 0.028, 0.070, 0.028, 0.048, -0.005, 0, 0, 0, 0.003);
  ranura(cerrojo, H, 0.0018, 0.004, 0.040, 0.0385, 0.048, -0.004, 0, 0, 0);
  // Palanca de carga en T.
  cajaChaflan(cerrojo, O, 0.072, 0.012, 0.014, 0, 0.070, 0.196, 0, 0, 0, 0.003);
  for (const sx of [-1, 1]) {
    cajaChaflan(cerrojo, O, 0.024, 0.018, 0.022, sx * 0.060, 0.070, 0.196, 0, 0, 0, 0.004);
    cajaChaflan(cerrojo, C, 0.006, 0.008, 0.030, sx * 0.058, 0.066, 0.184, 0, 0, 0, 0.0018);
  }

  // --- Culata regulable y tubo de buffers ----------------------------------
  torneado(r, O, [[0.186, 0.0180], [0.200, 0.0190], [0.208, 0.0225], [0.224, 0.0225], [0.360, 0.0225], [0.374, 0.0205]], 18, 0, 0.043, 0);
  torneado(r, O, [[0.198, 0.0245], [0.202, 0.0262], [0.220, 0.0262], [0.224, 0.0240]], 14, 0, 0.043, 0);
  // Placa trasera con anilla de portafusil.
  perfil(r, O, [[0.186, 0.060], [0.190, 0.062], [0.190, 0.012], [0.186, 0.010]], 0.050, 0, 0.0016);
  aro(r, C, 0.0075, 0.0018, -0.036, 0.026, 0.190, 0, Math.PI / 2, 0);
  perfilConHueco(r, P, [
    [0.252, 0.092], [0.288, 0.108], [0.440, 0.114], [0.546, 0.114], [0.568, 0.096],
    [0.576, 0.036], [0.576, -0.050], [0.560, -0.082], [0.520, -0.088], [0.430, -0.078],
    [0.370, -0.054], [0.315, -0.012], [0.288, 0.028], [0.260, 0.050],
  ], [
    [0.348, 0.060], [0.505, 0.070], [0.524, 0.022], [0.520, -0.034], [0.470, -0.052],
    [0.384, -0.032], [0.338, -0.002], [0.330, 0.040],
  ], 0.060, 0, 0.0034);
  cajaChaflan(r, G, 0.050, 0.012, 0.150, 0, 0.121, 0.490, 0, 0, 0, 0.004);
  for (const z of [0.425, 0.455, 0.485, 0.515, 0.545]) {
    cajaChaflan(r, P, 0.054, 0.006, 0.010, 0, 0.128, z, 0, 0, 0, 0.002);
  }
  cajaChaflan(r, G, 0.062, 0.190, 0.022, 0, 0.012, 0.586, 0, 0, 0, 0.008);
  for (const y of [-0.040, 0.000, 0.040]) {
    cajaSimple(r, H, 0.048, 0.003, 0.0015, 0, y + 0.010, 0.5972);
  }
  cajaChaflan(r, O, 0.026, 0.012, 0.058, 0, -0.076, 0.306, 0.28, 0, 0, 0.003);
  tornillo(r, C, 0.0, -0.064, 0.335, 0.004, 0.038, 'x');
  aro(r, C, 0.0075, 0.0018, -0.0315, 0.024, 0.530, 0, Math.PI / 2, 0);
  cilindroEje(r, H, 0.0045, 0.0015, -0.0302, 0.024, 0.530, 'x', 10);

  // --- Gancho trasero de la correa y tornillería del receptor --------------
  aro(r, C, 0.0065, 0.0018, -0.043, 0.070, -0.238, 0, Math.PI / 2, 0);
  for (const z of [-0.240, -0.060, 0.048, 0.135]) {
    tornillo(r, C, -0.0415, 0.070, z, 0.0026, 0.0022, 'x');
  }
  for (const z of [-0.215, -0.130]) {
    tornillo(r, C, 0.0412, 0.032, z, 0.0024, 0.0022, 'x');
  }

  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, Y, -1.100],
    eyeccion: [0.044, 0.050, -0.004],
    mira: { y: retY, z: retZ, ojo: -0.13 },
    pose: { pos: [0.30, -0.265, -0.70], rot: [0.035, 0.22, -0.02], escala: 0.62 },
    manos: {
      derecha: [0.005, -0.102, 0.188, -0.30, 0, 0],
      izquierda: [0.005, -0.040, -0.392, 0.12, 0, 0.08],
    },
  };
}

// --- Pistola P-9 Cóndor (asalto · secundaria) ------------------------------
// Pistola de servicio polimérica con corredera de acero pavonado, punto rojo
// compacto, alza y punto de mira de respaldo, luz táctica bajo el raíl y
// empuñadura texturizada con cargador de doble columna.
function construirK9(m) {
  const r = new THREE.Group();
  const A = m.acero, O = m.aceroOscuro, C = m.aceroClaro;
  const P = m.polimero, G = m.polimeroGrip, H = m.hueco, RUB = m.goma;
  const Y = 0.100; // eje del cañón

  // --- Corredera de acero pavonado ----------------------------------------
  perfil(r, A, [
    [-0.332, 0.084], [-0.324, 0.071], [0.094, 0.071], [0.112, 0.082], [0.116, 0.112],
    [0.104, 0.128], [-0.298, 0.128], [-0.318, 0.118], [-0.332, 0.100],
  ], 0.050, 0, 0.0030);
  // Plano superior ligeramente rebajado y bisel de la corredera.
  cajaChaflan(r, A, 0.038, 0.005, 0.400, 0, 0.129, -0.105, 0, 0, 0, 0.002);
  // Rótulo grabado del modelo y calibre en el lateral de la corredera.
  malla(r, new THREE.PlaneGeometry(0.108, 0.032), m.marca_k9, -0.0262, 0.100, -0.168, 0, -Math.PI / 2, 0);
  // Estrías traseras y delanteras (calados oscuros inclinados).
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      ranura(r, H, 0.0014, 0.038, 0.0036, sx * 0.0251, 0.099, 0.040 + i * 0.0105, 0.24, 0, 0);
    }
    for (let i = 0; i < 5; i++) {
      ranura(r, H, 0.0014, 0.032, 0.0034, sx * 0.0251, 0.099, -0.292 + i * 0.0105, 0.24, 0, 0);
    }
  }
  // Ventana de expulsión (derecha) con cañón en cámara visible.
  ranura(r, H, 0.0030, 0.024, 0.066, 0.0243, 0.111, -0.050, 0, 0, 0);
  cajaChaflan(r, C, 0.010, 0.018, 0.058, 0.018, 0.109, -0.050, 0, 0, 0, 0.0022);
  cajaChaflan(r, O, 0.006, 0.012, 0.010, 0.0265, 0.116, -0.078, 0, 0, 0, 0.0018);
  // Cañón, corona y guía de retroceso.
  torneado(r, C, [
    [-0.374, 0.0118], [-0.371, 0.0136], [-0.360, 0.0136], [-0.352, 0.0124], [-0.330, 0.0124],
  ], 16, 0, Y, 0);
  malla(r, new THREE.CircleGeometry(0.0064, 16), H, 0, Y, -0.3745, 0, Math.PI, 0);
  aro(r, C, 0.0064, 0.0010, 0, Y, -0.3742, 0, 0, 0);
  torneado(r, O, [[-0.364, 0.0052], [-0.360, 0.0066], [-0.352, 0.0066], [-0.332, 0.0062]], 12, 0, 0.076, 0);
  // Miras de hierro de respaldo (alza en cola de milano y punto frontal).
  cajaChaflan(r, O, 0.030, 0.007, 0.016, 0, 0.133, 0.100, 0, 0, 0, 0.002);
  cajaChaflan(r, O, 0.008, 0.011, 0.012, -0.009, 0.142, 0.100, 0, 0, 0, 0.0018);
  cajaChaflan(r, O, 0.008, 0.011, 0.012, 0.009, 0.142, 0.100, 0, 0, 0, 0.0018);
  cajaChaflan(r, O, 0.005, 0.010, 0.012, 0, 0.140, -0.306, 0, 0, 0, 0.0016);
  cilindroEje(r, m.acento, 0.0018, 0.0012, 0, 0.1455, -0.306, 'y', 8);

  // --- Punto rojo compacto sobre la corredera -----------------------------
  const retY = 0.158, retZ = -0.004;
  cajaChaflan(r, O, 0.038, 0.006, 0.066, 0, 0.1345, retZ, 0, 0, 0, 0.0024);
  // Paredes del visor con frontal inclinado.
  for (const sx of [-1, 1]) {
    perfil(r, O, [
      [-0.034, 0.141], [-0.026, 0.176], [0.026, 0.176], [0.026, 0.137], [-0.026, 0.137],
    ], 0.0036, sx * 0.0162, 0.0012, 0, retZ);
  }
  cajaChaflan(r, O, 0.036, 0.0045, 0.030, 0, 0.177, retZ + 0.013, 0, 0, 0, 0.0018);
  cajaChaflan(r, O, 0.036, 0.0045, 0.014, 0, 0.177, retZ - 0.014, 0.0, 0, 0, 0.0018);
  // Lentes, retícula y tornillos de ajuste.
  malla(r, new THREE.PlaneGeometry(0.026, 0.030), m.lente, 0, retY, retZ - 0.025);
  malla(r, new THREE.PlaneGeometry(0.026, 0.030), m.lente, 0, retY, retZ + 0.026);
  aro(r, m.ret, 0.0062, 0.00055, 0, retY, retZ);
  malla(r, esferaSuave(0.00105, 10, 8), m.ret, 0, retY, retZ + 0.0005);
  cilindroEje(r, O, 0.0038, 0.006, 0.0235, retY, retZ + 0.006, 'x', 12);
  cilindroEje(r, O, 0.0038, 0.006, 0, retY + 0.0215, retZ + 0.006, 'y', 12);
  for (const sx of [-1, 1]) {
    tornillo(r, C, sx * 0.016, 0.136, retZ + 0.022, 0.0022, 0.002, 'z');
  }

  // --- Armazón de polímero y raíl de accesorios ----------------------------
  perfil(r, P, [
    [-0.302, 0.068], [-0.302, 0.036], [-0.292, 0.026], [-0.178, 0.026], [-0.170, 0.034],
    [-0.112, 0.034], [-0.104, 0.056], [-0.098, 0.022], [0.100, 0.022], [0.118, 0.032],
    [0.120, 0.070], [-0.060, 0.070],
  ], 0.046, 0, 0.0026);
  // Raíl inferior (tres ranuras) y bloque de montaje.
  cajaChaflan(r, O, 0.030, 0.012, 0.118, 0, 0.022, -0.226, 0, 0, 0, 0.0024);
  for (let i = 0; i < 3; i++) {
    ranura(r, H, 0.033, 0.007, 0.010, 0, 0.019, -0.258 + i * 0.032, 0, 0, 0);
  }
  // Guardamonte polimérico con hueco y disparador con seguro de lengüeta.
  perfilConHueco(r, P, [
    [-0.098, 0.034], [-0.098, -0.034], [-0.062, -0.064], [-0.008, -0.066], [0.034, -0.046],
    [0.052, 0.034],
  ], [
    [-0.080, 0.020], [-0.080, -0.022], [-0.058, -0.046], [-0.014, -0.048], [0.018, -0.030],
    [0.034, 0.020],
  ], 0.026, 0, 0.0022);
  perfil(r, C, [
    [-0.058, -0.006], [-0.048, -0.008], [-0.041, -0.022], [-0.046, -0.040], [-0.056, -0.046],
    [-0.050, -0.030], [-0.052, -0.014],
  ], 0.011, 0, 0.0012);
  perfil(r, C, [
    [-0.050, -0.020], [-0.046, -0.022], [-0.044, -0.034], [-0.049, -0.040], [-0.048, -0.030],
  ], 0.004, 0, 0.0008);
  cilindroEje(r, C, 0.0032, 0.050, 0, -0.004, -0.056, 'x', 10);
  // Empuñadura con texturizado lateral y resalte trasero.
  const empune = nodo(r, 0, 0.026, 0.098, -0.32);
  perfil(empune, P, [
    [-0.032, 0.006], [0.026, 0.006], [0.034, -0.018], [0.041, -0.068], [0.045, -0.114],
    [0.035, -0.150], [0.006, -0.160], [-0.026, -0.154], [-0.039, -0.126], [-0.041, -0.078],
    [-0.034, -0.034],
  ], 0.050, 0, 0.0034);
  for (const sx of [-1, 1]) {
    cajaChaflan(empune, G, 0.0034, 0.094, 0.052, sx * 0.0258, -0.084, 0.002, 0, 0, 0, 0.002);
  }
  for (const gy of [-0.040, -0.074, -0.108]) {
    cajaChaflan(empune, P, 0.028, 0.007, 0.012, 0, gy, -0.036, 0, 0, 0, 0.0022);
  }
  cajaChaflan(empune, P, 0.044, 0.018, 0.030, 0, 0.008, 0.030, 0, 0, 0, 0.005);
  cajaChaflan(empune, O, 0.052, 0.010, 0.090, 0, -0.166, 0.002, 0, 0, 0, 0.003);
  tornillo(empune, C, -0.0265, -0.090, 0.005, 0.0048, 0.003, 'x');
  // Cargador (cuerpo metálico con suela polimérica) dentro de la empuñadura.
  const cargador = nodo(empune, 0, -0.150, 0.004, 0);
  cajaChaflan(cargador, O, 0.036, 0.020, 0.064, 0, 0.0, 0.0, 0, 0, 0, 0.0025);
  cajaChaflan(cargador, P, 0.050, 0.012, 0.086, 0, -0.012, 0.0, 0, 0, 0, 0.0035);
  for (let i = 0; i < 4; i++) {
    cilindroEje(cargador, H, 0.0042, 0.050, 0, 0.004, -0.026 + i * 0.016, 'x', 10);
  }
  // Controles: retén de corredera, palanca de desmontaje y liberador.
  cajaChaflan(r, O, 0.0036, 0.008, 0.070, -0.0252, 0.063, 0.010, 0, 0, 0, 0.0016);
  cajaChaflan(r, O, 0.004, 0.012, 0.018, -0.0255, 0.063, 0.048, 0, 0, 0, 0.002);
  cilindroEje(r, C, 0.0022, 0.053, 0, 0.060, 0.024, 'x', 8);
  cilindroEje(r, O, 0.0068, 0.050, 0, 0.044, -0.020, 'x', 12);
  cajaChaflan(r, O, 0.004, 0.011, 0.024, -0.0245, 0.041, -0.024, 0.4, 0, 0, 0.0018);
  cilindroEje(r, O, 0.0078, 0.006, -0.0245, 0.044, 0.056, 'x', 12);
  tornilloPasante(r, C, H, 0.038, 0.090, 0.0046, 0.049);
  // Pasador de bloqueo del cañón visible junto al guardamonte.
  tornillo(r, C, -0.024, 0.030, -0.060, 0.0032, 0.0024, 'x');

  // --- Luz táctica compacta bajo el cañón --------------------------------
  const LY = 0.000;
  torneado(r, O, [
    [-0.316, 0.0142], [-0.310, 0.0172], [-0.296, 0.0172], [-0.290, 0.0150], [-0.278, 0.0150],
    [-0.272, 0.0134], [-0.200, 0.0134], [-0.192, 0.0112], [-0.180, 0.0112],
  ], 16, 0, LY, 0);
  malla(r, new THREE.CircleGeometry(0.0132, 18), m.luzFria, 0, LY, -0.3165, 0, Math.PI, 0);
  aro(r, C, 0.0142, 0.0012, 0, LY, -0.3155, 0, 0, 0);
  cilindroEje(r, RUB, 0.0075, 0.007, 0, LY, -0.177, 'z', 10);
  cajaChaflan(r, O, 0.014, 0.012, 0.036, 0, 0.015, -0.208, 0, 0, 0, 0.0024);
  tornillo(r, C, -0.016, 0.019, -0.220, 0.0028, 0.012, 'x');
  tornillo(r, C, -0.016, 0.019, -0.196, 0.0028, 0.012, 'x');

  // --- Cerrojo visible por la ventana (móvil) ------------------------------
  const cerrojo = nodo(r);
  cajaChaflan(cerrojo, C, 0.018, 0.014, 0.030, 0.020, 0.111, -0.050, 0, 0, 0, 0.002);
  ranura(cerrojo, H, 0.0012, 0.005, 0.018, 0.0295, 0.111, -0.050, 0, 0, 0);

  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, Y, -0.374],
    eyeccion: [0.028, 0.112, -0.050],
    mira: { y: retY, z: retZ, ojo: -0.17 },
    pose: { pos: [0.295, -0.245, -0.62], rot: [0.035, 0.16, -0.02], escala: 0.68 },
    manos: {
      derecha: [0.005, 0.000, 0.115, -0.32, 0, 0],
      izquierda: [-0.020, -0.020, 0.085, -0.30, 0.10, 0.28],
    },
  };
}

// --- Ametralladora ligera Titán-12 (pesada · primaria) ----------------------
// Ametralladora de escuadrón: receptor estampado, tapa de alimentación con
// asa de transporte, escudo térmico perforado, cañón pesado de cambio rápido,
// bípode plegado, caja de munición de polímero, cinta de latón y culata de
// hombro con carrillera.
function construirTitan12(m) {
  const r = new THREE.Group();
  const A = m.acero, O = m.aceroOscuro, C = m.aceroClaro;
  const P = m.polimero, T = m.polimeroTan, G = m.polimeroGrip, H = m.hueco, RUB = m.goma;
  const BR = m.laton;
  const Y = 0.085; // eje del cañón

  // --- Receptor estampado --------------------------------------------------
  perfil(r, A, [
    [-0.238, 0.034], [-0.238, 0.104], [-0.216, 0.126], [0.166, 0.126], [0.204, 0.106],
    [0.226, 0.078], [0.226, 0.036], [0.196, 0.016], [-0.104, 0.016], [-0.132, 0.030], [-0.200, 0.030],
  ], 0.088, 0, 0.0032);
  // Refuerzos laterales estampados y remaches.
  for (const sx of [-1, 1]) {
    for (const ry of [0.050, 0.078, 0.106]) {
      cajaChaflan(r, O, 0.004, 0.014, 0.250, sx * 0.0452, ry, -0.015, 0, 0, 0, 0.002);
    }
    for (const z of [-0.160, -0.075, 0.010, 0.100, 0.170]) {
      tornillo(r, C, sx * 0.0445, 0.062, z, 0.0028, 0.0026, 'x');
    }
  }
  // Tapa de alimentación superior con bisagra, nervios y pestillo.
  cajaChaflan(r, A, 0.082, 0.024, 0.330, 0, 0.139, -0.010, 0, 0, 0, 0.0052);
  for (const z of [-0.130, -0.075, -0.020, 0.035, 0.090]) {
    cajaChaflan(r, O, 0.070, 0.008, 0.020, 0, 0.153, z, 0, 0, 0, 0.0024);
  }
  cilindroEje(r, C, 0.0055, 0.086, 0, 0.144, -0.184, 'x', 10);
  cajaChaflan(r, O, 0.030, 0.014, 0.024, 0, 0.150, 0.142, 0, 0, 0, 0.0032);
  // Ventana de alimentación (derecha) y expulsión inferior.
  ranura(r, H, 0.0030, 0.022, 0.060, 0.0445, 0.102, -0.036, 0, 0, 0);
  ranura(r, H, 0.024, 0.003, 0.060, 0.014, 0.0145, -0.030, 0, 0, 0);
  // Rótulo grabado del modelo en el lateral izquierdo del receptor.
  malla(r, new THREE.PlaneGeometry(0.112, 0.052), m.marca_titan12, -0.0474, 0.064, -0.030, 0, -Math.PI / 2, 0);
  // Pasador de culata y anilla trasera.
  tornilloPasante(r, C, H, 0.044, 0.190, 0.0065, 0.090);
  aro(r, C, 0.0072, 0.0019, -0.047, 0.100, 0.190, 0, Math.PI / 2, 0);

  // --- Asa de transporte (arco con hueco y empuñadura estriada) ------------
  perfilConHueco(r, O, [
    [-0.220, 0.126], [-0.208, 0.208], [-0.166, 0.244], [0.024, 0.244], [0.070, 0.216],
    [0.094, 0.126],
  ], [
    [-0.186, 0.150], [-0.176, 0.202], [-0.146, 0.224], [0.006, 0.224], [0.038, 0.202],
    [0.056, 0.150],
  ], 0.024, 0, 0.0026);
  cajaChaflan(r, G, 0.032, 0.022, 0.118, 0, 0.238, -0.078, 0, 0, 0, 0.006);
  for (let i = 0; i < 6; i++) {
    cajaChaflan(r, G, 0.035, 0.006, 0.008, 0, 0.249, -0.128 + i * 0.020, 0, 0, 0, 0.002);
  }
  tornilloPasante(r, C, H, 0.214, -0.200, 0.0042, 0.028);
  tornilloPasante(r, C, H, 0.185, 0.072, 0.0042, 0.028);

  // --- Escudo térmico perforado y guardamanos inferior ---------------------
  perfil(r, O, [
    [-0.522, 0.042], [-0.512, 0.118], [-0.466, 0.136], [-0.262, 0.136], [-0.238, 0.120],
    [-0.238, 0.030], [-0.262, 0.014], [-0.492, 0.014], [-0.522, 0.042],
  ], 0.090, 0, 0.0034);
  for (const sx of [-1, 1]) {
    for (const ry of [0.052, 0.092]) {
      for (let i = 0; i < 5; i++) {
        cilindroEje(r, H, 0.0105, 0.0016, sx * 0.0452, ry, -0.292 - i * 0.046, 'x', 14);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    ranura(r, H, 0.020, 0.0016, 0.034, 0, 0.1362, -0.305 - i * 0.052, 0, 0, 0);
  }
  // Guardamanos inferior de polímero con estrías.
  perfil(r, G, [
    [-0.492, 0.016], [-0.486, -0.010], [-0.450, -0.022], [-0.300, -0.022], [-0.270, -0.006],
    [-0.270, 0.016],
  ], 0.062, 0, 0.0034);
  for (const z of [-0.320, -0.365, -0.410, -0.455]) {
    cajaChaflan(r, P, 0.066, 0.008, 0.018, 0, -0.023, z, 0, 0, 0, 0.003);
  }

  // --- Cañón pesado, bloque de gas, tubo y bocacha -------------------------
  cajaChaflan(r, O, 0.086, 0.040, 0.030, 0, 0.076, -0.250, 0, 0, 0, 0.004);
  torneado(r, O, [
    [-1.064, 0.0162], [-1.052, 0.0172], [-1.036, 0.0172], [-1.030, 0.0210], [-0.766, 0.0210],
    [-0.756, 0.0192], [-0.692, 0.0192], [-0.680, 0.0252], [-0.624, 0.0252], [-0.610, 0.0196],
    [-0.520, 0.0196],
  ], 20, 0, Y, 0);
  // Bloque de gas con regulador y tubo inferior.
  perfil(r, O, [
    [-0.764, 0.060], [-0.764, 0.118], [-0.744, 0.130], [-0.700, 0.130], [-0.686, 0.118],
    [-0.686, 0.060],
  ], 0.044, 0, 0.0030);
  torneado(r, C, [[-0.786, 0.0105], [-0.780, 0.0132], [-0.756, 0.0132], [-0.750, 0.0105]], 14, 0, 0.058, 0);
  cilindroEje(r, O, 0.0068, 0.200, 0, 0.058, -0.610, 'z', 10);
  tornillo(r, C, 0, 0.118, -0.744, 0.0040, 0.048, 'x');
  // Bocacha apagallamas de jaula con ranuras y corona hueca.
  torneado(r, O, [
    [-1.200, 0.0192], [-1.192, 0.0212], [-1.176, 0.0212], [-1.170, 0.0182], [-1.078, 0.0182],
    [-1.070, 0.0212], [-1.046, 0.0212], [-1.038, 0.0190],
  ], 16, 0, Y, 0);
  for (let i = 0; i < 3; i++) {
    const z = -1.146 + i * 0.030;
    for (const sx of [-1, 1]) ranura(r, H, 0.004, 0.010, 0.017, sx * 0.0168, Y, z, 0, 0, 0);
    ranura(r, H, 0.012, 0.004, 0.017, 0, Y + 0.0168, z, 0, 0, 0);
  }
  malla(r, new THREE.CircleGeometry(0.0090, 18), H, 0, Y, -1.2005, 0, Math.PI, 0);
  aro(r, C, 0.0090, 0.0012, 0, Y, -1.2002, 0, 0, 0);

  // --- Bípode plegado bajo el guardamanos ----------------------------------
  cajaChaflan(r, O, 0.040, 0.032, 0.052, 0, 0.006, -0.552, 0, 0, 0, 0.004);
  for (const sx of [-1, 1]) {
    malla(r, cilindroSuave(0.0078, 0.0068, 0.285, 12), O, sx * 0.030, -0.020, -0.410, Math.PI / 2 - 0.10, 0, sx * 0.075);
    cilindroEje(r, G, 0.0112, 0.040, sx * 0.040, -0.038, -0.266, 'z', 12);
    tornillo(r, C, sx * 0.022, 0.006, -0.552, 0.0050, 0.036, 'x');
  }
  cajaChaflan(r, O, 0.072, 0.014, 0.018, 0, -0.010, -0.396, 0, 0, 0, 0.003);

  // --- Miras de hierro (alza de apertura y punto protegido) ----------------
  const MY = 0.205;
  cajaChaflan(r, O, 0.052, 0.014, 0.050, 0, 0.160, 0.118, 0, 0, 0, 0.003);
  for (const sx of [-1, 1]) {
    cajaChaflan(r, O, 0.007, 0.078, 0.040, sx * 0.022, 0.198, 0.118, 0, 0, 0, 0.0024);
  }
  aro(r, O, 0.0092, 0.0022, 0, MY, 0.118);
  cilindroEje(r, C, 0.0072, 0.010, 0.031, 0.176, 0.118, 'x', 12);
  // Punto de mira sobre el bloque de gas con orejetas protectoras.
  cajaChaflan(r, O, 0.044, 0.012, 0.040, 0, 0.132, -0.736, 0, 0, 0, 0.0026);
  for (const sx of [-1, 1]) {
    cajaChaflan(r, O, 0.006, 0.082, 0.032, sx * 0.019, 0.172, -0.736, 0, 0, 0, 0.0022);
  }
  cilindroEje(r, C, 0.0032, 0.078, 0, 0.170, -0.736, 'y', 10);
  cilindroEje(r, C, 0.0046, 0.006, 0, 0.206, -0.736, 'y', 10);
  malla(r, esferaSuave(0.0028, 10, 8), m.acento, 0, 0.213, -0.736);

  // --- Cerrojo/palanca de carga (móvil) ------------------------------------
  const cerrojo = nodo(r);
  ranura(cerrojo, H, 0.0016, 0.008, 0.070, 0.0452, 0.086, 0.060, 0, 0, 0);
  cilindroEje(cerrojo, C, 0.0052, 0.022, 0.053, 0.086, 0.070, 'x', 10);
  cilindroEje(cerrojo, O, 0.0105, 0.026, 0.064, 0.086, 0.070, 'x', 14);
  cajaChaflan(cerrojo, C, 0.020, 0.014, 0.030, 0.036, 0.110, -0.030, 0, 0, 0, 0.0024);

  // --- Caja de munición (cargador) con cinta de latón ----------------------
  const cargador = nodo(r, 0, 0.028, -0.050, 0);
  perfil(cargador, T, [
    [-0.086, 0.000], [0.078, 0.000], [0.090, -0.024], [0.084, -0.148], [0.066, -0.168],
    [-0.062, -0.168], [-0.082, -0.148], [-0.092, -0.024],
  ], 0.078, 0, 0.0042);
  for (const sx of [-1, 1]) {
    for (const rz of [-0.045, 0.005, 0.050]) {
      cajaChaflan(cargador, T, 0.004, 0.115, 0.016, sx * 0.0392, -0.080, rz, 0, 0, 0, 0.002);
    }
  }
  cajaChaflan(cargador, O, 0.056, 0.012, 0.036, 0, 0.004, 0.020, 0, 0, 0, 0.003);
  cajaChaflan(cargador, O, 0.058, 0.012, 0.026, 0, 0.006, -0.060, 0, 0, 0, 0.003);
  ranura(cargador, H, 0.040, 0.002, 0.028, 0.014, 0.0125, -0.020, 0, 0, 0);
  // Cartuchos enlazados subiendo por el lateral izquierdo hacia la tapa.
  for (let i = 0; i < 6; i++) {
    const y = 0.010 + i * 0.016;
    const z = -0.020 + i * 0.003;
    torneado(cargador, BR, [[z - 0.028, 0.0054], [z - 0.022, 0.0060], [z + 0.014, 0.0060], [z + 0.018, 0.0046]], 10, -0.049, y, 0);
    cajaSimple(cargador, O, 0.008, 0.009, 0.008, -0.046, y - 0.008, z + 0.006);
  }
  // Esquineros y correas oscuras de la caja de munición.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cajaChaflan(cargador, O, 0.010, 0.026, 0.014, sx * 0.034, -0.020, sz * 0.076, 0, 0, 0, 0.003);
      cajaChaflan(cargador, O, 0.010, 0.024, 0.014, sx * 0.034, -0.146, sz * 0.062, 0, 0, 0, 0.003);
    }
  }
  cajaChaflan(cargador, O, 0.008, 0.030, 0.140, -0.0402, -0.086, 0.000, 0, 0, 0, 0.0026);

  // --- Empuñadura, disparador y guardamonte --------------------------------
  perfilConHueco(r, O, [
    [-0.060, 0.018], [-0.064, -0.036], [0.070, -0.036], [0.070, 0.018],
  ], [
    [-0.042, 0.010], [-0.044, -0.022], [0.052, -0.022], [0.052, 0.010],
  ], 0.016, 0, 0.0018);
  perfil(r, C, [
    [0.012, 0.012], [0.022, 0.008], [0.028, -0.006], [0.022, -0.020], [0.012, -0.024],
    [0.018, -0.010], [0.016, 0.002],
  ], 0.009, 0, 0.0012);
  tornilloPasante(r, C, H, 0.012, 0.014, 0.0042, 0.060);
  const empune = nodo(r, 0, -0.002, 0.118, -0.30);
  perfil(empune, G, [
    [-0.038, 0.006], [0.024, 0.006], [0.036, -0.018], [0.044, -0.068], [0.050, -0.112],
    [0.040, -0.146], [0.008, -0.158], [-0.026, -0.152], [-0.042, -0.124], [-0.045, -0.080], [-0.039, -0.036],
  ], 0.054, 0, 0.0038);
  for (const sx of [-1, 1]) {
    cajaChaflan(empune, G, 0.003, 0.090, 0.054, sx * 0.0272, -0.082, 0.004, 0, 0, 0, 0.002);
  }
  for (const gy of [-0.044, -0.080, -0.116]) {
    cajaChaflan(empune, P, 0.028, 0.006, 0.012, 0, gy, -0.041, 0, 0, 0, 0.002);
  }
  cajaChaflan(empune, P, 0.046, 0.018, 0.036, 0, 0.008, 0.032, 0, 0, 0, 0.005);
  cajaChaflan(empune, O, 0.048, 0.008, 0.078, 0, -0.163, 0.002, 0, 0, 0, 0.0024);
  tornillo(empune, C, -0.0275, -0.098, 0.006, 0.0052, 0.003, 'x');

  // --- Culata de hombro con carrillera y amortiguador ---------------------
  torneado(r, O, [[0.220, 0.0185], [0.236, 0.0205], [0.250, 0.0235], [0.360, 0.0235], [0.380, 0.0215]], 18, 0, 0.068, 0);
  torneado(r, O, [[0.236, 0.0265], [0.242, 0.0285], [0.264, 0.0285], [0.270, 0.0260]], 14, 0, 0.068, 0);
  perfilConHueco(r, P, [
    [0.300, 0.112], [0.340, 0.128], [0.480, 0.134], [0.580, 0.130], [0.606, 0.106],
    [0.612, 0.040], [0.608, -0.036], [0.586, -0.068], [0.540, -0.074], [0.450, -0.062],
    [0.392, -0.036], [0.348, 0.008], [0.320, 0.048],
  ], [
    [0.386, 0.074], [0.540, 0.086], [0.566, 0.036], [0.562, -0.022], [0.512, -0.038],
    [0.424, -0.018], [0.378, 0.016], [0.366, 0.052],
  ], 0.066, 0, 0.0036);
  cajaChaflan(r, G, 0.054, 0.014, 0.150, 0, 0.140, 0.500, 0, 0, 0, 0.005);
  for (const z of [0.438, 0.468, 0.498, 0.528, 0.558]) {
    cajaChaflan(r, P, 0.058, 0.006, 0.010, 0, 0.148, z, 0, 0, 0, 0.002);
  }
  cajaChaflan(r, G, 0.068, 0.196, 0.024, 0, 0.036, 0.622, 0, 0, 0, 0.008);
  for (const y of [-0.020, 0.024, 0.068]) {
    cajaSimple(r, H, 0.050, 0.003, 0.0015, 0, y + 0.016, 0.6338);
  }
  cajaChaflan(r, O, 0.026, 0.012, 0.056, 0, -0.052, 0.340, 0.28, 0, 0, 0.003);
  tornillo(r, C, 0.0, -0.038, 0.372, 0.0042, 0.036, 'x');
  aro(r, C, 0.0078, 0.0019, -0.0345, 0.050, 0.566, 0, Math.PI / 2, 0);
  cilindroEje(r, H, 0.0048, 0.0015, -0.0332, 0.050, 0.566, 'x', 10);

  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, Y, -1.205],
    eyeccion: [0.030, 0.040, -0.030],
    mira: { y: MY, z: 0.118, ojo: -0.26 },
    pose: { pos: [0.33, -0.285, -0.74], rot: [0.035, 0.21, -0.02], escala: 0.56 },
    manos: {
      derecha: [0.005, -0.085, 0.170, -0.30, 0, 0],
      izquierda: [0.005, -0.070, -0.395, 0.10, 0, 0.10],
    },
  };
}

// --- Subfusil Avispa-9 (explorador · primaria) ------------------------------
// Subfusil compacto de servicio: receptor de aluminio, guardamanos M-LOK,
// empuñadura vertical, cargador recto metálico, punto rojo tubular, cañón
// roscado con apagallamas y culata retráctil de varillas.
function construirAvispa9(m) {
  const r = new THREE.Group();
  const A = m.acero, O = m.aceroOscuro, C = m.aceroClaro;
  const P = m.polimero, G = m.polimeroGrip, H = m.hueco, RUB = m.goma;
  const Y = 0.062;

  // --- Receptor superior e inferior ---------------------------------------
  perfil(r, A, [
    [-0.170, 0.058], [-0.170, 0.094], [-0.154, 0.112], [0.118, 0.112], [0.145, 0.099],
    [0.156, 0.072], [0.156, 0.046], [0.126, 0.035], [-0.140, 0.035], [-0.170, 0.046],
  ], 0.060, 0, 0.0028);
  perfil(r, O, [
    [-0.168, 0.040], [-0.052, 0.040], [-0.048, 0.010], [0.018, 0.010], [0.036, 0.036],
    [0.100, 0.036], [0.118, 0.020], [0.122, 0.002], [0.094, -0.020], [0.072, -0.026],
    [0.042, -0.026], [0.030, -0.052], [-0.040, -0.056], [-0.052, -0.038], [-0.150, 0.002],
    [-0.170, 0.016],
  ], 0.056, 0, 0.0026);
  // Ventana de expulsión (derecha) y palanca de carga (izquierda).
  ranura(r, H, 0.0026, 0.022, 0.060, 0.0305, 0.078, 0.015, 0, 0, 0);
  ranura(r, H, 0.0016, 0.008, 0.150, -0.0305, 0.086, 0.045, 0, 0, 0);
  // Botón/seguro de aleta y pasadores del receptor.
  cajaChaflan(r, O, 0.004, 0.010, 0.036, -0.0305, 0.050, 0.060, 0.35, 0, 0, 0.0018);
  cajaChaflan(r, C, 0.003, 0.008, 0.024, -0.0325, 0.052, 0.074, 0.35, 0, 0, 0.0014);
  tornilloPasante(r, C, H, 0.058, -0.135, 0.0042, 0.061);
  tornilloPasante(r, C, H, 0.058, 0.132, 0.0042, 0.061);
  tornilloPasante(r, C, H, 0.020, 0.062, 0.0036, 0.057);
  // Guardamonte, disparador y eje.
  perfilConHueco(r, O, [
    [0.034, -0.020], [0.038, -0.070], [0.102, -0.068], [0.106, -0.020], [0.092, -0.018],
    [0.088, -0.056], [0.050, -0.058], [0.046, -0.018],
  ], [
    [0.050, -0.028], [0.053, -0.056], [0.088, -0.055], [0.090, -0.028],
  ], 0.014, 0, 0.0016);
  perfil(r, C, [
    [0.062, -0.024], [0.072, -0.026], [0.079, -0.038], [0.073, -0.052], [0.064, -0.056],
    [0.069, -0.042], [0.066, -0.032],
  ], 0.008, 0, 0.0012);
  tornilloPasante(r, C, H, -0.020, 0.070, 0.0038, 0.058);
  // Rótulo grabado del subfusil en el lateral izquierdo del receptor.
  malla(r, new THREE.PlaneGeometry(0.078, 0.034), m.marca_avispa9, -0.0292, 0.024, 0.058, 0, -Math.PI / 2, 0);

  // --- Raíl superior y guardamanos M-LOK --------------------------------
  railPicatinny(r, O, A, 0, 0.110, -0.336, 0.130, 0.020, 0.0086);
  perfil(r, A, [
    [-0.342, 0.044], [-0.330, 0.100], [-0.314, 0.110], [-0.182, 0.110], [-0.166, 0.098],
    [-0.166, 0.030], [-0.186, 0.014], [-0.318, 0.014], [-0.342, 0.044],
  ], 0.064, 0, 0.0034);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ranura(r, H, 0.0016, 0.012, 0.040, sx * 0.0322, 0.064, -0.205 - i * 0.046, 0, 0, 0);
    }
  }
  for (let i = 0; i < 2; i++) {
    ranura(r, H, 0.014, 0.0016, 0.038, 0, 0.0132, -0.220 - i * 0.048, 0, 0, 0);
  }
  // Paneles polímero texturizado del guardamanos.
  for (const sx of [-1, 1]) {
    cajaChaflan(r, G, 0.004, 0.040, 0.056, sx * 0.0328, 0.036, -0.190, 0, 0, 0, 0.002);
  }
  tornillo(r, C, -0.033, 0.030, -0.300, 0.0030, 0.0026, 'x');
  tornillo(r, C, 0.033, 0.030, -0.300, 0.0030, 0.0026, 'x');

  // --- Empuñadura vertical con abrazadera ---------------------------------
  cajaChaflan(r, O, 0.050, 0.016, 0.066, 0, 0.006, -0.266, 0, 0, 0, 0.003);
  tornillo(r, C, -0.028, 0.006, -0.250, 0.0035, 0.006, 'x');
  tornillo(r, C, 0.028, 0.006, -0.250, 0.0035, 0.006, 'x');
  const vfg = nodo(r, 0, 0.002, -0.266, 0.10);
  perfil(vfg, G, [
    [-0.023, 0.000], [0.021, 0.000], [0.026, -0.020], [0.028, -0.080], [0.020, -0.100],
    [-0.014, -0.102], [-0.026, -0.084], [-0.028, -0.022],
  ], 0.042, 0, 0.0036);
  for (const gy of [-0.032, -0.058, -0.082]) {
    cajaChaflan(vfg, P, 0.026, 0.007, 0.010, 0, gy, -0.024, 0, 0, 0, 0.002);
  }
  cajaChaflan(vfg, O, 0.040, 0.008, 0.056, 0, -0.104, 0.000, 0, 0, 0, 0.0026);

  // --- Cañón, funda roscada y apagallamas ---------------------------------
  torneado(r, O, [
    [-0.474, 0.0118], [-0.468, 0.0148], [-0.452, 0.0148], [-0.448, 0.0122], [-0.420, 0.0122],
    [-0.416, 0.0158], [-0.338, 0.0158], [-0.334, 0.0182],
  ], 18, 0, Y, 0);
  torneado(r, O, [
    [-0.536, 0.0150], [-0.530, 0.0176], [-0.512, 0.0176], [-0.506, 0.0156], [-0.478, 0.0156],
    [-0.472, 0.0176], [-0.462, 0.0176], [-0.458, 0.0150],
  ], 16, 0, Y, 0);
  for (let i = 0; i < 2; i++) {
    const z = -0.498 + i * 0.018;
    for (const sx of [-1, 1]) ranura(r, H, 0.0032, 0.008, 0.011, sx * 0.0154, Y, z, 0, 0, 0);
    ranura(r, H, 0.010, 0.0032, 0.011, 0, Y + 0.0154, z, 0, 0, 0);
  }
  malla(r, new THREE.CircleGeometry(0.0066, 16), H, 0, Y, -0.5365, 0, Math.PI, 0);
  aro(r, C, 0.0066, 0.0011, 0, Y, -0.5362, 0, 0, 0);

  // --- Punto rojo tubular (estilo micro) ----------------------------------
  const TY = 0.158, TZ = -0.050;
  cajaChaflan(r, O, 0.030, 0.016, 0.058, 0, 0.127, TZ, 0, 0, 0, 0.003);
  tornillo(r, C, -0.0175, 0.125, TZ + 0.012, 0.0038, 0.036, 'x');
  tornillo(r, C, -0.0175, 0.125, TZ - 0.012, 0.0038, 0.036, 'x');
  torneado(r, O, [
    [-0.102, 0.0192], [-0.097, 0.0222], [-0.088, 0.0222], [-0.084, 0.0198], [-0.012, 0.0198],
    [-0.006, 0.0218], [0.010, 0.0218], [0.016, 0.0190],
  ], 20, 0, TY, TZ);
  // Lentes, retícula y torretas de ajuste.
  malla(r, new THREE.CircleGeometry(0.0186, 26), m.lente, 0, TY, TZ - 0.086);
  malla(r, new THREE.CircleGeometry(0.0186, 26), m.lente, 0, TY, TZ + 0.010);
  aro(r, m.ret, 0.0046, 0.0005, 0, TY, TZ + 0.015);
  malla(r, esferaSuave(0.00105, 10, 8), m.ret, 0, TY, TZ + 0.0155);
  cilindroEje(r, O, 0.0058, 0.008, 0.024, TY, TZ + 0.030, 'x', 12);
  cilindroEje(r, O, 0.0058, 0.008, 0, TY + 0.024, TZ + 0.030, 'y', 12);
  // Miras de respaldo plegadas.
  cajaChaflan(r, O, 0.028, 0.008, 0.030, 0, 0.124, 0.106, 0, 0, 0, 0.0022);
  cajaChaflan(r, O, 0.028, 0.008, 0.030, 0, 0.124, -0.316, 0, 0, 0, 0.0022);

  // --- Cargador recto metálico (30 cartuchos) ------------------------------
  const cargador = nodo(r, 0, -0.028, -0.006, 0.05);
  perfil(cargador, O, [
    [-0.034, 0.012], [-0.036, -0.060], [-0.038, -0.150], [-0.041, -0.196], [-0.036, -0.210],
    [-0.004, -0.214], [0.028, -0.210], [0.034, -0.194], [0.036, -0.150], [0.036, -0.060], [0.034, 0.012],
  ], 0.038, 0, 0.0026);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      cajaChaflan(cargador, O, 0.0032, 0.160, 0.010, sx * 0.0196, -0.110, -0.012 + i * 0.014, 0, 0, 0, 0.0014);
    }
    for (let i = 0; i < 4; i++) {
      ranura(cargador, H, 0.0012, 0.007, 0.011, sx * 0.0202, -0.050 - i * 0.038, 0.006, 0, 0, 0);
    }
  }
  cajaChaflan(cargador, P, 0.046, 0.014, 0.084, 0, -0.214, -0.004, 0, 0, 0, 0.0038);
  cajaChaflan(cargador, O, 0.050, 0.008, 0.030, 0, -0.224, -0.004, 0, 0, 0, 0.0028);
  ranura(cargador, H, 0.014, 0.002, 0.020, 0, -0.209, -0.004, 0, 0, 0);

  // --- Empuñadura de polímero texturizado ----------------------------------
  const empune = nodo(r, 0, 0.010, 0.112, -0.28);
  perfil(empune, G, [
    [-0.034, 0.006], [0.024, 0.006], [0.034, -0.018], [0.042, -0.066], [0.046, -0.106],
    [0.036, -0.138], [0.006, -0.148], [-0.026, -0.142], [-0.040, -0.116], [-0.041, -0.076], [-0.035, -0.034],
  ], 0.050, 0, 0.0036);
  for (const sx of [-1, 1]) {
    cajaChaflan(empune, G, 0.003, 0.084, 0.048, sx * 0.0252, -0.078, 0.002, 0, 0, 0, 0.002);
  }
  for (const gy of [-0.040, -0.072, -0.104]) {
    cajaChaflan(empune, P, 0.026, 0.006, 0.012, 0, gy, -0.037, 0, 0, 0, 0.002);
  }
  cajaChaflan(empune, P, 0.044, 0.016, 0.032, 0, 0.008, 0.030, 0, 0, 0, 0.005);
  cajaChaflan(empune, O, 0.046, 0.008, 0.070, 0, -0.153, 0.000, 0, 0, 0, 0.0024);
  tornillo(empune, C, -0.0255, -0.090, 0.004, 0.0048, 0.003, 'x');

  // --- Cerrojo y palanca de carga (móviles) --------------------------------
  const cerrojo = nodo(r);
  cajaChaflan(cerrojo, C, 0.018, 0.016, 0.036, 0.022, 0.078, 0.015, 0, 0, 0, 0.0024);
  cilindroEje(cerrojo, O, 0.0115, 0.022, -0.043, 0.086, 0.070, 'x', 14);
  cilindroEje(cerrojo, C, 0.0068, 0.020, -0.038, 0.086, 0.070, 'x', 12);
  cajaChaflan(cerrojo, O, 0.010, 0.018, 0.020, -0.036, 0.086, 0.070, 0, 0, 0, 0.003);

  // --- Culata retráctil de varillas ----------------------------------------
  cajaChaflan(r, O, 0.052, 0.076, 0.034, 0, 0.070, 0.166, 0, 0, 0, 0.005);
  tornillo(r, C, 0, 0.070, 0.150, 0.0045, 0.056, 'x');
  for (const sx of [-1, 1]) {
    malla(r, cilindroSuave(0.0080, 0.0080, 0.235, 14), O, sx * 0.021, 0.082, 0.300, Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i++) {
      ranura(r, H, 0.010, 0.006, 0.020, sx * 0.021, 0.079, 0.230 + i * 0.032, 0, 0, 0);
    }
  }
  cajaChaflan(r, P, 0.058, 0.054, 0.052, 0, 0.070, 0.420, 0, 0, 0, 0.006);
  cajaChaflan(r, P, 0.060, 0.130, 0.038, 0, 0.034, 0.452, 0, 0, 0, 0.006);
  cajaChaflan(r, G, 0.064, 0.158, 0.022, 0, 0.032, 0.472, 0, 0, 0, 0.008);
  for (const y of [-0.030, 0.032, 0.094]) {
    cajaSimple(r, H, 0.048, 0.003, 0.0015, 0, y - 0.008, 0.4832);
  }
  cajaChaflan(r, O, 0.018, 0.016, 0.042, 0, 0.120, 0.410, 0, 0, 0, 0.003);
  aro(r, C, 0.0070, 0.0018, -0.024, 0.082, 0.188, 0, Math.PI / 2, 0);
  // Anilla delantera de portafusil.
  aro(r, C, 0.0070, 0.0018, -0.034, 0.026, -0.170, 0, Math.PI / 2, 0);

  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, Y, -0.536],
    eyeccion: [0.034, 0.080, 0.015],
    mira: { y: TY, z: TZ, ojo: -0.155 },
    pose: { pos: [0.29, -0.255, -0.64], rot: [0.035, 0.20, -0.02], escala: 0.62 },
    manos: {
      derecha: [0.005, -0.088, 0.168, -0.30, 0, 0],
      izquierda: [0.005, -0.100, -0.272, 0.10, 0, 0.12],
    },
  };
}

// --- Revólver pesado Colmillo .50 (pesada · secundaria) ---------------------
// Revólver de gran calibre: armazón de acero con ventana para el tambor,
// tambor de seis recámaras con acanaladuras y cartuchos visibles, cañón
// pesado con banda ventilada, contrapeso completo, freno de boca, alza
// ajustable, martillo con espolón y empuñadura de goma con medallones.
function construirColmillo50(m) {
  const r = new THREE.Group();
  const A = m.acero, O = m.aceroOscuro, C = m.aceroClaro;
  const P = m.polimero, G = m.polimeroGrip, H = m.hueco, RUB = m.goma;
  const BR = m.laton;
  const CY = 0.105; // eje del tambor
  const BY = 0.146; // eje del cañón (recámara superior)

  // --- Armazón con ventana para el tambor ----------------------------------
  perfilConHueco(r, A, [
    [-0.126, 0.034], [-0.126, 0.164], [-0.106, 0.194], [0.150, 0.194], [0.176, 0.172],
    [0.176, 0.050], [0.130, 0.010], [0.060, -0.010], [-0.060, -0.010], [-0.108, 0.012],
  ], [
    [-0.090, 0.046], [-0.090, 0.162], [-0.076, 0.176], [0.082, 0.176], [0.096, 0.160],
    [0.096, 0.048], [0.082, 0.034], [-0.074, 0.034],
  ], 0.058, 0, 0.0032);
  // Refuerzos laterales del armazón y escudo térmico superior.
  for (const sx of [-1, 1]) {
    cajaChaflan(r, O, 0.004, 0.024, 0.070, sx * 0.0295, 0.176, -0.090, 0, 0, 0, 0.002);
    cajaChaflan(r, A, 0.005, 0.016, 0.060, sx * 0.0298, 0.020, 0.020, 0, 0, 0, 0.002);
  }
  // Pestillo de apertura del tambor (izquierda) y tornillos del armazón.
  cajaChaflan(r, C, 0.005, 0.016, 0.050, -0.0315, 0.162, 0.128, 0, 0, 0, 0.003);
  for (let i = 0; i < 4; i++) {
    ranura(r, H, 0.0016, 0.012, 0.0036, -0.0342, 0.162, 0.110 + i * 0.012, 0, 0, 0);
  }
  tornilloPasante(r, C, H, 0.044, -0.098, 0.0045, 0.061);
  tornilloPasante(r, C, H, 0.150, 0.156, 0.0045, 0.061);
  tornillo(r, C, -0.0305, 0.060, 0.142, 0.0034, 0.003, 'x');
  tornillo(r, C, -0.0305, 0.060, -0.090, 0.0034, 0.003, 'x');

  // --- Tambor de seis recámaras (móvil) ------------------------------------
  const cargador = nodo(r, 0, CY, 0.003, 0);
  torneado(cargador, O, [
    [-0.082, 0.0620], [-0.078, 0.0655], [-0.070, 0.0655], [-0.066, 0.0620], [0.066, 0.0620],
    [0.070, 0.0655], [0.078, 0.0655], [0.082, 0.0620], [0.082, 0.0500], [-0.082, 0.0500],
  ], 26, 0, 0, 0);
  // Nervios/flancos que dejan ver las acanaladuras (flutes) entre ellos.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(a) * 0.0585;
    const cy = Math.sin(a) * 0.0585;
    cajaChaflan(cargador, A, 0.030, 0.010, 0.118, cx, cy, 0, 0, 0, a + Math.PI / 2, 0.0042);
  }
  // Eje central, estrella de arrastre y recámaras cargadas al frente.
  cilindroEje(cargador, C, 0.016, 0.012, 0, 0, 0.086, 'z', 16);
  cilindroEje(cargador, H, 0.006, 0.008, 0, 0, 0.089, 'z', 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 0.0375;
    const y = Math.sin(a) * 0.0375;
    malla(cargador, new THREE.CircleGeometry(0.0135, 18), H, x, y, -0.0826, 0, Math.PI, 0);
    malla(cargador, new THREE.CircleGeometry(0.0108, 16), BR, x, y, -0.0829, 0, Math.PI, 0);
    malla(cargador, new THREE.CircleGeometry(0.0048, 12), H, x, y, -0.0832, 0, Math.PI, 0);
  }

  // --- Cañón pesado, contrapeso, banda ventilada y freno -------------------
  torneado(r, A, [
    [-0.760, 0.0230], [-0.752, 0.0250], [-0.700, 0.0250], [-0.694, 0.0280], [-0.150, 0.0280],
    [-0.140, 0.0310], [-0.118, 0.0310],
  ], 20, 0, BY, 0);
  // Contrapeso inferior (underlug) con alojamiento del expulsor.
  perfil(r, A, [
    [-0.126, 0.122], [-0.126, 0.076], [-0.152, 0.064], [-0.690, 0.062], [-0.724, 0.078],
    [-0.724, 0.122],
  ], 0.040, 0, 0.0034);
  for (const sx of [-1, 1]) {
    cajaChaflan(r, O, 0.004, 0.010, 0.520, sx * 0.0205, 0.086, -0.420, 0, 0, 0, 0.002);
  }
  // Rótulo grabado del calibre en el lateral izquierdo del contrapeso.
  malla(r, new THREE.PlaneGeometry(0.150, 0.050), m.marca_colmillo50, -0.0226, 0.090, -0.440, 0, -Math.PI / 2, 0);
  // Varilla del expulsor con punta estriada.
  torneado(r, C, [
    [-0.772, 0.0088], [-0.766, 0.0112], [-0.748, 0.0112], [-0.744, 0.0090], [-0.700, 0.0090],
    [-0.690, 0.0108], [-0.164, 0.0108], [-0.156, 0.0090],
  ], 14, 0, 0.090, 0);
  // Banda superior ventilada con postes y rampa del punto de mira.
  cajaChaflan(r, A, 0.020, 0.010, 0.600, 0, 0.181, -0.420, 0, 0, 0, 0.0028);
  for (let i = 0; i < 7; i++) {
    const z = -0.140 - i * 0.088;
    cajaChaflan(r, O, 0.018, 0.014, 0.016, 0, 0.171, z, 0, 0, 0, 0.0024);
  }
  // Rampa delantera y punto de mira con inserto naranja.
  perfil(r, A, [
    [-0.724, 0.184], [-0.710, 0.212], [-0.688, 0.224], [-0.656, 0.224], [-0.646, 0.186],
  ], 0.018, 0, 0.0024);
  cajaChaflan(r, m.naranja, 0.008, 0.018, 0.004, 0, 0.210, -0.730, 0.25, 0, 0, 0.0014);
  // Alza trasera ajustable con hoja y tornillos de deriva.
  cajaChaflan(r, O, 0.044, 0.012, 0.050, 0, 0.200, 0.140, 0, 0, 0, 0.003);
  cajaChaflan(r, O, 0.010, 0.026, 0.016, -0.011, 0.222, 0.146, 0, 0, 0, 0.0022);
  cajaChaflan(r, O, 0.010, 0.026, 0.016, 0.011, 0.222, 0.146, 0, 0, 0, 0.0022);
  cajaChaflan(r, O, 0.028, 0.006, 0.016, 0, 0.206, 0.146, 0, 0, 0, 0.002);
  cilindroEje(r, C, 0.0048, 0.008, 0.026, 0.208, 0.140, 'x', 12);
  cilindroEje(r, C, 0.0048, 0.006, 0, 0.212, 0.120, 'z', 12);
  // Freno de boca con tres puertos laterales y corona hueca.
  torneado(r, O, [
    [-0.828, 0.0295], [-0.822, 0.0325], [-0.806, 0.0325], [-0.800, 0.0285], [-0.742, 0.0285],
    [-0.736, 0.0320], [-0.722, 0.0320], [-0.716, 0.0290],
  ], 18, 0, BY, 0);
  for (let i = 0; i < 3; i++) {
    const z = -0.784 + i * 0.024;
    for (const sx of [-1, 1]) ranura(r, H, 0.005, 0.014, 0.017, sx * 0.0272, BY, z, 0, 0, 0);
    ranura(r, H, 0.016, 0.005, 0.017, 0, BY + 0.0272, z, 0, 0, 0);
  }
  malla(r, new THREE.CircleGeometry(0.0115, 18), H, 0, BY, -0.8285, 0, Math.PI, 0);
  aro(r, C, 0.0115, 0.0014, 0, BY, -0.8282, 0, 0, 0);

  // --- Martillo con espolón (móvil, por debajo de la línea de mira) --------
  const cerrojo = nodo(r);
  perfil(cerrojo, O, [
    [0.118, 0.168], [0.150, 0.170], [0.182, 0.178], [0.206, 0.188], [0.220, 0.194],
    [0.220, 0.202], [0.198, 0.200], [0.174, 0.190], [0.142, 0.182], [0.118, 0.184],
  ], 0.016, 0, 0.0024);
  for (let i = 0; i < 4; i++) {
    ranura(cerrojo, H, 0.010, 0.0016, 0.003, 0, 0.198 - i * 0.002, 0.204 + i * 0.004, 0.4, 0, 0);
  }
  tornillo(cerrojo, C, 0, 0.166, 0.128, 0.0038, 0.018, 'x');

  // --- Guardamonte, disparador y seguro de transferencia -------------------
  perfilConHueco(r, O, [
    [-0.052, 0.006], [-0.056, -0.042], [0.076, -0.040], [0.084, 0.008], [0.068, 0.010],
    [0.062, -0.024], [-0.036, -0.026], [-0.040, 0.008],
  ], [
    [-0.036, -0.002], [-0.040, -0.026], [0.062, -0.024], [0.068, -0.002],
  ], 0.018, 0, 0.0024);
  perfil(r, C, [
    [0.006, 0.010], [0.018, 0.006], [0.026, -0.008], [0.020, -0.024], [0.008, -0.030],
    [0.014, -0.016], [0.012, 0.000],
  ], 0.010, 0, 0.0014);
  tornilloPasante(r, C, H, 0.018, 0.014, 0.0042, 0.060);

  // --- Empuñadura de goma con palmón y medallones --------------------------
  const empune = nodo(r, 0, 0.022, 0.132, -0.38);
  perfil(empune, G, [
    [-0.044, 0.004], [0.030, 0.004], [0.050, -0.026], [0.066, -0.082], [0.074, -0.138],
    [0.060, -0.184], [0.022, -0.206], [-0.024, -0.198], [-0.054, -0.166], [-0.062, -0.106],
    [-0.054, -0.046],
  ], 0.064, 0, 0.0046);
  for (const sx of [-1, 1]) {
    cajaChaflan(empune, G, 0.004, 0.118, 0.070, sx * 0.0328, -0.108, 0.008, 0, 0, 0, 0.0024);
    cilindroEje(empune, C, 0.011, 0.004, sx * 0.0352, -0.086, 0.004, 'x', 18);
    cilindroEje(empune, O, 0.006, 0.0044, sx * 0.0354, -0.086, 0.004, 'x', 14);
  }
  for (const gy of [-0.050, -0.088, -0.126]) {
    cajaChaflan(empune, P, 0.040, 0.008, 0.014, 0, gy, -0.050, 0, 0, 0, 0.0024);
  }
  cajaChaflan(empune, P, 0.056, 0.020, 0.040, 0, 0.010, 0.034, 0, 0, 0, 0.006);
  cajaChaflan(empune, O, 0.062, 0.010, 0.104, 0, -0.212, 0.004, 0, 0, 0, 0.003);
  tornillo(empune, C, 0, -0.196, 0.004, 0.0042, 0.068, 'z');

  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, BY, -0.829],
    eyeccion: [0.035, CY, -0.020],
    mira: { y: 0.222, z: 0.140, ojo: -0.29 },
    pose: { pos: [0.29, -0.245, -0.62], rot: [0.035, 0.18, -0.02], escala: 0.68 },
    manos: {
      derecha: [0.005, 0.020, 0.150, -0.34, 0, 0],
      izquierda: [-0.020, -0.005, 0.120, -0.32, 0.10, 0.28],
    },
  };
}

// --- Carabina de precisión Halcón-2 (explorador · secundaria) ---------------
// Rifle de tirador AR de dos tonos (grafito + FDE): receptor reforzado,
// guardamanos libre de aluminio con anclajes M-LOK, cañón pesado flotante con
// bloque de gas regulable, freno de boca de tres puertos, bípode plegado,
// culata ajustable con carrillera, cargador metálico y mira telescópica con
// torretas, anillas y retícula mil-dot.
function construirHalcon2(m) {
  const r = new THREE.Group();
  const A = m.acero, O = m.aceroOscuro, C = m.aceroClaro;
  const P = m.polimero, T = m.polimeroTan, G = m.polimeroGrip, H = m.hueco, RUB = m.goma;
  const Y = 0.050; // eje del cañón

  // --- Receptor superior e inferior ---------------------------------------
  perfil(r, A, [
    [-0.268, 0.022], [-0.268, 0.076], [-0.252, 0.090], [0.134, 0.090], [0.160, 0.080],
    [0.188, 0.054], [0.188, 0.020], [0.158, 0.004], [-0.06, 0.004], [-0.10, 0.012], [-0.24, 0.012],
  ], 0.082, 0, 0.0026);
  perfil(r, A, [
    [-0.200, 0.022], [-0.072, 0.022], [-0.048, 0.006], [0.108, 0.006], [0.122, -0.012],
    [0.122, -0.032], [0.096, -0.048], [0.072, -0.058], [-0.062, -0.058], [-0.080, -0.054],
    [-0.100, -0.092], [-0.176, -0.096], [-0.202, -0.066], [-0.214, -0.022],
  ], 0.074, 0, 0.0024);
  cajaChaflan(r, A, 0.081, 0.016, 0.118, 0, -0.091, -0.152, -0.10, 0, 0, 0.0045);
  cajaChaflan(r, O, 0.060, 0.007, 0.014, 0, 0.004, -0.072, 0, 0, 0, 0.002);
  // Rótulo grabado en el lateral izquierdo del cajón de cargador.
  malla(r, new THREE.PlaneGeometry(0.086, 0.043), m.marca_halcon2, -0.0384, -0.044, -0.146, 0, -Math.PI / 2, 0);
  // Deflector, ventana de expulsión y utilitarios del receptor.
  ranura(r, H, 0.0035, 0.034, 0.090, 0.0405, 0.048, -0.010, 0, 0, 0);
  cajaChaflan(r, O, 0.006, 0.010, 0.096, 0.0418, 0.070, -0.006, 0, 0, 0, 0.0018);
  cajaChaflan(r, O, 0.010, 0.026, 0.028, 0.043, 0.058, 0.080, 0, 0.35, 0, 0.003);
  torneado(r, O, [[0.118, 0.009], [0.128, 0.010], [0.142, 0.010], [0.148, 0.0085], [0.152, 0.0085]], 12, 0.045, 0.048, 0);
  tornilloPasante(r, C, H, 0.006, -0.172, 0.0062, 0.084);
  tornilloPasante(r, C, H, 0.004, 0.104, 0.0062, 0.076);
  cajaChaflan(r, O, 0.004, 0.026, 0.016, -0.0415, 0.014, -0.028, 0, 0, 0, 0.0015);
  cajaChaflan(r, O, 0.004, 0.010, 0.034, -0.0415, 0.000, -0.016, 0.35, 0, 0, 0.0015);
  cilindroEje(r, O, 0.009, 0.007, -0.040, -0.016, -0.072, 'x', 14);
  aro(r, A, 0.0115, 0.0018, -0.0415, -0.016, -0.072, 0, Math.PI / 2, 0);
  cilindroEje(r, O, 0.0105, 0.008, -0.040, -0.024, 0.090, 'x', 14);
  cajaChaflan(r, C, 0.004, 0.008, 0.030, -0.044, -0.024, 0.104, -0.25, 0, 0, 0.0015);
  // Guardamonte, disparador y eje.
  perfilConHueco(r, O, [
    [-0.068, -0.054], [-0.068, -0.102], [0.092, -0.102], [0.092, -0.054],
  ], [
    [-0.050, -0.062], [-0.050, -0.086], [0.074, -0.086], [0.074, -0.062],
  ], 0.016, 0, 0.0016);
  perfil(r, C, [
    [-0.032, -0.056], [-0.020, -0.060], [-0.012, -0.072], [-0.014, -0.086],
    [-0.024, -0.089], [-0.024, -0.078], [-0.028, -0.066], [-0.036, -0.060],
  ], 0.009, 0, 0.0012);
  tornilloPasante(r, C, H, -0.052, -0.030, 0.0045, 0.070);

  // --- Raíl superior continuo y guardamanos FDE ----------------------------
  railPicatinny(r, O, A, 0, 0.090, -0.262, 0.188, 0.021, 0.0090);
  railPicatinny(r, O, A, 0, 0.088, -0.630, -0.262, 0.021, 0.0090);
  perfil(r, T, [
    [-0.634, 0.028], [-0.634, 0.072], [-0.612, 0.090], [-0.280, 0.090], [-0.262, 0.080],
    [-0.262, 0.018], [-0.280, 0.008], [-0.612, 0.008], [-0.634, 0.028],
  ], 0.080, 0, 0.0036);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      ranura(r, H, 0.0016, 0.012, 0.044, sx * 0.0402, 0.048, -0.302 - i * 0.052, 0, 0, 0);
    }
  }
  for (let i = 0; i < 4; i++) {
    ranura(r, H, 0.014, 0.0016, 0.040, 0, 0.0088, -0.310 - i * 0.062, 0, 0, 0);
  }
  aro(r, C, 0.0065, 0.0017, -0.0405, 0.074, -0.288, 0, Math.PI / 2, 0);
  for (const z of [-0.290, -0.600]) {
    tornillo(r, C, 0.0405, 0.030, z, 0.0035, 0.003, 'x');
    tornillo(r, C, -0.0405, 0.030, z, 0.0035, 0.003, 'x');
  }
  cajaChaflan(r, O, 0.083, 0.072, 0.012, 0, 0.050, -0.628, 0, 0, 0, 0.005);

  // --- Bloque de gas, tubo y cañón pesado ----------------------------------
  perfil(r, O, [
    [-0.744, 0.034], [-0.744, 0.076], [-0.732, 0.086], [-0.714, 0.086], [-0.702, 0.076], [-0.702, 0.034],
  ], 0.030, 0, 0.0028);
  cilindroEje(r, C, 0.0032, 0.026, 0, 0.078, -0.724, 'x', 8);
  cilindroEje(r, O, 0.0030, 0.300, 0, 0.078, -0.580, 'z', 8);
  torneado(r, O, [[-0.650, 0.024], [-0.642, 0.025], [-0.634, 0.023], [-0.620, 0.023]], 18, 0, Y, 0);
  torneado(r, O, [
    [-1.042, 0.0118], [-1.032, 0.0132], [-1.018, 0.0132], [-1.012, 0.0160], [-0.994, 0.0160],
    [-0.988, 0.0132], [-0.974, 0.0132], [-0.968, 0.0162], [-0.766, 0.0162], [-0.756, 0.0196],
    [-0.702, 0.0196], [-0.690, 0.0170], [-0.634, 0.0170],
  ], 20, 0, Y, 0);
  // Freno de boca de precisión de tres puertos.
  torneado(r, O, [
    [-1.150, 0.0208], [-1.144, 0.0238], [-1.130, 0.0238], [-1.126, 0.0220], [-1.090, 0.0220],
    [-1.086, 0.0242], [-1.056, 0.0242], [-1.050, 0.0212], [-1.044, 0.0212],
  ], 18, 0, Y, 0);
  for (let i = 0; i < 3; i++) {
    const z = -1.068 - i * 0.022;
    for (const sx of [-1, 1]) ranura(r, H, 0.0042, 0.015, 0.015, sx * 0.0202, Y, z, 0, 0, 0);
    ranura(r, H, 0.015, 0.0042, 0.015, 0, Y + 0.0202, z, 0, 0, 0);
  }
  malla(r, new THREE.CircleGeometry(0.0086, 18), H, 0, Y, -1.1505, 0, Math.PI, 0);
  aro(r, C, 0.0086, 0.0012, 0, Y, -1.1502, 0, 0, 0);

  // --- Bípode plegado bajo el guardamanos ----------------------------------
  cajaChaflan(r, O, 0.038, 0.030, 0.052, 0, 0.006, -0.572, 0, 0, 0, 0.004);
  for (const sx of [-1, 1]) {
    malla(r, cilindroSuave(0.0072, 0.0062, 0.250, 12), O, sx * 0.027, -0.018, -0.450, Math.PI / 2 - 0.10, 0, sx * 0.075);
    cilindroEje(r, G, 0.0105, 0.036, sx * 0.037, -0.034, -0.322, 'z', 12);
    tornillo(r, C, sx * 0.021, 0.006, -0.572, 0.0046, 0.034, 'x');
  }
  cajaChaflan(r, O, 0.068, 0.013, 0.016, 0, -0.010, -0.438, 0, 0, 0, 0.003);

  // --- Visor de respaldo plegado -------------------------------------------
  cajaChaflan(r, O, 0.030, 0.008, 0.034, 0, 0.103, 0.168, 0, 0, 0, 0.0022);
  cajaChaflan(r, O, 0.030, 0.008, 0.034, 0, 0.103, -0.500, 0, 0, 0, 0.0022);
  cilindroEje(r, C, 0.003, 0.032, 0, 0.106, 0.160, 'x', 8);
  cilindroEje(r, C, 0.003, 0.032, 0, 0.106, -0.508, 'x', 8);

  // --- Mira telescópica ----------------------------------------------------
  const TY = 0.152, TZ = -0.060;
  torneado(r, O, [
    [-0.362, 0.0332], [-0.354, 0.0342], [-0.336, 0.0342], [-0.330, 0.0318], [-0.304, 0.0314],
    [-0.296, 0.0224], [-0.270, 0.0172], [-0.240, 0.0170], [0.070, 0.0170], [0.086, 0.0192],
    [0.104, 0.0246], [0.150, 0.0268], [0.254, 0.0268], [0.264, 0.0250],
  ], 24, 0, TY, 0);
  // Lentes objetivo y ocular con aros oscuros.
  malla(r, new THREE.CircleGeometry(0.0312, 28), m.lente, 0, TY, -0.356);
  malla(r, new THREE.CircleGeometry(0.0242, 28), m.lente, 0, TY, 0.256);
  aro(r, C, 0.0312, 0.0018, 0, TY, -0.360, 0, 0, 0);
  aro(r, C, 0.0242, 0.0016, 0, TY, 0.260, 0, 0, 0);
  // Anillo de aumentos con palanca y torretas talladas.
  torneado(r, O, [[0.112, 0.0258], [0.118, 0.0278], [0.146, 0.0278], [0.152, 0.0262]], 20, 0, TY, 0);
  cajaChaflan(r, O, 0.006, 0.020, 0.022, 0, TY + 0.034, 0.132, 0, 0, 0, 0.0024);
  cilindroEje(r, C, 0.0024, 0.024, 0, TY + 0.046, 0.130, 'z', 8);
  torneado(r, O, [[-0.062, 0.0106], [-0.058, 0.0122], [-0.040, 0.0122], [-0.036, 0.0106]], 16, 0, TY + 0.031, 0, 0, 0, 0);
  torneado(r, O, [[-0.062, 0.0106], [-0.058, 0.0122], [-0.040, 0.0122], [-0.036, 0.0106]], 16, 0.031, TY, 0);
  tornillo(r, C, 0, TY + 0.049, 0, 0.0048, 0.005, 'y');
  tornillo(r, C, 0.040, TY, 0, 0.0048, 0.005, 'x');
  torneado(r, O, [[-0.070, 0.0112], [-0.066, 0.0128], [-0.048, 0.0128], [-0.044, 0.0112]], 16, -0.030, TY, 0);
  // Anillas y bases de montaje sobre el raíl.
  for (const z of [-0.176, 0.026]) {
    for (const dz of [-0.0065, 0.0065]) {
      aro(r, O, 0.0192, 0.0040, 0, TY, z + dz);
    }
    cajaChaflan(r, O, 0.040, 0.014, 0.030, 0, 0.105, z, 0, 0, 0, 0.003);
    cajaChaflan(r, O, 0.040, 0.038, 0.030, 0, 0.122, z, 0, 0, 0, 0.003);
    tornillo(r, C, 0.0245, 0.133, z, 0.0036, 0.008, 'x');
    tornillo(r, C, -0.0245, 0.133, z, 0.0036, 0.008, 'x');
    tornillo(r, C, 0.026, 0.106, z, 0.0044, 0.012, 'x');
  }
  // Retícula mil-dot fina con punto iluminado en el plano focal.
  const RZ = -0.058;
  for (const [w, h, ox, oy] of [
    [0.024, 0.0006, 0.016, 0], [0.024, 0.0006, -0.016, 0],
    [0.0006, 0.024, 0, 0.016], [0.0006, 0.024, 0, -0.016],
  ]) {
    malla(r, new THREE.BoxGeometry(w, h, 0.0005), H, ox, TY + oy, RZ);
  }
  malla(r, esferaSuave(0.0009, 10, 8), m.ret, 0, TY, RZ + 0.0004);
  for (const oy of [-0.006, -0.010]) {
    malla(r, new THREE.BoxGeometry(0.0013, 0.0013, 0.0005), H, 0, TY + oy, RZ);
  }

  // --- Cargador metálico de 20 cartuchos -----------------------------------
  const cargador = nodo(r, 0, -0.064, -0.152, 0);
  perfil(cargador, O, [
    [-0.052, 0.014], [-0.054, -0.028], [-0.058, -0.070], [-0.065, -0.108], [-0.072, -0.142],
    [-0.066, -0.158], [-0.028, -0.166], [-0.002, -0.160], [0.002, -0.142], [0.008, -0.108],
    [0.016, -0.070], [0.024, -0.028], [0.028, 0.014],
  ], 0.056, 0, 0.0036);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      cajaChaflan(cargador, O, 0.0036, 0.050, 0.012, sx * 0.0286, -0.080 - i * 0.028, -0.030 - i * 0.010, -0.20, 0, 0, 0.0016);
    }
    for (let i = 0; i < 3; i++) {
      ranura(cargador, H, 0.0012, 0.009, 0.004, sx * 0.0294, -0.060 - i * 0.036, 0.006 - i * 0.010, 0, 0, 0);
    }
  }
  cajaChaflan(cargador, O, 0.062, 0.014, 0.090, 0, -0.160, -0.052, -0.12, 0, 0, 0.004);
  cajaChaflan(cargador, P, 0.058, 0.009, 0.038, 0, -0.168, -0.040, -0.12, 0, 0, 0.003);

  // --- Empuñadura y cerrojo (móviles) --------------------------------------
  const empune = nodo(r, 0, -0.058, 0.124, -0.30);
  perfil(empune, G, [
    [-0.036, 0.004], [0.024, 0.004], [0.034, -0.020], [0.042, -0.072], [0.046, -0.118],
    [0.036, -0.150], [0.004, -0.160], [-0.028, -0.154], [-0.042, -0.126], [-0.043, -0.082], [-0.037, -0.038],
  ], 0.052, 0, 0.0038);
  for (const sx of [-1, 1]) {
    cajaChaflan(empune, G, 0.003, 0.092, 0.052, sx * 0.0262, -0.084, 0.004, 0, 0, 0, 0.002);
  }
  for (const gy of [-0.045, -0.080, -0.115]) {
    cajaChaflan(empune, P, 0.026, 0.006, 0.012, 0, gy, -0.039, 0, 0, 0, 0.002);
  }
  cajaChaflan(empune, P, 0.048, 0.016, 0.034, 0, 0.006, 0.030, 0, 0, 0, 0.005);
  cajaChaflan(empune, O, 0.046, 0.008, 0.074, 0, -0.166, 0.000, 0, 0, 0, 0.0025);
  tornillo(empune, C, -0.0265, -0.100, 0.006, 0.0052, 0.003, 'x');

  const cerrojo = nodo(r);
  cajaChaflan(cerrojo, C, 0.020, 0.028, 0.076, 0.028, 0.048, -0.010, 0, 0, 0, 0.003);
  ranura(cerrojo, H, 0.0018, 0.004, 0.040, 0.0385, 0.048, -0.010, 0, 0, 0);
  cajaChaflan(cerrojo, O, 0.074, 0.012, 0.014, 0, 0.070, 0.200, 0, 0, 0, 0.003);
  for (const sx of [-1, 1]) {
    cajaChaflan(cerrojo, O, 0.024, 0.018, 0.022, sx * 0.062, 0.070, 0.200, 0, 0, 0, 0.004);
    cajaChaflan(cerrojo, C, 0.006, 0.008, 0.030, sx * 0.060, 0.066, 0.188, 0, 0, 0, 0.0018);
  }

  // --- Culata FDE ajustable con carrillera ---------------------------------
  torneado(r, O, [[0.188, 0.0180], [0.202, 0.0190], [0.210, 0.0225], [0.226, 0.0225], [0.390, 0.0225], [0.404, 0.0205]], 18, 0, 0.043, 0);
  torneado(r, O, [[0.200, 0.0245], [0.204, 0.0264], [0.222, 0.0264], [0.226, 0.0240]], 14, 0, 0.043, 0);
  perfil(r, O, [[0.188, 0.060], [0.192, 0.062], [0.192, 0.012], [0.188, 0.010]], 0.050, 0, 0.0016);
  aro(r, C, 0.0075, 0.0018, -0.036, 0.026, 0.192, 0, Math.PI / 2, 0);
  perfilConHueco(r, T, [
    [0.268, 0.092], [0.304, 0.110], [0.470, 0.116], [0.590, 0.116], [0.616, 0.098],
    [0.624, 0.040], [0.624, -0.050], [0.604, -0.082], [0.560, -0.088], [0.460, -0.078],
    [0.396, -0.054], [0.334, -0.012], [0.304, 0.030], [0.278, 0.050],
  ], [
    [0.370, 0.062], [0.545, 0.072], [0.566, 0.024], [0.562, -0.034], [0.506, -0.052],
    [0.408, -0.032], [0.358, -0.002], [0.350, 0.042],
  ], 0.062, 0, 0.0036);
  cajaChaflan(r, G, 0.054, 0.016, 0.170, 0, 0.128, 0.500, 0, 0, 0, 0.005);
  cajaChaflan(r, T, 0.058, 0.030, 0.130, 0, 0.150, 0.500, 0, 0, 0, 0.005);
  for (const z of [0.450, 0.480, 0.510, 0.540, 0.570]) {
    cajaChaflan(r, P, 0.060, 0.007, 0.011, 0, 0.166, z, 0, 0, 0, 0.0022);
  }
  tornillo(r, C, 0.032, 0.150, 0.500, 0.006, 0.010, 'x');
  tornillo(r, C, -0.032, 0.150, 0.500, 0.006, 0.010, 'x');
  cajaChaflan(r, G, 0.066, 0.200, 0.024, 0, 0.014, 0.634, 0, 0, 0, 0.008);
  for (const y of [-0.040, 0.002, 0.044]) {
    cajaSimple(r, H, 0.052, 0.003, 0.0015, 0, y + 0.012, 0.6462);
  }
  cajaChaflan(r, O, 0.028, 0.012, 0.060, 0, -0.076, 0.336, 0.28, 0, 0, 0.003);
  tornillo(r, C, 0.0, -0.062, 0.368, 0.0042, 0.040, 'x');
  aro(r, C, 0.0078, 0.0019, -0.033, 0.026, 0.572, 0, Math.PI / 2, 0);
  cilindroEje(r, H, 0.0048, 0.0015, -0.0317, 0.026, 0.572, 'x', 10);
  for (const z of [0.430, 0.520, 0.600]) {
    tornillo(r, C, -0.0315, 0.060, z, 0.0026, 0.002, 'x');
  }

  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, Y, -1.151],
    eyeccion: [0.044, 0.050, -0.010],
    mira: { y: TY, z: TZ, ojo: -0.20 },
    pose: { pos: [0.30, -0.265, -0.70], rot: [0.035, 0.21, -0.02], escala: 0.58 },
    manos: {
      derecha: [0.005, -0.104, 0.192, -0.30, 0, 0],
      izquierda: [0.005, -0.040, -0.440, 0.12, 0, 0.08],
    },
  };
}

export function construirModelo(id, mats) {
  switch (id) {
    case 'k9': return construirK9(mats);
    case 'titan12': return construirTitan12(mats);
    case 'avispa9': return construirAvispa9(mats);
    case 'colmillo50': return construirColmillo50(mats);
    case 'halcon2': return construirHalcon2(mats);
    case 'vk7':
    default: return construirVk7(mats);
  }
}
