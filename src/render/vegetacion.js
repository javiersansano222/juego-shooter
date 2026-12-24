import * as THREE from 'three';
import { cajaRedondeada, cilindroSuave, esferaSuave } from './geometria.js';
import { cortezaPBR, hormigonPBR, aplicarPBR } from './pbr.js';
import { crearManchasAO } from './ao.js';

// Vegetación procedural del Distrito 09: árboles de calle en macetas de
// hormigón con copas de tarjetas alpha-test (atlas de hojas dibujado con
// nervios y variación), troncos y ramas con corteza PBR, arbustos, hierba y
// flores. Las tarjetas usan alphaTest (sin transparencia ordenada) y un
// material de profundidad con recorte para proyectar sombras con forma de hoja.
// Todo se agrupa en lotes instanciados: un draw call por tipo.

function azar(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function aplicarViento(material, uniforme, fuerza, porAltura) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uViento = uniforme;
    shader.vertexShader = 'uniform float uViento;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 posInst = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float faseV = posInst.x * 0.33 + posInst.z * 0.21 + posInst.y * 0.12;
        float olaV = sin(uViento * 1.25 + faseV) + 0.45 * sin(uViento * 2.35 + faseV * 1.6);
        float pesoV = ${porAltura ? 'max(transformed.y + 0.5, 0.0)' : '1.0'};
        transformed.x += olaV * ${fuerza.toFixed(3)} * pesoV;
        transformed.z += cos(uViento * 1.05 + faseV) * ${(fuerza * 0.55).toFixed(3)} * pesoV;
      #endif`
    );
  };
  material.customProgramCacheKey = () => `viento-${fuerza}-${porAltura ? 'a' : 'b'}`;
}

function crearLote(geometria, material, matrices, colores = null, sombras = true) {
  const lote = new THREE.InstancedMesh(geometria, material, matrices.length);
  matrices.forEach((matriz, i) => {
    lote.setMatrixAt(i, matriz);
    if (colores) lote.setColorAt(i, colores[i]);
  });
  lote.instanceMatrix.needsUpdate = true;
  if (colores && lote.instanceColor) lote.instanceColor.needsUpdate = true;
  lote.castShadow = sombras;
  lote.receiveShadow = sombras;
  return lote;
}

// --- Atlas de hojas con canal alfa ------------------------------------------
// 2x2 ramillas (512 px por celda) dibujadas con hojas ovadas, nervios,
// sombreado y pequeñas manchas. El fondo transparente conserva RGB verde para
// que el filtrado/mipmap de los bordes no deje halos oscuros.

function dibujarHoja(ctx, x, y, largo, ancho, angulo, rnd) {
  const paletas = [
    ['#3b5827', '#4c6c30', '#61813a', '#87a55a'],
    ['#334f24', '#45642d', '#597936', '#7f9c52'],
    ['#2c4520', '#3b5828', '#4e6e32', '#75924a'],
    ['#415f2a', '#557634', '#6c8c40', '#93ae63'],
  ];
  const p = paletas[Math.floor(rnd() * paletas.length)];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angulo);

  // Contorno ovado con punta.
  const contorno = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(largo * 0.16, -ancho * 0.62, largo * 0.66, -ancho * 0.54, largo, 0);
    ctx.bezierCurveTo(largo * 0.66, ancho * 0.5, largo * 0.2, ancho * 0.6, 0, 0);
    ctx.closePath();
  };
  contorno();
  const g = ctx.createLinearGradient(0, -ancho * 0.5, largo, ancho * 0.5);
  g.addColorStop(0, p[1]);
  g.addColorStop(0.45, p[2]);
  g.addColorStop(1, p[3]);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Sombra en la mitad inferior y luz en el borde superior.
  const sombra = ctx.createLinearGradient(0, 0, largo * 0.7, ancho * 0.6);
  sombra.addColorStop(0, 'rgba(12,24,10,0)');
  sombra.addColorStop(1, 'rgba(12,24,10,0.34)');
  ctx.fillStyle = sombra;
  ctx.fillRect(0, -ancho, largo * 1.05, ancho * 2);
  const luz = ctx.createLinearGradient(0, -ancho * 0.6, largo * 0.3, 0);
  luz.addColorStop(0, 'rgba(210,232,150,0.22)');
  luz.addColorStop(1, 'rgba(210,232,150,0)');
  ctx.fillStyle = luz;
  ctx.fillRect(0, -ancho, largo, ancho);
  // Manchas y pecas marrones.
  for (let i = 0; i < 7; i++) {
    const r = 1 + rnd() * 2.6;
    ctx.fillStyle = `rgba(${88 + Math.floor(rnd() * 36)},${62 + Math.floor(rnd() * 24)},${30 + Math.floor(rnd() * 22)},${0.1 + rnd() * 0.16})`;
    ctx.beginPath();
    ctx.arc(largo * (0.14 + rnd() * 0.72), (rnd() - 0.5) * ancho * 0.64, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Nervio central y nervios laterales.
  ctx.strokeStyle = 'rgba(186,206,126,0.55)';
  ctx.lineWidth = Math.max(1.3, largo * 0.017);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(largo * 0.5, (rnd() - 0.5) * ancho * 0.08, largo * 0.97, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,184,104,0.3)';
  ctx.lineWidth = Math.max(0.7, largo * 0.008);
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const vx = largo * t;
    const alto = Math.sin(t * Math.PI) * ancho * 0.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + largo * 0.06, s * alto * 0.55, vx + largo * 0.13, s * alto);
      ctx.stroke();
    }
  }
  // Borde oscuro fino y peciolo.
  ctx.strokeStyle = 'rgba(20,35,15,0.36)';
  ctx.lineWidth = 1.2;
  contorno();
  ctx.stroke();
  ctx.restore();
}

