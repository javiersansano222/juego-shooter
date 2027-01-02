import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  VECINDARIO,
  CALLES_VECINDARIO,
  PARQUE_VECINDARIO,
  LIMITES_VECINDARIO,
} from '../mundo/vecindario.js';
import { presetCalidad } from './calidad.js';
import { cortezaPBR, hormigonPBR, metalPBR, aplicarPBR } from './pbr.js';

// Vecindario: barrio residencial colorido (estilo Garden Warfare) para el
// multijugador. Combina modelos exportados desde Blender
// (tools/blender_vecindario.py), instancing de casas, árboles, vallas, setos,
// hierba y flores, sombras dinámicas, materiales PBR procedurales, agua y
// partículas animadas en shader. La colisión vive en `src/mundo/vecindario.js`.
//
// Un solo grupo con luces propias (sol direccional con sombra + hemisférica),
// igual que el Distrito 09; el cielo con nubes volumétricas se dibuja en el
// shader del cielo de `escena.js`.

const azar = (semilla) => {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d', { willReadFrequently: true }) };
}

function texturaCanvas(canvas, { srgb = true, repeat = [1, 1], aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  return t;
}

function normalDesdeAltura(canvasAltura, fuerza = 2.0) {
  const w = canvasAltura.width;
  const h = canvasAltura.height;
  const src = canvasAltura.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const { c, ctx } = lienzo(w, h);
  const img = ctx.createImageData(w, h);
  const dst = img.data;
  const H = (x, y) => {
    const px = ((x % w) + w) % w;
    const py = ((y % h) + h) % h;
    return src[(py * w + px) * 4] / 255;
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
      const nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return texturaCanvas(c, { srgb: false });
}

// --- Texturas procedurales PBR ---------------------------------------------
function crearTexturas() {
  // Césped: verde luminoso con briznas y manchas, más textura de relieve.
  const cesped = lienzo(256, 256);
  const cespedAlt = lienzo(256, 256);
  {
    const rnd = azar(701);
    const g = cesped.ctx;
    const a = cespedAlt.ctx;
    g.fillStyle = '#5a9e3b';
    g.fillRect(0, 0, 256, 256);
    a.fillStyle = '#808080';
    a.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 18 + rnd() * 40;
      const grad = g.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, rnd() < 0.5 ? 'rgba(98,160,62,0.35)' : 'rgba(65,120,44,0.32)');
      grad.addColorStop(1, 'rgba(90,150,60,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
    }
    const colores = ['#7cc04c', '#68ae40', '#4f9034', '#8ccf58', '#3f7c2c', '#74b545'];
    for (let i = 0; i < 2400; i++) {
      const x = rnd() * 256, y = rnd() * 256;
      const l = 3 + rnd() * 7;
      const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.3;
      g.strokeStyle = colores[Math.floor(rnd() * colores.length)];
      g.lineWidth = 1 + rnd() * 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
      g.stroke();
      a.strokeStyle = rnd() < 0.5 ? 'rgba(220,220,220,0.5)' : 'rgba(40,40,40,0.5)';
      a.lineWidth = 1.2;
      a.beginPath();
      a.moveTo(x, y);
      a.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
      a.stroke();
    }
    // Pequeñas flores silvestres dispersas en el propio césped.
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 256, y = rnd() * 256;
      g.fillStyle = ['#fff7d6', '#ffe26a', '#ffb4d0', '#ffffff'][Math.floor(rnd() * 4)];
      g.beginPath();
      g.arc(x, y, 1.4 + rnd() * 1.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Revestimiento de tabla horizontal (siding) en gris claro para teñir.
  const siding = lienzo(256, 256);
  const sidingAlt = lienzo(256, 256);
  {
    const g = siding.ctx;
    const a = sidingAlt.ctx;
    g.fillStyle = '#e9e5db';
    g.fillRect(0, 0, 256, 256);
    a.fillStyle = '#909090';
    a.fillRect(0, 0, 256, 256);
    const filas = 8;
    const alto = 256 / filas;
    for (let i = 0; i < filas; i++) {
      const y = i * alto;
      const grad = g.createLinearGradient(0, y, 0, y + alto);
      grad.addColorStop(0, 'rgba(255,255,255,0.34)');
      grad.addColorStop(0.72, 'rgba(225,220,208,0.12)');
      grad.addColorStop(0.93, 'rgba(120,114,104,0.3)');
      grad.addColorStop(1, 'rgba(84,78,70,0.55)');
      g.fillStyle = grad;
      g.fillRect(0, y, 256, alto);
      a.fillStyle = 'rgba(235,235,235,0.65)';
      a.fillRect(0, y, 256, 3);
      a.fillStyle = 'rgba(40,40,40,0.8)';
      a.fillRect(0, y + alto - 4, 256, 4);
    }
    // Grano de madera sutil.
    const rnd = azar(733);
    for (let i = 0; i < 160; i++) {
      const x = rnd() * 256, y = rnd() * 256;
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,52,40,0.05)';
      g.fillRect(x, y, 20 + rnd() * 60, 1);
    }
  }
  // Tejas solapadas (shingles) en gris claro para teñir.
  const tejado = lienzo(256, 256);
  const tejadoAlt = lienzo(256, 256);
  {
    const rnd = azar(811);
    const g = tejado.ctx;
    const a = tejadoAlt.ctx;
    g.fillStyle = '#dcd8cf';
    g.fillRect(0, 0, 256, 256);
    a.fillStyle = '#909090';
    a.fillRect(0, 0, 256, 256);
    const filas = 8;
    const alto = 256 / filas;
    const ancho = 32;
    for (let f = 0; f < filas; f++) {
      const y = f * alto;
      for (let x = -ancho; x < 256 + ancho; x += ancho) {
        const xx = x + (f % 2 ? ancho / 2 : 0);
        const tono = 205 + Math.floor(rnd() * 34);
        g.fillStyle = `rgb(${tono},${tono - 4},${tono - 12})`;
        g.fillRect(xx + 1, y + 1, ancho - 2, alto - 2);
        const grad = g.createLinearGradient(0, y, 0, y + alto);
        grad.addColorStop(0, 'rgba(255,255,255,0.25)');
        grad.addColorStop(0.72, 'rgba(0,0,0,0.03)');
        grad.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = grad;
        g.fillRect(xx + 1, y + 1, ancho - 2, alto - 2);
        a.fillStyle = '#e0e0e0';
        a.fillRect(xx + 2, y + 2, ancho - 4, alto - 6);
        a.fillStyle = '#404040';
        a.fillRect(xx, y + alto - 3, ancho, 3);
        a.fillStyle = 'rgba(60,60,60,0.7)';
        a.fillRect(xx, y, 2, alto);
      }
    }
  }
  // Tablas de madera cálida para porches, bancos y gazebo.
  const madera = lienzo(256, 256);
  const maderaAlt = lienzo(256, 256);
  {
    const rnd = azar(911);
    const g = madera.ctx;
    const a = maderaAlt.ctx;
    g.fillStyle = '#c79762';
    g.fillRect(0, 0, 256, 256);
    a.fillStyle = '#808080';
    a.fillRect(0, 0, 256, 256);
    const tablas = 5;
    const ancho = 256 / tablas;
    for (let i = 0; i < tablas; i++) {
      const x = i * ancho;
      const tono = 0.88 + rnd() * 0.2;
      g.fillStyle = `rgba(${Math.floor(196 * tono)},${Math.floor(146 * tono)},${Math.floor(90 * tono)},1)`;
      g.fillRect(x, 0, ancho, 256);
      g.fillStyle = 'rgba(60,38,18,0.55)';
      g.fillRect(x, 0, 2, 256);
      a.fillStyle = '#c8c8c8';
      a.fillRect(x + 2, 0, ancho - 4, 256);
      a.fillStyle = '#383838';
      a.fillRect(x, 0, 2, 256);
      for (let j = 0; j < 12; j++) {
        const yy = rnd() * 256;
        g.strokeStyle = rnd() < 0.5 ? 'rgba(84,54,28,0.25)' : 'rgba(240,210,170,0.22)';
        g.lineWidth = 0.8 + rnd();
        g.beginPath();
        g.moveTo(x + 4, yy);
        g.bezierCurveTo(x + ancho * 0.3, yy + (rnd() - 0.5) * 8, x + ancho * 0.7, yy + (rnd() - 0.5) * 8, x + ancho - 4, yy + (rnd() - 0.5) * 5);
        g.stroke();
      }
    }
  }
  const setCorteza = cortezaPBR({ semilla: 43 });
  const setHormigon = hormigonPBR({
    key: 'vecindario-piedra',
    base: '#cec7b7',
    base2: '#a9a08e',
    juntas: true,
    repeticiones: [1, 1],
    semilla: 73,
  });
  const setMetal = metalPBR({
    key: 'vecindario-metal',
    base: '#9aa1ab',
    base2: '#5f666f',
    brillo: '#dfe5ee',
    repeticiones: [1, 1],
    oxido: 0.05,
    semilla: 29,
  });
  return {
    cesped: {
      map: texturaCanvas(cesped.c, { srgb: true }),
      normalMap: normalDesdeAltura(cespedAlt.c, 1.8),
    },
    siding: {
      map: texturaCanvas(siding.c, { srgb: true }),
      normalMap: normalDesdeAltura(sidingAlt.c, 2.6),
    },
    tejado: {
      map: texturaCanvas(tejado.c, { srgb: true }),
      normalMap: normalDesdeAltura(tejadoAlt.c, 3.0),
    },
    madera: {
      map: texturaCanvas(madera.c, { srgb: true }),
      normalMap: normalDesdeAltura(maderaAlt.c, 2.2),
    },
    corteza: setCorteza,
    piedra: setHormigon,
    metal: setMetal,
  };
}

function crearTexturaHojas(tipo = 'hierba') {
  const { c, ctx } = lienzo(128, 128);
  const rnd = azar(tipo === 'hierba' ? 1301 : 1401);
  ctx.clearRect(0, 0, 128, 128);
  if (tipo === 'hierba') {
    for (let i = 0; i < 26; i++) {
      const x0 = 10 + rnd() * 108;
      const alto = 60 + rnd() * 62;
      const ang = (rnd() - 0.5) * 0.7;
      const x1 = x0 + Math.sin(ang) * alto;
      const y1 = 128 - Math.cos(ang) * alto;
      const grad = ctx.createLinearGradient(x0, 128, x1, y1);
      grad.addColorStop(0, '#397225');
      grad.addColorStop(0.55, '#5eab3c');
      grad.addColorStop(1, '#9ad65d');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.6 + rnd() * 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, 128);
      ctx.quadraticCurveTo(x0 + Math.sin(ang) * alto * 0.4 + (rnd() - 0.5) * 14, 128 - alto * 0.55, x1, y1);
      ctx.stroke();
    }
  } else {
    // Pétalo suave para las partículas que flotan en el vecindario.
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.45, 'rgba(255,240,238,0.85)');
    grad.addColorStop(1, 'rgba(255,225,230,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(64, 64, 42, 58, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function crearTexturaGota() {
  const { c, ctx } = lienzo(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(205,242,255,0.72)');
  grad.addColorStop(1, 'rgba(170,225,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// --- Materiales PBR por nombre de material de Blender -----------------------
// Paleta futura: cerámicos claros, azules hielo, lavandas y acentos neón.
const PALETA_PARED = [0xe7eef5, 0xb1d6e8, 0xd4cdf0, 0xc2e6dc, 0xf0dbc4, 0xcbd7e6, 0xf5f2ea];
const PALETA_TEJADO = [0x3e5b82, 0x4d3f78, 0x2f6c75];

function crearMateriales(tex) {
  const mats = {};
  const std = (nombre, color, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...extra });
    m.name = nombre;
    mats[nombre] = m;
    return m;
  };
  const conPBR = (m, set, normal = 1.0) => {
    aplicarPBR(m, set);
    if (set.normalMap) m.normalScale = new THREE.Vector2(normal, normal);
    return m;
  };

  // Muros y tejados: blancos para teñirse con color por instancia.
  conPBR(
    std('Pared', 0xffffff, { roughness: 0.9 }),
    tex.siding,
    1.1
  );
  conPBR(std('Tejado', 0xffffff, { roughness: 0.92 }), tex.tejado, 1.15);
  std('Blanco', 0xf7f4ec, { roughness: 0.62 });
  conPBR(std('Madera', 0xffffff, { roughness: 0.78 }), tex.madera, 0.9);
  conPBR(std('Madera_Oscura', 0xc9a27c, { roughness: 0.82 }), tex.madera, 0.9);
  const cristal = new THREE.MeshPhysicalMaterial({
    color: 0x27465a,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.45,
    emissive: 0x0a1c26,
    emissiveIntensity: 0.15,
  });
  cristal.name = 'Cristal';
  mats.Cristal = cristal;
  const cristalCalido = new THREE.MeshPhysicalMaterial({
    color: 0xffcd7a,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.1,
    emissive: 0xffb347,
    emissiveIntensity: 0.55,
  });
  cristalCalido.name = 'Cristal_Calido';
  mats.Cristal_Calido = cristalCalido;
  conPBR(std('Piedra', 0xffffff, { roughness: 0.95 }), tex.piedra, 1.0);
  conPBR(std('Metal', 0xffffff, { roughness: 0.4, metalness: 0.8 }), tex.metal, 0.6);
  std('Metal_Oscuro', 0x3c424c, { roughness: 0.45, metalness: 0.72 });
  std('Metal_Claro', 0xcbd0d8, { roughness: 0.3, metalness: 0.85 });
  std('Farol', 0xfff0c2, {
    roughness: 0.35,
    metalness: 0.1,
    emissive: 0xffc56e,
    emissiveIntensity: 1.5,
  });
  const hoja = (nombre, color) => std(nombre, color, { roughness: 0.86, metalness: 0.0 });
  hoja('Hojas', 0x4f9c3a);
  hoja('Hojas_Oscuro', 0x327230);
  hoja('Hojas_Claro', 0x84c94b);
  conPBR(std('Tronco', 0x9a7b5a, { roughness: 0.95 }), tex.corteza, 1.2);
  std('Coche_Pintura', 0xffffff, { roughness: 0.32, metalness: 0.35 });
  std('Neumatico', 0x17181b, { roughness: 0.95 });
  std('Plastico_Rojo', 0xd94a3e, { roughness: 0.48 });
  std('Plastico_Amarillo', 0xf3c33c, { roughness: 0.48 });
  std('Plastico_Azul', 0x3d82cf, { roughness: 0.48 });
  // --- Materiales futuristas -------------------------------------------------
  const panel = new THREE.MeshPhysicalMaterial({
    color: 0x14305c,
    roughness: 0.14,
    metalness: 0.72,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
    emissive: 0x05122a,
    emissiveIntensity: 0.35,
  });
  panel.name = 'Panel_Solar';
  mats.Panel_Solar = panel;
  const metalTech = new THREE.MeshPhysicalMaterial({
    color: 0x2a3544,
    roughness: 0.4,
    metalness: 0.82,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
    envMapIntensity: 1.1,
  });
  metalTech.name = 'Metal_Tech';
  mats.Metal_Tech = metalTech;
  const holo = new THREE.MeshPhysicalMaterial({
    color: 0x1c9fd6,
    emissive: 0x1490d8,
    emissiveIntensity: 0.85,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.2,
  });
  holo.name = 'Holograma';
  mats.Holograma = holo;
  const neon = (nombre, color) => {
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.3),
      emissive: color,
      emissiveIntensity: 2.1,
      roughness: 0.32,
      metalness: 0.15,
    });
    m.name = nombre;
    mats[nombre] = m;
  };
  neon('Neon_Cian', 0x35e4ff);
  neon('Neon_Ambar', 0xffa23d);
  neon('Neon_Rosa', 0xff4f9f);
  neon('Neon_Verde', 0x49ff9b);
  return mats;
}

