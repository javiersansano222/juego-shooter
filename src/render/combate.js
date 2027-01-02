import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  crearPersonaje,
  animarPersonaje,
  animarMuertePersonaje,
  dispararPersonaje,
} from './personaje.js';
import { texturaGlow } from './texturas.js';
import { obtenerCamuflaje } from '../logic/progresion.js';

// Efectos de combate: avatares, trazadoras, fogonazos, chispas de impacto y un
// sistema de gore detallado: chorros arteriales, niebla de sangre, gotas con
// estela, salpicaduras y charcos húmedos persistentes, despojos orgánicos
// (músculo, órganos, intestinos, hueso, cráneo, grasa) y restos del implante.

// --- Utilidades de generación procedural ------------------------------------
function prngGore(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvasGore(w, h, pintar, color = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  pintar(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function trazarBlob(ctx, cx, cy, rx, ry, rnd, n = 20, irregularidad = 0.28) {
  const pts = [];
  const fase = rnd() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + irregularidad * Math.sin(a * 2 + fase) + irregularidad * 0.6 * Math.cos(a * 3 - fase * 1.7) + (rnd() - 0.5) * 0.16;
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  ctx.beginPath();
  ctx.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  ctx.closePath();
}

function texturaGota(tipo) {
  return canvasGore(64, 64, (ctx) => {
    if (tipo === 0) {
      // Gota gruesa con brillo.
      const g = ctx.createRadialGradient(28, 24, 2, 32, 34, 27);
      g.addColorStop(0, 'rgba(228,46,38,0.96)');
      g.addColorStop(0.32, 'rgba(165,16,20,0.98)');
      g.addColorStop(0.78, 'rgba(94,6,11,0.94)');
      g.addColorStop(1, 'rgba(54,2,5,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(32, 35, 16, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,176,154,0.48)';
      ctx.beginPath();
      ctx.ellipse(26, 24, 3.6, 8, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (tipo === 1) {
      // Gota estirada con estela (salpicadura rápida).
      const g = ctx.createLinearGradient(32, 2, 32, 62);
      g.addColorStop(0, 'rgba(66,4,8,0)');
      g.addColorStop(0.24, 'rgba(120,10,14,0.72)');
      g.addColorStop(0.72, 'rgba(182,22,22,0.95)');
      g.addColorStop(1, 'rgba(78,4,8,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(32, 32, 7, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(232,60,46,0.86)';
      ctx.beginPath();
      ctx.ellipse(32, 48, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,180,160,0.35)';
      ctx.beginPath();
      ctx.ellipse(29, 45, 2.5, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Gota fina / gotícula.
      const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 21);
      g.addColorStop(0, 'rgba(218,42,36,0.98)');
      g.addColorStop(0.58, 'rgba(142,13,17,0.94)');
      g.addColorStop(1, 'rgba(70,4,8,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(32, 32, 19, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function texturaRocio() {
  return canvasGore(128, 128, (ctx) => {
    const rnd = prngGore(313);
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) {
      const x = 40 + rnd() * 48;
      const y = 40 + rnd() * 48;
      const r = 18 + rnd() * 26;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(92,7,10,0.42)');
      g.addColorStop(0.5, 'rgba(66,4,7,0.26)');
      g.addColorStop(1, 'rgba(36,2,4,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(126,12,14,${0.2 + rnd() * 0.3})`;
      ctx.beginPath();
      ctx.arc(24 + rnd() * 80, 24 + rnd() * 80, 0.8 + rnd() * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function texturaCharco(semilla) {
  return canvasGore(256, 256, (ctx) => {
    const rnd = prngGore(semilla);
    // Charco principal con lóbulos irregulares.
    const g = ctx.createRadialGradient(118, 112, 10, 128, 128, 118);
    g.addColorStop(0, 'rgba(104,9,13,0.97)');
    g.addColorStop(0.4, 'rgba(80,6,10,0.97)');
    g.addColorStop(0.75, 'rgba(50,3,6,0.94)');
    g.addColorStop(1, 'rgba(28,1,3,0)');
    ctx.fillStyle = g;
    trazarBlob(ctx, 128, 128, 94, 86, rnd, 26, 0.22);
    ctx.fill();
    // Lóbulos satélite que funden el borde con el asfalto.
    const lobulos = 14;
    for (let i = 0; i < lobulos; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 48 + rnd() * 46;
      const x = 128 + Math.cos(a) * d;
      const y = 128 + Math.sin(a) * d * 0.88;
      const rx = 16 + rnd() * 26;
      const ry = 12 + rnd() * 20;
      const gl = ctx.createRadialGradient(x - rx * 0.2, y - ry * 0.2, 1, x, y, Math.max(rx, ry));
      gl.addColorStop(0, 'rgba(76,6,10,0.9)');
      gl.addColorStop(0.65, 'rgba(44,3,6,0.82)');
      gl.addColorStop(1, 'rgba(22,1,2,0)');
      ctx.fillStyle = gl;
      trazarBlob(ctx, x, y, rx, ry, rnd, 14, 0.25);
      ctx.fill();
    }
    // Coágulos más oscuros y vetas.
    for (let i = 0; i < 12; i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * 66;
      ctx.fillStyle = `rgba(22,1,2,${0.24 + rnd() * 0.26})`;
      trazarBlob(ctx, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.85, 6 + rnd() * 16, 4 + rnd() * 10, rnd, 10, 0.3);
      ctx.fill();
    }
    // Brillos húmedos suaves (el clearcoat del material añade el reflejo real).
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const x = 80 + rnd() * 96;
      const y = 74 + rnd() * 74;
      const gb = ctx.createRadialGradient(x, y, 0, x, y, 18 + rnd() * 22);
      gb.addColorStop(0, 'rgba(130,38,32,0.12)');
      gb.addColorStop(1, 'rgba(90,14,14,0)');
      ctx.fillStyle = gb;
      ctx.beginPath();
      ctx.ellipse(x, y, 26, 12, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // Salpicaduras finas alrededor.
    for (let i = 0; i < 52; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 74 + rnd() * 50;
      const x = 128 + Math.cos(a) * d;
      const y = 128 + Math.sin(a) * d * 0.94;
      if (x < 6 || x > 250 || y < 6 || y > 250) continue;
      ctx.fillStyle = `rgba(70,5,8,${0.35 + rnd() * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + rnd() * 4.2, 0.8 + rnd() * 3, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function texturaSalpicadura(semilla) {
  return canvasGore(256, 256, (ctx) => {
    const rnd = prngGore(semilla);
    const cx = 128 + (rnd() - 0.5) * 14;
    const cy = 128 + (rnd() - 0.5) * 14;
    const rojo = (a) => `rgba(${Math.round(66 + rnd() * 28)},${Math.round(5 + rnd() * 6)},${Math.round(8 + rnd() * 5)},${a})`;
    // Mancha central.
    const g = ctx.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, 46);
    g.addColorStop(0, rojo(0.96));
    g.addColorStop(0.6, rojo(0.92));
    g.addColorStop(1, rojo(0.72));
    ctx.fillStyle = g;
    trazarBlob(ctx, cx, cy, 34 + rnd() * 12, 30 + rnd() * 10, rnd, 20, 0.34);
    ctx.fill();
    // Chorros radiales (cast-off) con gotas en el extremo.
    const radios = 16 + Math.floor(rnd() * 8);
    for (let i = 0; i < radios; i++) {
      const a = (i / radios) * Math.PI * 2 + (rnd() - 0.5) * 0.42;
      const largo = 24 + rnd() * 78;
      const w0 = 4 + rnd() * 7;
      const x0 = cx + Math.cos(a) * 18;
      const y0 = cy + Math.sin(a) * 18;
      const x1 = cx + Math.cos(a) * largo;
      const y1 = cy + Math.sin(a) * largo;
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      ctx.fillStyle = rojo(0.78);
      ctx.beginPath();
      ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
      ctx.quadraticCurveTo(
        (x0 + x1) / 2 + nx * w0 * 0.45,
        (y0 + y1) / 2 + ny * w0 * 0.45,
        x1, y1
      );
      ctx.quadraticCurveTo(
        (x0 + x1) / 2 - nx * w0 * 0.3,
        (y0 + y1) / 2 - ny * w0 * 0.3,
        x0 - nx * w0, y0 - ny * w0
      );
      ctx.closePath();
      ctx.fill();
      // Gota terminal y satélites del chorro.
      const rg = 1.6 + rnd() * 4.4;
      ctx.fillStyle = rojo(0.85);
      ctx.beginPath();
      ctx.ellipse(x1 + Math.cos(a) * rg, y1 + Math.sin(a) * rg, rg, rg * 0.7, a, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 0; k < 2; k++) {
        const t = 0.45 + rnd() * 0.62;
        const ox = Math.cos(a) * largo * t + (rnd() - 0.5) * 16;
        const oy = Math.sin(a) * largo * t + (rnd() - 0.5) * 16;
        ctx.fillStyle = rojo(0.6 + rnd() * 0.3);
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 0.8 + rnd() * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Salpicaduras finas.
    for (let i = 0; i < 42; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 30 + rnd() * 88;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      if (x < 3 || x > 253 || y < 3 || y > 253) continue;
      ctx.fillStyle = rojo(0.35 + rnd() * 0.5);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.8 + rnd() * 3.4, 0.6 + rnd() * 2.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// Geometrías orgánicas irregulares (radio unidad) para los despojos.
function geometriaLumpia(detalle, semilla, escala = [1, 1, 1], amplitud = 0.26) {
  let geo = new THREE.IcosahedronGeometry(1, detalle);
  geo = mergeVertices(geo, 0.0004);
  const pos = geo.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const ruido =
      Math.sin(v.x * 4.7 + semilla) * 0.5 +
      Math.cos(v.y * 5.9 + semilla * 1.7) * 0.35 +
      Math.sin(v.z * 6.8 + semilla * 0.6) * 0.35 +
      Math.sin((v.x + v.y + v.z) * 8.3 + semilla * 2.1) * 0.25;
    const f = 1 + ruido * amplitud;
    pos.setXYZ(i, pos.getX(i) * f * escala[0], pos.getY(i) * f * escala[1], pos.getZ(i) * f * escala[2]);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function geometriaHueso(semilla, largo = 1, radio = 0.06) {
  let geo = new THREE.CylinderGeometry(radio * 0.82, radio, largo, 7, 5);
  geo = mergeVertices(geo, 0.0004);
  const pos = geo.getAttribute('position');
  const rnd = prngGore(semilla);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = y / (largo * 0.5);
    // Estrangulamiento en la diáfisis y ensanchamiento en los extremos.
    const perfil = 1 + 0.55 * Math.abs(k) * Math.abs(k) - 0.18 * Math.cos(k * Math.PI);
    const jag = 1 + (rnd() - 0.5) * 0.34;
    pos.setXYZ(i, pos.getX(i) * perfil * jag + Math.sin(k * 2.1 + semilla) * 0.012, y, pos.getZ(i) * perfil * jag);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function geometriaCostilla(semilla) {
  const geo = new THREE.TorusGeometry(0.46, 0.055, 6, 14, Math.PI * 0.92);
  const rnd = prngGore(semilla);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const j = 1 + (rnd() - 0.5) * 0.16;
    pos.setXYZ(i, pos.getX(i) * j, pos.getY(i) * (0.96 + (rnd() - 0.5) * 0.1), pos.getZ(i) * j);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function geometriaCraneo(semilla) {
  const geo = new THREE.SphereGeometry(0.42, 10, 7, 0, Math.PI * 1.15, 0.15, Math.PI * 0.55);
  const rnd = prngGore(semilla);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const j = 1 + (rnd() - 0.5) * 0.24;
    pos.setXYZ(i, pos.getX(i) * j, pos.getY(i) * j * 0.88, pos.getZ(i) * j);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// Lote de billboards instanciados: cientos de partículas (gotas, niebla,
// chispas) se dibujan en una sola llamada de dibujo con un shader ligero.
// Cada instancia lleva posición, color, tamaño, giro y opacidad propios.
function crearLoteBillboard({ max, textura, atlas = false, blending = THREE.NormalBlending, orden = 4 }) {
  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('uv', base.getAttribute('uv'));
  const aPos = new Float32Array(max * 3);
  const aColor = new Float32Array(max * 3);
  const aDatos = new Float32Array(max * 4);
  const aCelda = atlas ? new Float32Array(max) : null;
  const iPos = new THREE.InstancedBufferAttribute(aPos, 3);
  const iColor = new THREE.InstancedBufferAttribute(aColor, 3);
  const iDatos = new THREE.InstancedBufferAttribute(aDatos, 4);
  iPos.setUsage(THREE.DynamicDrawUsage);
  iColor.setUsage(THREE.DynamicDrawUsage);
  iDatos.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPos', iPos);
  geo.setAttribute('aColor', iColor);
  geo.setAttribute('aDatos', iDatos);
  let iCelda = null;
  if (aCelda) {
    iCelda = new THREE.InstancedBufferAttribute(aCelda, 1);
    iCelda.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCelda', iCelda);
  }
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: { uMapa: { value: textura } },
    defines: atlas ? { USAR_ATLAS: 1 } : {},
    vertexShader: `
      attribute vec3 aPos;
      attribute vec3 aColor;
      attribute vec4 aDatos;
      #ifdef USAR_ATLAS
      attribute float aCelda;
      varying float vCelda;
      #endif
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlfa;
      void main() {
        vec4 mv = viewMatrix * vec4(aPos, 1.0);
        float c = cos(aDatos.z);
        float s = sin(aDatos.z);
        vec2 p = position.xy * aDatos.xy;
        mv.xy += vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        gl_Position = projectionMatrix * mv;
        vUv = uv;
        vColor = aColor;
        vAlfa = aDatos.w;
        #ifdef USAR_ATLAS
        vCelda = aCelda;
        #endif
      }`,
    fragmentShader: `
      uniform sampler2D uMapa;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlfa;
      #ifdef USAR_ATLAS
      varying float vCelda;
      #endif
      void main() {
        vec2 uv = vUv;
        #ifdef USAR_ATLAS
        vec2 off = vec2(mod(vCelda, 2.0), 1.0 - floor(vCelda * 0.5)) * 0.5;
        uv = off + vUv * 0.5;
        #endif
        vec4 t = texture2D(uMapa, uv);
        float a = t.a * vAlfa;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor * t.rgb, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending,
  });
  const malla = new THREE.Mesh(geo, material);
  malla.frustumCulled = false;
  malla.renderOrder = orden;
  malla.matrixAutoUpdate = false;
  let n = 0;
  return {
    malla,
    inicio() {
      n = 0;
    },
    push(x, y, z, r, g, b, ancho, alto, rot, alfa, celda = 0) {
      if (n >= max) return;
      const i = n;
      n += 1;
      aPos[i * 3] = x;
      aPos[i * 3 + 1] = y;
      aPos[i * 3 + 2] = z;
      aColor[i * 3] = r;
      aColor[i * 3 + 1] = g;
      aColor[i * 3 + 2] = b;
      aDatos[i * 4] = ancho;
      aDatos[i * 4 + 1] = alto;
      aDatos[i * 4 + 2] = rot;
      aDatos[i * 4 + 3] = alfa;
      if (aCelda) aCelda[i] = celda;
    },
    fin() {
      geo.instanceCount = n;
      iPos.needsUpdate = true;
      iColor.needsUpdate = true;
      iDatos.needsUpdate = true;
      if (iCelda) iCelda.needsUpdate = true;
    },
  };
}

export function crearCombate(escena) {
  const grupoBots = new THREE.Group();
  const grupoBalas = new THREE.Group();
  const grupoChispas = new THREE.Group();
  const grupoSangre = new THREE.Group();
  const grupoRocio = new THREE.Group();
  const grupoCharcos = new THREE.Group();
  const grupoDespojos = new THREE.Group();
  escena.add(grupoBots, grupoBalas, grupoChispas, grupoSangre, grupoRocio, grupoCharcos, grupoDespojos);

  const mallasBots = new Map();
  const muertesBots = new Map();
  const balas = [];
  const chispas = [];
  const gotas = [];
  const rocios = [];
  const charcos = [[], [], []];
  const salpicaduras = [[], [], []];
  const despojos = [];
  const programados = [];

  const texBala = texturaGlow('rgba(255,255,255,1)', 'rgba(120,240,255,0)');
  const texChispa = texturaGlow('rgba(255,246,200,1)', 'rgba(255,90,20,0)');
  const texGota = [texturaGota(0), texturaGota(1), texturaGota(2)];
  const texRocio = texturaRocio();
  const texCharco = [texturaCharco(11), texturaCharco(29), texturaCharco(53)];
  const texSalpicadura = [texturaSalpicadura(7), texturaSalpicadura(19), texturaSalpicadura(41)];
  const materiasCharco = texCharco.map(
    (map) =>
      new THREE.MeshPhysicalMaterial({
        map,
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        roughness: 0.15,
        metalness: 0.0,
        clearcoat: 0.72,
        clearcoatRoughness: 0.08,
        envMapIntensity: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        side: THREE.DoubleSide,
      })
  );
  const materiasSalpicadura = texSalpicadura.map(
    (map) =>
      new THREE.MeshPhysicalMaterial({
        map,
        color: 0xffffff,
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
        roughness: 0.28,
        metalness: 0.0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
        envMapIntensity: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: THREE.DoubleSide,
      })
  );

  // Materiales orgánicos.
  const matCarne = [0x5c0d12, 0x49080d, 0x6a1418].map(
    (color) =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.34,
        metalness: 0.0,
        clearcoat: 0.58,
        clearcoatRoughness: 0.2,
        envMapIntensity: 0.5,
      })
  );
  const matOrgano = [0x6c1c22, 0x56141b, 0x7a2e34].map(
    (color) =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.28,
        metalness: 0.0,
        clearcoat: 0.68,
        clearcoatRoughness: 0.16,
        envMapIntensity: 0.55,
      })
  );
  const matGrasa = new THREE.MeshPhysicalMaterial({
    color: 0xa98552,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.45,
  });
  const matHueso = [0xc9bca3, 0xb3a489].map(
    (color) =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.62,
        metalness: 0.0,
        clearcoat: 0.1,
        clearcoatRoughness: 0.55,
        envMapIntensity: 0.45,
      })
  );
  const matImplante = new THREE.MeshPhysicalMaterial({
    color: 0x4a525f,
    roughness: 0.4,
    metalness: 0.84,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    emissive: 0x0e2a30,
    emissiveIntensity: 0.4,
  });
  const matImplanteOscuro = new THREE.MeshPhysicalMaterial({
    color: 0x252b34,
    roughness: 0.5,
    metalness: 0.7,
    clearcoat: 0.15,
    clearcoatRoughness: 0.4,
  });

  // Geometrías de despojos.
  const geosCarne = [
    geometriaLumpia(1, 1.3),
    geometriaLumpia(1, 4.7, [1, 0.78, 1.1]),
    geometriaLumpia(1, 8.2, [0.85, 1.2, 0.92]),
    geometriaLumpia(1, 12.9, [1.15, 0.72, 0.9]),
  ];
  const geosOrgano = [
    geometriaLumpia(1, 21.4, [1.05, 0.62, 0.78], 0.2),
    geometriaLumpia(1, 27.8, [0.72, 0.88, 0.66], 0.18),
    geometriaLumpia(1, 33.1, [1.15, 0.55, 0.85], 0.16),
  ];
  const geosSesos = [
    geometriaLumpia(1, 51.2, [1, 0.85, 1.05], 0.34),
    geometriaLumpia(1, 57.9, [0.82, 0.76, 0.9], 0.36),
  ];
  const geoIntestino = [
    new THREE.TorusGeometry(0.62, 0.19, 7, 14, Math.PI * 1.55),
    new THREE.TorusGeometry(0.72, 0.16, 7, 12, Math.PI * 1.25),
  ];
  const geosHueso = [geometriaHueso(3, 1.55, 0.075), geometriaHueso(9, 1.1, 0.06), geometriaHueso(17, 0.7, 0.09)];
  const geoCostilla = geometriaCostilla(23);
  const geoCraneo = [geometriaCraneo(5), geometriaCraneo(15)];
  const geoImplante = [
    new THREE.BoxGeometry(0.14, 0.06, 0.18),
    new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8),
    new THREE.BoxGeometry(0.09, 0.035, 0.11),
  ];
  const geoGrasa = geometriaLumpia(1, 41.3, [1, 0.7, 0.9], 0.2);

  const geoCharco = new THREE.PlaneGeometry(1, 1);
  geoCharco.rotateX(-Math.PI / 2);
  const geoSalpicadura = new THREE.PlaneGeometry(1, 1);
  geoSalpicadura.rotateX(-Math.PI / 2);

  const geoBala = new THREE.BoxGeometry(0.12, 0.12, 2.5);
  const geoTraza = new THREE.CylinderGeometry(0.042, 0.042, 4.8, 7, 1, true);
  geoTraza.rotateX(Math.PI / 2);
  const ejeZ = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const _v = new THREE.Vector3();
  const _ejeArriba = new THREE.Vector3(0, 1, 0);
  const _bocaFusil = new THREE.Vector3();

  const COLOR_PROPIO = new THREE.Color(0x8ffcff);
  const COLOR_RIVAL = new THREE.Color(0xff7a5c);
  const COLOR_NUCLEO = new THREE.Color(0xffffff);
  const COLOR_SANGRE = new THREE.Color(0x7a0d12);
  const COLOR_SANGRE_OSCURA = new THREE.Color(0x4a0509);

  const MAX_GOTAS = 340;
  const MAX_ROCIOS = 110;
  const MAX_CHISPAS = 240;
  const MAX_CHARCOS = 26;
  const MAX_SALPICADURAS = 96;
  const MAX_DESPOJOS = 76;
  const DURACION_MUERTE = 1.3;
  let cursorDespojo = 0;
  let cursorGota = 0;
  let cursorRocio = 0;
  let cursorChispa = 0;

  // --- Lotes instanciados de partículas y manchas --------------------------
  // Atlas 2x2 con las tres gotas (gruesa, estela y fina).
  const atlasGotas = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 3; i++) {
      ctx.drawImage(texGota[i].image, (i % 2) * 64, Math.floor(i / 2) * 64, 64, 64);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  })();
  const loteGotas = crearLoteBillboard({ max: MAX_GOTAS, textura: atlasGotas, atlas: true, orden: 5 });
  grupoSangre.add(loteGotas.malla);
  const loteRocio = crearLoteBillboard({ max: MAX_ROCIOS, textura: texRocio, orden: 4 });
  grupoRocio.add(loteRocio.malla);
  const loteChispas = crearLoteBillboard({
    max: MAX_CHISPAS,
    textura: texChispa,
    blending: THREE.AdditiveBlending,
    orden: 6,
  });
  grupoChispas.add(loteChispas.malla);

  // Charcos y salpicaduras: un InstancedMesh por patrón (3 + 3 llamadas en
  // total, frente a una malla y un material clonado por mancha).
  const _matrizSuelo = new THREE.Matrix4();
  const _posSuelo = new THREE.Vector3();
  const _cuatSuelo = new THREE.Quaternion();
  const _escalaSuelo = new THREE.Vector3();
  const _eulerSuelo = new THREE.Euler();
  const _matrizCero = new THREE.Matrix4().makeScale(0, 0, 0);
  function crearLoteSuelo(geometria, material, max, orden) {
    const malla = new THREE.InstancedMesh(geometria, material, max);
    malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malla.frustumCulled = false;
    malla.renderOrder = orden;
    malla.castShadow = false;
    malla.receiveShadow = false;
    for (let i = 0; i < max; i++) malla.setMatrixAt(i, _matrizCero);
    malla.instanceMatrix.needsUpdate = true;
    return malla;
  }
  const lotesCharco = materiasCharco.map((mat, i) => {
    const malla = crearLoteSuelo(geoCharco, mat, MAX_CHARCOS, 2);
    grupoCharcos.add(malla);
    return { malla, sucio: false, activos: 0 };
  });
  const lotesSalpicadura = materiasSalpicadura.map((mat, i) => {
    const malla = crearLoteSuelo(geoSalpicadura, mat, MAX_SALPICADURAS, 3);
    grupoCharcos.add(malla);
    return { malla, sucio: false, activos: 0 };
  });

  function acentoDeBot(bot) {
    if (bot?.acento != null) return bot.acento;
    if (bot?.camuflaje) return obtenerCamuflaje(bot.camuflaje).acento;
    return 0x8ffcff;
  }

  function crearMallaBot(bot) {
    const esRival = bot.nombre === 'Trueno';
    const camo = bot.camuflaje ? obtenerCamuflaje(bot.camuflaje) : null;
    const color = camo?.color ?? bot.color ?? (esRival ? 0xd85a48 : 0x2ec4d6);
    const acento =
      bot.acentoEquipo ?? camo?.acento ?? bot.acento ?? (esRival ? 0xffd166 : 0x8ffcff);
    const malla = crearPersonaje({
      color,
      acento,
      secundario: camo?.secundario ?? null,
      patron: camo?.patron ?? 'liso',
      clase: bot.clase ?? 'asalto',
      nombre: bot.nombre,
      etiqueta: String(bot.id).startsWith('remoto-') || esRival,
      escala: 1,
      arma: true,
    });
    malla.rotation.order = 'YXZ';
    return malla;
  }

  function obtenerBala(i) {
    while (balas.length <= i) {
      const malla = new THREE.Mesh(
        geoBala,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      function crearGlow(escala, opacidad) {
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: texBala,
            color: 0x9ffcff,
            transparent: true,
            opacity: opacidad,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          })
        );
        glow.scale.set(escala, escala, 1);
        return glow;
      }
      const glow = crearGlow(1.7, 1);
      const halo = crearGlow(3.4, 0.3);
      const cola1 = crearGlow(1.05, 0.75);
      const cola2 = crearGlow(0.6, 0.45);
      const traza = new THREE.Mesh(
        geoTraza,
        new THREE.MeshBasicMaterial({
          color: 0x9ffcff,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      malla.visible = false;
      glow.visible = false;
      halo.visible = false;
      cola1.visible = false;
      cola2.visible = false;
      traza.visible = false;
      grupoBalas.add(malla, glow, halo, cola1, cola2, traza);
      balas.push({ malla, glow, halo, cola1, cola2, traza, color: null });
    }
    return balas[i];
  }

  // Partículas aditivas (chispas, fogonazos y destellos) en un solo lote.
  function obtenerChispa() {
    let c = chispas.find((x) => x.vida <= 0);
    if (c) return c;
    if (chispas.length >= MAX_CHISPAS) {
      c = chispas[cursorChispa % chispas.length];
      cursorChispa = (cursorChispa + 1) % chispas.length;
      return c;
    }
    c = {
      vida: 0, vidaMax: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      escala: 0.2, crece: 0, gravedad: 16, r: 1, g: 1, b: 1, opacidad: 1, rot: 0,
    };
    chispas.push(c);
    return c;
  }

  // -------------------------------------------------------------------------
  // Gotas de sangre (3 tipos en el atlas: gruesa, estela y fina)
  // -------------------------------------------------------------------------
  function obtenerGota() {
    let g = null;
    for (let n = 0; n < gotas.length; n++) {
      const idx = (cursorGota + n) % gotas.length;
      if (gotas[idx].vida <= 0) {
        g = gotas[idx];
        cursorGota = idx + 1;
        break;
      }
    }
    if (!g) {
      if (gotas.length >= MAX_GOTAS) {
        g = gotas[cursorGota % gotas.length];
        cursorGota += 1;
      } else {
        const tipo = gotas.length % 5;
        g = {
          vida: 0, vidaMax: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, escala: 0.1,
          ancho: 0.1, alto: 0.1, suelo: 0, pegada: false, tipo: tipo < 2 ? 0 : tipo < 4 ? 1 : 2,
          giro: 0, rot: 0, r: 0.35, g: 0.02, b: 0.02, alfa: 0.97,
        };
        gotas.push(g);
        cursorGota = gotas.length;
      }
    }
    return g;
  }

  const _colorGota = new THREE.Color();
  const _colorRocio = new THREE.Color();

  function dispararGota(x, y, z, vx, vy, vz, escala, suelo, opciones = {}) {
    const g = obtenerGota();
    g.vida = (opciones.vida ?? 1.25) + Math.random() * 0.85;
    g.vidaMax = g.vida;
    g.vx = vx;
    g.vy = vy;
    g.vz = vz;
    g.escala = escala;
    g.ancho = escala;
    g.alto = escala;
    g.suelo = suelo;
    g.pegada = false;
    g.giro = Math.random() * Math.PI * 2;
    g.rot = g.giro;
    g.x = x;
    g.y = y;
    g.z = z;
    const col = _colorGota.copy(COLOR_SANGRE).offsetHSL(
      (Math.random() - 0.5) * 0.025,
      0.04 + Math.random() * 0.12,
      (Math.random() - 0.5) * 0.1 - 0.05
    );
    g.r = col.r;
    g.g = col.g;
    g.b = col.b;
    g.alfa = 0.97;
    return g;
  }

  function obtenerRocio() {
    let r = null;
    for (let n = 0; n < rocios.length; n++) {
      const idx = (cursorRocio + n) % rocios.length;
      if (rocios[idx].vida <= 0) {
        r = rocios[idx];
        cursorRocio = idx + 1;
        break;
      }
    }
    if (!r) {
      if (rocios.length >= MAX_ROCIOS) {
        r = rocios[cursorRocio % rocios.length];
        cursorRocio += 1;
      } else {
        r = {
          vida: 0, vidaMax: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
          escala: 0.3, escalaMax: 0.9, giro: 0, rot: 0, r: 0.2, g: 0.01, b: 0.01,
        };
        rocios.push(r);
        cursorRocio = rocios.length;
      }
    }
    return r;
  }

  function emitirRocio(x, y, z, dx, dy, dz, cantidad, fuerza, escalaBase = 0.3) {
    for (let i = 0; i < cantidad; i++) {
      const r = obtenerRocio();
      r.vida = 0.55 + Math.random() * 0.85;
      r.vidaMax = r.vida;
      const vel = (0.7 + Math.random() * 1.7) * fuerza;
      const disp = 0.55 + Math.random() * 0.75;
      r.vx = dx * vel + (Math.random() - 0.5) * disp * 2.2;
      r.vy = dy * vel + (Math.random() - 0.2) * disp * 1.4;
      r.vz = dz * vel + (Math.random() - 0.5) * disp * 2.2;
      r.escala = escalaBase * (0.65 + Math.random() * 0.8);
      r.escalaMax = r.escala * (2.4 + Math.random() * 1.8);
      r.giro = Math.random() * Math.PI * 2;
      r.rot = r.giro;
      r.x = x + (Math.random() - 0.5) * 0.12;
      r.y = y + (Math.random() - 0.5) * 0.14;
      r.z = z + (Math.random() - 0.5) * 0.12;
      const col = _colorRocio.copy(COLOR_SANGRE_OSCURA).offsetHSL(0.015, 0.06, (Math.random() - 0.5) * 0.05);
      r.r = col.r;
      r.g = col.g;
      r.b = col.b;
    }
  }

  // -------------------------------------------------------------------------
  // Charcos y salpicaduras persistentes en el suelo
  // -------------------------------------------------------------------------
  function obtenerCharco(patron) {
    const lista = charcos[patron];
    let c = null;
    for (let i = 0; i < lista.length; i++) {
      if (lista[i].vida <= 0) {
        c = lista[i];
        break;
      }
    }
    if (!c) {
      if (lista.length < MAX_CHARCOS) {
        c = {
          patron, slot: lista.length, vida: 0, vidaMax: 1, escala: 1, crece: 0,
          retardo: 0, opacidad: 0.9, x: 0, y: 0, z: 0, rot: 0, visible: false,
          factor: 0, pintado: false,
        };
        lista.push(c);
      } else {
        c = lista[0];
        for (const e of lista) if (e.vida < c.vida) c = e;
      }
    }
    return c;
  }

  function ponerCharco(x, sueloY, z, tamano = 1, opciones = {}) {
    const patron = ((opciones.tex ?? Math.floor(Math.random() * 3)) % 3 + 3) % 3;
    const c = obtenerCharco(patron);
    c.vida = opciones.vida ?? 46 + Math.random() * 30;
    c.vidaMax = c.vida;
    c.x = x + (Math.random() - 0.5) * 0.22;
    c.y = sueloY + 0.026 + Math.random() * 0.006;
    c.z = z + (Math.random() - 0.5) * 0.22;
    c.rot = Math.random() * Math.PI * 2;
    c.escala = tamano * (0.85 + Math.random() * 0.55);
    c.crece = opciones.crecer ?? 2.4;
    c.retardo = opciones.retardo ?? 0;
    c.opacidad = opciones.opacidad ?? 0.9;
    c.visible = c.retardo <= 0;
    c.factor = 0.02;
    c.pintado = false;
    return c;
  }

  function obtenerSalpicadura(patron) {
    const lista = salpicaduras[patron];
    let s = null;
    for (let i = 0; i < lista.length; i++) {
      if (lista[i].vida <= 0) {
        s = lista[i];
        break;
      }
    }
    if (!s) {
      if (lista.length < MAX_SALPICADURAS) {
        s = {
          patron, slot: lista.length, vida: 0, vidaMax: 1, escala: 0.5, retardo: 0,
          crece: 0.28, opacidad: 0.9, x: 0, y: 0, z: 0, rot: 0, visible: false,
          factor: 0, pintado: false,
        };
        lista.push(s);
      } else {
        s = lista[0];
        for (const e of lista) if (e.vida < s.vida) s = e;
      }
    }
    return s;
  }

  function ponerSalpicadura(x, sueloY, z, tamano = 1, opciones = {}) {
    const patron = ((opciones.tex ?? Math.floor(Math.random() * 3)) % 3 + 3) % 3;
    const s = obtenerSalpicadura(patron);
    s.vida = opciones.vida ?? 24 + Math.random() * 20;
    s.vidaMax = s.vida;
    s.x = x;
    s.y = sueloY + 0.018 + Math.random() * 0.006;
    s.z = z;
    s.rot = Math.random() * Math.PI * 2;
    s.escala = tamano * (0.7 + Math.random() * 0.8);
    s.crece = opciones.crecer ?? 0.28;
    s.retardo = opciones.retardo ?? 0;
    s.opacidad = opciones.opacidad ?? 0.9;
    s.visible = s.retardo <= 0;
    s.factor = 0.02;
    s.pintado = false;
    return s;
  }

  // Escribe la matriz de una mancha en su lote instanciado (0 = oculta).
  function fijarMatrizSuelo(lote, slot, x, y, z, rot, escala) {
    _posSuelo.set(x, y, z);
    _eulerSuelo.set(0, rot, 0);
    _cuatSuelo.setFromEuler(_eulerSuelo);
    _escalaSuelo.set(escala, 1, escala);
    _matrizSuelo.compose(_posSuelo, _cuatSuelo, _escalaSuelo);
    lote.malla.setMatrixAt(slot, _matrizSuelo);
    lote.sucio = true;
  }

  // -------------------------------------------------------------------------
  // Despojos orgánicos y restos del implante
  // -------------------------------------------------------------------------
  function obtenerDespojo() {
    let d = null;
    for (let n = 0; n < despojos.length; n++) {
      const idx = (cursorDespojo + n) % despojos.length;
      if (despojos[idx].vida <= 0) {
        d = despojos[idx];
        cursorDespojo = idx + 1;
        break;
      }
    }
    if (!d) {
      if (despojos.length >= MAX_DESPOJOS) {
        d = despojos[cursorDespojo % despojos.length];
        cursorDespojo += 1;
      } else {
        const malla = new THREE.Mesh(geosCarne[0], matCarne[0]);
        malla.visible = false;
        malla.castShadow = false;
        malla.receiveShadow = false;
        grupoDespojos.add(malla);
        d = {
          malla, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0,
          suelo: 0, base: 0.08, tipo: 'carne', sangrar: 0, golpe: false,
        };
        despojos.push(d);
        cursorDespojo = despojos.length;
      }
    }
    return d;
  }

  const TIPOS_DESPOJO = ['carne', 'organo', 'sesos', 'intestino', 'hueso', 'costilla', 'craneo', 'grasa', 'implante', 'implante2'];

  function lanzarDespojo(tipo, x, y, z, sueloY, vx, vy, vz, acento, escala = 1) {
    const d = obtenerDespojo();
    d.tipo = TIPOS_DESPOJO.includes(tipo) ? tipo : 'carne';
    d.vida = 8 + Math.random() * 6;
    d.vidaMax = d.vida;
    d.vx = vx;
    d.vy = vy;
    d.vz = vz;
    d.rx = (Math.random() - 0.5) * 17;
    d.ry = (Math.random() - 0.5) * 15;
    d.rz = (Math.random() - 0.5) * 19;
    d.suelo = sueloY;
    d.golpe = false;
    d.sangrar = Math.random() * 0.1;
    let geo = geosCarne[0];
    let mat = matCarne[0];
    let base = 0.07;
    switch (d.tipo) {
      case 'carne':
        geo = geosCarne[Math.floor(Math.random() * geosCarne.length)];
        mat = matCarne[Math.floor(Math.random() * matCarne.length)];
        base = 0.062 + Math.random() * 0.05;
        break;
      case 'organo':
        geo = geosOrgano[Math.floor(Math.random() * geosOrgano.length)];
        mat = matOrgano[Math.floor(Math.random() * matOrgano.length)];
        base = 0.075 + Math.random() * 0.045;
        break;
      case 'sesos':
        geo = geosSesos[Math.floor(Math.random() * geosSesos.length)];
        mat = matOrgano[0];
        base = 0.06 + Math.random() * 0.035;
        break;
      case 'intestino':
        geo = geoIntestino[Math.floor(Math.random() * geoIntestino.length)];
        mat = matOrgano[Math.floor(Math.random() * matOrgano.length)];
        base = 0.075 + Math.random() * 0.04;
        break;
      case 'hueso':
        geo = geosHueso[Math.floor(Math.random() * geosHueso.length)];
        mat = matHueso[Math.floor(Math.random() * matHueso.length)];
        base = 0.11 + Math.random() * 0.07;
        break;
      case 'costilla':
        geo = geoCostilla;
        mat = matHueso[0];
        base = 0.13 + Math.random() * 0.06;
        break;
      case 'craneo':
        geo = geoCraneo[Math.floor(Math.random() * geoCraneo.length)];
        mat = matHueso[Math.floor(Math.random() * matHueso.length)];
        base = 0.14 + Math.random() * 0.08;
        break;
      case 'grasa':
        geo = geoGrasa;
        mat = matGrasa;
        base = 0.05 + Math.random() * 0.035;
        break;
      case 'implante':
        geo = geoImplante[Math.floor(Math.random() * geoImplante.length)];
        mat = Math.random() < 0.5 ? matImplante : matImplanteOscuro;
        base = 0.6 + Math.random() * 0.45;
        break;
      case 'implante2':
        geo = geoImplante[1];
        mat = matImplante;
        base = 0.55 + Math.random() * 0.35;
        break;
      default:
        break;
    }
    d.base = base * escala;
    d.malla.geometry = geo;
    d.malla.material = mat;
    d.malla.position.set(x, y, z);
    d.malla.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    d.malla.scale.setScalar(d.base);
    d.malla.visible = true;
    // Chispa del implante al salir despedido.
    if (d.tipo.startsWith('implante')) {
      destello(x, y, z, acento ?? 0x7cf4ff, 0.28, 0.5, 0.12);
    }
    return d;
  }

  const _colorChispa = new THREE.Color();

  function chispasDeImpacto(x, y, z, color, cantidad, fuerza) {
    for (let i = 0; i < cantidad; i++) {
      const c = obtenerChispa();
      c.vida = 0.22 + Math.random() * 0.3;
      c.vidaMax = c.vida;
      c.x = x;
      c.y = y;
      c.z = z;
      c.rot = 0;
      c.crece = 0;
      c.gravedad = 16;
      const col = _colorChispa.set(color).offsetHSL((Math.random() - 0.5) * 0.06, 0, Math.random() * 0.18);
      c.r = col.r;
      c.g = col.g;
      c.b = col.b;
      c.opacidad = 1;
      c.escala = 0.16 + Math.random() * 0.34;
      const vel = fuerza * (0.55 + Math.random() * 0.7);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      c.vx = Math.sin(phi) * Math.cos(theta) * vel;
      c.vy = Math.abs(Math.cos(phi)) * vel * 0.8 + 1.4;
      c.vz = Math.sin(phi) * Math.sin(theta) * vel;
    }
  }

  function destello(x, y, z, color = 0xfff2c4, escala = 0.7, opacidad = 0.65, vida = 0.11) {
    const c = obtenerChispa();
    c.vida = vida;
    c.vidaMax = vida;
    c.vx = c.vy = c.vz = 0;
    c.x = x;
    c.y = y;
    c.z = z;
    c.rot = Math.random() * Math.PI * 2;
    c.crece = 0;
    c.gravedad = 0;
    const col = _colorChispa.set(color);
    c.r = col.r;
    c.g = col.g;
    c.b = col.b;
    c.opacidad = opacidad;
    c.escala = escala;
  }

  // -------------------------------------------------------------------------
  // Sangre: salpicadura direccional con gotas, estelas, niebla y manchas
  // -------------------------------------------------------------------------
  function fuerzaEscala(fuerza) {
    return Math.min(1.6, 0.72 + fuerza * 0.36);
  }

  function sangre(x, y, z, opciones = {}) {
    const cantidad = opciones.cantidad ?? 12;
    const fuerza = opciones.fuerza ?? 1;
    const sueloY = opciones.sueloY ?? 0.03;
    const arterial = !!opciones.arterial;
    let dx = opciones.vx ?? 0;
    let dy = opciones.vy ?? 0;
    let dz = opciones.vz ?? 0;
    const magnitud = Math.hypot(dx, dy, dz);
    if (magnitud > 0.01) {
      dx /= magnitud;
      dy /= magnitud;
      dz /= magnitud;
    } else {
      dx = 0;
      dy = 0;
      dz = 0;
    }
    const tieneDir = magnitud > 0.01;
    const rango = arterial ? 0.30 : 0.60;
    const velocidadBase = arterial ? 5.8 : 3.0;
    const gotasLanzadas = Math.round(cantidad * (arterial ? 0.85 : 1.15));
    for (let i = 0; i < gotasLanzadas; i++) {
      // Cono direccional sesgado hacia la trayectoria de la bala o chorro.
      let rx = Math.random() * 2 - 1;
      let ry = Math.random() * 2 - 1;
      let rz = Math.random() * 2 - 1;
      const rl = Math.hypot(rx, ry, rz) || 1;
      rx /= rl;
      ry /= rl;
      rz /= rl;
      let vx = tieneDir ? dx * 1.0 + rx * rango : rx;
      let vy = tieneDir ? dy * 1.0 + ry * rango * 0.8 : ry * 0.7;
      let vz = tieneDir ? dz * 1.0 + rz * rango : rz;
      const vl = Math.hypot(vx, vy, vz) || 1;
      const velocidad = fuerza * velocidadBase * (0.22 + Math.random() * 1.05);
      vx = (vx / vl) * velocidad;
      vy = (vy / vl) * velocidad + (arterial ? 1.9 + Math.random() * 1.8 : 0.55 + Math.random() * 1.3);
      vz = (vz / vl) * velocidad;
      const gruesa = Math.random() < (arterial ? 0.45 : 0.3);
      const escala = gruesa
        ? 0.075 + Math.random() * 0.085
        : 0.028 + Math.random() * 0.052;
      const g = dispararGota(
        x + rx * 0.1,
        y + ry * 0.1 + 0.05,
        z + rz * 0.1,
        vx,
        vy,
        vz,
        escala * (0.85 + fuerza * 0.2),
        sueloY,
        { vida: arterial ? 1.5 : 1.25 }
      );
      // Las gotas rápidas nacen alargadas en la dirección del chorro.
      if (Math.random() < 0.35) {
        g.ancho = g.escala * 0.72;
        g.alto = g.escala * 1.7;
      }
    }
    // Niebla/roció fino suspendido.
    const nRocio = Math.max(1, Math.round(cantidad / (arterial ? 10 : 7)));
    emitirRocio(x, y, z, tieneDir ? dx : 0, tieneDir ? dy : 0.1, tieneDir ? dz : 0, nRocio, fuerza * (arterial ? 0.8 : 0.55), arterial ? 0.13 : 0.18);
    if (!arterial) {
      destello(x, y, z, 0x8c1216, 0.26 + Math.random() * 0.14, 0.5, 0.13);
    }
    if (opciones.charco) {
      ponerCharco(opciones.charcoX ?? x, sueloY, opciones.charcoZ ?? z, opciones.charcoTamano ?? 1, {
        retardo: opciones.charcoRetardo ?? 0,
        crecer: opciones.charcoCrecer ?? 2.6,
        opacidad: opciones.charcoOpacidad ?? 0.9,
      });
    }
    if (opciones.salpicadura) {
      ponerSalpicadura(
        opciones.salpicaduraX ?? x,
        sueloY,
        opciones.salpicaduraZ ?? z,
        opciones.salpicaduraTamano ?? 0.7,
        { retardo: opciones.salpicaduraRetardo ?? 0 }
      );
    }
  }

  // Impacto en pared o en entidad. En entidades añade sangre y chispas del
  // implante. Mantiene la firma antigua (x, y, z, color, opciones).
  function impacto(x, y, z, color = 0xffb347, opciones = {}) {
    const esEntidad = !!opciones.entidad;
    chispasDeImpacto(x, y, z, esEntidad ? 0xff5a3c : color, esEntidad ? 4 : 10, esEntidad ? 4.6 : 7);
    if (esEntidad) {
      const vx = opciones.vx ?? 0;
      const vy = opciones.vy ?? 0;
      const vz = opciones.vz ?? 0;
      sangre(x, y, z, {
        cantidad: opciones.muerte ? 42 : 15,
        fuerza: opciones.muerte ? 1.75 : 1.05,
        vx,
        vy,
        vz,
        sueloY: opciones.sueloY ?? 0.03,
        charco: !!opciones.muerte,
        charcoX: x,
        charcoZ: z,
        charcoTamano: 1.15,
        charcoCrecer: 3.4,
        salpicadura: true,
        salpicaduraTamano: 0.55,
      });
      // Niebla roja proyectada hacia delante (salida del proyectil).
      const m = Math.hypot(vx, vy, vz) || 1;
      emitirRocio(x, y, z, vx / m, vy / m, vz / m, 1, 1.0, 0.16);
      chispasDeImpacto(x, y, z, 0x7cf4ff, 3, 4.2);
    } else {
      destello(x, y, z, 0xfff2c4, 0.7, 0.65, 0.11);
    }
  }

  // -------------------------------------------------------------------------
  // Muerte violenta por fases: sangre, despojos y charcos
  // -------------------------------------------------------------------------
  function faseMuerteSacudida(m) {
    const y = Math.max(m.y - 0.1, m.sueloY + 0.45);
    sangre(m.x, y, m.z, {
      cantidad: 18,
      fuerza: 1.3,
      vx: m.vx,
      vy: m.vy + 0.35,
      vz: m.vz,
      sueloY: m.sueloY,
      arterial: true,
    });
    chispasDeImpacto(m.x, y + 0.1, m.z, m.acento, 4, 4.5);
  }

  function faseMuerteDerrumbe(m) {
    const y = Math.max(m.y - 0.35, m.sueloY + 0.3);
    sangre(m.x, y, m.z, {
      cantidad: 16,
      fuerza: 1.05,
      vx: m.vx,
      vy: m.vy,
      vz: m.vz,
      sueloY: m.sueloY,
    });
    ponerCharco(
      m.x + (Math.random() - 0.5) * 0.5,
      m.sueloY,
      m.z + (Math.random() - 0.5) * 0.5,
      1.05,
      { crecer: 3.2 }
    );
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 0.4 + Math.random() * 0.9;
      ponerSalpicadura(m.x + Math.cos(a) * d, m.sueloY, m.z + Math.sin(a) * d, 0.7 + Math.random() * 0.5, {
        retardo: Math.random() * 0.2,
      });
    }
    // Primeros despojos que resbalan del cuerpo al doblarse.
    if (m.zona === 'cabeza') {
      lanzarDespojo('sesos', m.x, m.sueloY + 0.7, m.z, m.sueloY, m.vx * 0.12 + (Math.random() - 0.5) * 1.6, 1.4 + Math.random(), m.vz * 0.12 + (Math.random() - 0.5) * 1.6, m.acento);
    } else if (m.zona !== 'pierna') {
      lanzarDespojo('carne', m.x, m.sueloY + 0.5, m.z, m.sueloY, m.vx * 0.12 + (Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.3, m.vz * 0.12 + (Math.random() - 0.5) * 1.8, m.acento);
      if (Math.random() < 0.6) {
        lanzarDespojo('organo', m.x, m.sueloY + 0.45, m.z, m.sueloY, m.vx * 0.12 + (Math.random() - 0.5) * 1.6, 1.1 + Math.random() * 1.1, m.vz * 0.12 + (Math.random() - 0.5) * 1.6, m.acento);
      }
    }
  }

  function faseMuerteFinal(m) {
    const y = m.sueloY + 0.35;
    sangre(m.x, y, m.z, {
      cantidad: 32,
      fuerza: 1.55,
      vx: m.vx,
      vy: m.vy + 0.2,
      vz: m.vz,
      sueloY: m.sueloY,
      charco: true,
      charcoX: m.x,
      charcoZ: m.z,
      charcoTamano: 2.2,
      charcoCrecer: 4.2,
      salpicadura: true,
      salpicaduraTamano: 1.25,
    });
    ponerCharco(
      m.x + (Math.random() - 0.5) * 0.9,
      m.sueloY,
      m.z + (Math.random() - 0.5) * 0.9,
      1.35,
      { crecer: 4.8, retardo: 0.15 }
    );
    // Salpicaduras radiales alrededor del cuerpo (patrón de impacto).
    const nSalp = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < nSalp; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 0.7 + Math.random() * 1.3;
      ponerSalpicadura(m.x + Math.cos(a) * d, m.sueloY, m.z + Math.sin(a) * d, 0.65 + Math.random() * 0.65, {
        retardo: Math.random() * 0.25,
      });
    }

    const lanzar = (tipo, potencia = 1, escala = 1) => {
      const a = Math.random() * Math.PI * 2;
      const r = 0.1 + Math.random() * 0.32;
      lanzarDespojo(
        tipo,
        m.x + Math.cos(a) * r,
        m.sueloY + 0.25 + Math.random() * 0.45,
        m.z + Math.sin(a) * r,
        m.sueloY,
        m.vx * 0.14 + Math.cos(a) * (1.2 + Math.random() * 2.8) * potencia,
        1.9 + Math.random() * 2.6 * potencia,
        m.vz * 0.14 + Math.sin(a) * (1.2 + Math.random() * 2.8) * potencia,
        m.acento,
        escala
      );
    };

    if (m.zona === 'cabeza') {
      // Estallido craneal: cráneo, sesos, huesos, sangre y chispa del ojo.
      lanzar('craneo', 1.25, 1.05);
      lanzar('craneo', 1.0, 0.9);
      lanzar('sesos', 1.15, 1.1);
      lanzar('sesos', 0.95, 0.95);
      lanzar('sesos', 0.85, 0.8);
      lanzar('hueso', 1.1, 0.55);
      lanzar('hueso', 1.0, 0.45);
      lanzar('carne', 1.1, 0.85);
      lanzar('carne', 0.9, 0.7);
      lanzar('implante', 1.0, 1.15);
    } else if (m.zona === 'pierna') {
      lanzar('carne', 1.1, 1.0);
      lanzar('carne', 1.0, 0.9);
      lanzar('carne', 0.9, 0.75);
      lanzar('hueso', 1.15, 1.15);
      lanzar('hueso', 1.0, 0.85);
      lanzar('grasa', 1.0, 1.0);
      lanzar('implante2', 0.9, 1.0);
    } else {
      // Torso: órganos, intestinos, costillas, carne, grasa e implantes.
      lanzar('organo', 1.1, 1.05);
      lanzar('organo', 0.95, 0.95);
      lanzar('intestino', 1.05, 1.05);
      lanzar('intestino', 0.9, 0.9);
      lanzar('carne', 1.15, 1.0);
      lanzar('carne', 1.0, 0.9);
      lanzar('carne', 0.95, 0.85);
      lanzar('carne', 0.85, 0.75);
      lanzar('costilla', 1.05, 1.0);
      lanzar('hueso', 1.05, 0.95);
      lanzar('grasa', 0.95, 1.0);
      lanzar('implante', 0.95, 1.1);
      lanzar('implante2', 0.85, 1.0);
      if (Math.random() < 0.5) lanzar('hueso', 0.9, 0.8);
    }
    // Lluvia fina y niebla sobre el cuerpo.
    emitirRocio(m.x, m.sueloY + 0.3, m.z, 0, 0.2, 0, 3, 0.85, 0.3);
    chispasDeImpacto(m.x, m.sueloY + 0.5, m.z, m.acento, 12, 7.5);
    destello(m.x, m.sueloY + 0.55, m.z, m.acento, 0.85, 0.55, 0.16);
  }

  const FASES_MUERTE = [
    { t: 0.2, fn: faseMuerteSacudida },
    { t: 0.52, fn: faseMuerteDerrumbe },
    { t: 0.88, fn: faseMuerteFinal },
  ];

  // Muerte de un operativo: registra el estado cronometrado. El primer
  // impacto (sangre y chispas) sale en el acto; el resto lo avanza `actualizar`.
  function muerteBot(bot, opciones = {}) {
    if (!bot) return null;
    const e = bot.estado ?? bot;
    const id = bot.id ?? opciones.id;
    if (id == null) return null;
    const x = Number.isFinite(opciones.x) ? opciones.x : e.x;
    const torsoY = Number.isFinite(opciones.y)
      ? opciones.y
      : Number.isFinite(e.y)
        ? e.y + 1.05
        : 1.05;
    const z = Number.isFinite(opciones.z) ? opciones.z : e.z;
    const sueloY = Number.isFinite(opciones.sueloY)
      ? opciones.sueloY
      : Number.isFinite(e.y)
        ? e.y + 0.03
        : 0.03;
    const raizY = Number.isFinite(e.y) ? e.y : Math.max(0, torsoY - 1.05);
    const acento = acentoDeBot(bot);
    // Zona del impacto para variar el gore (cabeza, torso o pierna).
    let zona = opciones.zona ?? null;
    if (!zona) {
      if (Number.isFinite(opciones.golpeY)) {
        const rel = opciones.golpeY - raizY;
        zona = rel >= 1.42 ? 'cabeza' : rel <= 0.72 ? 'pierna' : 'torso';
      } else {
        zona = 'torso';
      }
    }
    const hx = Number.isFinite(opciones.golpeX) ? opciones.golpeX : x;
    const hz = Number.isFinite(opciones.golpeZ) ? opciones.golpeZ : z;
    const hy = Number.isFinite(opciones.golpeY) ? opciones.golpeY : torsoY + 0.2;
    const m = {
      id: String(id), x, y: raizY, z, sueloY,
      yaw: Number(opciones.yaw ?? e.yaw ?? 0),
      vx: Number(opciones.vx) || 0,
      vy: Number(opciones.vy) || 0,
      vz: Number(opciones.vz) || 0,
      acento, tiempo: 0, duracion: DURACION_MUERTE, fase: 0, zona,
    };
    // t=0: impacto y primer chorro; gotas, niebla y primera salpicadura.
    sangre(hx, hy, hz, {
      cantidad: zona === 'cabeza' ? 40 : 30,
      fuerza: zona === 'cabeza' ? 1.9 : 1.6,
      vx: m.vx,
      vy: m.vy,
      vz: m.vz,
      sueloY,
      salpicadura: true,
      salpicaduraX: x + (Math.random() - 0.5) * 0.5,
      salpicaduraZ: z + (Math.random() - 0.5) * 0.5,
      salpicaduraTamano: zona === 'cabeza' ? 0.95 : 0.7,
      salpicaduraRetardo: 0.12,
    });
    if (zona === 'cabeza') {
      // Estallido inmediato de materia gris y hueso.
      const dirGolpe = new THREE.Vector3(m.vx, m.vy, m.vz);
      if (dirGolpe.lengthSq() < 0.01) dirGolpe.set(0, 0, 1);
      dirGolpe.normalize();
      for (let i = 0; i < 2; i++) {
        lanzarDespojo(
          'sesos',
          hx, hy, hz, sueloY,
          dirGolpe.x * (2 + Math.random() * 2.2) + (Math.random() - 0.5) * 1.6,
          1.8 + Math.random() * 2.2,
          dirGolpe.z * (2 + Math.random() * 2.2) + (Math.random() - 0.5) * 1.6,
          acento
        );
      }
      emitirRocio(hx, hy, hz, dirGolpe.x, dirGolpe.y + 0.2, dirGolpe.z, 3, 1.35, 0.17);
    }
    // Chorros arteriales secundarios (el corazón sigue latiendo unos instantes).
    const dirX = m.vx;
    const dirY = m.vy;
    const dirZ = m.vz;
    const chorros = [
      { t: 0.07, cant: zona === 'cabeza' ? 12 : 16, f: 1.35 },
      { t: 0.21, cant: zona === 'cabeza' ? 9 : 13, f: 1.15 },
      { t: 0.38, cant: zona === 'cabeza' ? 6 : 9, f: 0.9 },
    ];
    for (const ch of chorros) {
      programados.push({
        t: ch.t,
        fn: () => {
          sangre(hx, hy + 0.05, hz, {
            cantidad: ch.cant,
            fuerza: ch.f,
            vx: dirX,
            vy: dirY + 0.55,
            vz: dirZ,
            sueloY,
            arterial: true,
          });
        },
      });
    }
    chispasDeImpacto(hx, hy + 0.05, hz, acento, 6, 5);
    destello(hx, hy + 0.05, hz, acento, 0.5, 0.42, 0.13);
    muertesBots.set(m.id, m);
    return m;
  }

  function disparo(x, y, z, color = 0xffc46b) {
    const col = _colorChispa.set(color);
    const fogonazo = obtenerChispa();
    fogonazo.vida = 0.07;
    fogonazo.vidaMax = 0.07;
    fogonazo.vx = fogonazo.vy = fogonazo.vz = 0;
    fogonazo.x = x;
    fogonazo.y = y;
    fogonazo.z = z;
    fogonazo.rot = Math.random() * Math.PI * 2;
    fogonazo.crece = 5;
    fogonazo.gravedad = 0;
    fogonazo.r = col.r;
    fogonazo.g = col.g;
    fogonazo.b = col.b;
    fogonazo.opacidad = 0.6;
    fogonazo.escala = 0.32 + Math.random() * 0.12;

    for (let i = 0; i < 4; i++) {
      const c = obtenerChispa();
      c.vida = 0.12 + Math.random() * 0.12;
      c.vidaMax = c.vida;
      c.x = x;
      c.y = y;
      c.z = z;
      c.rot = 0;
      c.crece = 0;
      c.gravedad = 16;
      c.r = col.r;
      c.g = col.g;
      c.b = col.b;
      c.opacidad = 1;
      c.escala = 0.1 + Math.random() * 0.18;
      c.vx = (Math.random() - 0.5) * 3;
      c.vy = (Math.random() - 0.5) * 3;
      c.vz = (Math.random() - 0.5) * 3;
    }
  }

  // Disparo de un personaje (bot de campaña o remoto): activa el retroceso de
  // brazos, manos y arma del operativo y coloca el fogonazo en la boca real del
  // fusil; si el modelo aún no está montado usa la posición de respaldo.
  function fuegoBot(id, opciones = {}) {
    const { color = 0xff9b5a, x = null, y = null, z = null } = opciones;
    const clave = String(id ?? '');
    const malla = mallasBots.get(clave) || mallasBots.get(`remoto-${clave}`);
    let bx = x;
    let by = y;
    let bz = z;
    if (malla) {
      dispararPersonaje(malla);
      const u = malla.userData;
      const fusil = u?.glb?.fusil || u?.fusil;
      if (fusil) {
        malla.updateMatrixWorld(true);
        // Boca del freno de boca del VK-7 en coordenadas locales del fusil.
        _bocaFusil.set(0, 0.042, 0.96);
        fusil.localToWorld(_bocaFusil);
        bx = _bocaFusil.x;
        by = _bocaFusil.y;
        bz = _bocaFusil.z;
      }
    }
    if (Number.isFinite(bx) && Number.isFinite(by) && Number.isFinite(bz)) {
      disparo(bx, by, bz, color);
    }
  }

  function actualizar({ bots, proyectiles, dt, duenoLocal = 'jugador' }) {
    const vistos = new Set();
    for (const b of bots) {
      const botId = String(b.id);
      vistos.add(botId);
      let malla = mallasBots.get(botId);
      if (!malla) {
        malla = crearMallaBot(b);
        mallasBots.set(botId, malla);
        grupoBots.add(malla);
      }
      const clave = botId;
      const muerte = muertesBots.get(clave);
      if (b.vivo !== false) {
        if (muerte) muertesBots.delete(clave);
        malla.visible = true;
        malla.rotation.x = 0;
        malla.rotation.z = 0;
        malla.position.set(b.estado.x, b.estado.y, b.estado.z);
        // El visor mira a +z; la lógica mira a -z con yaw 0.
        malla.rotation.y = b.estado.yaw + Math.PI;
        if (malla.userData.cabeza) malla.userData.cabeza.rotation.z = 0;
        const velocidad = Math.hypot(b.estado.vx ?? 0, b.estado.vz ?? 0);
        animarPersonaje(malla, dt, velocidad, b.gesto ?? null);
      } else if (muerte) {
        muerte.tiempo += dt;
        while (muerte.fase < FASES_MUERTE.length && muerte.tiempo >= FASES_MUERTE[muerte.fase].t) {
          FASES_MUERTE[muerte.fase].fn(muerte);
          muerte.fase += 1;
        }
        if (muerte.tiempo >= muerte.duracion) {
          muertesBots.delete(clave);
          malla.visible = false;
          // Mancha residual tras desaparecer el cuerpo.
          ponerCharco(muerte.x, muerte.sueloY, muerte.z, 1.5, { crecer: 2.5 });
        } else {
          malla.visible = true;
          malla.position.set(muerte.x, muerte.y, muerte.z);
          malla.rotation.y = muerte.yaw + Math.PI;
          animarMuertePersonaje(malla, muerte.tiempo, muerte.duracion);
        }
      } else {
        malla.visible = false;
        malla.rotation.x = 0;
        malla.rotation.z = 0;
      }
    }
    for (const [id, malla] of mallasBots) {
      if (!vistos.has(id)) {
        malla.visible = false;
        muertesBots.delete(id);
      }
    }
    for (const id of [...muertesBots.keys()]) {
      if (!vistos.has(id) && !mallasBots.has(id)) muertesBots.delete(id);
    }

    for (let i = 0; i < proyectiles.length; i++) {
      const p = proyectiles[i];
      const visual = obtenerBala(i);
      visual.malla.visible = true;
      visual.glow.visible = true;
      visual.halo.visible = true;
      visual.cola1.visible = true;
      visual.cola2.visible = true;
      visual.traza.visible = true;

      const propio = String(p.dueno) === String(duenoLocal);
      const deseado = propio ? COLOR_PROPIO : COLOR_RIVAL;
      if (!visual.color || visual.color !== deseado) {
        visual.color = deseado;
        visual.malla.material.color.copy(COLOR_NUCLEO);
        visual.glow.material.color.copy(deseado);
        visual.halo.material.color.copy(deseado);
        visual.cola1.material.color.copy(deseado);
        visual.cola2.material.color.copy(deseado);
        visual.traza.material.color.copy(deseado);
      }

      dir.set(p.vx, p.vy, p.vz);
      if (dir.lengthSq() > 1e-6) dir.normalize();
      else dir.set(0, 0, -1);
      quat.setFromUnitVectors(ejeZ, dir);

      visual.malla.position.set(p.x, p.y, p.z);
      visual.glow.position.set(p.x, p.y, p.z);
      visual.halo.position.set(p.x, p.y, p.z);
      visual.cola1.position.set(p.x - dir.x * 1.2, p.y - dir.y * 1.2, p.z - dir.z * 1.2);
      visual.cola2.position.set(p.x - dir.x * 2.4, p.y - dir.y * 2.4, p.z - dir.z * 2.4);
      visual.traza.position.set(p.x - dir.x * 2.4, p.y - dir.y * 2.4, p.z - dir.z * 2.4);
      visual.traza.quaternion.copy(quat);
      visual.malla.quaternion.copy(quat);
      const brillo = 0.86 + Math.random() * 0.06;
      visual.malla.material.opacity = brillo;
      visual.glow.material.opacity = 0.8;
      visual.halo.material.opacity = 0.2;
      visual.cola1.material.opacity = 0.55;
      visual.cola2.material.opacity = 0.3;
      visual.traza.material.opacity = 0.4;
    }
    for (let i = proyectiles.length; i < balas.length; i++) {
      balas[i].malla.visible = false;
      balas[i].glow.visible = false;
      balas[i].halo.visible = false;
      balas[i].cola1.visible = false;
      balas[i].cola2.visible = false;
      balas[i].traza.visible = false;
    }

    // Eventos de gore programados (chorros arteriales, estallidos).
    for (let i = programados.length - 1; i >= 0; i--) {
      const ev = programados[i];
      ev.t -= dt;
      if (ev.t <= 0) {
        programados.splice(i, 1);
        try {
          ev.fn();
        } catch (e) {
          // Un evento puntual nunca debe romper el bucle.
        }
      }
    }

    loteChispas.inicio();
    for (const c of chispas) {
      if (c.vida <= 0) continue;
      c.vida -= dt;
      if (c.vida <= 0) continue;
      if (c.gravedad) c.vy -= c.gravedad * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.crece) c.escala *= 1 + dt * c.crece;
      else c.escala = Math.max(0.03, c.escala * (0.96 - dt));
      const k = Math.max(0, c.vida / c.vidaMax);
      loteChispas.push(c.x, c.y, c.z, c.r, c.g, c.b, c.escala, c.escala, c.rot, c.opacidad * k);
    }
    loteChispas.fin();

    // Gotas líquidas: gravedad, estela, impacto en el suelo con micro-mancha.
    const maxSalpicadurasCuadro = 4;
    let salpicadurasCreadas = 0;
    loteGotas.inicio();
    for (const g of gotas) {
      if (g.vida <= 0) continue;
      g.vida -= dt;
      if (g.vida <= 0) continue;
      if (g.pegada) {
        const k = Math.min(1, g.vida / 0.55);
        loteGotas.push(g.x, g.y, g.z, g.r, g.g, g.b, g.ancho, g.alto, g.rot, k * 0.85, g.tipo);
        continue;
      }
      g.vy -= 14.5 * dt;
      // Ligera resistencia del aire para las gotículas finas.
      const arrastre = g.tipo === 2 ? 1 - Math.min(0.5, dt * 1.4) : 1;
      g.vx *= arrastre;
      g.vz *= arrastre;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      const vel = Math.hypot(g.vx, g.vy, g.vz);
      if (g.tipo === 1 || vel > 4.5) {
        const estirado = 1 + Math.min(1.4, vel * 0.12);
        g.ancho = g.escala * (g.tipo === 1 ? 0.72 : 0.82);
        g.alto = g.escala * estirado;
        // Orientar la estela hacia la dirección de vuelo proyectada.
        g.rot = Math.atan2(g.vx, g.vy) * 0.7 + g.giro;
      } else {
        g.ancho = g.escala;
        g.alto = g.escala;
      }
      if (g.y <= g.suelo + 0.01) {
        const px = g.x;
        const pz = g.z;
        const impactoFuerte = vel > 1.4 || g.escala > 0.075;
        g.y = g.suelo + 0.015;
        if (impactoFuerte && salpicadurasCreadas < maxSalpicadurasCuadro && Math.random() < 0.5) {
          salpicadurasCreadas += 1;
          ponerSalpicadura(px, g.suelo, pz, g.escala * (5.5 + Math.random() * 5), {
            crecer: 0.16,
            vida: 16 + Math.random() * 16,
            opacidad: 0.78,
          });
        }
        g.pegada = true;
        g.vida = Math.min(g.vida, 0.25 + Math.random() * 0.25);
        g.ancho = g.escala * 1.25;
        g.alto = g.escala * 0.5;
      }
      if (g.vida > 0) loteGotas.push(g.x, g.y, g.z, g.r, g.g, g.b, g.ancho, g.alto, g.rot, 0.97, g.tipo);
    }
    loteGotas.fin();

    // Niebla de sangre: se expande, deriva y se disipa.
    loteRocio.inicio();
    for (const r of rocios) {
      if (r.vida <= 0) continue;
      r.vida -= dt;
      if (r.vida <= 0) continue;
      const k = Math.max(0, r.vida / r.vidaMax);
      const avance = 1 - k;
      r.vx *= 1 - Math.min(0.8, dt * 1.8);
      r.vz *= 1 - Math.min(0.8, dt * 1.8);
      r.vy += dt * 0.18;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      const esc = r.escala + (r.escalaMax - r.escala) * Math.min(1, avance * 1.6);
      const alfa = Math.sin(Math.min(1, avance * 1.2) * Math.PI * 0.5) * 0.5 * Math.pow(k, 0.7);
      loteRocio.push(r.x, r.y, r.z, r.r, r.g, r.b, esc, esc, r.giro + avance * 0.8, alfa);
    }
    loteRocio.fin();

    // Charcos: aparecen con retardo, crecen y se desvanecen lentamente.
    for (let p = 0; p < 3; p++) {
      const lote = lotesCharco[p];
      const lista = charcos[p];
      for (const c of lista) {
        if (c.vida <= 0) {
          if (c.pintado) {
            fijarMatrizSuelo(lote, c.slot, 0, 0, 0, 0, 0);
            c.pintado = false;
          }
          continue;
        }
        if (c.retardo > 0) {
          c.retardo -= dt;
          if (c.retardo > 0) continue;
          c.visible = true;
          c.crece = Math.max(c.crece, 2.2);
        }
        c.vida -= dt;
        if (c.vida <= 0) {
          fijarMatrizSuelo(lote, c.slot, 0, 0, 0, 0, 0);
          c.pintado = false;
          continue;
        }
        const edad = c.vidaMax - c.vida;
        const progreso = Math.min(1, edad / Math.max(0.1, c.crece));
        const suave = progreso * progreso * (3 - 2 * progreso);
        // La opacidad es compartida por lote: el charco se encoge suavemente
        // al final de su vida (mismo efecto de secado que el fundido).
        const fundido = Math.min(1, c.vida / 3);
        const escala = Math.max(0.02, c.escala * (0.22 + 0.78 * suave) * (0.3 + 0.7 * fundido));
        fijarMatrizSuelo(lote, c.slot, c.x, c.y, c.z, c.rot, escala);
        c.pintado = true;
      }
      if (lote.sucio) {
        lote.malla.instanceMatrix.needsUpdate = true;
        lote.sucio = false;
      }
    }

    // Salpicaduras: crecen rápido y se desvanecen.
    for (let p = 0; p < 3; p++) {
      const lote = lotesSalpicadura[p];
      const lista = salpicaduras[p];
      for (const s of lista) {
        if (s.vida <= 0) {
          if (s.pintado) {
            fijarMatrizSuelo(lote, s.slot, 0, 0, 0, 0, 0);
            s.pintado = false;
          }
          continue;
        }
        if (s.retardo > 0) {
          s.retardo -= dt;
          if (s.retardo > 0) continue;
          s.visible = true;
        }
        s.vida -= dt;
        if (s.vida <= 0) {
          fijarMatrizSuelo(lote, s.slot, 0, 0, 0, 0, 0);
          s.pintado = false;
          continue;
        }
        const edad = s.vidaMax - s.vida;
        const progreso = Math.min(1, edad / Math.max(0.05, s.crece));
        const suave = 1 - (1 - progreso) * (1 - progreso);
        const fundido = Math.min(1, s.vida / 2);
        const escala = Math.max(0.02, s.escala * (0.35 + 0.65 * suave) * Math.pow(fundido, 0.45));
        fijarMatrizSuelo(lote, s.slot, s.x, s.y, s.z, s.rot, escala);
        s.pintado = true;
      }
      if (lote.sucio) {
        lote.malla.instanceMatrix.needsUpdate = true;
        lote.sucio = false;
      }
    }

    // Despojos: física con rebote, sangrado en vuelo y mancha al caer.
    for (const d of despojos) {
      if (d.vida <= 0) {
        d.malla.visible = false;
        continue;
      }
      d.vida -= dt;
      const esImplante = d.tipo.startsWith('implante');
      const esHueso = d.tipo === 'hueso' || d.tipo === 'costilla' || d.tipo === 'craneo';
      const enSuelo = d.malla.position.y <= d.suelo + d.base * 0.4;
      if (!enSuelo) {
        d.vy -= (esImplante ? 12.5 : 10.5) * dt;
      } else {
        d.vy = 0;
      }
      d.malla.position.x += d.vx * dt;
      d.malla.position.y += d.vy * dt;
      d.malla.position.z += d.vz * dt;
      if (d.malla.position.y < d.suelo + d.base * 0.36) {
        d.malla.position.y = d.suelo + d.base * 0.36;
        if (!d.golpe) {
          d.golpe = true;
          if (!esImplante) {
            ponerSalpicadura(d.malla.position.x, d.suelo, d.malla.position.z, d.base * (esHueso ? 3.2 : 5.2), {
              crecer: 0.2,
              vida: 18 + Math.random() * 14,
              opacidad: 0.82,
            });
            if (esHueso) {
              // Polvo de hueso y algunas gotas.
              emitirRocio(d.malla.position.x, d.suelo + 0.05, d.malla.position.z, 0, 0.2, 0, 1, 0.35, 0.12);
            } else if (Math.random() < 0.5) {
              ponerCharco(d.malla.position.x, d.suelo, d.malla.position.z, d.base * 3.4, { crecer: 1.6 });
            }
          } else {
            chispasDeImpacto(d.malla.position.x, d.suelo + 0.05, d.malla.position.z, 0x7cf4ff, 2, 2.5);
          }
        }
        if (d.vy < -1.2) {
          d.vy *= -0.28;
        } else {
          d.vy = 0;
        }
        d.vx *= 0.72;
        d.vz *= 0.72;
        d.rx *= 0.7;
        d.ry *= 0.7;
        d.rz *= 0.7;
      }
      d.malla.rotation.x += d.rx * dt;
      d.malla.rotation.y += d.ry * dt;
      d.malla.rotation.z += d.rz * dt;
      // Sangrado del despojo mientras vuela o rueda.
      if (!esImplante && !esHueso) {
        d.sangrar -= dt;
        if (d.sangrar <= 0 && d.malla.position.y > d.suelo + 0.05) {
          d.sangrar = 0.08 + Math.random() * 0.1;
          const p = d.malla.position;
          dispararGota(
            p.x + (Math.random() - 0.5) * d.base,
            p.y + (Math.random() - 0.5) * d.base,
            p.z + (Math.random() - 0.5) * d.base,
            d.vx * 0.25 + (Math.random() - 0.5) * 0.5,
            Math.min(0, d.vy * 0.3) - Math.random() * 0.4,
            d.vz * 0.25 + (Math.random() - 0.5) * 0.5,
            0.03 + Math.random() * 0.05,
            d.suelo
          );
        }
      }
      const k = Math.max(0, d.vida / d.vidaMax);
      const encoge = k < 0.18 ? k / 0.18 : 1;
      d.malla.scale.setScalar(Math.max(0.0008, d.base * encoge));
      if (d.vida <= 0) d.malla.visible = false;
    }
  }

  return { actualizar, impacto, disparo, fuegoBot, sangre, muerteBot };
}
