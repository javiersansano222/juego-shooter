import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Superficies continuas para los guantes y las mangas en primera persona.
const vector = (p) => new THREE.Vector3(...p);

// Los materiales y sus texturas procedurales se generan una sola vez y se
// comparten entre todas las manos y armas: reinstalar el arma al reaparecer o
// cambiar de arma ya no regenera texturas ni provoca tirones.
let _materialesManos = null;

function materiales() {
  if (_materialesManos) return _materialesManos;
  const n = 256;
  const color = new Uint8Array(n * n * 4);
  const normal = new Uint8Array(n * n * 4);
  const altura = (x, y) => {
    const u = x * Math.PI / 4;
    const v = y * Math.PI / 4;
    const cruce = Math.cos(u / 2) * Math.cos(v / 2);
    return 0.42 * Math.cos(u) + 0.42 * Math.cos(v) + 0.16 * cruce;
  };
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const grano = (((x * 73 + y * 151 + x * y * 19) ^ (x * 31 + y * 47)) & 31) / 31;
      const tono = Math.round(220 + altura(x, y) * 13 + grano * 12);
      color.set([tono, tono, tono, 255], i);
      const nx = (altura(x - 1, y) - altura(x + 1, y)) * 0.55;
      const ny = (altura(x, y - 1) - altura(x, y + 1)) * 0.55;
      const d = Math.hypot(nx, ny, 1);
      normal.set([Math.round(127.5 + 127.5 * nx / d), Math.round(127.5 + 127.5 * ny / d), Math.round(127.5 + 127.5 / d), 255], i);
    }
  }
  function mapa(datos, srgb) {
    const t = new THREE.DataTexture(datos, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipMapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  const map = mapa(color, true);
  const normalMap = mapa(normal, false);
  const grano = new Uint8Array(128 * 128 * 4);
  const ruido = (x, y) => {
    x = (x + 128) % 128;
    y = (y + 128) % 128;
    return ((x*73 + y*151 + x*y*19) ^ (x*31 + y*47)) & 255;
  };
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const i = (y*128+x)*4;
    const nx = (ruido(x-1,y)-ruido(x+1,y))/900;
    const ny = (ruido(x,y-1)-ruido(x,y+1))/900;
    const d = Math.hypot(nx,ny,1);
    grano.set([127.5+127.5*nx/d,127.5+127.5*ny/d,127.5+127.5/d,255],i);
  }
  const pielNormal = new THREE.DataTexture(grano,128,128,THREE.RGBAFormat);
  pielNormal.wrapS = pielNormal.wrapT = THREE.RepeatWrapping;
  pielNormal.magFilter = THREE.LinearFilter;
  pielNormal.minFilter = THREE.LinearMipMapLinearFilter;
  pielNormal.generateMipmaps = true;
  pielNormal.needsUpdate = true;
  const tela = (c, escala) => new THREE.MeshPhysicalMaterial({
    color: c, map, normalMap, normalScale: new THREE.Vector2(escala, escala),
    roughness: 0.9, metalness: 0.01,
    sheen: 0.4, sheenRoughness: 0.9, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.2),
  });
  _materialesManos = {
    // Guantes tácticos y manga de camuflaje oscuro: menos protagonismo cromático
    // y más contraste con el metal pavonado del arma.
    tejido: tela(0x3a3e3b, 0.65),
    manga: tela(0x30342f, 0.85),
    cuero: new THREE.MeshPhysicalMaterial({ color: 0x242826, normalMap: pielNormal, normalScale: new THREE.Vector2(0.65,0.65), roughness: 0.72, metalness: 0.03, clearcoat: 0.1, clearcoatRoughness: 0.5 }),
    goma: new THREE.MeshPhysicalMaterial({ color: 0x1a1d1c, normalMap: pielNormal, roughness: 0.84, clearcoat: 0.04, clearcoatRoughness: 0.7 }),
    borde: new THREE.MeshPhysicalMaterial({ color: 0x1a1e1c, roughness: 0.86, clearcoat: 0.06, clearcoatRoughness: 0.6 }),
    hilo: new THREE.MeshPhysicalMaterial({ color: 0x6f6c5d, roughness: 0.94, sheen: 0.3, sheenRoughness: 0.9, sheenColor: new THREE.Color(0x9c9884) }),
  };
  return _materialesManos;
}

function agregar(padre, geometria, material) {
  const m = new THREE.Mesh(geometria, material);
  padre.add(m);
  return m;
}