function dibujarRamilla(ctx, ox, oy, anguloBase, largo, rnd, densidad = 1) {
  const segmentos = 6;
  const puntos = [{ x: ox, y: oy }];
  let x = ox;
  let y = oy;
  let ang = anguloBase;
  for (let i = 0; i < segmentos; i++) {
    ang += (rnd() - 0.5) * 0.26;
    x += (Math.cos(ang) * largo) / segmentos;
    y += (Math.sin(ang) * largo) / segmentos;
    puntos.push({ x, y });
  }
  // Rama leñosa.
  ctx.strokeStyle = 'rgba(70,56,38,0.94)';
  ctx.lineWidth = Math.max(2, largo * 0.02);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(puntos[0].x, puntos[0].y);
  for (let i = 1; i < puntos.length; i++) ctx.lineTo(puntos[i].x, puntos[i].y);
  ctx.stroke();

  const hojas = Math.max(5, Math.round(8 * densidad));
  for (let i = 1; i <= hojas; i++) {
    const t = i / (hojas + 0.25);
    const idx = Math.min(segmentos - 1, Math.floor(t * segmentos));
    const p = puntos[idx];
    const q = puntos[idx + 1];
    const s = i % 2 ? 1 : -1;
    const l = largo * 0.36 * (0.72 + rnd() * 0.42) * (1.06 - 0.28 * t);
    const w = l * (0.42 + rnd() * 0.12);
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    dibujarHoja(ctx, p.x, p.y, l, w, a + s * (0.72 + rnd() * 0.46), rnd);
  }
  // Hoja terminal.
  const fin = puntos[segmentos];
  const prev = puntos[segmentos - 1];
  const aFin = Math.atan2(fin.y - prev.y, fin.x - prev.x);
  dibujarHoja(ctx, fin.x, fin.y, largo * 0.36, largo * 0.15, aFin + (rnd() - 0.5) * 0.22, rnd);
}