function crearMaterialesTerreno(tex) {
  const mats = {};
  mats.cesped = new THREE.MeshStandardMaterial({
    map: tex.cesped.map,
    color: 0xb8d2b6,
    normalMap: tex.cesped.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.45,
  });
  mats.cespedPark = new THREE.MeshStandardMaterial({
    map: tex.cesped.map,
    normalMap: tex.cesped.normalMap,
    color: 0xb5d9b0,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.4,
  });
  mats.asfalto = new THREE.MeshStandardMaterial({
    color: 0x3c4658,
    roughness: 0.78,
    metalness: 0.12,
    envMapIntensity: 0.8,
  });
  mats.acera = new THREE.MeshStandardMaterial({
    color: 0xaebbc6,
    roughness: 0.82,
    metalness: 0.08,
    envMapIntensity: 0.6,
  });
  mats.camino = new THREE.MeshStandardMaterial({
    color: 0xb9c2c6,
    roughness: 0.8,
    metalness: 0.05,
    envMapIntensity: 0.6,
  });
  mats.plaza = new THREE.MeshStandardMaterial({
    color: 0x9fb0bd,
    roughness: 0.74,
    metalness: 0.1,
    envMapIntensity: 0.7,
  });
  mats.seto = new THREE.MeshStandardMaterial({
    color: 0x2b7a58,
    roughness: 0.9,
    metalness: 0.0,
    normalMap: tex.cesped.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    envMapIntensity: 0.4,
  });
  mats.setoAlto = mats.seto.clone();
  mats.setoAlto.color.setHex(0x1f5a4a);
  mats.valla = new THREE.MeshStandardMaterial({
    color: 0xf8f5ec,
    roughness: 0.58,
    metalness: 0.02,
    envMapIntensity: 0.7,
  });
  mats.valla.name = 'Valla';
  mats.linea = new THREE.MeshStandardMaterial({
    color: 0xd8fbff,
    emissive: 0x2ad4ff,
    emissiveIntensity: 0.85,
    roughness: 0.55,
    metalness: 0.0,
  });
  mats.tierra = new THREE.MeshStandardMaterial({
    color: 0x5b412c,
    roughness: 0.97,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });
  return mats;
}