function interpolar(valores, t) {
  const s = Math.min(1, Math.max(0, t)) * (valores.length - 1);
  const i = Math.min(valores.length - 2, Math.floor(s));
  const f = s - i;
  const a = valores[Math.max(0, i - 1)];
  const b = valores[i];
  const c = valores[i + 1];
  const d = valores[Math.min(valores.length - 1, i + 2)];
  return Math.max(0.00015, b + 0.5 * f * (c - a + f * (2*a - 5*b + 4*c - d + f * (3*(b-c) + d-a))));
}

// Cada punto incluye la anchura y el grosor de su sección elíptica.
function superficie(padre, puntos, referencia, material, pasos = 32, lados = 20, relieve = null) {
  const curva = new THREE.CatmullRomCurve3(puntos.map((p) => vector(p.slice(0, 3))), false, 'centripetal');
  const eje = vector(referencia).normalize();
  const anchos = puntos.map((p) => p[3]);
  const grosores = puntos.map((p) => p[4]);
  function marco(t) {
    t = Math.max(0, Math.min(1, t));
    const centro = curva.getPoint(t);
    const tangente = curva.getTangent(t).normalize();
    const ancho = eje.clone().addScaledVector(tangente, -eje.dot(tangente));
    if (ancho.lengthSq() < 0.001) {
      ancho.set(0, 1, 0).addScaledVector(tangente, -tangente.y);
    }
    ancho.normalize();
    const fondo = new THREE.Vector3().crossVectors(tangente, ancho).normalize();
    return { centro, ancho, fondo, a: interpolar(anchos, t), b: interpolar(grosores, t) };
  }
  function punto(t, angulo, elevacion = 0) {
    const { centro, ancho, fondo, a, b } = marco(t);
    const c = Math.cos(angulo), s = Math.sin(angulo);
    const normal = ancho.clone().multiplyScalar(c / a).addScaledVector(fondo, s / b).normalize();
    const extra = relieve ? relieve(t, angulo) : 0;
    const pos = centro.addScaledVector(ancho, a*c).addScaledVector(fondo, b*s).addScaledVector(normal, elevacion + extra);
    return { pos, normal };
  }
  function orientacion(t, direccion) {
    const { ancho, fondo } = marco(t);
    const dir = vector(direccion);
    return Math.atan2(dir.dot(fondo), dir.dot(ancho));
  }
  const posiciones = [], uv = [], indices = [];
  for (let i = 0; i <= pasos; i++) {
    for (let j = 0; j <= lados; j++) {
      const p = punto(i / pasos, j / lados * Math.PI * 2).pos;
      posiciones.push(p.x, p.y, p.z);
      uv.push(j / lados, i / pasos);
      if (i < pasos && j < lados) {
        const k = i * (lados + 1) + j;
        indices.push(k, k + 1, k + lados + 1, k + 1, k + lados + 2, k + lados + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  // La unión de las coordenadas UV comparte la misma normal visual.
  const normales = geo.getAttribute('normal');
  for (let i = 0; i <= pasos; i++) {
    const a = i * (lados + 1), b = a + lados;
    const n = new THREE.Vector3().fromBufferAttribute(normales, a)
      .add(new THREE.Vector3().fromBufferAttribute(normales, b)).normalize();
    normales.setXYZ(a, n.x, n.y, n.z);
    normales.setXYZ(b, n.x, n.y, n.z);
  }
  agregar(padre, geo, material);
  return { punto, orientacion };
}

function linea(padre, puntos, radio, material, cerrado = false) {
  const curva = new THREE.CatmullRomCurve3(puntos, cerrado, 'centripetal');
  return agregar(padre, new THREE.TubeGeometry(curva, Math.max(12, puntos.length * 2), radio, 6, cerrado), material);
}

// Parche acolchado siguiendo la curvatura del guante.
function parche(padre, sup, centro, direccion, largo, ancho, material, borde, altura = 0.0012) {
  const ang = sup.orientacion(centro, direccion);
  const posiciones = [], uv = [], indices = [], contorno = [];
  const anillos = 5, sectores = 24;
  for (let i = 0; i <= anillos; i++) {
    const r = Math.max(0.001, i / anillos);
    for (let j = 0; j <= sectores; j++) {
      const phi = j / sectores * Math.PI * 2;
      const u = r * Math.cos(phi), v = r * Math.sin(phi);
      const p = sup.punto(centro + largo*u, ang + ancho*v, 0.0005 + altura*(1-r*r)).pos;
      posiciones.push(p.x, p.y, p.z);
      uv.push(0.5 + u*0.5, 0.5 + v*0.5);
      if (i === anillos && j < sectores) contorno.push(p);
      if (i < anillos && j < sectores) {
        const k = i*(sectores+1)+j;
        indices.push(k, k+1, k+sectores+1, k+1, k+sectores+2, k+sectores+1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  agregar(padre, geo, material);
  if (borde) linea(padre, contorno, 0.00085, borde, true);
  return contorno;
}

function costura(padre, sup, direccion, t0, t1, material, radio = 0.00065) {
  const puntos = [];
  for (let i = 0; i <= 18; i++) {
    const t = t0 + (t1-t0)*i/18;
    puntos.push(sup.punto(t, sup.orientacion(t, direccion), 0.0007).pos);
  }
  linea(padre, puntos, radio, material);
}

function anillo(padre, sup, t, material, radio) {
  const puntos = [];
  for (let j = 0; j < 32; j++) puntos.push(sup.punto(t, j/32*Math.PI*2, 0.0005).pos);
  linea(padre, puntos, radio, material, true);
}

function banda(padre, sup, t0, t1, material) {
  const pos = [], uv = [], indices = [];
  const filas = 8, lados = 32;
  for (let i = 0; i <= filas; i++) for (let j = 0; j <= lados; j++) {
    const f = i/filas;
    const p = sup.punto(t0+(t1-t0)*f, j/lados*Math.PI*2, 0.0007+0.0016*Math.sin(f*Math.PI)).pos;
    pos.push(p.x,p.y,p.z);
    uv.push(j/lados,f);
    if (i < filas && j < lados) {
      const k = i*(lados+1)+j;
      indices.push(k,k+1,k+lados+1,k+1,k+lados+2,k+lados+1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  agregar(padre,geo,material);
}

function manga(padre, puntos, eje, m) {
  const pliegues = (t, a) => {
    let d = 0;
    for (const [centro, fuerza] of [[0.35,0.0032],[0.52,0.0040],[0.71,0.0045],[0.88,0.003]]) {
      const x = t - centro - 0.035*Math.sin(a*2 + centro*12);
      d += fuerza * (Math.exp(-Math.pow(x/0.035, 2)) - 0.48*Math.exp(-Math.pow((x-0.045)/0.025, 2)));
    }
    return d * (0.65 + 0.35*Math.cos(a*2 + t*8));
  };
  const tela = superficie(padre, puntos, eje, m.manga, 64, 28, pliegues);
  banda(padre, tela, 0.015, 0.215, m.cuero);
  const puño = {
    orientacion: tela.orientacion,
    punto: (t,a,e=0) => tela.punto(t,a,e+0.0024),
  };
  for (const t of [0.08, 0.15, 0.22, 0.34, 0.55, 0.77]) {
    anillo(padre, tela, t, t < 0.24 ? m.cuero : m.borde, t < 0.24 ? 0.002 : 0.00065);
  }
  costura(padre, tela, [0, 0, 1], 0.23, 0.97, m.hilo);
  parche(padre, puño, 0.12, [1, 0, 0], 0.07, 0.64, m.goma, m.borde);
  // Puntadas separadas alrededor del borde del puño.
  for (let j = 0; j < 32; j++) {
    const a = j / 32 * Math.PI * 2;
    const puntos = [];
    for (let k = 0; k < 3; k++) puntos.push(puño.punto(0.19, a + k*0.035, 0.0008).pos);
    linea(padre, puntos, 0.0005, m.hilo);
  }
}

function dedo(padre, puntos, eje, dorso, m) {
  const sup = superficie(padre, puntos, eje, m.tejido, 24, 14);
  parche(padre, sup, 0.28, dorso, 0.13, 0.72, m.cuero, m.borde, 0.001);
  parche(padre, sup, 0.66, dorso, 0.11, 0.65, m.cuero, null, 0.0007);
  // Las líneas de flexión quedan entre las zonas acolchadas.
  const t = 0.48, ang = sup.orientacion(t, dorso), pliegue = [];
  for (let j = 0; j <= 10; j++) pliegue.push(sup.punto(t + 0.015*Math.sin(j/10*Math.PI), ang - 0.75 + j/10*1.5, 0.0006).pos);
  linea(padre, pliegue, 0.00065, m.borde);
}

// Las piezas de cada guante son estáticas entre sí. Agruparlas reduce las
// llamadas de dibujo sin perder las costuras ni los materiales.
function agrupar(padre) {
  const porMaterial = new Map();
  for (const hijo of [...padre.children]) {
    if (!hijo.isMesh) continue;
    hijo.updateMatrix();
    const geometria = hijo.geometry.clone().applyMatrix4(hijo.matrix);
    if (!porMaterial.has(hijo.material)) porMaterial.set(hijo.material, []);
    porMaterial.get(hijo.material).push(geometria);
    padre.remove(hijo);
    hijo.geometry.dispose();
  }
  for (const [material, piezas] of porMaterial) {
    const conjunta = mergeGeometries(piezas);
    for (const pieza of piezas) pieza.dispose();
    agregar(padre, conjunta, material);
  }
}

export function crearManos(padre) {
  const m = materiales();
  const derecha = new THREE.Group();
  derecha.position.set(0.005, -0.1, 0.18);
  derecha.rotation.set(-0.3, 0, 0);
  derecha.scale.setScalar(1.08);
  if (padre) padre.add(derecha);
  const palmaD = superficie(derecha, [
    [0.045,-0.151,0.065,0.031,0.025],
    [0.046,-0.122,0.041,0.045,0.030],
    [0.042,-0.075,0.008,0.054,0.033],
    [0.036,-0.037,-0.018,0.047,0.026],
    [0.029,-0.020,-0.031,0.009,0.009],
  ], [0,0,1], m.tejido);
  parche(derecha, palmaD, 0.53, [1,0,0], 0.29, 0.80, m.cuero, m.borde, 0.002);
  parche(derecha, palmaD, 0.52, [1,0,0], 0.19, 0.50, m.goma, null, 0.0028);
  parche(derecha, palmaD, 0.41, [-0.5,0,1], 0.22, 0.50, m.cuero, m.borde, 0.0014);
  costura(derecha, palmaD, [0,0,1], 0.07, 0.81, m.hilo);
  for (let i = 0; i < 4; i++) {
    const y = -0.026 - i*0.027;
    const r = 0.014 - i*0.0007;
    dedo(derecha, [
      [0.040,y,0.006,r,r],
      [0.054,y-0.002,-0.027,r*1.03,r],
      [0.050,y-0.003,-0.053,r,r*0.94],
      [0.030,y-0.003,-0.075,r*0.92,r*0.88],
      [0.003,y-0.003,-0.080,r*0.78,r*0.72],
      [-0.010,y-0.003,-0.077,0.001,0.001],
    ], [0,1,0], [1,0,-0.4], m);
  }
  dedo(derecha, [
    [-0.020,-0.068,0.034,0.024,0.023],
    [-0.046,-0.043,0.012,0.022,0.021],
    [-0.050,-0.021,-0.017,0.019,0.018],
    [-0.038,-0.016,-0.044,0.016,0.015],
    [-0.026,-0.017,-0.051,0.001,0.001],
  ], [0,1,0], [-1,0,0], m);
  manga(derecha, [
    [0.045,-0.143,0.060,0.034,0.027],
    [0.060,-0.174,0.085,0.039,0.032],
    [0.083,-0.206,0.114,0.052,0.040],
    [0.103,-0.253,0.155,0.061,0.049],
    [0.143,-0.328,0.221,0.067,0.055],
    [0.200,-0.445,0.330,0.077,0.065],
    [0.238,-0.520,0.402,0.078,0.068],
    [0.285,-0.645,0.520,0.087,0.073],
  ], [1,0,0], m);

  const izquierda = new THREE.Group();
  izquierda.position.set(0.005, -0.035, -0.37);
  izquierda.rotation.set(0.12, 0, 0.08);
  izquierda.scale.setScalar(1.06);
  if (padre) padre.add(izquierda);
  const palmaI = superficie(izquierda, [
    [-0.048,-0.099,0.078,0.032,0.023],
    [-0.032,-0.075,0.046,0.050,0.028],
    [-0.008,-0.059,0.002,0.053,0.029],
    [0.003,-0.050,-0.034,0.046,0.023],
    [0.010,-0.046,-0.059,0.016,0.010],
  ], [1,0,0], m.tejido);
  parche(izquierda, palmaI, 0.48, [0,-1,0], 0.29, 0.82, m.cuero, m.borde, 0.002);
  parche(izquierda, palmaI, 0.34, [-1,0,0.3], 0.17, 0.55, m.cuero, m.borde, 0.0015);
  costura(izquierda, palmaI, [-1,0,0], 0.05, 0.82, m.hilo);
  for (let i = 0; i < 4; i++) {
    const z = -0.052 + i*0.029;
    const r = 0.0138 - Math.max(0, i-1)*0.0006;
    const alcance = [0.0, 0.007, 0.003, -0.007][i];
    dedo(izquierda, [
      [-0.006,-0.055,z,r,r],
      [0.027,-0.048,z-0.002,r*1.02,r],
      [0.051,-0.031,z-0.003,r,r*0.95],
      [0.059,-0.008+alcance,z-0.002,r*0.9,r*0.9],
      [0.050,0.012+alcance,z,r*0.76,r*0.76],
      [0.040,0.018+alcance,z+0.001,0.001,0.001],
    ], [0,0,1], [1,-0.5,0], m);
  }
  dedo(izquierda, [
    [-0.036,-0.070,0.045,0.024,0.022],
    [-0.059,-0.044,0.028,0.021,0.020],
    [-0.065,-0.016,0.004,0.018,0.017],
    [-0.057,0.005,-0.017,0.016,0.015],
    [-0.047,0.014,-0.026,0.001,0.001],
  ], [0,0,1], [-1,0,0], m);
  manga(izquierda, [
    [-0.046,-0.093,0.073,0.034,0.025],
    [-0.069,-0.124,0.098,0.041,0.034],
    [-0.098,-0.154,0.126,0.052,0.043],
    [-0.134,-0.205,0.171,0.061,0.051],
    [-0.189,-0.288,0.246,0.068,0.057],
    [-0.249,-0.396,0.342,0.076,0.065],
    [-0.283,-0.462,0.409,0.078,0.068],
    [-0.510,-0.710,0.630,0.088,0.075],
    [-0.780,-0.940,0.815,0.092,0.080],
  ], [1,0,0], m);
  agrupar(derecha);
  agrupar(izquierda);
  return { derecha, izquierda };
}

// Mano abierta con antebrazo para el apoyo en pared (wall-run): palma plana,
// dedos extendidos y manga que se pierde fuera de cuadro. Se construye una
// sola vez y se reutiliza como viewmodel independiente del arma.
export function crearManoApoyo() {
  const m = materiales();
  const mano = new THREE.Group();
  mano.name = 'mano_apoyo';

  const palma = superficie(mano, [
    [0, -0.018, 0, 0.038, 0.022],
    [0, 0.032, 0.004, 0.050, 0.027],
    [0, 0.082, 0.006, 0.054, 0.026],
    [0, 0.122, 0.004, 0.047, 0.020],
  ], [1, 0, 0], m.tejido, 32, 20);
  parche(mano, palma, 0.52, [0, 0, 1], 0.30, 0.82, m.cuero, m.borde, 0.002);
  parche(mano, palma, 0.50, [0, 0, -1], 0.26, 0.72, m.goma, null, 0.0018);
  costura(mano, palma, [0, 0, 1], 0.08, 0.8, m.hilo);

  for (let i = 0; i < 4; i++) {
    const x = -0.036 + i * 0.024;
    const largo = [0.070, 0.082, 0.078, 0.060][i];
    const r = 0.0125 - (i === 3 ? 0.001 : 0);
    dedo(mano, [
      [x, 0.118, 0.004, r, r],
      [x * 1.06, 0.118 + largo * 0.45, 0.006, r * 0.98, r * 0.95],
      [x * 1.12, 0.118 + largo * 0.8, 0.003, r * 0.9, r * 0.88],
      [x * 1.15, 0.118 + largo, -0.003, r * 0.72, r * 0.7],
      [x * 1.16, 0.118 + largo + 0.012, -0.003, 0.0015, 0.0015],
    ], [1, 0, 0], [0, 0, 1], m);
  }
  dedo(mano, [
    [-0.042, 0.045, 0.006, 0.017, 0.016],
    [-0.066, 0.065, 0.010, 0.016, 0.015],
    [-0.082, 0.090, 0.010, 0.014, 0.013],
    [-0.090, 0.110, 0.006, 0.011, 0.010],
    [-0.092, 0.122, 0.003, 0.0015, 0.0015],
  ], [0, 0, 1], [-1, 0, 0.2], m);

  manga(mano, [
    [0, -0.02, 0, 0.040, 0.028],
    [0, -0.07, 0.025, 0.048, 0.034],
    [0, -0.14, 0.065, 0.058, 0.042],
    [0, -0.24, 0.13, 0.069, 0.052],
    [0, -0.38, 0.22, 0.080, 0.062],
    [0, -0.5, 0.31, 0.09, 0.072],
  ], [1, 0, 0], m);

  agrupar(mano);
  return mano;
}