function normalDesdeLienzo(canvas, fuerza = 1.6) {
  const w = canvas.width;
  const h = canvas.height;
  const src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const salida = document.createElement('canvas');
  salida.width = w;
  salida.height = h;
  const out = salida.getContext('2d');
  const img = out.createImageData(w, h);
  const dst = img.data;
  const H = (x, y) => {
    const px = ((x % w) + w) % w;
    const py = ((y % h) + h) % h;
    const i = (py * w + px) * 4;
    const lum = src[i] * 0.3 + src[i + 1] * 0.6 + src[i + 2] * 0.1;
    return lum / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx =
        H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) -
        (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const dy =
        H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) -
        (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      const nx = -dx * fuerza;
      const ny = dy * fuerza;
      const inv = 1 / Math.hypot(nx, ny, 1);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  out.putImageData(img, 0, 0);
  return salida;
}

let atlasHojasCache = null;
function crearAtlasHojas() {
  if (atlasHojasCache) return atlasHojasCache;
  const n = 1024;
  const celda = n / 2;
  const lienzo = document.createElement('canvas');
  lienzo.width = n;
  lienzo.height = n;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, n, n);
  const rnd = azar(77123);

  // Cuatro variantes de ramilla, una por celda.
  const variantes = [
    (c) => {
      dibujarRamilla(c, 34, 474, -0.93, 440, rnd, 1.05);
      dibujarRamilla(c, 58, 450, -0.42, 305, rnd, 0.85);
    },
    (c) => {
      dibujarRamilla(c, 256, 486, -1.58, 418, rnd, 1.0);
      dibujarRamilla(c, 246, 482, -2.08, 345, rnd, 0.85);
      dibujarRamilla(c, 270, 482, -1.06, 350, rnd, 0.85);
    },
    (c) => {
      dibujarRamilla(c, 34, 318, -0.28, 442, rnd, 1.0);
      dibujarRamilla(c, 48, 286, 0.22, 320, rnd, 0.85);
      dibujarRamilla(c, 52, 360, -0.64, 300, rnd, 0.8);
    },
    (c) => {
      dibujarRamilla(c, 250, 270, -2.2, 255, rnd, 0.85);
      dibujarRamilla(c, 260, 250, -1.5, 280, rnd, 0.9);
      dibujarRamilla(c, 270, 270, -0.82, 258, rnd, 0.85);
      dibujarRamilla(c, 255, 290, 0.18, 245, rnd, 0.8);
    },
  ];

  for (let i = 0; i < 4; i++) {
    const x0 = (i % 2) * celda;
    const y0 = i < 2 ? 0 : celda;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 + 5, y0 + 5, celda - 10, celda - 10);
    ctx.clip();
    ctx.translate(x0, y0);
    variantes[i](ctx);
    ctx.restore();
  }

  // Sangrado de color: los píxeles transparentes llevan RGB verde para que el
  // mipmap no mezcle con negro.
  const datos = ctx.getImageData(0, 0, n, n);
  const px = datos.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) {
      px[i] = 74;
      px[i + 1] = 96;
      px[i + 2] = 52;
    }
  }
  ctx.putImageData(datos, 0, 0);

  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = mapa.wrapT = THREE.ClampToEdgeWrapping;
  mapa.anisotropy = 8;
  mapa.needsUpdate = true;

  const mapaNormal = new THREE.CanvasTexture(normalDesdeLienzo(lienzo, 1.35));
  mapaNormal.colorSpace = THREE.NoColorSpace;
  mapaNormal.wrapS = mapaNormal.wrapT = THREE.ClampToEdgeWrapping;
  mapaNormal.anisotropy = 8;
  mapaNormal.needsUpdate = true;

  atlasHojasCache = { mapa, mapaNormal };
  return atlasHojasCache;
}