// Carga texturas del proyecto (asfalto y pavimento) reutilizando la caché del
// navegador; mientras llegan se usa el color base del material.
function cargarTexturasExternas(mats) {
  const cargador = new THREE.TextureLoader();
  const base = import.meta.env.BASE_URL + 'materiales/';
  const cargar = (nombre, srgb, alCargar) => {
    cargador.load(
      base + nombre + '.jpg',
      (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = 8;
        alCargar(t);
      },
      undefined,
      () => {}
    );
  };
  cargar('asphalt_02-color', true, (t) => {
    mats.asfalto.map = t;
    mats.asfalto.color.setHex(0x8a8e95);
    mats.asfalto.needsUpdate = true;
  });
  cargar('asphalt_02-normal', false, (t) => {
    mats.asfalto.normalMap = t;
    mats.asfalto.normalScale = new THREE.Vector2(0.6, 0.6);
    mats.asfalto.needsUpdate = true;
  });
  cargar('concrete_pavement_02-color', true, (t) => {
    mats.acera.map = t;
    mats.acera.color.setHex(0xffffff);
    mats.acera.needsUpdate = true;
  });
  cargar('concrete_pavement_02-normal', false, (t) => {
    mats.acera.normalMap = t;
    mats.acera.normalScale = new THREE.Vector2(0.5, 0.5);
    mats.acera.needsUpdate = true;
  });
}

function aplicarVientoHierba(material, uniforme, fuerza) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uViento = uniforme;
    shader.vertexShader = 'uniform float uViento;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 posInst = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float fase = posInst.x * 0.27 + posInst.z * 0.19;
        float ola = sin(uViento * 1.6 + fase) + 0.45 * sin(uViento * 2.9 + fase * 1.7);
        transformed.x += ola * ${fuerza.toFixed(3)} * max(transformed.y, 0.0);
        transformed.z += cos(uViento * 1.3 + fase) * ${(fuerza * 0.6).toFixed(3)} * max(transformed.y, 0.0);
      #endif`
    );
  };
  material.customProgramCacheKey = () => `vecindario-viento-${fuerza}`;
}

// --- Creación del vecindario -------------------------------------------------
export function crearVecindario({ calidad = 'media' } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'vecindario';
  grupo.visible = false;

  let presetActual = presetCalidad(calidad);
  const tex = crearTexturas();
  const mats = crearMateriales(tex);
  const matsTierra = crearMaterialesTerreno(tex);
  cargarTexturasExternas(matsTierra);

  const animados = {
    uniformeViento: { value: 0 },
    uniformeAgua: { value: 0 },
    uniformeParticulas: { value: 0 },
    lotesViento: [],
    lotesBaja: [],
  };

  // --- Luces propias del vecindario (día soleado) ---------------------------
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x6b8f52, 0.82);
  grupo.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff4dc, 2.15);
  sol.position.set(42, 58, 30);
  sol.castShadow = true;
  sol.shadow.mapSize.set(presetActual.sombra, presetActual.sombra);
  sol.shadow.camera.left = -64;
  sol.shadow.camera.right = 64;
  sol.shadow.camera.top = 64;
  sol.shadow.camera.bottom = -64;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 170;
  sol.shadow.bias = -0.00045;
  sol.shadow.normalBias = 0.035;
  sol.target.position.set(0, 0, 0);
  grupo.add(sol, sol.target);
  const relleno = new THREE.DirectionalLight(0xbfe0ff, 0.42);
  relleno.position.set(-36, 28, -34);
  grupo.add(relleno);
  const rebote = new THREE.DirectionalLight(0xffe6bd, 0.22);
  rebote.position.set(0, 8, 40);
  grupo.add(rebote);

  // --- Geometría base: césped, calles, aceras, caminos y plaza --------------
  const terreno = new THREE.Group();
  grupo.add(terreno);

  const crearRect = (minX, maxX, minZ, maxZ, y, material, tile = 4) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    geo.translate((minX + maxX) / 2, y, (minZ + maxZ) / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * (w / tile), uv.getY(i) * (d / tile));
    }
    const malla = new THREE.Mesh(geo, material);
    malla.receiveShadow = true;
    return malla;
  };

  const anchoMapa = LIMITES_VECINDARIO.ancho;
  {
    const geo = new THREE.PlaneGeometry(anchoMapa, anchoMapa);
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 30, uv.getY(i) * 30);
    }
    const suelo = new THREE.Mesh(geo, matsTierra.cesped);
    suelo.position.y = 0;
    suelo.receiveShadow = true;
    terreno.add(suelo);

    // Parque central con un verde algo más vivo.
    const geoParque = new THREE.PlaneGeometry(43.2, 43.2);
    geoParque.rotateX(-Math.PI / 2);
    const uvP = geoParque.attributes.uv;
    for (let i = 0; i < uvP.count; i++) uvP.setXY(i, uvP.getX(i) * 11, uvP.getY(i) * 11);
    const parque = new THREE.Mesh(geoParque, matsTierra.cespedPark);
    parque.position.set(0, 0.012, 0);
    parque.receiveShadow = true;
    terreno.add(parque);
  }

  // Calles con acera perimetral y líneas discontinuas.
  const calles = CALLES_VECINDARIO.filter((c) => c.tipo === 'calle');
  const caminos = CALLES_VECINDARIO.filter((c) => c.tipo === 'camino');
  for (const c of calles) {
    const [minX, minZ] = c.min;
    const [maxX, maxZ] = c.max;
    terreno.add(crearRect(minX - 0.9, maxX + 0.9, minZ - 0.9, maxZ + 0.9, 0.014, matsTierra.acera, 2.6));
    terreno.add(crearRect(minX, maxX, minZ, maxZ, 0.02, matsTierra.asfalto, 5.0));
  }
  for (const c of caminos) {
    const [minX, minZ] = c.min;
    const [maxX, maxZ] = c.max;
    terreno.add(crearRect(minX, maxX, minZ, maxZ, 0.022, matsTierra.camino, 2.2));
  }
  // Plaza circular de la fuente.
  {
    const geo = new THREE.CircleGeometry(7.2, 40);
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5);
    const plaza = new THREE.Mesh(geo, matsTierra.plaza);
    plaza.position.y = 0.021;
    plaza.receiveShadow = true;
    terreno.add(plaza);
  }
  // Líneas discontinuas de las calles (instanciadas).
  {
    const matrices = [];
    const dummy = new THREE.Object3D();
    const anadir = (x, z, ancho, largo, giro = 0) => {
      dummy.position.set(x, 0.024, z);
      dummy.rotation.set(0, giro, 0);
      dummy.scale.set(ancho, 1, largo);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    };
    // Anillo: ejes horizontales y verticales.
    for (let x = -25; x <= 25; x += 4) {
      if (Math.abs(x) < 3.5) continue;
      anadir(x, -25.5, 1.8, 0.16);
      anadir(x, 25.5, 1.8, 0.16);
    }
    for (let z = -20; z <= 20; z += 4) {
      if (Math.abs(z) < 3.5) continue;
      anadir(-25.5, z, 0.16, 1.8);
      anadir(25.5, z, 0.16, 1.8);
    }
    // Calles de acceso.
    for (let z = -55; z <= -32; z += 4.5) anadir(0, z, 0.16, 1.8);
    for (let z = 32; z <= 55; z += 4.5) anadir(0, z, 0.16, 1.8);
    for (let x = -55; x <= -32; x += 4.5) anadir(x, 0, 1.8, 0.16);
    for (let x = 32; x <= 55; x += 4.5) anadir(x, 0, 1.8, 0.16);
    // Pasos de cebra en los cuatro cruces del anillo.
    for (const [cx, cz] of [[-25.5, -25.5], [25.5, -25.5], [-25.5, 25.5], [25.5, 25.5]]) {
      for (let s = -2; s <= 2; s++) {
        anadir(cx + s * 0.85, cz, 0.45, 3.6, Math.PI / 2);
        anadir(cx, cz + s * 0.85, 0.45, 3.6, 0);
      }
    }
    const geo = new THREE.BoxGeometry(1, 0.012, 1);
    const lote = new THREE.InstancedMesh(geo, matsTierra.linea, matrices.length);
    matrices.forEach((m, i) => lote.setMatrixAt(i, m));
    lote.receiveShadow = true;
    lote.frustumCulled = false;
    terreno.add(lote);
  }

  // --- Horizonte futurista: torres lejanas con bandas de neón ----------------
  const construirHorizonte = () => {
    const rnd = azar(4242);
    const matricesCuerpo = [];
    const matricesBanda = [];
    const coloresBanda = [];
    const matricesAguja = [];
    const dummy = new THREE.Object3D();
    const paletaLuz = [0x35e4ff, 0xffa23d, 0xff4f9f, 0x49ff9b];
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + (rnd() - 0.5) * 0.14;
      const r = 98 + rnd() * 38;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      if (Math.abs(x) < 80 && Math.abs(z) < 80) continue;
      const h = 18 + rnd() * 28;
      const w = 5 + rnd() * 6;
      const d = 5 + rnd() * 6;
      const giro = rnd() * Math.PI;
      dummy.position.set(x, h / 2 - 1.5, z);
      dummy.rotation.set(0, giro, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      matricesCuerpo.push(dummy.matrix.clone());
      for (let k = 0; k < 3; k++) {
        if (rnd() < 0.22) continue;
        dummy.position.set(x, h * (0.32 + k * 0.21) - 1.5, z);
        dummy.rotation.set(0, giro, 0);
        dummy.scale.set(w * 1.04, 0.35 + rnd() * 0.25, d * 1.04);
        dummy.updateMatrix();
        matricesBanda.push(dummy.matrix.clone());
        coloresBanda.push(new THREE.Color(paletaLuz[Math.floor(rnd() * paletaLuz.length)]));
      }
      dummy.position.set(x, h * 0.96 - 1.5, z);
      dummy.rotation.set(0, giro, 0);
      dummy.scale.set(0.55, 2.2, 0.55);
      dummy.updateMatrix();
      matricesAguja.push(dummy.matrix.clone());
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const matCuerpo = new THREE.MeshStandardMaterial({
      color: 0x2b3d5c,
      roughness: 0.48,
      metalness: 0.5,
      envMapIntensity: 1.0,
      emissive: 0x0a1628,
      emissiveIntensity: 0.5,
    });
    const loteCuerpo = new THREE.InstancedMesh(geo, matCuerpo, matricesCuerpo.length);
    matricesCuerpo.forEach((m, i) => loteCuerpo.setMatrixAt(i, m));
    loteCuerpo.frustumCulled = false;
    grupo.add(loteCuerpo);
    const matBanda = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const loteBanda = new THREE.InstancedMesh(geo, matBanda, matricesBanda.length);
    matricesBanda.forEach((m, i) => {
      loteBanda.setMatrixAt(i, m);
      loteBanda.setColorAt(i, coloresBanda[i]);
    });
    if (loteBanda.instanceColor) loteBanda.instanceColor.needsUpdate = true;
    loteBanda.frustumCulled = false;
    grupo.add(loteBanda);
    const matAguja = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false });
    const loteAguja = new THREE.InstancedMesh(geo, matAguja, matricesAguja.length);
    matricesAguja.forEach((m, i) => loteAguja.setMatrixAt(i, m));
    loteAguja.frustumCulled = false;
    grupo.add(loteAguja);
  };
  construirHorizonte();

  // --- Setos, límites y vallas (instancing inmediato) -----------------------
  const construirSetosYVallas = () => {
    const dummy = new THREE.Object3D();
    const cubos = VECINDARIO.filter((c) => c.tipo === 'seto');
    const matricesSeto = [];
    for (const c of cubos) {
      const sx = c.max[0] - c.min[0];
      const sy = c.max[1] - c.min[1];
      const sz = c.max[2] - c.min[2];
      dummy.position.set((c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2, (c.min[2] + c.max[2]) / 2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      matricesSeto.push(dummy.matrix.clone());
    }
    if (matricesSeto.length) {
      const geo = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
      const lote = new THREE.InstancedMesh(geo, matsTierra.seto, matricesSeto.length);
      matricesSeto.forEach((m, i) => lote.setMatrixAt(i, m));
      lote.castShadow = true;
      lote.receiveShadow = true;
      lote.frustumCulled = false;
      grupo.add(lote);
    }

    const limites = VECINDARIO.filter((c) => c.tipo === 'limite');
    const matricesLimite = [];
    for (const c of limites) {
      const sx = c.max[0] - c.min[0];
      const sy = c.max[1] - c.min[1];
      const sz = c.max[2] - c.min[2];
      dummy.position.set((c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2, (c.min[2] + c.max[2]) / 2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      matricesLimite.push(dummy.matrix.clone());
    }
    if (matricesLimite.length) {
      const geo = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
      const lote = new THREE.InstancedMesh(geo, matsTierra.setoAlto, matricesLimite.length);
      matricesLimite.forEach((m, i) => lote.setMatrixAt(i, m));
      lote.castShadow = true;
      lote.receiveShadow = true;
      lote.frustumCulled = false;
      grupo.add(lote);
    }

    // Vallas blancas: tablillas y largueros instanciados por tramos.
    const vallas = VECINDARIO.filter((c) => c.tipo === 'valla');
    const tablillas = [];
    const largueros = [];
    for (const v of vallas) {
      const dx = v.max[0] - v.min[0];
      const dz = v.max[2] - v.min[2];
      const ejeX = dx >= dz;
      const largo = ejeX ? dx : dz;
      const cx = (v.min[0] + v.max[0]) / 2;
      const cz = (v.min[2] + v.max[2]) / 2;
      const paso = 0.19;
      const num = Math.max(1, Math.floor(largo / paso));
      const inicio = -largo / 2 + paso / 2;
      for (let i = 0; i < num; i++) {
        const t = inicio + i * paso;
        dummy.position.set(ejeX ? cx + t : cx, 0.56, ejeX ? cz : cz + t);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(ejeX ? 0.095 : 0.055, 0.94, ejeX ? 0.055 : 0.095);
        dummy.updateMatrix();
        tablillas.push(dummy.matrix.clone());
      }
      for (const y of [0.32, 0.74]) {
        dummy.position.set(cx, y, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(ejeX ? largo : 0.07, 0.085, ejeX ? 0.07 : largo);
        dummy.updateMatrix();
        largueros.push(dummy.matrix.clone());
      }
    }
    const geoTabla = new THREE.BoxGeometry(1, 1, 1);
    if (tablillas.length) {
      const lote = new THREE.InstancedMesh(geoTabla, matsTierra.valla, tablillas.length);
      tablillas.forEach((m, i) => lote.setMatrixAt(i, m));
      lote.castShadow = true;
      lote.receiveShadow = true;
      lote.frustumCulled = false;
      grupo.add(lote);
    }
    if (largueros.length) {
      const lote = new THREE.InstancedMesh(geoTabla, matsTierra.valla, largueros.length);
      largueros.forEach((m, i) => lote.setMatrixAt(i, m));
      lote.castShadow = true;
      lote.receiveShadow = true;
      lote.frustumCulled = false;
      grupo.add(lote);
    }
  };
  construirSetosYVallas();

  // --- Agua de la fuente -----------------------------------------------------
  const aguaMat = new THREE.MeshPhysicalMaterial({
    color: 0x3ea9da,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.82,
  });
  {
    const aguaPila = new THREE.Mesh(new THREE.CircleGeometry(2.64, 28), aguaMat);
    aguaPila.rotation.x = -Math.PI / 2;
    aguaPila.position.y = 0.93;
    aguaPila.receiveShadow = true;
    grupo.add(aguaPila);
    const aguaCuenco = new THREE.Mesh(new THREE.CircleGeometry(1.42, 22), aguaMat);
    aguaCuenco.rotation.x = -Math.PI / 2;
    aguaCuenco.position.y = 2.19;
    grupo.add(aguaCuenco);
    const aguaCuencoAlto = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), aguaMat);
    aguaCuencoAlto.rotation.x = -Math.PI / 2;
    aguaCuencoAlto.position.y = 3.2;
    grupo.add(aguaCuencoAlto);
  }

  // --- Partículas de la fuente y pétalos en el aire --------------------------
  const texturaGota = crearTexturaGota();
  const texturaPetalo = crearTexturaHojas('petalo');
  let puntosFuente = null;
  let puntosPetalos = null;
  {
    const n = 150;
    const pos = new Float32Array(n * 3);
    const fase = new Float32Array(n);
    const ang = new Float32Array(n);
    const radio = new Float32Array(n);
    const rnd = azar(2201);
    for (let i = 0; i < n; i++) {
      fase[i] = rnd();
      ang[i] = rnd() * Math.PI * 2;
      radio[i] = 0.15 + rnd() * 2.15;
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 3.2;
      pos[i * 3 + 2] = 0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aFase', new THREE.BufferAttribute(fase, 1));
    geo.setAttribute('aAngulo', new THREE.BufferAttribute(ang, 1));
    geo.setAttribute('aRadio', new THREE.BufferAttribute(radio, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTiempo: animados.uniformeAgua,
        uMapa: { value: texturaGota },
        uPixel: { value: 700 },
      },
      vertexShader: `
        attribute float aFase;
        attribute float aAngulo;
        attribute float aRadio;
        uniform float uTiempo;
        uniform float uPixel;
        varying float vAlfa;
        void main() {
          float t = fract(uTiempo * 0.55 + aFase);
          float r = aRadio * pow(t, 1.25);
          float y = 3.18 + 2.5 * t - 4.85 * t * t;
          vec3 p = vec3(cos(aAngulo) * r, y, sin(aAngulo) * r);
          // Chorro central extra.
          if (aRadio < 0.5) {
            p.y = 3.1 + 2.2 * sin(t * 3.14159);
            p.x = cos(aAngulo + t * 4.0) * 0.08 * t;
            p.z = sin(aAngulo + t * 4.0) * 0.08 * t;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(72.0, (0.055 + 0.085 * (1.0 - t)) * uPixel / max(0.6, -mv.z));
          vAlfa = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.82, 1.0, t));
        }`,
      fragmentShader: `
        uniform sampler2D uMapa;
        varying float vAlfa;
        void main() {
          vec4 tex = texture2D(uMapa, gl_PointCoord);
          gl_FragColor = vec4(tex.rgb, tex.a * vAlfa * 0.85);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    puntosFuente = new THREE.Points(geo, mat);
    puntosFuente.frustumCulled = false;
    grupo.add(puntosFuente);

    const nP = 320;
    const posP = new Float32Array(nP * 3);
    const semP = new Float32Array(nP);
    const colP = new Float32Array(nP * 3);
    const rndP = azar(2407);
    const paleta = [
      new THREE.Color(0xffffff),
      new THREE.Color(0x9fe8ff),
      new THREE.Color(0xffc4d6),
      new THREE.Color(0xc8a8ff),
      new THREE.Color(0x8fffd0),
    ];
    for (let i = 0; i < nP; i++) {
      const enParque = i < 190;
      const rx = enParque ? 23 : 54;
      const rz = enParque ? 23 : 54;
      posP[i * 3] = (rndP() * 2 - 1) * rx;
      posP[i * 3 + 1] = 0.4 + rndP() * (enParque ? 6.5 : 8);
      posP[i * 3 + 2] = (rndP() * 2 - 1) * rz;
      semP[i] = rndP();
      const col = paleta[Math.floor(rndP() * paleta.length)];
      colP[i * 3] = col.r;
      colP[i * 3 + 1] = col.g;
      colP[i * 3 + 2] = col.b;
    }
    const geoP = new THREE.BufferGeometry();
    geoP.setAttribute('position', new THREE.BufferAttribute(posP, 3));
    geoP.setAttribute('aSemilla', new THREE.BufferAttribute(semP, 1));
    geoP.setAttribute('aColor', new THREE.BufferAttribute(colP, 3));
    const matP = new THREE.ShaderMaterial({
      uniforms: {
        uTiempo: animados.uniformeParticulas,
        uMapa: { value: texturaPetalo },
        uPixel: { value: 700 },
      },
      vertexShader: `
        attribute float aSemilla;
        attribute vec3 aColor;
        uniform float uTiempo;
        uniform float uPixel;
        varying vec3 vColor;
        varying float vAlfa;
        void main() {
          float t = uTiempo * (0.25 + aSemilla * 0.35) + aSemilla * 37.0;
          vec3 p = position;
          p.x += sin(t * 0.9 + aSemilla * 12.0) * 1.6 + sin(t * 0.31) * 2.2;
          p.z += cos(t * 0.7 + aSemilla * 9.0) * 1.6 + cos(t * 0.27) * 1.8;
          p.y += sin(t * 1.1 + aSemilla * 23.0) * 0.55;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(48.0, (0.075 + 0.10 * aSemilla) * uPixel / max(0.6, -mv.z));
          vColor = aColor;
          vAlfa = 0.55 + 0.35 * sin(t * 1.4 + aSemilla * 5.0);
        }`,
      fragmentShader: `
        uniform sampler2D uMapa;
        varying vec3 vColor;
        varying float vAlfa;
        void main() {
          vec4 tex = texture2D(uMapa, gl_PointCoord);
          if (tex.a < 0.04) discard;
          gl_FragColor = vec4(tex.rgb * vColor, tex.a * vAlfa * 0.8);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    puntosPetalos = new THREE.Points(geoP, matP);
    puntosPetalos.frustumCulled = false;
    grupo.add(puntosPetalos);
  }

  // --- Césped alto y flores (instancing, se construye ya) --------------------
  const rnd = azar(20270113);
  const enRect = (x, z, r, margen = 0) =>
    x >= r.min[0] - margen && x <= r.max[0] + margen && z >= r.min[1] - margen && z <= r.max[1] + margen;
  const bloqueado = (x, z) => {
    for (const c of CALLES_VECINDARIO) if (enRect(x, z, c, 0.45)) return true;
    for (const c of VECINDARIO) {
      if (c.tipo === 'casa' || c.tipo === 'porche') {
        if (x >= c.min[0] - 0.4 && x <= c.max[0] + 0.4 && z >= c.min[2] - 0.4 && z <= c.max[2] + 0.4) return true;
      } else if (c.tipo === 'fuente' || c.tipo === 'gazebo' || c.tipo === 'juegos') {
        if (x >= c.min[0] - 0.6 && x <= c.max[0] + 0.6 && z >= c.min[2] - 0.6 && z <= c.max[2] + 0.6) return true;
      }
    }
    const distCentro = Math.hypot(x, z);
    if (distCentro < 7.6) return true;
    return false;
  };

  let loteHierba = null;
  let loteTallos = null;
  let loteFlores = null;
  {
    const texturaHierba = crearTexturaHojas('hierba');
    const matHierba = new THREE.MeshStandardMaterial({
      map: texturaHierba,
      color: 0xffffff,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.45,
    });
    aplicarVientoHierba(matHierba, animados.uniformeViento, 0.1);
    // Tres planos cruzados por mata (geometría fusionada).
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      const c = Math.cos(a) * 0.34;
      const s = Math.sin(a) * 0.34;
      const base = pos.length / 3;
      pos.push(-c, 0, -s, c, 0, s, c, 0.62, s, -c, 0.62, -s);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const geoHierba = new THREE.BufferGeometry();
    geoHierba.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geoHierba.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geoHierba.setIndex(idx);
    geoHierba.computeVertexNormals();

    const matrizHierba = [];
    const colorHierba = [];
    const dummy = new THREE.Object3D();
    const totalIntentos = 3600;
    for (let i = 0; i < totalIntentos && matrizHierba.length < 1700; i++) {
      const x = (rnd() * 2 - 1) * 57;
      const z = (rnd() * 2 - 1) * 57;
      // Más densidad dentro del parque.
      const enParque = Math.abs(x) < 21 && Math.abs(z) < 21;
      if (!enParque && rnd() > 0.55) continue;
      if (bloqueado(x, z)) continue;
      // Evitar el interior de las casas (la función bloqueado ya lo hace).
      const esc = 0.5 + rnd() * 0.55;
      dummy.position.set(x, 0.012, z);
      dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
      dummy.scale.set(esc, esc * (0.75 + rnd() * 0.35), esc);
      dummy.updateMatrix();
      matrizHierba.push(dummy.matrix.clone());
      const t = rnd();
      colorHierba.push(new THREE.Color().setHSL(0.27 + t * 0.06, 0.5 + rnd() * 0.18, 0.42 + rnd() * 0.16));
    }
    loteHierba = new THREE.InstancedMesh(geoHierba, matHierba, matrizHierba.length);
    matrizHierba.forEach((m, i) => {
      loteHierba.setMatrixAt(i, m);
      loteHierba.setColorAt(i, colorHierba[i]);
    });
    loteHierba.frustumCulled = false;
    loteHierba.receiveShadow = false;
    loteHierba.castShadow = false;
    grupo.add(loteHierba);
    animados.lotesViento.push(loteHierba);
    animados.lotesBaja.push({ lote: loteHierba, total: matrizHierba.length, fraccion: 0.6 });

    // Flores: tallo y cabeza con color por instancia.
    const matrizTallo = [];
    const matrizFlor = [];
    const colorFlor = [];
    const paletaFlor = [
      0xffffff, 0xffe066, 0xff9ec4, 0xff6f61, 0xc7a0ff, 0xffb347, 0x9fe3ff, 0x8fffd0,
    ];
    const colocarFlor = (x, z, esc = 1) => {
      const h = (0.26 + rnd() * 0.22) * esc;
      dummy.position.set(x, 0.015, z);
      dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
      dummy.scale.set(esc, h / 0.26, esc);
      dummy.updateMatrix();
      matrizTallo.push(dummy.matrix.clone());
      dummy.position.set(x, 0.015 + h, z);
      dummy.rotation.set(rnd(), rnd() * Math.PI * 2, rnd());
      const r = (0.065 + rnd() * 0.045) * esc;
      dummy.scale.set(r, r * 0.82, r);
      dummy.updateMatrix();
      matrizFlor.push(dummy.matrix.clone());
      colorFlor.push(new THREE.Color(paletaFlor[Math.floor(rnd() * paletaFlor.length)]));
    };
    // Anillo de flores alrededor de la plaza.
    for (let i = 0; i < 90; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 7.7 + rnd() * 1.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!bloqueado(x, z)) colocarFlor(x, z, 0.9 + rnd() * 0.5);
    }
    // Manchas de flores en esquinas del parque y jardines.
    for (let k = 0; k < 16; k++) {
      const dentroParque = k < 6;
      const cx = dentroParque ? (rnd() < 0.5 ? -1 : 1) * (11 + rnd() * 7) : (rnd() * 2 - 1) * 50;
      const cz = dentroParque ? (rnd() < 0.5 ? -1 : 1) * (11 + rnd() * 7) : (rnd() * 2 - 1) * 50;
      for (let i = 0; i < 8; i++) {
        const x = cx + (rnd() - 0.5) * 1.6;
        const z = cz + (rnd() - 0.5) * 1.6;
        if (!bloqueado(x, z)) colocarFlor(x, z, 0.85 + rnd() * 0.5);
      }
    }
    const geoTallo = new THREE.CylinderGeometry(0.012, 0.017, 0.26, 5);
    geoTallo.translate(0, 0.13, 0);
    loteTallos = new THREE.InstancedMesh(geoTallo, matsTierra.seto, matrizTallo.length);
    matrizTallo.forEach((m, i) => loteTallos.setMatrixAt(i, m));
    loteTallos.castShadow = false;
    loteTallos.frustumCulled = false;
    grupo.add(loteTallos);

    const geoFlor = new THREE.IcosahedronGeometry(1, 1);
    const matFlor = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.0,
      emissive: 0xffffff,
      emissiveIntensity: 0.06,
    });
    loteFlores = new THREE.InstancedMesh(geoFlor, matFlor, matrizFlor.length);
    matrizFlor.forEach((m, i) => {
      loteFlores.setMatrixAt(i, m);
      loteFlores.setColorAt(i, colorFlor[i]);
    });
    loteFlores.castShadow = false;
    loteFlores.frustumCulled = false;
    grupo.add(loteFlores);
    animados.lotesBaja.push({ lote: loteTallos, total: matrizTallo.length, fraccion: 0.7 });
    animados.lotesBaja.push({ lote: loteFlores, total: matrizFlor.length, fraccion: 0.7 });
  }

  // --- Modelos de Blender + instancing --------------------------------------
  let plantillasGLB = null;
  let materialesGLB = null;
  const coloresGLB = new Map();

  function materialGLB(nombre) {
    if (mats[nombre]) return mats[nombre];
    // Material fuera de catálogo: PBR neutro con el color exportado.
    const c = coloresGLB.get(nombre)?.clone() ?? new THREE.Color(0xcccccc);
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0.02 });
    m.name = nombre;
    mats[nombre] = m;
    return m;
  }

  // Extrae submallas (geometría + material) de cada plantilla `PROP_*`.
  function extraerPlantillas(gltf) {
    const raiz = gltf.scene;
    raiz.updateMatrixWorld(true);
    const plantillas = {};
    const inv = new THREE.Matrix4();
    const rel = new THREE.Matrix4();
    raiz.traverse((obj) => {
      if (!/^PROP_[A-Za-z]+$/.test(obj.name || '')) return;
      if (plantillas[obj.name]) return;
      const sub = [];
      inv.copy(obj.matrixWorld).invert();
      obj.traverse((hijo) => {
        if (!hijo.isMesh) return;
        rel.multiplyMatrices(inv, hijo.matrixWorld);
        const geo = hijo.geometry.clone();
        geo.applyMatrix4(rel);
        const mat = Array.isArray(hijo.material) ? hijo.material[0] : hijo.material;
        const nombreMat = mat?.name || 'Blanco';
        if (!coloresGLB.has(nombreMat)) {
          const c = mat?.color ? mat.color.clone() : new THREE.Color(0xffffff);
          const lin = c.clone().convertLinearToSRGB();
          coloresGLB.set(nombreMat, new THREE.Color().setRGB(lin.r, lin.g, lin.b, THREE.SRGBColorSpace));
        }
        sub.push({ geo, nombreMat });
      });
      if (sub.length) plantillas[obj.name.replace(/^PROP_/, '')] = sub;
    });
    // Aplicar color exportado a los materiales runtime que no lo tienen fijo.
    for (const [nombre, color] of coloresGLB) {
      const m = mats[nombre];
      if (!m) continue;
      if (nombre === 'Pared' || nombre === 'Tejado' || nombre === 'Coche_Pintura') continue;
      if (nombre === 'Madera' || nombre === 'Madera_Oscura' || nombre === 'Tronco' || nombre === 'Piedra' || nombre === 'Metal') continue;
      if (nombre === 'Panel_Solar' || nombre === 'Metal_Tech' || nombre === 'Holograma' || nombre.startsWith('Neon_')) continue;
      if (m.color) m.color.copy(color);
    }
    return plantillas;
  }

  function instanciar(nombre, matrices, opciones = {}) {
    if (!plantillasGLB) return;
    const sub = plantillasGLB[nombre];
    if (!sub || !matrices.length) return;
    const { coloresPorMaterial = null, castShadow = true, receiveShadow = true } = opciones;
    for (const { geo, nombreMat } of sub) {
      const material = materialGLB(nombreMat);
      const lote = new THREE.InstancedMesh(geo, material, matrices.length);
      matrices.forEach((m, i) => {
        lote.setMatrixAt(i, m);
        const col = coloresPorMaterial?.[nombreMat];
        if (col) lote.setColorAt(i, col[i] ?? col[0]);
      });
      lote.instanceMatrix.needsUpdate = true;
      if (lote.instanceColor) lote.instanceColor.needsUpdate = true;
      const esLuz =
        nombreMat === 'Cristal' ||
        nombreMat === 'Cristal_Calido' ||
        nombreMat === 'Holograma' ||
        nombreMat.startsWith('Neon_');
      lote.castShadow = castShadow && !esLuz;
      lote.receiveShadow = receiveShadow && !esLuz;
      lote.frustumCulled = false;
      grupo.add(lote);
      animados.lotesBaja.push({ lote, total: matrices.length, fraccion: 1 });
    }
  }

  function construirDesdeBlender() {
    if (!plantillasGLB) return;
    const dummy = new THREE.Object3D();
    const matriz = (x, y, z, giro = 0, escala = 1) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, giro, 0);
      dummy.scale.setScalar(escala);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    };
    const ca = azar(5150);

    // Casas.
    for (const modelo of ['CasaGrande', 'CasaPequena']) {
      const casas = VECINDARIO.filter((c) => c.tipo === 'casa' && (c.modelo === 'casa_grande') === (modelo === 'CasaGrande'));
      const matrices = [];
      const paredes = [];
      const tejados = [];
      for (const c of casas) {
        const cx = (c.min[0] + c.max[0]) / 2;
        const cz = (c.min[2] + c.max[2]) / 2;
        matrices.push(matriz(cx, 0, cz, c.giro ?? 0, 1));
        paredes.push(new THREE.Color(PALETA_PARED[(c.pared ?? 0) % PALETA_PARED.length]));
        tejados.push(new THREE.Color(PALETA_TEJADO[(c.tejado ?? 0) % PALETA_TEJADO.length]));
      }
      instanciar(modelo, matrices, { coloresPorMaterial: { Pared: paredes, Tejado: tejados } });
    }

    // Fuente, gazebo y juegos (una instancia cada uno).
    instanciar('Fuente', [matriz(0, 0, 0, 0, 1)]);
    instanciar('Gazebo', [matriz(-13, 0, 13, 0, 1)]);
    instanciar('Juegos', [matriz(0, 0, 0, 0, 1)]);

    // Árboles del mapa (con variación de giro/escala).
    for (const variante of [0, 1]) {
      const nombre = variante === 0 ? 'ArbolA' : 'ArbolB';
      const arboles = VECINDARIO.filter((c) => c.tipo === 'arbol' && (c.variante ?? 0) === variante);
      const matrices = [];
      const hojas = [];
      const hojasClaro = [];
      const hojasOscuro = [];
      for (const a of arboles) {
        const esc = a.escala ?? 1;
        matrices.push(matriz(a.x, 0, a.z, ca() * Math.PI * 2, esc));
        const h = 0.94 + ca() * 0.12;
        hojas.push(new THREE.Color().setHSL(0.28 + ca() * 0.05, 0.52, 0.42 * h));
        hojasClaro.push(new THREE.Color().setHSL(0.25 + ca() * 0.05, 0.6, 0.5 * h));
        hojasOscuro.push(new THREE.Color().setHSL(0.3 + ca() * 0.04, 0.55, 0.34 * h));
      }
      instanciar(nombre, matrices, {
        coloresPorMaterial: { Hojas: hojas, Hojas_Claro: hojasClaro, Hojas_Oscuro: hojasOscuro },
      });
    }

    // Árboles lejanos tras los setos perimetrales (fondo, sin sombra).
    {
      const matrices = [];
      const paso = 7.5;
      for (let t = -58; t <= 58; t += paso) {
        for (const [x, z] of [[t, -64], [t, 64], [-64, t], [64, t]]) {
          matrices.push(matriz(x + (ca() - 0.5) * 3, 0, z + (ca() - 0.5) * 3, ca() * Math.PI * 2, 1.05 + ca() * 0.55));
        }
      }
      instanciar('ArbolA', matrices, { castShadow: false, receiveShadow: false });
    }

    // Bancos.
    {
      const bancos = VECINDARIO.filter((c) => c.tipo === 'banco');
      const matrices = bancos.map((b) => matriz((b.min[0] + b.max[0]) / 2, 0, (b.min[2] + b.max[2]) / 2, b.giro ?? 0, 1));
      instanciar('Banco', matrices);
    }

    // Farolas.
    {
      const farolas = VECINDARIO.filter((c) => c.tipo === 'farola');
      const matrices = farolas.map((f, i) => matriz(f.x, 0, f.z, i % 2 ? Math.PI : 0, 1));
      instanciar('Farola', matrices);
    }

    // Coches con color por instancia.
    {
      const coches = VECINDARIO.filter((c) => c.tipo === 'coche');
      const matrices = [];
      const colores = [];
      for (const c of coches) {
        matrices.push(matriz((c.min[0] + c.max[0]) / 2, 0, (c.min[2] + c.max[2]) / 2, c.giro ?? 0, 1));
        colores.push(new THREE.Color(c.color ?? 0xf25f5c));
      }
      instanciar('Coche', matrices, { coloresPorMaterial: { Coche_Pintura: colores } });
    }

    // Cápsulas técnicas, barreras, cajas, jardineras y kioscos futuristas.
    {
      const pods = VECINDARIO.filter((c) => c.tipo === 'pod');
      instanciar(
        'Pod',
        pods.map((c) => matriz((c.min[0] + c.max[0]) / 2, 0, (c.min[2] + c.max[2]) / 2, c.giro ?? 0, 1))
      );
      const barreras = VECINDARIO.filter((c) => c.tipo === 'barrera');
      instanciar(
        'Barrera',
        barreras.map((c) => matriz((c.min[0] + c.max[0]) / 2, 0, (c.min[2] + c.max[2]) / 2, c.giro ?? 0, 1))
      );
      const cajas = VECINDARIO.filter((c) => c.tipo === 'cajas');
      instanciar(
        'Cajas',
        cajas.map((c, i) =>
          matriz((c.min[0] + c.max[0]) / 2, 0, (c.min[2] + c.max[2]) / 2, (i % 2) * (Math.PI / 2), 1)
        )
      );
      const jardineras = VECINDARIO.filter((c) => c.tipo === 'jardinera');
      instanciar(
        'Jardinera',
        jardineras.map((c) => matriz((c.min[0] + c.max[0]) / 2, 0, (c.min[2] + c.max[2]) / 2, c.giro ?? 0, 1))
      );
      const kioskos = VECINDARIO.filter((c) => c.tipo === 'kiosko');
      instanciar(
        'Kiosko',
        kioskos.map((c) => matriz((c.min[0] + c.max[0]) / 2, 0, (c.min[2] + c.max[2]) / 2, c.giro ?? 0, 1))
      );
    }

    // Buzones y arbustos decorativos junto a las casas.
    {
      const casas = VECINDARIO.filter((c) => c.tipo === 'casa');
      const matricesBuzon = [];
      const matricesArbusto = [];
      for (const c of casas) {
        const frente = Math.abs(Math.sin(c.giro ?? 0)) > 0.7;
        const cx = (c.min[0] + c.max[0]) / 2;
        const cz = (c.min[2] + c.max[2]) / 2;
        // Buzón a un lado del porche.
        if (frente) {
          const signo = (c.giro ?? 0) > 0 ? -1 : 1;
          const x = c.min[0] - 1.1;
          const z = signo > 0 ? c.min[2] - 1.2 : c.max[2] + 1.2;
          if (Math.abs(x) < 57 && Math.abs(z) < 57) matricesBuzon.push(matriz(x, 0, z, signo > 0 ? 0 : Math.PI, 1));
        } else {
          const signo = Math.sin(c.giro ?? 0) > 0 ? 1 : -1;
          const x = signo > 0 ? c.max[0] + 1.5 : c.min[0] - 1.5;
          const z = c.max[2] + 1.2;
          if (Math.abs(x) < 57 && Math.abs(z) < 57) matricesBuzon.push(matriz(x, 0, z, signo > 0 ? Math.PI / 2 : -Math.PI / 2, 1));
        }
        // Arbustos flanqueando la fachada.
        const mitadW = (c.max[0] - c.min[0]) / 2;
        const mitadD = (c.max[2] - c.min[2]) / 2;
        for (let k = 0; k < 3; k++) {
          const lado = k % 2 === 0 ? -1 : 1;
          let x, z;
          if (frente) {
            x = cx + lado * (mitadW - 1.2 - k * 0.5);
            z = (c.giro ?? 0) > 0 ? c.max[2] + 1.0 : c.min[2] - 1.0;
          } else {
            x = Math.sin(c.giro ?? 0) > 0 ? c.max[0] + 1.0 : c.min[0] - 1.0;
            z = cz + lado * (mitadD - 1.6 - k * 0.5);
          }
          if (Math.abs(x) < 57 && Math.abs(z) < 57) {
            matricesArbusto.push(matriz(x, 0, z, ca() * Math.PI * 2, 0.7 + ca() * 0.35));
          }
        }
      }
      // Arbustos del parque junto a los setos.
      for (const [x, z] of [[-18, -10], [-10, -18], [17, -7], [7, -17], [-17, 8], [8, 17], [18, 12], [-12, 18], [-4, -19], [19, 2]]) {
        matricesArbusto.push(matriz(x, 0, z, ca() * Math.PI * 2, 0.8 + ca() * 0.4));
      }
      instanciar('Buzon', matricesBuzon);
      instanciar('Arbusto', matricesArbusto, {
        coloresPorMaterial: {
          Hojas: matricesArbusto.map(() => new THREE.Color().setHSL(0.27 + ca() * 0.06, 0.52, 0.38 + ca() * 0.12)),
          Hojas_Claro: matricesArbusto.map(() => new THREE.Color().setHSL(0.25 + ca() * 0.05, 0.55, 0.48 + ca() * 0.1)),
          Hojas_Oscuro: matricesArbusto.map(() => new THREE.Color().setHSL(0.3 + ca() * 0.04, 0.5, 0.32 + ca() * 0.08)),
        },
      });
    }
  }

  // Respaldo si el GLB no estuviera disponible: cajas simples con los colores
  // del mapa para que el vecindario siga siendo jugable.
  function construirRespaldo() {
    const dummy = new THREE.Object3D();
    const muros = VECINDARIO.filter((c) => c.tipo === 'casa');
    {
      for (const c of muros) {
        const w = c.max[0] - c.min[0];
        const h = c.max[1] - c.min[1];
        const d = c.max[2] - c.min[2];
        const pared = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ color: PALETA_PARED[(c.pared ?? 0) % PALETA_PARED.length], roughness: 0.88 })
        );
        pared.position.set((c.min[0] + c.max[0]) / 2, h / 2, (c.min[2] + c.max[2]) / 2);
        pared.castShadow = true;
        pared.receiveShadow = true;
        grupo.add(pared);
        const techo = new THREE.Mesh(
          new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.8, 4),
          new THREE.MeshStandardMaterial({ color: PALETA_TEJADO[(c.tejado ?? 0) % PALETA_TEJADO.length], roughness: 0.9 })
        );
        techo.position.set(pared.position.x, h + 1.4, pared.position.z);
        techo.rotation.y = Math.PI / 4;
        techo.castShadow = true;
        grupo.add(techo);
      }
      const troncos = VECINDARIO.filter((c) => c.tipo === 'arbol');
      const matricesT = [];
      const matricesC = [];
      for (const a of troncos) {
        dummy.position.set(a.x, 1.4 * (a.escala ?? 1), a.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.5 * (a.escala ?? 1), 2.8 * (a.escala ?? 1), 0.5 * (a.escala ?? 1));
        dummy.updateMatrix();
        matricesT.push(dummy.matrix.clone());
        dummy.position.set(a.x, 4.0 * (a.escala ?? 1), a.z);
        dummy.scale.setScalar(2.0 * (a.escala ?? 1));
        dummy.updateMatrix();
        matricesC.push(dummy.matrix.clone());
      }
      const loteT = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), mats.Tronco, matricesT.length);
      matricesT.forEach((m, i) => loteT.setMatrixAt(i, m));
      loteT.castShadow = true;
      grupo.add(loteT);
      const loteC = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mats.Hojas, matricesC.length);
      matricesC.forEach((m, i) => loteC.setMatrixAt(i, m));
      loteC.castShadow = true;
      grupo.add(loteC);
    }
  }

  const cargarGLB = () => {
    const cargador = new GLTFLoader();
    cargador.load(
      import.meta.env.BASE_URL + 'modelos/vecindario/vecindario.glb',
      (gltf) => {
        plantillasGLB = extraerPlantillas(gltf);
        materialesGLB = mats;
        construirDesdeBlender();
      },
      undefined,
      (error) => {
        console.warn('No se pudo cargar el GLB del vecindario; usando respaldo simple.', error);
        construirRespaldo();
      }
    );
  };
  cargarGLB();

  // --- Animación y calidad ----------------------------------------------------
  let tiempo = 0;
  function aplicarCalidad(calidadId) {
    presetActual = presetCalidad(calidadId);
    const tam = presetActual.sombra;
    if (sol.shadow.mapSize.x !== tam) {
      sol.shadow.mapSize.set(tam, tam);
      if (sol.shadow.map) {
        sol.shadow.map.dispose();
        sol.shadow.map = null;
      }
    }
    const completa = presetActual.vegetacionCompleta !== false;
    for (const entrada of animados.lotesBaja) {
      if (entrada.lote?.isInstancedMesh) {
        entrada.lote.count = Math.max(1, Math.floor(entrada.total * (completa ? 1 : entrada.fraccion)));
      }
    }
    return presetActual.id;
  }

  function actualizar(dt) {
    tiempo += dt;
    animados.uniformeViento.value = tiempo;
    animados.uniformeAgua.value = tiempo;
    animados.uniformeParticulas.value = tiempo;
    if (puntosFuente) puntosFuente.material.uniforms.uPixel.value = window.innerHeight * 1.1;
    if (puntosPetalos) puntosPetalos.material.uniforms.uPixel.value = window.innerHeight * 1.1;
    // Pequeño vaivén del agua (reflejo vivo sin coste).
    aguaMat.roughness = 0.07 + Math.sin(tiempo * 1.3) * 0.015;
  }

  aplicarCalidad(calidad);

  return { grupo, actualizar, aplicarCalidad };
}