function geometriaTarjeta(celda) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const uv = geo.getAttribute('uv');
  const qx = (celda % 2) * 0.5;
  const qy = celda < 2 ? 0.5 : 0.0;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, qx + uv.getX(i) * 0.5, qy + uv.getY(i) * 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function geometriaHierba() {
  const pos = [];
  const rnd = azar(91);
  const altoBase = 0.36;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + rnd() * 0.5;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const px = -dz * 0.032;
    const pz = dx * 0.032;
    const ox = (rnd() - 0.5) * 0.16;
    const oz = (rnd() - 0.5) * 0.16;
    const alto = altoBase + rnd() * 0.22;
    const inclinacion = (rnd() - 0.5) * 0.2;
    const tx = ox + dx * inclinacion;
    const tz = oz + dz * inclinacion;
    pos.push(
      ox - px, 0, oz - pz,
      ox + px, 0, oz + pz,
      tx, alto, tz
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function crearVegetacion({ arboles = [] } = {}) {
  const grupo = new THREE.Group();
  const rnd = azar(202603);
  const matricesMaceta = [];
  const matricesTierra = [];
  const matricesTronco = [];
  const matricesHierba = [];
  const matricesFlor = [];
  const coloresTronco = [];
  const coloresHierba = [];
  const coloresFlor = [];
  const manchasAO = [];
  const matricesTarjetas = [[], [], [], []];
  const coloresTarjetas = [[], [], [], []];

  const setHormigon = hormigonPBR({
    key: 'maceta-d09', base: '#87847c', base2: '#68655e',
    juntas: false, repeticiones: [1, 1], semilla: 57,
  });
  const setCorteza = cortezaPBR({ semilla: 41 });
  const matMaceta = aplicarPBR(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.93,
    metalness: 0.02,
    clearcoat: 0.03,
    clearcoatRoughness: 0.85,
    envMapIntensity: 0.55,
  }), setHormigon);
  matMaceta.normalScale = new THREE.Vector2(0.55, 0.55);

  const matTierra = new THREE.MeshStandardMaterial({
    color: 0x2b2118,
    roughness: 0.97,
    metalness: 0.0,
    normalMap: setCorteza.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    envMapIntensity: 0.3,
  });

  const matTronco = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.4,
    clearcoat: 0.04,
    clearcoatRoughness: 0.8,
  });
  aplicarPBR(matTronco, setCorteza);
  matTronco.normalScale = new THREE.Vector2(1.0, 1.0);

  const atlas = crearAtlasHojas();
  const vientoTarjetas = { value: 0 };
  const vientoHierba = { value: 0 };
  const matTarjetas = new THREE.MeshPhysicalMaterial({
    map: atlas.mapa,
    normalMap: atlas.mapaNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0x9bb56a),
    clearcoat: 0.05,
    clearcoatRoughness: 0.7,
    envMapIntensity: 0.55,
    alphaTest: 0.38,
    transparent: false,
    side: THREE.DoubleSide,
  });
  aplicarViento(matTarjetas, vientoTarjetas, 0.07, true);
  matTarjetas.userData.vientoUniforme = vientoTarjetas;
  const matProfundidadHojas = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: atlas.mapa,
    alphaTest: 0.38,
  });

  const matHierba = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });
  matHierba.userData.vientoUniforme = vientoHierba;
  aplicarViento(matHierba, vientoHierba, 0.24, true);

  const matFlor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.0,
    emissive: 0x1c140a,
    emissiveIntensity: 0.35,
    envMapIntensity: 0.5,
  });

  const paletteHierba = [
    new THREE.Color(0x3c5228),
    new THREE.Color(0x4b6330),
    new THREE.Color(0x5d743b),
    new THREE.Color(0x304622),
  ];
  const paletteFlor = [
    new THREE.Color(0xf3dfa0),
    new THREE.Color(0xf1c4d4),
    new THREE.Color(0xd9c4f0),
    new THREE.Color(0xfff2e0),
    new THREE.Color(0xe8a15c),
  ];

  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _mid = new THREE.Vector3();

  function poner(lista, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    _p.set(x, y, z);
    _q.setFromEuler(_e.set(rx, ry, rz));
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    lista.push(_m.clone());
  }

  function ponerEntre(lista, colores, x1, y1, z1, x2, y2, z2, radio, color) {
    _dir.set(x2 - x1, y2 - y1, z2 - z1);
    const largo = _dir.length();
    if (largo < 0.02) return;
    _dir.divideScalar(largo);
    _q.setFromUnitVectors(_up, _dir);
    _mid.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    _s.set(radio, largo, radio);
    _m.compose(_mid, _q, _s);
    lista.push(_m.clone());
    colores.push(color.clone());
  }

  function tinteHoja(base, variacion = 1) {
    return base
      .clone()
      .offsetHSL((rnd() - 0.5) * 0.035, (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.13 * variacion);
  }

  // Añade un racimo de tres tarjetas cruzadas (visibles desde cualquier ángulo).
  function agregarRacimo(cx, cy, cz, tam, tinteBase, densidad = 3) {
    const varianteBase = Math.floor(rnd() * 4);
    for (let k = 0; k < densidad; k++) {
      const variante = (varianteBase + k + Math.floor(rnd() * 2)) % 4;
      const ry = (k * Math.PI) / 3 + (rnd() - 0.5) * 0.45;
      const rx = (rnd() - 0.5) * 0.55;
      const rz = (rnd() - 0.5) * 0.5;
      const sx = tam * (0.82 + rnd() * 0.42);
      const sy = tam * (0.82 + rnd() * 0.42);
      const jx = cx + (rnd() - 0.5) * tam * 0.26;
      const jy = cy + (rnd() - 0.5) * tam * 0.2;
      const jz = cz + (rnd() - 0.5) * tam * 0.26;
      poner(matricesTarjetas[variante], jx, jy, jz, sx, sy, 1, rx, ry, rz);
      coloresTarjetas[variante].push(tinteHoja(tinteBase));
    }
  }

  arboles.forEach((a) => {
    const escala = a.escala ?? 1;
    const anchoMaceta = 1.72 * escala;
    const altoMaceta = 0.58;
    const baseY = 0.055;
    const topY = baseY + altoMaceta;
    // Maceta de hormigón y tierra.
    poner(matricesMaceta, a.x, baseY + altoMaceta / 2, a.z, anchoMaceta, altoMaceta, anchoMaceta, 0, (rnd() - 0.5) * 0.1, 0);
    poner(matricesTierra, a.x, topY - 0.02, a.z, anchoMaceta - 0.16, 0.07, anchoMaceta - 0.16);
    manchasAO.push({ x: a.x, z: a.z, ancho: anchoMaceta + 1.9, fondo: anchoMaceta + 1.9, y: 0.063 });

    // Tronco en dos tramos con ligera inclinación.
    const alturaTronco = (2.25 + rnd() * 0.55) * escala;
    const inclinacionX = (rnd() - 0.5) * 0.08;
    const inclinacionZ = (rnd() - 0.5) * 0.08;
    const rTronco = 0.13 * escala;
    const colorTronco = new THREE.Color(0xffffff).multiplyScalar(0.85 + rnd() * 0.22);
    poner(matricesTronco, a.x, topY + alturaTronco * 0.36, a.z, rTronco, alturaTronco * 0.78, rTronco, inclinacionX, rnd() * 6.28, inclinacionZ);
    coloresTronco.push(colorTronco);
    const yCopa = topY + alturaTronco;
    const xCopa = a.x + inclinacionZ * alturaTronco * 0.5;
    const zCopa = a.z - inclinacionX * alturaTronco * 0.35;
    poner(matricesTronco, xCopa, topY + alturaTronco * 0.88, zCopa, rTronco * 0.72, alturaTronco * 0.48, rTronco * 0.72, inclinacionX * 1.6, rnd() * 6.28, inclinacionZ * 1.6);
    coloresTronco.push(colorTronco.clone().multiplyScalar(0.88));

    // Ramas principales que entran en la copa.
    const ramas = 4;
    for (let b = 0; b < ramas; b++) {
      const angB = (b / ramas) * Math.PI * 2 + rnd() * 0.7;
      const alcance = (0.72 + rnd() * 0.36) * escala;
      const yBase = topY + alturaTronco * (0.58 + rnd() * 0.16);
      const xFin = xCopa + Math.cos(angB) * alcance;
      const zFin = zCopa + Math.sin(angB) * alcance;
      const yFin = yCopa + (0.08 + rnd() * 0.42) * escala;
      ponerEntre(
        matricesTronco,
        coloresTronco,
        xCopa + Math.cos(angB) * 0.04,
        yBase,
        zCopa + Math.sin(angB) * 0.04,
        xFin,
        yFin,
        zFin,
        0.048 * escala,
        colorTronco.clone().multiplyScalar(0.9)
      );
      // Ramilla secundaria.
      if (b % 2 === 0) {
        const ang2 = angB + 0.65;
        ponerEntre(
          matricesTronco,
          coloresTronco,
          xCopa + (xFin - xCopa) * 0.55,
          yBase + (yFin - yBase) * 0.6,
          zCopa + (zFin - zCopa) * 0.55,
          xCopa + Math.cos(ang2) * alcance * 0.95,
          yFin + 0.3 * escala,
          zCopa + Math.sin(ang2) * alcance * 0.95,
          0.03 * escala,
          colorTronco.clone().multiplyScalar(0.92)
        );
      }
    }

    // Copa: racimos de tarjetas dentro de un elipsoide ceñido para no invadir
    // las fachadas cercanas.
    const tinteCopa = new THREE.Color(0xffffff).offsetHSL(0, 0, (rnd() - 0.5) * 0.08);
    const racimos = 11 + Math.floor(rnd() * 4);
    for (let i = 0; i < racimos; i++) {
      const ang = rnd() * Math.PI * 2;
      const radio = (i === 0 ? 0 : Math.sqrt(rnd()) * 0.72) * escala;
      const cx = xCopa + Math.cos(ang) * radio;
      const cz = zCopa + Math.sin(ang) * radio;
      const cy = yCopa + (rnd() - 0.42) * 1.02 * escala;
      const tam = (1.24 + rnd() * 0.46) * escala;
      agregarRacimo(cx, cy, cz, tam, tinteCopa, 3);
    }
    // Remate superior y algún racimo bajo para romper la silueta.
    agregarRacimo(xCopa + (rnd() - 0.5) * 0.3, yCopa + 0.68 * escala, zCopa + (rnd() - 0.5) * 0.3, 1.45 * escala, tinteCopa, 3);
    agregarRacimo(xCopa + (rnd() - 0.5) * 0.55, yCopa - 0.52 * escala, zCopa + (rnd() - 0.5) * 0.55, 1.15 * escala, tinteCopa, 3);

    // Arbustos de hoja en la maceta (sustituyen a las esferas).
    const arbustos = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < arbustos; i++) {
      const ang = rnd() * Math.PI * 2;
      const r = (0.38 + rnd() * 0.34) * escala;
      const bx = a.x + Math.cos(ang) * r;
      const bz = a.z + Math.sin(ang) * r;
      const by = topY + (0.28 + rnd() * 0.14) * escala;
      agregarRacimo(bx, by, bz, (0.56 + rnd() * 0.22) * escala, tinteCopa.clone().multiplyScalar(0.88), 2);
    }

    // Hierba ornamental y flores alrededor del tronco.
    const matas = 16;
    const radioTierra = (anchoMaceta - 0.34) * 0.5;
    for (let i = 0; i < matas; i++) {
      const ang = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * radioTierra;
      const gx = a.x + Math.cos(ang) * r;
      const gz = a.z + Math.sin(ang) * r;
      const s = (0.55 + rnd() * 0.65) * escala;
      poner(matricesHierba, gx, topY + 0.01, gz, s, s, s, 0, rnd() * 6.28, 0);
      coloresHierba.push(paletteHierba[Math.floor(rnd() * paletteHierba.length)].clone().multiplyScalar(0.85 + rnd() * 0.3));
    }
    const flores = 5;
    for (let i = 0; i < flores; i++) {
      const ang = rnd() * Math.PI * 2;
      const r = 0.28 + rnd() * (radioTierra - 0.26);
      const fx = a.x + Math.cos(ang) * r;
      const fz = a.z + Math.sin(ang) * r;
      const fy = topY + 0.22 + rnd() * 0.2;
      const s = (0.032 + rnd() * 0.024) * escala;
      poner(matricesFlor, fx, fy, fz, s, s * 0.8, s);
      coloresFlor.push(paletteFlor[Math.floor(rnd() * paletteFlor.length)]);
    }
  });

  let loteTarjetas = [];
  let loteHierba = null;
  let loteFlores = null;
  let loteTroncos = null;
  if (matricesMaceta.length) {
    const geoMaceta = cajaRedondeada(1, 1, 1, 0.06, 2);
    grupo.add(crearLote(geoMaceta, matMaceta, matricesMaceta));
    grupo.add(crearLote(new THREE.BoxGeometry(1, 1, 1), matTierra, matricesTierra, null, false));
    const geoTronco = cilindroSuave(0.62, 1.0, 1.0, 10);
    loteTroncos = crearLote(geoTronco, matTronco, matricesTronco, coloresTronco);
    grupo.add(loteTroncos);

    for (let celda = 0; celda < 4; celda++) {
      if (!matricesTarjetas[celda].length) continue;
      const lote = crearLote(geometriaTarjeta(celda), matTarjetas, matricesTarjetas[celda], coloresTarjetas[celda], true);
      lote.customDepthMaterial = matProfundidadHojas;
      grupo.add(lote);
      loteTarjetas.push(lote);
    }

    loteHierba = crearLote(geometriaHierba(), matHierba, matricesHierba, coloresHierba, false);
    grupo.add(loteHierba);
    loteFlores = crearLote(esferaSuave(1, 8, 6), matFlor, matricesFlor, coloresFlor, false);
    grupo.add(loteFlores);
    const ao = crearManchasAO(manchasAO, { opacidad: 0.7 });
    if (ao) grupo.add(ao);
  }

  return {
    grupo,
    actualizar(dt, tiempo) {
      vientoTarjetas.value = tiempo;
      vientoHierba.value = tiempo;
      void dt;
    },
    aplicarCalidad(preset) {
      const completo = preset?.vegetacionCompleta !== false;
      if (loteFlores) loteFlores.visible = completo;
      if (loteHierba) loteHierba.visible = completo;
      for (const lote of loteTarjetas) lote.castShadow = completo;
      if (loteTroncos) loteTroncos.castShadow = true;
    },
    cantidadArboles: arboles.length,
  };
}
