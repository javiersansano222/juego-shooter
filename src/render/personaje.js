import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as clonarEsqueleto } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { texturaEtiqueta } from './texturas.js';
import { cajaRedondeada, cilindroSuave, esferaSuave, capsulaSuave, toroSuave } from './geometria.js';
import { tejidoPBR } from './pbr.js';

// Operativos humanos con implantes tecnológicos: rostro, ropa táctica, placas
// subdérmicas, un brazo cibernético, óptica en un ojo, puerto en el pecho y
// conexiones en la nuca. Mantienen la silueta legible del juego (anillo en los
// pies, placa con el nombre y fusil en las manos), pero ya no son robots.

const PIELES = [0xf0c9a8, 0xd9a47e, 0xb97c58, 0x8f5d3f, 0x6b4630];
const PELOS = [0x17120f, 0x2b1d14, 0x432a19, 0x6f675f, 0x101216];
// Caché de la textura de sombra de contacto compartida entre operativos.
const texturaSombraContacto = {};

function semillaTexto(texto) {
  let h = 0;
  const s = String(texto ?? 'operativo');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function cssColor(valor) {
  return '#' + new THREE.Color(valor).getHexString();
}

// Textura procedural de camuflaje para la ropa (sin imágenes externas).
function texturaCamuflaje(color, secundario, acento, patron, semilla) {
  if (!patron || patron === 'liso' || typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  let s = ((semilla >>> 0) || 1) >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const base = cssColor(color);
  const sec = cssColor(secundario ?? color);
  const acc = cssColor(acento ?? color);
  const oscuro = cssColor(new THREE.Color(color).multiplyScalar(0.55));
  const claro = cssColor(new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.25));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);

  if (patron === 'digital') {
    const paso = 16;
    for (let y = 0; y < 128; y += paso) {
      for (let x = 0; x < 128; x += paso) {
        const r = rnd();
        if (r < 0.26) ctx.fillStyle = sec;
        else if (r < 0.46) ctx.fillStyle = oscuro;
        else if (r < 0.58) ctx.fillStyle = claro;
        else continue;
        ctx.fillRect(x, y, paso, paso);
      }
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = rnd() < 0.5 ? sec : oscuro;
      ctx.fillRect(Math.floor(rnd() * 16) * 8, Math.floor(rnd() * 16) * 8, 8, 8);
    }
  } else if (patron === 'camuflaje') {
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 3 === 0 ? claro : i % 3 === 1 ? sec : oscuro;
      ctx.beginPath();
      ctx.ellipse(
        rnd() * 128,
        rnd() * 128,
        10 + rnd() * 18,
        6 + rnd() * 12,
        rnd() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (patron === 'rayas') {
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-Math.PI / 4);
    ctx.translate(-64, -64);
    for (let i = -128; i < 256; i += 28) {
      ctx.fillStyle = Math.floor(i / 28) % 2 === 0 ? sec : oscuro;
      ctx.fillRect(i, -128, 12, 384);
      ctx.fillStyle = acc;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(i + 18, -128, 3, 384);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  } else if (patron === 'hexagonal') {
    const r = 14;
    const w = Math.sqrt(3) * r;
    for (let fila = -1; fila < 8; fila++) {
      for (let col = -1; col < 8; col++) {
        const cx = col * w + (fila % 2 ? w / 2 : 0);
        const cy = fila * r * 1.5;
        const v = rnd();
        ctx.fillStyle = v < 0.25 ? sec : v < 0.45 ? oscuro : base;
        ctx.strokeStyle = acc;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

function crearMateriales(color, acento, piel, pelo, extra = {}) {
  const c = new THREE.Color(color);
  const oscuro = c.clone().multiplyScalar(0.42);
  const claro = c.clone().lerp(new THREE.Color(0xffffff), 0.24);
  const tonoPiel = new THREE.Color(piel);
  const textura = texturaCamuflaje(color, extra.secundario, acento, extra.patron, extra.semilla);
  const conTextura = !!textura;
  // Correas, chaleco y placas en tonos tácticos oscuros derivados del camuflaje
  // (evitan paneles claros que parezcan plástico brillante).
  const chalecoColor = new THREE.Color(color).multiplyScalar(0.3).lerp(new THREE.Color(0x1b2023), 0.52);
  const chalecoDetalleColor =
    extra.secundario != null
      ? new THREE.Color(extra.secundario).multiplyScalar(0.42).lerp(new THREE.Color(0x394247), 0.45)
      : new THREE.Color(0x343d44);
  const trama = tejidoPBR('#8a8a8a', { repeticiones: [3, 3], semilla: 9 });
  const normalTela = trama.normalMap;
  return {
    piel: new THREE.MeshPhysicalMaterial({
      color: piel,
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.28,
      sheenRoughness: 0.65,
      sheenColor: tonoPiel.clone().lerp(new THREE.Color(0xffffff), 0.25),
      clearcoat: 0.04,
      clearcoatRoughness: 0.6,
    }),
    pielOscura: new THREE.MeshPhysicalMaterial({
      color: tonoPiel.clone().multiplyScalar(0.72),
      roughness: 0.7,
      metalness: 0.0,
      sheen: 0.2,
      sheenRoughness: 0.7,
      sheenColor: tonoPiel.clone().multiplyScalar(0.8),
    }),
    pelo: new THREE.MeshPhysicalMaterial({
      color: pelo,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.45,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(pelo).lerp(new THREE.Color(0xffffff), 0.18),
    }),
    ropa: new THREE.MeshPhysicalMaterial({
      color: conTextura ? 0xffffff : color,
      map: textura,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.86,
      metalness: 0.04,
      sheen: 0.35,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.2),
      emissive: new THREE.Color(color).multiplyScalar(0.05),
      emissiveIntensity: 0.14,
    }),
    ropaOscura: new THREE.MeshPhysicalMaterial({
      color: conTextura ? 0x8a8a8a : oscuro,
      map: textura,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.9,
      metalness: 0.04,
      sheen: 0.28,
      sheenRoughness: 0.92,
      sheenColor: new THREE.Color(color).multiplyScalar(0.6),
      emissive: new THREE.Color(color).multiplyScalar(0.03),
      emissiveIntensity: 0.1,
    }),
    ropaClara: new THREE.MeshPhysicalMaterial({
      color: conTextura ? 0xe6e6e6 : claro,
      map: textura,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughness: 0.84,
      metalness: 0.04,
      sheen: 0.35,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35),
      emissive: new THREE.Color(color).multiplyScalar(0.05),
      emissiveIntensity: 0.12,
    }),
    chaleco: new THREE.MeshPhysicalMaterial({
      color: chalecoColor,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.72,
      metalness: 0.16,
      clearcoat: 0.12,
      clearcoatRoughness: 0.5,
      emissive: new THREE.Color(chalecoColor).multiplyScalar(0.06),
      emissiveIntensity: 0.1,
    }),
    chalecoDetalle: new THREE.MeshPhysicalMaterial({
      color: chalecoDetalleColor,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.66,
      metalness: 0.2,
      clearcoat: 0.16,
      clearcoatRoughness: 0.45,
    }),
    metal: new THREE.MeshPhysicalMaterial({
      color: 0x9aa5b4,
      roughness: 0.28,
      metalness: 0.92,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    }),
    metalOscuro: new THREE.MeshPhysicalMaterial({
      color: 0x30353f,
      roughness: 0.4,
      metalness: 0.86,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
    }),
    goma: new THREE.MeshPhysicalMaterial({
      color: 0x101116,
      roughness: 0.94,
      metalness: 0.03,
      clearcoat: 0.05,
      clearcoatRoughness: 0.8,
    }),
    guante: new THREE.MeshPhysicalMaterial({
      color: 0x1b1e24,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.84,
      metalness: 0.06,
      sheen: 0.2,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color(0x3a4048),
    }),
    acento: new THREE.MeshStandardMaterial({
      color: acento,
      emissive: acento,
      emissiveIntensity: 0.85,
      roughness: 0.32,
      metalness: 0.25,
    }),
    luz: new THREE.MeshBasicMaterial({ color: acento, toneMapped: false }),
    telaTactica: new THREE.MeshPhysicalMaterial({
      color: 0x242a2b,
      normalMap: normalTela,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.92,
      metalness: 0.02,
      sheen: 0.25,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color(0x4b5452),
    }),
    lenteOptico: new THREE.MeshPhysicalMaterial({
      color: 0x07131a,
      roughness: 0.05,
      metalness: 0.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5,
      emissive: 0x05121a,
      emissiveIntensity: 0.22,
    }),
    laton: new THREE.MeshPhysicalMaterial({
      color: 0xb38a3c,
      roughness: 0.34,
      metalness: 0.92,
      clearcoat: 0.2,
      clearcoatRoughness: 0.3,
    }),
    naranja: new THREE.MeshPhysicalMaterial({
      color: 0xd45f24,
      roughness: 0.55,
      metalness: 0.05,
      clearcoat: 0.15,
      clearcoatRoughness: 0.5,
    }),
    ojo: new THREE.MeshPhysicalMaterial({
      color: 0xf3efe6,
      roughness: 0.25,
      metalness: 0.0,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    }),
    iris: new THREE.MeshPhysicalMaterial({
      color: 0x3b2b1f,
      roughness: 0.35,
      metalness: 0.0,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
    }),
    armaMetal: new THREE.MeshPhysicalMaterial({
      color: 0x3a3f48,
      roughness: 0.34,
      metalness: 0.86,
      clearcoat: 0.3,
      clearcoatRoughness: 0.25,
    }),
    armaPolimero: new THREE.MeshPhysicalMaterial({
      color: 0x17191d,
      roughness: 0.8,
      metalness: 0.06,
      clearcoat: 0.08,
      clearcoatRoughness: 0.6,
    }),
  };
}

function pieza(geo, material, padre, x = 0, y = 0, z = 0) {
  const malla = new THREE.Mesh(geo, material);
  malla.position.set(x, y, z);
  malla.castShadow = true;
  malla.receiveShadow = true;
  padre.add(malla);
  return malla;
}

function caja(ancho, alto, fondo, material, padre, x = 0, y = 0, z = 0) {
  const radio = Math.min(0.03, Math.min(ancho, alto, fondo) * 0.22);
  return pieza(cajaRedondeada(ancho, alto, fondo, radio, 2), material, padre, x, y, z);
}

function cilindro(radioArriba, radioAbajo, alto, segmentos, material, padre, x = 0, y = 0, z = 0) {
  return pieza(
    cilindroSuave(radioArriba, radioAbajo, alto, segmentos),
    material,
    padre,
    x,
    y,
    z
  );
}

function esfera(radio, material, padre, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const malla = pieza(esferaSuave(radio, 28, 18), material, padre, x, y, z);
  malla.scale.set(sx, sy, sz);
  return malla;
}

function capsula(radio, largo, material, padre, x = 0, y = 0, z = 0) {
  return pieza(capsulaSuave(radio, largo, 8, 20), material, padre, x, y, z);
}

function crearFusil(mat) {
  const fusil = new THREE.Group();

  // Culata regulable, tubo y cantonera de goma.
  caja(0.075, 0.13, 0.24, mat.armaPolimero, fusil, 0, -0.01, -0.34);
  caja(0.085, 0.145, 0.035, mat.goma, fusil, 0, -0.01, -0.47);
  caja(0.05, 0.06, 0.16, mat.armaMetal, fusil, 0, 0.03, -0.2);
  caja(0.03, 0.045, 0.1, mat.armaPolimero, fusil, 0.045, 0.02, -0.36);

  // Receptor, rail superior y detalles de la ventana de expulsión.
  caja(0.085, 0.115, 0.3, mat.armaMetal, fusil, 0, 0.015, 0.0);
  caja(0.07, 0.055, 0.28, mat.armaPolimero, fusil, 0, 0.09, -0.02);
  caja(0.02, 0.045, 0.08, mat.metal, fusil, 0.048, 0.03, 0.02);
  for (let i = 0; i < 5; i++) {
    caja(0.032, 0.015, 0.025, mat.armaMetal, fusil, 0, 0.124, -0.12 + i * 0.045);
  }

  // Cargador curvo por segmentos.
  const cargador = new THREE.Group();
  cargador.position.set(0, -0.085, 0.06);
  fusil.add(cargador);
  for (let i = 0; i < 3; i++) {
    const tramo = caja(0.055, 0.085, 0.105, mat.armaPolimero, cargador, 0, -0.04 - i * 0.075, 0.008 + i * 0.022);
    tramo.rotation.x = -0.16 * i;
  }
  caja(0.06, 0.022, 0.11, mat.armaMetal, cargador, 0, -0.26, 0.075);

  // Empuñadura y guardamonte.
  const empunadura = caja(0.052, 0.15, 0.07, mat.armaPolimero, fusil, 0, -0.1, -0.1);
  empunadura.rotation.x = 0.32;
  caja(0.018, 0.018, 0.1, mat.armaMetal, fusil, 0, -0.09, 0.02);
  caja(0.018, 0.055, 0.018, mat.armaMetal, fusil, 0, -0.065, 0.065);

  // Guardamanos con raíles y ranuras.
  caja(0.08, 0.092, 0.32, mat.armaPolimero, fusil, 0, 0.025, 0.32);
  for (let i = 0; i < 5; i++) {
    caja(0.018, 0.026, 0.045, mat.goma, fusil, 0.042, 0.025, 0.2 + i * 0.055);
    caja(0.018, 0.026, 0.045, mat.goma, fusil, -0.042, 0.025, 0.2 + i * 0.055);
    caja(0.032, 0.016, 0.025, mat.armaMetal, fusil, 0, 0.078, 0.2 + i * 0.05);
  }

  // Cañón, bloque de gas, freno de boca y boca encendida.
  const canon = cilindro(0.018, 0.02, 0.34, 8, mat.armaMetal, fusil, 0, 0.025, 0.64);
  canon.rotation.x = Math.PI / 2;
  const freno = cilindro(0.03, 0.032, 0.095, 8, mat.metalOscuro, fusil, 0, 0.025, 0.86);
  freno.rotation.x = Math.PI / 2;
  for (let i = -1; i <= 1; i++) {
    caja(0.066, 0.012, 0.016, mat.goma, fusil, 0, 0.025, 0.86 + i * 0.024);
  }
  caja(0.035, 0.035, 0.04, mat.armaMetal, fusil, 0, 0.055, 0.55);
  esfera(0.022, mat.luz, fusil, 0, 0.025, 0.91, 1, 1, 0.4);

  // Mira holográfica y linterna táctica.
  caja(0.052, 0.035, 0.085, mat.armaMetal, fusil, 0, 0.115, -0.03);
  caja(0.012, 0.06, 0.02, mat.armaMetal, fusil, -0.024, 0.155, -0.06);
  caja(0.012, 0.06, 0.02, mat.armaMetal, fusil, 0.024, 0.155, -0.06);
  caja(0.05, 0.012, 0.02, mat.armaMetal, fusil, 0, 0.18, -0.06);
  caja(0.036, 0.043, 0.008, mat.luz, fusil, 0, 0.153, -0.06);
  const linterna = cilindro(0.021, 0.021, 0.1, 8, mat.metalOscuro, fusil, 0.052, 0.02, 0.34);
  linterna.rotation.x = Math.PI / 2;
  esfera(0.016, mat.luz, fusil, 0.052, 0.02, 0.396, 1, 1, 0.45);

  return fusil;
}

// --- Operativo GLB con esqueleto y animaciones (CC0, Grab3D) ----------------
// Soldado blindado optimizado (~43 k triángulos, texturas 1K WebP) con clips
// `walk` y `run`. El apuntado, reposo, gestos y muerte se superponen sobre los
// huesos para conservar el contrato de animación del juego.

const operativoGLB = {
  promesa: null,
  prototipo: null,
  fallido: false,
  pendientes: [],
  temporizador: null,
};
const _eulerHueso = new THREE.Euler(0, 0, 0, 'XYZ');
const _quatHueso = new THREE.Quaternion();
const _quatDelta = new THREE.Quaternion();

// El montaje del GLB se aplaza hasta que el primer fotograma está listo y la
// portada se ha cerrado: así el operativo procedural cubre el arranque sin
// añadir compilación de shaders ni carga de texturas a la primera pantalla.
function programarMontajeOperativo() {
  if (operativoGLB.temporizador != null) return;
  operativoGLB.temporizador = setTimeout(() => {
    operativoGLB.temporizador = null;
    if (operativoGLB.fallido || !operativoGLB.pendientes.length) return;
    const portada =
      typeof document !== 'undefined' ? document.getElementById('portada-iron-veil') : null;
    if (!operativoGLB.prototipo || portada || (typeof window !== 'undefined' && !window.__listo)) {
      programarMontajeOperativo();
      return;
    }
    const cola = operativoGLB.pendientes.splice(0);
    for (const montar of cola) montar(operativoGLB.prototipo);
  }, 100);
}

function cargarOperativoGLB() {
  if (operativoGLB.promesa) return operativoGLB.promesa;
  operativoGLB.promesa = new GLTFLoader()
    .loadAsync(import.meta.env.BASE_URL + 'modelos/personaje/operativo.glb')
    .then((gltf) => {
      operativoGLB.prototipo = { escena: gltf.scene, clips: gltf.animations };
      programarMontajeOperativo();
      return operativoGLB.prototipo;
    })
    .catch((error) => {
      operativoGLB.fallido = true;
      operativoGLB.pendientes.length = 0;
      console.warn('No se pudo cargar el operativo GLB; se mantiene el modelo procedural.', error);
      return null;
    });
  return operativoGLB.promesa;
}

function crearFusilOperativo(mat) {
  const fusil = new THREE.Group();
  caja(0.075, 0.12, 0.28, mat.armaPolimero, fusil, 0, -0.01, -0.3);
  caja(0.085, 0.145, 0.04, mat.goma, fusil, 0, -0.015, -0.45);
  caja(0.1, 0.125, 0.46, mat.armaMetal, fusil, 0, 0.01, 0.04);
  caja(0.088, 0.09, 0.36, mat.armaPolimero, fusil, 0, 0.015, 0.36);
  const canon = cilindro(0.022, 0.022, 0.42, 10, mat.armaMetal, fusil, 0, 0.025, 0.7);
  canon.rotation.x = Math.PI / 2;
  caja(0.05, 0.19, 0.09, mat.armaPolimero, fusil, 0, -0.135, 0.06);
  caja(0.034, 0.045, 0.16, mat.armaMetal, fusil, 0, 0.115, 0.05);
  caja(0.02, 0.026, 0.06, mat.acento, fusil, 0.062, 0.05, 0.16);
  esfera(0.018, mat.luz, fusil, 0.058, 0.06, 0.53);
  return fusil;
}

// `ponerHueso` recibe ángulos en los ejes del modelo (X derecha, Y arriba,
// Z frente), no en los ejes locales Mixamo; así las poses son legibles y
// estables aunque cambie la orientación de reposo de cada hueso.
function ponerHueso(glb, nombre, x, y, z) {
  const hueso = glb.huesos[nombre];
  if (!hueso) return;
  const base = glb.rest.get(hueso);
  const mundo = glb.restMundo.get(hueso);
  if (!base || !mundo) return;
  _eulerHueso.set(x, y, z, 'XYZ');
  _quatHueso.setFromEuler(_eulerHueso);
  // delta local = restMundo⁻¹ · deltaModelo · restMundo
  _quatDelta.copy(mundo).invert().multiply(_quatHueso).multiply(mundo);
  hueso.quaternion.copy(base).multiply(_quatDelta);
}

function restaurarHuesos(glb) {
  for (const [hueso, base] of glb.rest) hueso.quaternion.copy(base);
}

// --- Equipo táctico procedural de alta fidelidad ----------------------------
// Materiales del equipo compartidos entre todos los operativos: en vez de una
// docena de materiales por personaje (y decenas de mallas), las piezas se
// agrupan en unos pocos lotes con color por vértice. Así el coste de dibujo y
// de memoria no crece con cada operativo.
const _equipoCache = { base: null, acentos: new Map(), luces: new Map(), parches: new Map() };

function materialesEquipoBase() {
  if (_equipoCache.base) return _equipoCache.base;
  const tela = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.04,
    envMapIntensity: 0.75,
  });
  if (typeof document !== 'undefined') {
    try {
      const trama = tejidoPBR('#8a8a8a', { repeticiones: [3, 3], semilla: 9 });
      tela.normalMap = trama.normalMap;
      tela.normalScale.set(0.4, 0.4);
    } catch (e) {
      // Sin textura de tejido el equipo sigue viéndose correctamente.
    }
  }
  const metal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.4,
    metalness: 0.86,
    envMapIntensity: 0.9,
  });
  const lente = new THREE.MeshPhysicalMaterial({
    color: 0x07131a,
    roughness: 0.05,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.5,
    emissive: 0x05121a,
    emissiveIntensity: 0.22,
  });
  _equipoCache.base = { tela, metal, lente };
  return _equipoCache.base;
}

function materialesEquipoAcento(acento) {
  let par = _equipoCache.acentos.get(acento);
  if (!par) {
    par = {
      acento: new THREE.MeshStandardMaterial({
        color: acento,
        emissive: acento,
        emissiveIntensity: 0.85,
        roughness: 0.32,
        metalness: 0.25,
      }),
      luz: new THREE.MeshBasicMaterial({ color: acento, toneMapped: false }),
    };
    _equipoCache.acentos.set(acento, par);
  }
  return par;
}

function materialParcheEquipo(clase, acento, color) {
  const clave = `${clase ?? 'asalto'}|${acento ?? 0x8ffcff}|${color ?? 0}`;
  let m = _equipoCache.parches.get(clave);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: texturaParche(clase, acento, color),
      roughness: 0.86,
      metalness: 0.0,
    });
    _equipoCache.parches.set(clave, m);
  }
  return m;
}

// `convertir(mat)` permite llevar cada material original a un lote compartido
// con color por vértice. Devuelve `{ material, color }` o `null` para conservar
// el material original. Las geometrías resultantes son propias de cada
// personaje (se liberan al destruirlo); los materiales son compartidos.
function fusionarPorMaterial(grupo, nombre = 'equipo', convertir = null) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
  const porMaterial = new Map();
  const piezas = [];
  grupo.traverse((o) => {
    if (o.isMesh && o.geometry) piezas.push(o);
  });
  for (const o of piezas) {
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat) continue;
    const destino = convertir ? convertir(mat) : null;
    const matDestino = destino?.material ?? mat;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const n = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const attr of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(attr)) g.deleteAttribute(attr);
    }
    g.morphAttributes = {};
    g.clearGroups();
    const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    g.applyMatrix4(rel);
    if (destino?.color) {
      const c = destino.color;
      const n = g.getAttribute('position').count;
      const colores = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        colores[i * 3] = c.r;
        colores[i * 3 + 1] = c.g;
        colores[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
    }
    let lista = porMaterial.get(matDestino);
    if (!lista) {
      lista = [];
      porMaterial.set(matDestino, lista);
    }
    lista.push(g);
  }
  const salida = new THREE.Group();
  salida.name = nombre;
  for (const [mat, geos] of porMaterial) {
    let geo = geos.length === 1 ? geos[0] : null;
    if (!geo) {
      try {
        geo = mergeGeometries(geos, false);
      } catch (e) {
        geo = null;
      }
    }
    if (!geo) {
      for (const g of geos) {
        const m = new THREE.Mesh(g, mat);
        m.castShadow = false;
        m.receiveShadow = true;
        m.userData.materialCompartido = true;
        salida.add(m);
      }
      continue;
    }
    geo.computeBoundingSphere();
    const malla = new THREE.Mesh(geo, mat);
    // El cuerpo GLB ya proyecta la sombra del operativo; el equipo recibe luz
    // y sombras pero no se vuelve a dibujar en el mapa de sombras.
    malla.castShadow = false;
    malla.receiveShadow = true;
    malla.userData.materialCompartido = true;
    salida.add(malla);
  }
  return salida;
}

// Parche de unidad/clase pintado sobre tela (se usa en hombro y espalda).
function texturaParche(clase, acento, color) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const acc = '#' + new THREE.Color(acento ?? 0x8ffcff).getHexString();
  const camo = '#' + new THREE.Color(color ?? 0x2ec4d6).multiplyScalar(0.45).getHexString();
  ctx.fillStyle = '#171b1c';
  ctx.fillRect(0, 0, 128, 128);
  // Trama de tejido.
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = '#3a4140';
  ctx.lineWidth = 1;
  for (let i = 0; i < 128; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = acc;
  ctx.lineWidth = 5;
  ctx.strokeRect(11, 11, 106, 106);
  ctx.fillStyle = camo;
  ctx.beginPath();
  if (clase === 'pesada') {
    // Escudo.
    ctx.moveTo(64, 24);
    ctx.lineTo(98, 38);
    ctx.lineTo(94, 78);
    ctx.lineTo(64, 104);
    ctx.lineTo(34, 78);
    ctx.lineTo(30, 38);
    ctx.closePath();
  } else if (clase === 'explorador') {
    // Rombo con mira.
    ctx.moveTo(64, 22);
    ctx.lineTo(104, 64);
    ctx.lineTo(64, 106);
    ctx.lineTo(24, 64);
    ctx.closePath();
  } else {
    // Galón de asalto.
    ctx.moveTo(64, 22);
    ctx.lineTo(102, 64);
    ctx.lineTo(88, 64);
    ctx.lineTo(64, 39);
    ctx.lineTo(40, 64);
    ctx.lineTo(26, 64);
    ctx.closePath();
  }
  ctx.fill();
  ctx.strokeStyle = '#0d1010';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = acc;
  ctx.font = '900 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clase === 'explorador' ? '09' : clase === 'pesada' ? 'XII' : 'IV', 64, 68);
  // Desgaste del parche.
  const rnd = prngLocal(91 + (clase?.length ?? 0) * 17);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 4, 1 + rnd() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.flipY = false;
  return t;
}

function prngLocal(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Construye el equipo de combate de cada clase en coordenadas del modelo. Cada
// grupo se fusiona y se ata a un hueso en `montarOperadorGLB`.
function crearEquipoDetallado(clase, mat, opciones = {}) {
  const esPesada = clase === 'pesada';
  const esExplorador = clase === 'explorador';
  const P = {};
  for (const n of [
    'cabeza', 'torso', 'cintura',
    'brazoIzq', 'brazoDer', 'anteIzq', 'anteDer',
    'piernaIzq', 'piernaDer', 'espinillaIzq', 'espinillaDer',
    'pieIzq', 'pieDer',
  ]) {
    P[n] = new THREE.Group();
  }
  const {
    chaleco, chalecoDetalle, metal, metalOscuro, goma, acento, luz,
    lenteOptico, telaTactica, naranja, armaMetal, armaPolimero, laton,
  } = mat;

  // Lotes compartidos: tela/polímero/goma y metales usan color por vértice, de
  // modo que todo el equipo de un hueso se dibuja en 2-4 mallas en vez de una
  // por material. Los acentos (emisivos) y los parches se cachean por color.
  const acentoHex = opciones.acento ?? 0x8ffcff;
  const base = materialesEquipoBase();
  const acentos = materialesEquipoAcento(acentoHex);
  const matParche = materialParcheEquipo(clase, acentoHex, opciones.color);
  const mapaMaterial = new Map();
  const aTela = (m) => mapaMaterial.set(m, { material: base.tela, color: m.color });
  const aMetal = (m) => mapaMaterial.set(m, { material: base.metal, color: m.color });
  aTela(chaleco);
  aTela(chalecoDetalle);
  aTela(telaTactica);
  aTela(goma);
  aTela(naranja);
  aTela(armaPolimero);
  aMetal(metal);
  aMetal(metalOscuro);
  aMetal(armaMetal);
  aMetal(laton);
  mapaMaterial.set(lenteOptico, { material: base.lente });
  mapaMaterial.set(acento, { material: acentos.acento });
  mapaMaterial.set(luz, { material: acentos.luz });
  mapaMaterial.set(matParche, { material: matParche });
  const convertir = (m) => mapaMaterial.get(m) ?? null;
  const fusionar = (grupo, nombre) => fusionarPorMaterial(grupo, nombre, convertir);

  // --- Utilidades locales de modelado --------------------------------------
  // LOD ligero: las piezas pequeñas usan cajas simples y los cilindros/arcos
  // bajan segmentos; las grandes conservan el bisel redondeado (1 segmento).
  const cajaE = (p, m, w, h, d, x, y, z, rayos = 0.015, rx = 0, ry = 0, rz = 0) => {
    const minLado = Math.min(w, h, d);
    const geo = minLado < 0.028 || Math.max(w, h, d) < 0.085
      ? new THREE.BoxGeometry(w, h, d)
      : cajaRedondeada(w, h, d, Math.min(rayos, minLado * 0.42), 1);
    const me = pieza(geo, m, p, x, y, z);
    me.rotation.set(rx, ry, rz);
    return me;
  };
  const cilE = (p, m, r, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) => {
    const lados = Math.max(5, Math.min(seg, r >= 0.025 ? 12 : 8));
    const me = pieza(new THREE.CylinderGeometry(r, r, h, lados, 1), m, p, x, y, z);
    me.rotation.set(rx, ry, rz);
    return me;
  };
  const esfE = (p, m, r, x, y, z, sx = 1, sy = 1, sz = 1, wx = 12, wy = 8) => {
    const me = pieza(new THREE.SphereGeometry(r, Math.max(6, Math.min(wx, 10)), Math.max(4, Math.min(wy, 7))), m, p, x, y, z);
    me.scale.set(sx, sy, sz);
    return me;
  };
  const barra = (p, m, r, a, b, seg = 7) => {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const d = vb.clone().sub(va);
    const len = d.length() || 0.001;
    const me = pieza(new THREE.CylinderGeometry(r, r, len, Math.max(4, Math.min(seg, 8)), 1), m, p,
      (va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return me;
  };
  const aroE = (p, m, radio, tubo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const me = pieza(new THREE.TorusGeometry(radio, tubo, 5, 12), m, p, x, y, z);
    me.rotation.set(rx, ry, rz);
    me.scale.set(sx, sy, sz);
    return me;
  };
  const tornE = (p, x, y, z, r = 0.008, h = 0.012, rx = Math.PI / 2, m = metal) =>
    cilE(p, m, r, h, x, y, z, rx, 0, 0, 6);
  const banda = (p, m, r, x1, y1, z1, x2, y2, z2) => barra(p, m, r, [x1, y1, z1], [x2, y2, z2], 8);

  // Parche de clase (material cacheado con textura).
  const parche = (p, w, h, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const me = pieza(new THREE.PlaneGeometry(w, h), matParche, p, x, y, z);
    me.rotation.set(rx, ry, rz);
    me.castShadow = false;
    return me;
  };

  // =========================================================================
  // CABEZA: casco táctico, NVG plegado, comunicaciones y protección facial
  // =========================================================================
  {
    const p = P.cabeza;
    // Banda de forro y carriles laterales del casco.
    cajaE(p, telaTactica, 0.222, 0.036, 0.236, 0, 1.772, 0.006, 0.06);
    for (const sx of [-1, 1]) {
      cajaE(p, metalOscuro, 0.02, 0.034, 0.118, sx * 0.113, 1.735, 0.012, 0.006);
      cajaE(p, chalecoDetalle, 0.028, 0.015, 0.086, sx * 0.118, 1.735, 0.012, 0.004);
      tornE(p, sx * 0.127, 1.735, 0.012, 0.006, 0.018, 0, metalOscuro);
      // Auricular táctico con almohadilla y luz tenue.
      cilE(p, goma, 0.044, 0.032, sx * 0.128, 1.705, 0.0, 0, 0, Math.PI / 2, 14);
      cilE(p, metalOscuro, 0.034, 0.036, sx * 0.128, 1.705, 0.0, 0, 0, Math.PI / 2, 12);
      cilE(p, acento, 0.007, 0.008, sx * 0.148, 1.705, 0.0, 0, 0, Math.PI / 2, 8);
      // Soporte del auricular y cable.
      barra(p, goma, 0.006, [sx * 0.128, 1.735, -0.02], [sx * 0.102, 1.80, -0.07], 5);
    }
    // Micrófono de boom.
    barra(p, metalOscuro, 0.0055, [0.122, 1.688, 0.03], [0.068, 1.645, 0.112], 6);
    barra(p, metalOscuro, 0.005, [0.068, 1.645, 0.112], [0.026, 1.634, 0.142], 6);
    cajaE(p, goma, 0.03, 0.022, 0.03, 0.02, 1.63, 0.146, 0.009);
    // Arnés del casco.
    barra(p, goma, 0.007, [0.128, 1.72, -0.02], [0.035, 1.845, -0.085], 5);
    barra(p, goma, 0.007, [-0.128, 1.72, -0.02], [-0.035, 1.845, -0.085], 5);
    // Shroud frontal y brazo plegado del visor nocturno.
    cajaE(p, metalOscuro, 0.06, 0.044, 0.03, 0, 1.80, 0.118, 0.008);
    tornE(p, 0.019, 1.80, 0.135, 0.0055, 0.012, Math.PI / 2, metal);
    tornE(p, -0.019, 1.80, 0.135, 0.0055, 0.012, Math.PI / 2, metal);
    cajaE(p, metalOscuro, 0.024, 0.02, 0.07, 0, 1.836, 0.158, 0.006, -0.55);
    if (esExplorador) {
      // Monocular ligero plegado.
      cajaE(p, metalOscuro, 0.045, 0.036, 0.05, 0, 1.866, 0.192, 0.01, -0.55);
      barra(p, metalOscuro, 0.023, [0, 1.846, 0.168], [0, 1.898, 0.24], 12);
      iluminarLente(p, 0, 1.902, 0.244, 0.019, -0.55);
    } else {
      // Visor nocturno binocular plegado (dos tubos y puente).
      cajaE(p, metalOscuro, 0.10, 0.034, 0.038, 0, 1.866, 0.19, 0.01, -0.55);
      for (const sx of [-1, 1]) {
        barra(p, goma, 0.024, [sx * 0.032, 1.848, 0.166], [sx * 0.032, 1.902, 0.238], 12);
        barra(p, metalOscuro, 0.026, [sx * 0.032, 1.846, 0.162], [sx * 0.032, 1.862, 0.185], 12);
        iluminarLente(p, sx * 0.032, 1.905, 0.242, 0.019, -0.55);
        tornE(p, sx * 0.055, 1.868, 0.19, 0.005, 0.02, 0, metal);
      }
    }
    // Batería trasera del casco con cable al auricular.
    cajaE(p, chaleco, 0.095, 0.075, 0.045, 0, 1.745, -0.132, 0.016);
    cajaE(p, chalecoDetalle, 0.075, 0.02, 0.02, 0, 1.775, -0.152, 0.006);
    cajaE(p, acento, 0.024, 0.008, 0.006, 0.02, 1.738, -0.157, 0.002);
    barra(p, goma, 0.006, [0.03, 1.735, -0.15], [0.10, 1.705, -0.10], 5);

    if (esPesada) {
      // Casco pesado: visor balístico, placas mandibulares y collarín.
      cajaE(p, chalecoDetalle, 0.20, 0.034, 0.04, 0, 1.806, 0.118, 0.012, -0.15);
      tornE(p, -0.075, 1.81, 0.135, 0.006, 0.014, Math.PI / 2, metal);
      tornE(p, 0.075, 1.81, 0.135, 0.006, 0.014, Math.PI / 2, metal);
      for (const sx of [-1, 1]) {
        cajaE(p, chalecoDetalle, 0.058, 0.092, 0.095, sx * 0.068, 1.652, 0.062, 0.018, 0.08, sx * 0.28, 0);
        torneE2(p, sx * 0.086, 1.672, 0.098, 0.008);
        // Filtro/respirador lateral.
        cilE(p, metalOscuro, 0.023, 0.04, sx * 0.095, 1.628, 0.085, 0, 0, Math.PI / 2, 10);
        cilE(p, goma, 0.018, 0.044, sx * 0.097, 1.628, 0.085, 0, 0, Math.PI / 2, 10);
      }
      cajaE(p, chalecoDetalle, 0.12, 0.062, 0.075, 0, 1.612, 0.112, 0.022);
      for (const x of [-0.032, 0, 0.032]) {
        cajaE(p, metalOscuro, 0.016, 0.03, 0.01, x, 1.604, 0.151, 0.004);
      }
      // Collarín blindado trasero y lateral.
      for (const sx of [-1, 0, 1]) {
        cajaE(p, chaleco, sx === 0 ? 0.18 : 0.06, 0.075, 0.05, sx * 0.09, 1.555, -0.075 + (sx === 0 ? -0.02 : 0.02), 0.02, 0.12, sx * 0.35, 0);
      }
      cajaE(p, metalOscuro, 0.09, 0.02, 0.02, 0, 1.59, -0.108, 0.006);
    } else if (esExplorador) {
      // Capucha/pañoleta de explorador alrededor del casco y cuello.
      aroE(p, telaTactica, 0.122, 0.022, 0, 1.752, -0.01, Math.PI / 2, 0, 0, 1, 1.05, 1.05);
      cajaE(p, telaTactica, 0.20, 0.028, 0.05, 0, 1.79, -0.005, 0.012, -0.1);
    } else {
      // Braga táctica en el cuello.
      aroE(p, telaTactica, 0.105, 0.026, 0, 1.55, 0.005, Math.PI / 2, 0, 0, 1, 1.12, 0.9);
      cajaE(p, telaTactica, 0.11, 0.09, 0.035, 0, 1.50, 0.115, 0.02, 0.18);
    }
  }

  function iluminarLente(p, x, y, z, r, rx) {
    const l = pieza(esferaSuave(r, 12, 8), lenteOptico, p, x, y, z);
    l.scale.set(1, 0.9, 0.42);
    l.rotation.x = rx + Math.PI / 2;
    const aroL = aroE(p, metal, r * 0.95, 0.0032, x, y, z - 0.018, rx + Math.PI / 2, 0, 0);
    return l;
  }
  function torneE2(p, x, y, z, r) {
    return cilE(p, metal, r, 0.012, x, y, z, Math.PI / 2, 0, 0, 6);
  }

  // =========================================================================
  // TORSO: chaleco portaplacas, MOLLE, cargadores, radio, mochila y correas
  // =========================================================================
  {
    const p = P.torso;
    const anchoPack = esExplorador ? 0.24 : esPesada ? 0.36 : 0.28;
    const altoPack = esExplorador ? 0.24 : esPesada ? 0.36 : 0.30;
    const fondoPack = esExplorador ? 0.10 : esPesada ? 0.17 : 0.12;

    // Chaleco portaplacas con paneles acolchados y placas.
    cajaE(p, chaleco, 0.335, 0.31, 0.062, 0, 1.335, 0.165, 0.032);
    cajaE(p, chalecoDetalle, 0.27, 0.105, 0.042, 0, 1.445, 0.188, 0.02);
    if (esPesada) {
      cajaE(p, chalecoDetalle, 0.30, 0.24, 0.03, 0, 1.33, 0.204, 0.03);
      cajaE(p, metalOscuro, 0.26, 0.055, 0.024, 0, 1.375, 0.22, 0.012);
      for (const x of [-0.10, 0, 0.10]) {
        tornE(p, x, 1.46, 0.21, 0.007, 0.016, Math.PI / 2, metal);
      }
    } else if (esExplorador) {
      cajaE(p, telaTactica, 0.25, 0.05, 0.03, 0, 1.325, 0.202, 0.014);
    }
    // Paneles laterales (cummerbund) con placas y correas.
    for (const sx of [-1, 1]) {
      cajaE(p, chaleco, 0.07, 0.17, 0.21, sx * 0.205, 1.305, 0.012, 0.022);
      cajaE(p, chalecoDetalle, 0.026, 0.11, 0.14, sx * 0.238, 1.305, 0.012, 0.012);
      for (const y of [1.265, 1.335]) {
        cajaE(p, goma, 0.03, 0.016, 0.1, sx * 0.242, y, 0.012, 0.006);
        tornE(p, sx * 0.246, y, 0.045, 0.0055, 0.012, 0, metal);
      }
      // Tirantes acolchados sobre los hombros.
      cajaE(p, chaleco, 0.072, 0.03, 0.20, sx * 0.118, 1.505, 0.02, 0.016, -0.1);
      cajaE(p, chalecoDetalle, 0.05, 0.022, 0.06, sx * 0.118, 1.52, 0.10, 0.01, -0.35);
      tornE(p, sx * 0.118, 1.51, 0.128, 0.007, 0.012, Math.PI / 2, metal);
    }
    // Cintas MOLLE horizontales y verticales del pecho.
    for (const y of [1.372, 1.398, 1.424]) {
      cajaE(p, telaTactica, 0.29, 0.011, 0.012, 0, y, 0.2, 0.003);
    }
    for (let i = -4; i <= 4; i++) {
      cajaE(p, telaTactica, 0.012, 0.095, 0.011, i * 0.034, 1.398, 0.2, 0.0025);
    }
    // Cargadores de fusil en el pecho.
    const numCargadores = esExplorador ? 2 : 3;
    const xsCarg = numCargadores === 2 ? [-0.055, 0.055] : [-0.098, 0, 0.098];
    for (const x of xsCarg) {
      cajaE(p, chaleco, 0.078, 0.115, 0.052, x, 1.238, 0.207, 0.018);
      cajaE(p, chalecoDetalle, 0.082, 0.034, 0.058, x, 1.296, 0.211, 0.012);
      tornE(p, x, 1.284, 0.242, 0.0065, 0.01, Math.PI / 2, metal);
      // Cargador asomando con lengüeta.
      cajaE(p, armaPolimero, 0.05, 0.058, 0.03, x, 1.322, 0.205, 0.008);
      cajaE(p, goma, 0.026, 0.028, 0.014, x, 1.352, 0.208, 0.006);
      cajaE(p, goma, 0.024, 0.012, 0.012, x, 1.248, 0.236, 0.004);
    }
    // Panel administrativo con cremallera y parche en el pecho.
    if (!esExplorador) {
      cajaE(p, chaleco, 0.10, 0.072, 0.036, 0.10, 1.412, 0.205, 0.014);
      cajaE(p, goma, 0.086, 0.008, 0.014, 0.10, 1.43, 0.222, 0.004);
      parche(p, 0.06, 0.06, 0.10, 1.398, 0.225, 0, 0, 0);
    }
    // Radio de hombro con antena, botones y cable al auricular.
    cajaE(p, armaPolimero, 0.06, 0.118, 0.042, -0.142, 1.455, 0.152, 0.012, 0, -0.12, 0);
    cajaE(p, metalOscuro, 0.048, 0.036, 0.012, -0.143, 1.482, 0.176, 0.005, 0, -0.12, 0);
    cajaE(p, acento, 0.014, 0.008, 0.008, -0.157, 1.494, 0.181, 0.003);
    cilE(p, goma, 0.01, 0.022, -0.158, 1.522, 0.15, 0, 0, 0, 8);
    barra(p, goma, 0.0055, [-0.158, 1.53, 0.148], [-0.178, 1.70, 0.09], 6);
    barra(p, goma, 0.005, [-0.135, 1.40, 0.17], [-0.11, 1.52, 0.145], 5);
    // Porta-torniquete con banda naranja en el tirante izquierdo.
    cilE(p, telaTactica, 0.018, 0.05, 0.128, 1.49, 0.095, Math.PI / 2, 0, 0, 8);
    cilE(p, naranja, 0.019, 0.02, 0.128, 1.49, 0.105, Math.PI / 2, 0, 0, 8);
    // Vaina multiusos en el costado izquierdo.
    cajaE(p, chaleco, 0.055, 0.04, 0.14, 0.132, 1.265, 0.155, 0.012, 0.15, 0.35, 0);
    cilE(p, armaPolimero, 0.015, 0.06, 0.10, 1.285, 0.215, 0, 0, 0.5, 8);
    // ------------------------------------------------ Espalda / mochila
    cajaE(p, chaleco, anchoPack, altoPack, fondoPack, 0, 1.35, -0.205, 0.032);
    cajaE(p, chalecoDetalle, anchoPack * 0.72, altoPack * 0.55, 0.03, 0, 1.37, -0.205 - fondoPack / 2, 0.02);
    for (const y of [1.26, 1.30, 1.34, 1.38]) {
      cajaE(p, telaTactica, anchoPack * 0.8, 0.012, 0.012, 0, y, -0.205 - fondoPack / 2 - 0.014, 0.003);
    }
    for (const sx of [-1, 1]) {
      cajaE(p, goma, 0.022, altoPack * 0.86, 0.02, sx * anchoPack * 0.3, 1.35, -0.205 - fondoPack / 2 - 0.022, 0.006);
      tornE(p, sx * anchoPack * 0.3, 1.44, -0.205 - fondoPack / 2 - 0.034, 0.007, 0.014, Math.PI / 2, metal);
      // Bolsillos laterales.
      cajaE(p, chalecoDetalle, 0.055, 0.13, 0.085, sx * (anchoPack / 2 + 0.018), 1.31, -0.205, 0.018);
    }
    // Esterilla enrollada y correas en la parte superior.
    cilE(p, telaTactica, 0.045, anchoPack * 0.9, 0, 1.35 + altoPack / 2 + 0.022, -0.215, 0, 0, Math.PI / 2, 12);
    for (const sx of [-1, 1]) {
      aroE(p, goma, 0.048, 0.008, sx * anchoPack * 0.28, 1.35 + altoPack / 2 + 0.022, -0.215, 0, Math.PI / 2, 0);
    }
    // Antena de la mochila.
    barra(p, goma, 0.006, [0.1, 1.35 + altoPack / 2, -0.24], [0.13, 1.75, -0.31], 6);
    esfE(p, acento, 0.012, 0.13, 1.76, -0.31);
    // Tubo de hidratación sobre el hombro derecho.
    if (!esPesada) {
      barra(p, goma, 0.006, [-0.115, 1.5, -0.12], [-0.13, 1.53, 0.05], 6);
      barra(p, goma, 0.006, [-0.13, 1.53, 0.05], [-0.108, 1.42, 0.172], 6);
      cilE(p, goma, 0.009, 0.022, -0.108, 1.418, 0.176, 0, 0, 0, 8);
    }
    // Parche grande en la espalda.
    parche(p, 0.10, 0.10, 0, 1.40, -0.205 - fondoPack / 2 - 0.018, 0, Math.PI, 0);

    if (esPesada) {
      // Módulo de energía, baterías, cables gemelos y canana de cartuchos.
      cajaE(p, metalOscuro, 0.20, 0.16, 0.045, 0, 1.35, -0.205 - fondoPack / 2 - 0.02, 0.02);
      for (const y of [1.31, 1.34, 1.37]) {
        cajaE(p, goma, 0.15, 0.012, 0.016, 0, y, -0.205 - fondoPack / 2 - 0.046, 0.004);
      }
      cajaE(p, acento, 0.06, 0.012, 0.01, 0, 1.405, -0.205 - fondoPack / 2 - 0.048, 0.003);
      for (const sx of [-1, 1]) {
        cilE(p, metalOscuro, 0.032, 0.2, sx * 0.155, 1.33, -0.22, 0, 0, 0, 10);
        cilE(p, metal, 0.035, 0.03, sx * 0.155, 1.43, -0.22, 0, 0, 0, 10);
        barra(p, goma, 0.012, [sx * 0.12, 1.50, -0.22], [sx * 0.08, 1.56, -0.09], 7);
        barra(p, goma, 0.012, [sx * 0.08, 1.56, -0.09], [sx * 0.06, 1.52, 0.08], 7);
      }
      // Canana diagonal con cartuchos de latón.
      barra(p, telaTactica, 0.014, [-0.18, 1.47, 0.155], [0.15, 1.15, 0.19], 5);
      for (let i = 0; i < 7; i++) {
        const k = i / 6;
        const x = -0.155 + k * 0.27;
        const y = 1.445 - k * 0.25;
        const z = 0.19 + k * 0.012;
        cilE(p, laton, 0.011, 0.045, x, y, z, 0.3, 0, 0.55, 8);
        cilE(p, metal, 0.012, 0.012, x, y + 0.02, z - 0.012, 0.3, 0, 0.55, 8);
      }
      // Falda de protección inguinal.
      cajaE(p, chalecoDetalle, 0.17, 0.13, 0.036, 0, 1.13, 0.142, 0.02, 0.22);
      cajaE(p, goma, 0.12, 0.016, 0.02, 0, 1.16, 0.165, 0.006, 0.22);
    } else if (esExplorador) {
      // Visor-range finder en el pecho con lentes y luz de estado.
      cajaE(p, armaPolimero, 0.096, 0.062, 0.05, 0.095, 1.425, 0.218, 0.014);
      for (const sx of [-1, 1]) {
        const x = 0.095 + sx * 0.026;
        cilE(p, metalOscuro, 0.02, 0.016, x, 1.425, 0.248, Math.PI / 2, 0, 0, 14);
        const l = esfE(p, lenteOptico, 0.016, x, 1.425, 0.252, 1, 1, 0.4);
      }
      cajaE(p, acento, 0.02, 0.008, 0.008, 0.132, 1.445, 0.243, 0.003);
      // Pañoleta colgante al pecho.
      cajaE(p, telaTactica, 0.14, 0.13, 0.03, -0.06, 1.40, 0.205, 0.02, -0.12, 0.1, 0.12);
      cajaE(p, telaTactica, 0.09, 0.11, 0.026, -0.11, 1.34, 0.2, 0.018, 0.1, 0.25, -0.22);
    }
  }

  // =========================================================================
  // CINTURA: cinturón, bolsillos, cantimplora, granadas y funda de cuchillo
  // =========================================================================
  {
    const p = P.cintura;
    cajaE(p, chaleco, 0.335, 0.06, 0.24, 0, 1.045, 0, 0.05);
    cajaE(p, goma, 0.34, 0.018, 0.245, 0, 1.045, 0, 0.008);
    cajaE(p, metal, 0.055, 0.05, 0.022, 0, 1.045, 0.128, 0.01);
    cajaE(p, metalOscuro, 0.035, 0.03, 0.016, 0, 1.045, 0.14, 0.006);
    // Bolsillos frontales y traseros.
    for (const sx of [-1, 1]) {
      cajaE(p, chaleco, 0.08, 0.105, 0.055, sx * 0.125, 0.985, 0.115, 0.018);
      cajaE(p, chalecoDetalle, 0.083, 0.03, 0.06, sx * 0.125, 1.03, 0.118, 0.01);
      tornE(p, sx * 0.125, 1.015, 0.148, 0.006, 0.01, Math.PI / 2, metal);
      cajaE(p, chalecoDetalle, 0.06, 0.10, 0.07, sx * 0.155, 0.99, -0.10, 0.02);
    }
    // Bolsa de descarte trasera izquierda.
    cajaE(p, telaTactica, 0.115, 0.11, 0.065, 0.075, 0.975, -0.145, 0.022);
    cajaE(p, goma, 0.118, 0.018, 0.068, 0.075, 1.025, -0.148, 0.008);
    // Cantimplora en el costado derecho.
    cilE(p, telaTactica, 0.042, 0.125, -0.185, 0.985, -0.02, 0, 0, 0.06, 14);
    cilE(p, metalOscuro, 0.035, 0.02, -0.187, 1.055, -0.02, 0, 0, 0.06, 12);
    cilE(p, metal, 0.016, 0.028, -0.188, 1.075, -0.02, 0, 0, 0.06, 10);
    aroE(p, goma, 0.044, 0.008, -0.185, 1.02, -0.02, 0, 0, 0.06);
    // Granadas de humo en el costado izquierdo.
    for (const z of [0.055, 0.105]) {
      cilE(p, armaPolimero, 0.022, 0.095, 0.17, 1.0, z, 0, 0, 0, 12);
      cilE(p, metalOscuro, 0.016, 0.025, 0.17, 1.058, z, 0, 0, 0, 10);
      aroE(p, metal, 0.015, 0.0035, 0.17, 1.075, z, Math.PI / 2, 0, 0);
      cilE(p, naranja, 0.023, 0.012, 0.17, 0.985, z, 0, 0, 0, 12);
    }
    // Mosquetón y funda de cuchillo trasera.
    aroE(p, metal, 0.018, 0.004, -0.13, 1.02, 0.125, Math.PI / 2, 0.4, 0);
    cajaE(p, telaTactica, 0.05, 0.17, 0.035, -0.09, 0.965, -0.135, 0.014, 0.15, 0.25, 0.2);
    cilE(p, armaPolimero, 0.014, 0.075, -0.07, 1.05, -0.145, 0.15, 0, 0.2, 8);
    if (esExplorador) {
      // Cuerda enrollada en el costado izquierdo.
      aroE(p, chaleco, 0.068, 0.022, 0.18, 0.975, -0.075, 0.25, 0.3, Math.PI / 2);
      aroE(p, chaleco, 0.06, 0.02, 0.185, 0.975, -0.075, 0.25, 0.3, Math.PI / 2);
      aroE(p, goma, 0.074, 0.008, 0.18, 0.975, -0.075, 0.25, 0.3, Math.PI / 2);
    }
    if (esPesada) {
      for (const sx of [-1, 1]) {
        cajaE(p, chalecoDetalle, 0.035, 0.13, 0.15, sx * 0.225, 0.99, 0, 0.016, 0, 0, sx * -0.08);
      }
      cajaE(p, chalecoDetalle, 0.15, 0.09, 0.03, 0.01, 0.985, -0.13, 0.02);
    }
  }

  // =========================================================================
  // BRAZOS: hombreras, bandas, codos, brazales y ordenador de muñeca
  // =========================================================================
  function construirBrazo(lado) {
    // lado = +1 izquierdo (x positivo), -1 derecho (x negativo).
    const sup = lado > 0 ? P.brazoIzq : P.brazoDer;
    const ant = lado > 0 ? P.anteIzq : P.anteDer;
    const sx = lado;
    // Hombrera principal y láminas.
    cajaE(sup, chalecoDetalle, 0.155, 0.085, 0.19, sx * 0.192, 1.535, -0.015, 0.03, 0, 0, sx * -0.3);
    cajaE(sup, chaleco, 0.14, 0.06, 0.175, sx * 0.22, 1.475, -0.012, 0.026, 0, 0, sx * -0.42);
    cajaE(sup, metalOscuro, 0.026, 0.022, 0.07, sx * 0.252, 1.51, -0.01, 0.008, 0, 0, sx * -0.35);
    tornE(sup, sx * 0.248, 1.545, 0.045, 0.007, 0.014, 0, metal);
    tornE(sup, sx * 0.248, 1.545, -0.055, 0.007, 0.014, 0, metal);
    if (esPesada) {
      cajaE(sup, chalecoDetalle, 0.15, 0.07, 0.18, sx * 0.242, 1.425, -0.01, 0.028, 0, 0, sx * -0.5);
      cajaE(sup, metalOscuro, 0.07, 0.025, 0.10, sx * 0.225, 1.555, -0.012, 0.012, 0, 0, sx * -0.25);
    } else if (esExplorador) {
      cajaE(sup, telaTactica, 0.12, 0.04, 0.15, sx * 0.215, 1.47, -0.01, 0.02, 0, 0, sx * -0.4);
    }
    // Banda de brazo y pequeño bolsillo/parche.
    banda(sup, goma, 0.062, sx * 0.196, 1.43, -0.035, sx * 0.238, 1.365, -0.038);
    cajaE(sup, chaleco, 0.045, 0.07, 0.06, sx * 0.235, 1.40, 0.02, 0.014, 0, 0, sx * -0.5);
    if (lado > 0) parche(sup, 0.055, 0.055, sx * 0.272, 1.538, -0.012, 0, Math.PI / 2, 0);
    else parche(sup, 0.05, 0.05, sx * 0.268, 1.538, -0.012, 0, -Math.PI / 2, 0);

    // Codo: coderas y correas.
    cajaE(ant, chalecoDetalle, 0.095, 0.105, 0.105, sx * 0.30, 1.252, 0.002, 0.028, 0, 0, sx * 0.2);
    cajaE(ant, armaPolimero, 0.07, 0.07, 0.03, sx * 0.31, 1.25, 0.055, 0.014, 0, 0, sx * 0.2);
    banda(ant, goma, 0.062, sx * 0.285, 1.285, -0.04, sx * 0.32, 1.22, -0.04);
    // Brazal y correas.
    cajaE(ant, chalecoDetalle, 0.092, 0.185, 0.11, sx * 0.375, 1.125, -0.018, 0.026, 0.1, 0, sx * 0.55);
    cajaE(ant, metalOscuro, 0.06, 0.03, 0.07, sx * 0.395, 1.13, 0.035, 0.01, 0, 0, sx * 0.55);
    banda(ant, goma, 0.058, sx * 0.342, 1.19, -0.03, sx * 0.358, 1.16, -0.03);
    banda(ant, goma, 0.052, sx * 0.405, 1.075, 0.0, sx * 0.418, 1.045, 0.0);
    return { sup, ant };
  }
  construirBrazo(1);
  construirBrazo(-1);
  // Ordenador de muñeca en el antebrazo izquierdo.
  cajaE(P.anteIzq, armaPolimero, 0.07, 0.05, 0.03, 0.425, 1.075, -0.062, 0.012, 0.1, 0, 0.55);
  cajaE(P.anteIzq, lenteOptico, 0.05, 0.032, 0.008, 0.42, 1.08, -0.079, 0.004, 0.1, 0, 0.55);
  cajaE(P.anteIzq, acento, 0.022, 0.006, 0.006, 0.432, 1.068, -0.083, 0.002, 0.1, 0, 0.55);
  // Refuerzo mecánico y pistón en el antebrazo derecho.
  cajaE(P.anteDer, metalOscuro, 0.078, 0.15, 0.075, -0.375, 1.128, -0.02, 0.018, 0.1, 0, -0.55);
  barra(P.anteDer, metal, 0.011, [-0.33, 1.215, -0.075], [-0.415, 1.075, -0.06], 7);
  barra(P.anteDer, goma, 0.007, [-0.35, 1.19, -0.06], [-0.40, 1.10, -0.005], 5);

  // =========================================================================
  // PIERNAS: pistolera, fundas de cargador, rodilleras, espinilleras y botas
  // =========================================================================
  // Muslo derecho (x negativo): plataforma y pistolera.
  {
    const p = P.piernaDer;
    cajaE(p, chaleco, 0.085, 0.17, 0.13, -0.19, 0.855, 0.015, 0.024);
    banda(p, goma, 0.088, -0.15, 0.925, 0.0, -0.152, 0.955, 0.0);
    banda(p, goma, 0.08, -0.175, 0.79, -0.01, -0.178, 0.82, -0.01);
    cajaE(p, armaPolimero, 0.068, 0.145, 0.095, -0.222, 0.855, 0.035, 0.018, 0.05, 0, -0.08);
    // Pistola enfundada: corredera, empuñadura y base del cargador.
    cajaE(p, armaMetal, 0.045, 0.07, 0.10, -0.222, 0.92, 0.035, 0.01);
    cajaE(p, armaPolimero, 0.04, 0.08, 0.05, -0.232, 0.865, 0.075, 0.012, 0.2, 0, 0.12);
    cajaE(p, metal, 0.042, 0.016, 0.056, -0.232, 0.82, 0.075, 0.006, 0.2, 0, 0.12);
    cajaE(p, acento, 0.012, 0.008, 0.008, -0.238, 0.9, 0.09, 0.003);
    // Funda de cargador junto a la pistolera.
    cajaE(p, chalecoDetalle, 0.045, 0.09, 0.05, -0.258, 0.9, -0.02, 0.012);
    cajaE(p, armaMetal, 0.032, 0.07, 0.036, -0.258, 0.945, -0.02, 0.008);
  }
  // Muslo izquierdo (x positivo): bolsillo y cargadores; placa extra si pesada.
  {
    const p = P.piernaIzq;
    cajaE(p, chaleco, 0.085, 0.14, 0.11, 0.185, 0.87, 0.02, 0.022);
    cajaE(p, chalecoDetalle, 0.088, 0.035, 0.115, 0.185, 0.92, 0.022, 0.012);
    banda(p, goma, 0.088, 0.15, 0.925, 0.0, 0.152, 0.955, 0.0);
    banda(p, goma, 0.08, 0.175, 0.79, -0.01, 0.178, 0.82, -0.01);
    for (const z of [-0.02, 0.022]) {
      cajaE(p, armaMetal, 0.035, 0.085, 0.036, 0.232, 0.925, z, 0.006);
    }
    if (esPesada) {
      cajaE(p, chalecoDetalle, 0.08, 0.16, 0.05, 0.215, 0.85, 0.085, 0.022, 0, 0, 0.08);
      cajaE(p, chalecoDetalle, 0.08, 0.16, 0.05, -0.215, 0.85, 0.085, 0.022, 0, 0, -0.08);
    }
  }
  // Rodilleras, espinilleras y botas.
  for (const lado of [-1, 1]) {
    const ant = lado > 0 ? P.espinillaIzq : P.espinillaDer;
    const sx = lado;
    // Rodillera: carcasa acolchada, placa rígida, correas y tornillos.
    cajaE(ant, chaleco, 0.12, 0.135, 0.085, sx * 0.152, 0.59, 0.075, 0.032);
    cajaE(ant, chalecoDetalle, 0.092, 0.095, 0.045, sx * 0.152, 0.592, 0.118, 0.026);
    cajaE(ant, armaPolimero, 0.064, 0.065, 0.024, sx * 0.152, 0.592, 0.142, 0.014);
    tornE(ant, sx * 0.152, 0.64, 0.14, 0.007, 0.014, Math.PI / 2, metal);
    tornE(ant, sx * 0.152, 0.545, 0.13, 0.007, 0.014, Math.PI / 2, metal);
    banda(ant, goma, 0.088, sx * 0.152, 0.652, -0.01, sx * 0.156, 0.685, -0.01);
    banda(ant, goma, 0.078, sx * 0.154, 0.52, -0.005, sx * 0.158, 0.553, -0.005);
    if (esPesada) {
      cajaE(ant, chalecoDetalle, 0.135, 0.06, 0.09, sx * 0.155, 0.66, 0.06, 0.022);
    }
    // Espinillera.
    cajaE(ant, chalecoDetalle, 0.095, 0.20, 0.055, sx * 0.168, 0.32, 0.075, 0.022, 0.12);
    cajaE(ant, metalOscuro, 0.06, 0.035, 0.03, sx * 0.17, 0.39, 0.108, 0.01, 0.12);
    banda(ant, goma, 0.074, sx * 0.166, 0.415, 0.0, sx * 0.17, 0.445, 0.0);
    banda(ant, goma, 0.064, sx * 0.182, 0.25, 0.0, sx * 0.186, 0.28, 0.0);
    // Botas: refuerzos de puntera, talón y tobillo.
    const pie = lado > 0 ? P.pieIzq : P.pieDer;
    cajaE(pie, chalecoDetalle, 0.13, 0.075, 0.12, sx * 0.202, 0.065, 0.085, 0.024);
    cajaE(pie, goma, 0.135, 0.03, 0.13, sx * 0.202, 0.028, 0.085, 0.01);
    cajaE(pie, armaPolimero, 0.115, 0.10, 0.07, sx * 0.20, 0.115, -0.10, 0.024);
    cajaE(pie, metalOscuro, 0.125, 0.032, 0.04, sx * 0.202, 0.085, -0.115, 0.01);
    cajaE(pie, goma, 0.125, 0.05, 0.045, sx * 0.20, 0.17, -0.035, 0.016);
    tornE(pie, sx * 0.202, 0.105, 0.148, 0.008, 0.02, Math.PI / 2, metal);
  }

  // =========================================================================
  // Arma en tercera persona: carabina VK-7 simplificada pero detallada
  // =========================================================================
  const crearFusilTP = () => {
    const f = new THREE.Group();
    const cajaF = (m, w, h, d, x, y, z, r = 0.008, rx = 0, ry = 0, rz = 0) => {
      const minLado = Math.min(w, h, d);
      const geo = minLado < 0.026 || Math.max(w, h, d) < 0.07
        ? new THREE.BoxGeometry(w, h, d)
        : cajaRedondeada(w, h, d, Math.min(r, minLado * 0.4), 1);
      const me = pieza(geo, m, f, x, y, z);
      me.rotation.set(rx, ry, rz);
      return me;
    };
    const cilF = (m, r, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 10) => {
      const lados = Math.max(6, Math.min(seg, r >= 0.02 ? 12 : 8));
      const me = pieza(new THREE.CylinderGeometry(r, r, h, lados, 1), m, f, x, y, z);
      me.rotation.set(rx, ry, rz);
      return me;
    };
    // Culata regulable y tubo de buffers.
    cajaF(armaPolimero, 0.07, 0.115, 0.23, 0, -0.005, -0.34, 0.02);
    cajaF(goma, 0.078, 0.135, 0.028, 0, -0.008, -0.47, 0.012);
    cajaF(armaPolimero, 0.055, 0.03, 0.17, 0, 0.095, -0.33, 0.012);
    cilF(armaMetal, 0.021, 0.19, 0, 0.036, -0.20, Math.PI / 2, 0, 0, 12);
    cajaF(armaPolimero, 0.02, 0.05, 0.05, 0.045, -0.025, -0.36, 0.008);
    // Receptor superior e inferior perfilados.
    cajaF(armaMetal, 0.082, 0.075, 0.34, 0, 0.042, -0.02, 0.014);
    cajaF(armaMetal, 0.072, 0.08, 0.17, 0, -0.028, 0.045, 0.014);
    cajaF(armaPolimero, 0.078, 0.06, 0.07, 0, -0.085, -0.04, 0.012, 0.12);
    // Raíl superior con dientes (recorre receptor y guardamanos).
    cajaF(armaMetal, 0.022, 0.014, 0.56, 0, 0.088, 0.02, 0.004);
    for (let i = 0; i < 20; i++) {
      cajaF(armaMetal, 0.024, 0.007, 0.012, 0, 0.099, -0.24 + i * 0.03, 0.002);
    }
    // Guardamanos con ranuras y raíl inferior (delante del receptor).
    cajaF(armaPolimero, 0.074, 0.072, 0.34, 0, 0.038, 0.31, 0.018);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        cajaF(goma, 0.009, 0.022, 0.04, sx * 0.036, 0.04, 0.19 + i * 0.055, 0.003);
      }
    }
    for (let i = 0; i < 6; i++) {
      cajaF(armaMetal, 0.03, 0.009, 0.022, 0, 0.079, 0.19 + i * 0.05, 0.003);
    }
    // Cañón, bloque de gas, freno de boca y boca.
    cilF(armaMetal, 0.013, 0.44, 0, 0.042, 0.68, Math.PI / 2, 0, 0, 12);
    cajaF(armaMetal, 0.036, 0.045, 0.05, 0, 0.062, 0.55, 0.008);
    cilF(armaMetal, 0.023, 0.12, 0, 0.042, 0.90, Math.PI / 2, 0, 0, 12);
    for (let i = 0; i < 3; i++) {
      cajaF(goma, 0.05, 0.009, 0.016, 0, 0.042, 0.875 + i * 0.026, 0.003);
    }
    cilF(luz, 0.012, 0.006, 0, 0.042, 0.962, Math.PI / 2, 0, 0, 10);
    // Cargador curvo.
    for (let i = 0; i < 3; i++) {
      cajaF(armaPolimero, 0.05, 0.075, 0.075, 0, -0.115 - i * 0.062, -0.075 + i * 0.016, 0.01, 0.14 * i);
    }
    cajaF(armaMetal, 0.056, 0.018, 0.084, 0, -0.29, -0.028, 0.006, 0.28);
    // Empuñadura y guardamonte.
    cajaF(armaPolimero, 0.046, 0.14, 0.062, 0, -0.12, -0.105, 0.016, 0.3);
    cajaF(armaMetal, 0.016, 0.014, 0.095, 0, -0.095, -0.025, 0.004);
    cajaF(armaMetal, 0.016, 0.05, 0.014, 0, -0.068, 0.025, 0.004);
    // Óptica holográfica con ventana y lente.
    cajaF(armaMetal, 0.046, 0.02, 0.08, 0, 0.118, -0.04, 0.008);
    for (const sx of [-1, 1]) {
      cajaF(armaMetal, 0.008, 0.055, 0.045, sx * 0.026, 0.158, -0.06, 0.004);
    }
    cajaF(armaMetal, 0.06, 0.01, 0.045, 0, 0.188, -0.06, 0.004);
    pieza(new THREE.PlaneGeometry(0.042, 0.044), lenteOptico, f, 0, 0.158, -0.036);
    pieza(new THREE.PlaneGeometry(0.042, 0.044), lenteOptico, f, 0, 0.158, -0.084);
    // Linterna táctica, asa de carga, tornillos y anillas.
    cilF(armaMetal, 0.02, 0.13, -0.053, 0.036, 0.40, Math.PI / 2, 0, 0, 12);
    cilF(luz, 0.017, 0.006, -0.053, 0.036, 0.468, Math.PI / 2, 0, 0, 12);
    cajaF(armaMetal, 0.03, 0.022, 0.02, -0.048, 0.036, 0.34, 0.006);
    cajaF(armaMetal, 0.05, 0.018, 0.03, 0, 0.075, 0.075, 0.006);
    for (const sx of [-1, 1]) {
      cajaF(armaMetal, 0.014, 0.02, 0.025, sx * 0.046, 0.074, 0.075, 0.004);
      tornE(f, sx * 0.042, 0.02, -0.13, 0.006, 0.008, 0, armaMetal);
      tornE(f, sx * 0.042, 0.02, 0.09, 0.006, 0.008, 0, armaMetal);
    }
    aroE(f, armaMetal, 0.02, 0.004, -0.048, 0.035, -0.245, 0, Math.PI / 2, 0);
    return f;
  };
  const fusil = fusionar(crearFusilTP(), 'fusil_tp');

  return {
    partes: [
      { grupo: fusionar(P.cabeza, 'eq_cabeza'), hueso: 'Head' },
      { grupo: fusionar(P.torso, 'eq_torso'), hueso: 'Spine01' },
      { grupo: fusionar(P.cintura, 'eq_cintura'), hueso: 'Hips' },
      { grupo: fusionar(P.brazoIzq, 'eq_brazo_i'), hueso: 'LeftArm' },
      { grupo: fusionar(P.brazoDer, 'eq_brazo_d'), hueso: 'RightArm' },
      { grupo: fusionar(P.anteIzq, 'eq_ante_i'), hueso: 'LeftForeArm' },
      { grupo: fusionar(P.anteDer, 'eq_ante_d'), hueso: 'RightForeArm' },
      { grupo: fusionar(P.piernaIzq, 'eq_pierna_i'), hueso: 'LeftUpLeg' },
      { grupo: fusionar(P.piernaDer, 'eq_pierna_d'), hueso: 'RightUpLeg' },
      { grupo: fusionar(P.espinillaIzq, 'eq_espinilla_i'), hueso: 'LeftLeg' },
      { grupo: fusionar(P.espinillaDer, 'eq_espinilla_d'), hueso: 'RightLeg' },
      { grupo: fusionar(P.pieIzq, 'eq_pie_i'), hueso: 'LeftFoot' },
      { grupo: fusionar(P.pieDer, 'eq_pie_d'), hueso: 'RightFoot' },
    ],
    fusil,
  };
}

// Textura base del operativo con desgaste real: suciedad, polvo, rozaduras y
// arañazos superpuestos sobre el mapa de camuflaje del GLB (se procesa una vez
// y se comparte entre todos los clones).
function procesarMapaOperativo(tex) {
  if (!tex || !tex.image || typeof document === 'undefined') return tex;
  try {
    const tam = 1024;
    const c = document.createElement('canvas');
    c.width = c.height = tam;
    const ctx = c.getContext('2d');
    ctx.drawImage(tex.image, 0, 0, tam, tam);
    const rnd = prngLocal(20261230);
    // Manchas de barro/polvo multiplicadas sobre el color base.
    ctx.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 150; i++) {
      const x = rnd() * tam;
      const y = rnd() * tam;
      const r = 24 + rnd() * 110;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const tono = 84 + Math.floor(rnd() * 46);
      g.addColorStop(0, `rgba(${tono + 12},${tono + 6},${tono - 6},${0.12 + rnd() * 0.22})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.5 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Oscurecido general y suciedad en zonas bajas.
    const grad = ctx.createLinearGradient(0, 0, 0, tam);
    grad.addColorStop(0, 'rgba(192,192,186,1)');
    grad.addColorStop(0.72, 'rgba(162,158,150,1)');
    grad.addColorStop(1, 'rgba(120,114,106,1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, tam, tam);
    ctx.globalCompositeOperation = 'source-over';
    // Rozaduras y arañazos claros en aristas.
    for (let i = 0; i < 190; i++) {
      const x = rnd() * tam;
      const y = rnd() * tam;
      const largo = 4 + rnd() * 34;
      const ang = (rnd() - 0.5) * 1.4 + (rnd() > 0.5 ? 0 : Math.PI / 2);
      ctx.strokeStyle = rnd() > 0.62
        ? `rgba(225,222,212,${0.10 + rnd() * 0.22})`
        : `rgba(12,14,14,${0.16 + rnd() * 0.28})`;
      ctx.lineWidth = 0.5 + rnd() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * largo, y + Math.sin(ang) * largo);
      ctx.stroke();
    }
    // Motas de barro seco.
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = `rgba(${60 + rnd() * 40 | 0},${54 + rnd() * 36 | 0},${44 + rnd() * 30 | 0},${0.08 + rnd() * 0.2})`;
      ctx.beginPath();
      ctx.arc(rnd() * tam, rnd() * tam, 0.6 + rnd() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.flipY = tex.flipY;
    t.wrapS = tex.wrapS;
    t.wrapT = tex.wrapT;
    t.repeat.copy(tex.repeat);
    t.offset.copy(tex.offset);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  } catch (e) {
    return tex;
  }
}

function montarOperadorGLB(grupo, proto, opciones) {
  const u = grupo.userData;
  if (!u || u.cancelado || !proto) return;
  const mat = u._mat;
  const modelo = clonarEsqueleto(proto.escena);
  modelo.name = 'operativo_glb';

  if (!operativoGLB.mapaBase) {
    let mapaOrigen = null;
    proto.escena.traverse((o) => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m?.map && !mapaOrigen) mapaOrigen = m.map;
    });
    operativoGLB.mapaBase = procesarMapaOperativo(mapaOrigen);
  }

  // El tinte se mezcla en sRGB (no en lineal): así los camuflajes oscuros
  // siguen siendo oscuros y los colores no se lavan hacia el blanco. Se lleva
  // parte del tinte hacia una base táctica apagada para evitar el aspecto de
  // plástico de neón.
  const tinte = new THREE.Color(opciones.color ?? 0x2ec4d6).getRGB({}, THREE.SRGBColorSpace);
  if (opciones.patron && opciones.patron !== 'liso' && opciones.secundario != null) {
    const sec = new THREE.Color(opciones.secundario).getRGB({}, THREE.SRGBColorSpace);
    tinte.r += (sec.r - tinte.r) * 0.3;
    tinte.g += (sec.g - tinte.g) * 0.3;
    tinte.b += (sec.b - tinte.b) * 0.3;
  }
  const baseTactica = new THREE.Color(0x2b3135).getRGB({}, THREE.SRGBColorSpace);
  tinte.r = (tinte.r * 0.55 + baseTactica.r * 0.45) * 0.9;
  tinte.g = (tinte.g * 0.55 + baseTactica.g * 0.45) * 0.9;
  tinte.b = (tinte.b * 0.55 + baseTactica.b * 0.45) * 0.9;
  const colorTinte = new THREE.Color().setRGB(tinte.r, tinte.g, tinte.b, THREE.SRGBColorSpace);

  modelo.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.frustumCulled = false;
    // Las geometrías/mapas son compartidos entre clones: liberarPersonaje no
    // debe destruirlos.
    obj.userData.compartido = true;
    const base = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!base) return;
    const material = base.clone();
    if (operativoGLB.mapaBase) material.map = operativoGLB.mapaBase;
    material.color.copy(colorTinte);
    material.envMapIntensity = 0.95;
    material.roughness = 1.0;
    if (material.normalScale) material.normalScale.set(1.35, 1.35);
    else material.normalScale = new THREE.Vector2(1.35, 1.35);
    material.needsUpdate = true;
    obj.material = material;
  });
  grupo.add(modelo);
  grupo.updateMatrixWorld(true);

  const huesos = {};
  const rest = new Map();
  const restMundo = new Map();
  modelo.traverse((obj) => {
    if (!obj.isBone) return;
    rest.set(obj, obj.quaternion.clone());
    const q = obj.getWorldQuaternion(new THREE.Quaternion());
    restMundo.set(obj, q);
    huesos[obj.name] = obj;
  });
  // La pose de reposo ya es correcta: no se llama a Skeleton.pose() porque en
  // este rig los huesos cuelgan de un Armature con escala 0.01 y pose()
  // hornearía esa escala en los huesos. Para colgar accesorios (fusil, luz,
  // equipo) se usa attach() con las matrices del modelo ya actualizadas.

  const torso = huesos.Spine02 || huesos.Spine01 || huesos.Spine;
  const anclar = (objeto, hueso) => {
    modelo.add(objeto);
    if (hueso) {
      modelo.updateMatrixWorld(true);
      hueso.attach(objeto);
    }
  };

  // Equipo táctico detallado por clase (cabestro, chaleco, mochila, brazales,
  // pistolera, rodilleras, botas y parches), fusionado por material y atado a
  // los huesos correspondientes.
  const eq = crearEquipoDetallado(u.clase, mat, opciones);
  for (const parte of eq.partes) {
    const hueso = huesos[parte.hueso];
    anclar(parte.grupo, hueso ?? torso);
  }

  let fusil = null;
  let retrocesoFusil = null;
  if (opciones.arma !== false) {
    fusil = eq.fusil;
    fusil.scale.setScalar(0.72);
    // Dos posturas para el fusil, ambas ancladas al torso en espacio modelo:
    // - arma: encarado al hombro derecho (culata en el hombro, cañón al frente).
    // - reposo: portado en diagonal baja entre las manos, lejos del pecho.
    const anclarPose = (pos, rot) => {
      modelo.add(fusil);
      fusil.position.fromArray(pos);
      fusil.quaternion.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ'));
      fusil.scale.setScalar(0.72);
      modelo.updateMatrixWorld(true);
      torso.attach(fusil);
      return { pos: fusil.position.clone(), quat: fusil.quaternion.clone() };
    };
    const poseArma = anclarPose(FUSIL_ARMA.pos, FUSIL_ARMA.rot);
    const poseReposo = anclarPose(FUSIL_REPOSO.pos, FUSIL_REPOSO.rot);
    // Ejes de retroceso en el espacio local del hueso del torso: hacia atrás
    // (-Z del modelo) y giro de alza alrededor de +X del modelo.
    const invTorso = quatEnModelo(torso, modelo).invert();
    retrocesoFusil = {
      arma: poseArma,
      reposo: poseReposo,
      atras: new THREE.Vector3(0, 0, -1).applyQuaternion(invTorso),
      ejeAlza: new THREE.Vector3(1, 0, 0).applyQuaternion(invTorso),
    };
  }
  const luzPecho = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 10, 8),
    new THREE.MeshBasicMaterial({ color: opciones.acento ?? 0xffd166, toneMapped: false })
  );
  luzPecho.position.set(0.12, 1.42, 0.2);
  anclar(luzPecho, torso);

  const mixer = new THREE.AnimationMixer(modelo);
  const acciones = {};
  for (const clip of proto.clips || []) {
    const accion = mixer.clipAction(clip);
    accion.setLoop(THREE.LoopRepeat, Infinity);
    acciones[clip.name] = accion;
  }

  u.cuerpo.visible = false;
  u.fusil = fusil;
  u.glb = {
    modelo,
    mixer,
    acciones,
    rest,
    restMundo,
    huesos,
    activa: null,
    muerto: false,
    fusil,
    retrocesoFusil,
    luzPecho,
  };
}

// Orientación de `obj` respecto a `raiz` (sin escala), acumulando cuaterniones.
function quatEnModelo(obj, raiz) {
  const q = new THREE.Quaternion();
  let o = obj;
  while (o && o !== raiz) {
    q.premultiply(o.quaternion);
    o = o.parent;
  }
  return q;
}

// Transformaciones del fusil en espacio modelo para las dos posturas.
const FUSIL_ARMA = { pos: [-0.195, 1.408, 0.295], rot: [-0.015, 0.15, 0.02] };
const FUSIL_REPOSO = { pos: [-0.16, 1.25, 0.16], rot: [0.42, 0.22, 0.08] };

// Marca un disparo del personaje: dispara la animación de retroceso y sube el
// arma al hombro durante ~1,1 s antes de volver a la postura de reposo.
const DURACION_RETROCESO = 0.26;
const DURACION_APUNTADO = 1.15;
export function dispararPersonaje(grupo) {
  const u = grupo?.userData;
  if (!u) return;
  u.fuegoTiempo = DURACION_RETROCESO;
  u.aimTiempo = DURACION_APUNTADO;
}

// Poses de brazos y manos (ejes del modelo). `objetivo`: fusil encarado al
// hombro derecho; `reposo`: portado en diagonal baja, con las dos manos.
const POSE_OBJETIVO = {
  LeftShoulder: [-0.301, -0.58, -0.05],
  LeftArm: [-0.389, -0.761, -0.213],
  LeftForeArm: [-0.831, -0.431, -0.086],
  LeftHand: [0.2, 0, 0.2],
  RightShoulder: [-0.121, -0.063, -0.005],
  RightArm: [-0.08, 0.382, 0.075],
  RightForeArm: [-0.867, 1.348, -0.276],
  RightHand: [0.2, 0, -0.1],
};
const POSE_REPOSO = {
  LeftShoulder: [-0.174, -0.622, -0.071],
  LeftArm: [-0.396, -0.393, -0.227],
  LeftForeArm: [-0.482, -0.12, -0.909],
  LeftHand: [0.2, 0, 0.2],
  RightShoulder: [0.287, 0.227, 0.047],
  RightArm: [0.352, 0.316, 0.195],
  RightForeArm: [-1.003, 1.246, -0.454],
  RightHand: [0.2, 0, -0.1],
};
const HUESOS_ARMA = Object.keys(POSE_OBJETIVO);

// Cuánto retrocede cada hueso con el disparo (factor 0..1 sobre `fuego`).
const RECOIL_ARMA = {
  LeftShoulder: [0.015, 0.02, 0.02],
  RightShoulder: [0.025, 0, -0.02],
  LeftArm: [0.07, -0.05, -0.06],
  RightArm: [0.09, 0.05, 0.06],
  LeftForeArm: [0.12, 0.05, -0.05],
  RightForeArm: [0.15, -0.07, 0.07],
  LeftHand: [0.12, 0.05, 0],
  RightHand: [0.16, -0.06, 0],
};

function aplicarPoseArma(glb, t, movimiento = 0, fuego = 0, aim = 1) {
  const resp = Math.sin(t * 1.6) * 0.012;
  const paso = movimiento ? Math.sin(t * 9) : 0;
  const r = fuego * (0.35 + 0.65 * aim);
  for (const nombre of HUESOS_ARMA) {
    const a = POSE_REPOSO[nombre];
    const b = POSE_OBJETIVO[nombre];
    const x = a[0] + (b[0] - a[0]) * aim;
    const y = a[1] + (b[1] - a[1]) * aim;
    const z = a[2] + (b[2] - a[2]) * aim;
    const [kx, ky, kz] = RECOIL_ARMA[nombre] ?? [0, 0, 0];
    const esMano = nombre === 'LeftHand' || nombre === 'RightHand';
    const esAntebrazo = nombre === 'LeftForeArm' || nombre === 'RightForeArm';
    const respX = esMano ? 0 : resp * (0.65 + 0.35 * aim);
    const pasoX = esAntebrazo ? paso * 0.04 : 0;
    const pasoZ = nombre === 'LeftForeArm' ? paso * 0.03 : nombre === 'RightForeArm' ? -paso * 0.03 : 0;
    ponerHueso(glb, nombre, x + respX + pasoX + kx * r, y + ky * r, z + pasoZ + kz * r);
  }
}

const _quatRetroceso = new THREE.Quaternion();
const _posBase = new THREE.Vector3();
const _quatBase = new THREE.Quaternion();
function aplicarRetrocesoFusil(glb, fuego, aim = 1) {
  const base = glb.retrocesoFusil;
  if (!glb.fusil || !base) return;
  // Interpola entre la postura de reposo y la de hombro.
  _posBase.copy(base.reposo.pos).lerp(base.arma.pos, aim);
  _quatBase.copy(base.reposo.quat).slerp(base.arma.quat, aim);
  glb.fusil.position.copy(_posBase).addScaledVector(base.atras, 0.07 * fuego * aim);
  _quatRetroceso.setFromAxisAngle(base.ejeAlza, -0.14 * fuego * aim);
  glb.fusil.quaternion.copy(_quatBase).premultiply(_quatRetroceso);
}

// Claves de pose para la ejecución cuerpo a cuerpo (estilo Titanfall): el
// atacante agarra, golpea y remata; la víctima se retuerce y cae hacia atrás.
const CLAVES_EJECUCION = {
  atacante: [
    { t: 0, pose: { Spine01: [0.2, 0, 0], Head: [-0.05, 0, 0], LeftArm: [-0.85, -0.35, 0.3], LeftForeArm: [-0.6, 0.4, 0], RightArm: [-0.8, 0.3, 0.15], RightForeArm: [-0.8, 0.7, -0.2] } },
    { t: 0.28, pose: { Spine01: [0.35, 0, 0], Head: [-0.1, 0, 0], LeftArm: [-1.25, -0.35, 0.35], LeftForeArm: [-0.35, 0.2, 0], RightArm: [-0.9, 0.35, 0.15], RightForeArm: [-0.5, 0.7, -0.2] } },
    { t: 0.5, pose: { Spine01: [0.3, 0.3, 0], Head: [-0.05, 0.15, 0], LeftArm: [-1.25, -0.35, 0.4], LeftForeArm: [-0.5, 0.3, 0], RightArm: [-1.55, 0.1, 0.25], RightForeArm: [-0.25, 0.35, 0] } },
    { t: 0.7, pose: { Spine01: [0.45, -0.3, 0], Head: [-0.1, -0.15, 0], LeftArm: [-1.05, -0.45, 0.35], LeftForeArm: [-0.75, 0.4, 0], RightArm: [-1.65, -0.15, 0.05], RightForeArm: [-0.12, 0.15, 0] } },
    { t: 1.0, pose: { Spine01: [0.22, 0.1, 0], Head: [-0.05, 0, 0], LeftArm: [-0.7, -0.4, 0.3], LeftForeArm: [-0.8, 0.4, 0], RightArm: [-1.0, 0.4, 0.1], RightForeArm: [-0.8, 0.8, -0.1] } },
    { t: 1.35, pose: { Spine01: [0.04, 0, 0], Head: [-0.12, 0, 0], LeftArm: [-0.15, -0.2, 0.35], LeftForeArm: [-0.3, -0.1, 0.1], RightArm: [-0.15, 0.2, 0.35], RightForeArm: [-0.3, 0.1, -0.1] } },
  ],
  victima: [
    { t: 0, pose: { Spine01: [0.05, 0, 0], Head: [0, 0, 0], LeftArm: [-0.35, -0.4, 0.35], LeftForeArm: [-0.9, 0.4, 0.1], RightArm: [-0.35, 0.4, 0.35], RightForeArm: [-0.9, 0.5, -0.1] } },
    { t: 0.28, pose: { Spine01: [-0.18, 0, 0], Head: [0.14, 0, 0], LeftArm: [-0.95, -0.4, 0.6], LeftForeArm: [-0.8, 0.5, 0], RightArm: [-0.95, 0.4, 0.6], RightForeArm: [-0.8, 0.5, 0] } },
    { t: 0.62, pose: { Spine01: [-0.38, 0, 0.14], Head: [0.25, 0, 0.15], LeftArm: [-0.6, -0.5, 0.9], LeftForeArm: [-1.0, 0.4, 0], RightArm: [-0.6, 0.5, 0.9], RightForeArm: [-1.0, 0.4, 0] } },
    { t: 0.95, pose: { Spine01: [-0.3, 0, 0.1], Head: [0.3, 0, 0.2], LeftArm: [-0.2, -0.5, 0.5], LeftForeArm: [-0.4, 0.2, 0], RightArm: [-0.2, 0.5, 0.5], RightForeArm: [-0.4, 0.2, 0] } },
    { t: 1.35, pose: { Spine01: [0.1, 0, 0.12], Head: [0.35, 0, 0.25], LeftArm: [0.15, -0.45, 0.25], LeftForeArm: [-0.2, 0.1, 0], RightArm: [0.15, 0.45, 0.25], RightForeArm: [-0.2, 0.1, 0], LeftUpLeg: [-0.25, 0, 0], RightUpLeg: [-0.15, 0, 0] } },
  ],
};

function aplicarPosePorClaves(glb, claves, tiempo) {
  let a = claves[0];
  let b = claves[claves.length - 1];
  for (let i = 0; i < claves.length - 1; i++) {
    if (tiempo >= claves[i].t && tiempo <= claves[i + 1].t) {
      a = claves[i];
      b = claves[i + 1];
      break;
    }
    if (tiempo > claves[claves.length - 1].t) {
      a = claves[claves.length - 1];
      b = a;
    }
  }
  const k = a === b ? 0 : Math.max(0, Math.min(1, (tiempo - a.t) / (b.t - a.t)));
  for (const nombre of Object.keys(a.pose)) {
    const va = a.pose[nombre];
    const vb = b.pose[nombre] ?? va;
    ponerHueso(
      glb,
      nombre,
      va[0] + (vb[0] - va[0]) * k,
      va[1] + (vb[1] - va[1]) * k,
      va[2] + (vb[2] - va[2]) * k
    );
  }
}

function animarOperativoGLB(u, dt, velocidad, gesto) {
  const glb = u.glb;
  const gestoDatos = gesto && typeof gesto === 'object' ? gesto : null;
  const nombreGesto = gestoDatos ? gestoDatos.nombre : gesto;
  const tiempoGesto = gestoDatos && Number.isFinite(gestoDatos.t) ? gestoDatos.t : null;
  u.t += dt;
  const t = u.t;
  if (glb.muerto) {
    glb.muerto = false;
    glb.modelo.position.y = 0;
    if (glb.fusil) glb.fusil.visible = true;
  }
  const tieneArma = !!u.tieneArma;
  if (u.fuegoTiempo > 0) u.fuegoTiempo = Math.max(0, u.fuegoTiempo - dt);
  if (u.aimTiempo > 0) u.aimTiempo = Math.max(0, u.aimTiempo - dt);
  // Curva del retroceso: golpe fuerte al disparar y vuelta rápida a la pose.
  const fuego = u.fuegoTiempo > 0 ? Math.pow(u.fuegoTiempo / DURACION_RETROCESO, 1.5) : 0;
  // Peso de la postura de hombro (1) frente a la de reposo (0), con subida y
  // bajada suaves al disparar.
  const aimObjetivo = u.aimTiempo > 0 ? 1 : 0;
  const aimPrevio = Number.isFinite(u.aim) ? u.aim : 0;
  const aimNuevo = aimPrevio + (aimObjetivo - aimPrevio) * Math.min(1, dt * 12);
  u.aim = Math.abs(aimNuevo - aimObjetivo) < 0.003 ? aimObjetivo : aimNuevo;
  const pesoAim = u.aim;

  if (gesto) {
    if (glb.activa) {
      glb.acciones[glb.activa]?.stop();
      glb.activa = null;
    }
    restaurarHuesos(glb);
    if (glb.fusil) glb.fusil.visible = false;
    glb.modelo.position.y = 0;
    glb.modelo.rotation.x = 0;
    if (nombreGesto === 'saludar') {
      // Brazo derecho en alto, saludo con antebrazo; el izquierdo relajado.
      ponerHueso(glb, 'RightArm', -0.1, 0.25, -2.0);
      ponerHueso(glb, 'RightForeArm', -0.2, 0, -1.2 + Math.sin(t * 9) * 0.32);
      ponerHueso(glb, 'RightHand', 0, 0, Math.sin(t * 9 + 0.6) * 0.2);
      ponerHueso(glb, 'LeftArm', -0.05, 0.05, -0.28);
      ponerHueso(glb, 'LeftForeArm', -0.12, 0, 0.05);
      ponerHueso(glb, 'Spine01', 0, 0, Math.sin(t * 5) * 0.03);
      ponerHueso(glb, 'Head', -0.05, -0.08, 0.04);
    } else if (nombreGesto === 'celebrar') {
      // Ambos brazos en victoria, puños al ritmo.
      const ritmo = Math.sin(t * 9);
      ponerHueso(glb, 'LeftArm', -0.2, -0.2, 1.55 + ritmo * 0.16);
      ponerHueso(glb, 'RightArm', -0.2, 0.2, -1.55 - ritmo * 0.16);
      ponerHueso(glb, 'LeftForeArm', 0, -0.2, 0.85 + ritmo * 0.22);
      ponerHueso(glb, 'RightForeArm', 0, 0.2, -0.85 - ritmo * 0.22);
      ponerHueso(glb, 'Spine01', -0.08, Math.sin(t * 4.5) * 0.1, 0);
      ponerHueso(glb, 'Head', -0.12 + Math.sin(t * 4.5) * 0.04, 0, 0);
      glb.modelo.position.y = Math.abs(Math.sin(t * 7.5)) * 0.07;
    } else if (nombreGesto === 'provocar') {
      // Seña con la mano derecha a la altura del pecho, palma arriba.
      ponerHueso(glb, 'RightArm', -1.05, 0.15, 0.2);
      ponerHueso(glb, 'RightForeArm', -0.3, 0.85 + Math.sin(t * 8) * 0.3, 0);
      ponerHueso(glb, 'RightHand', 0, 0, 0.2 + Math.sin(t * 8 + 1) * 0.25);
      ponerHueso(glb, 'LeftArm', -0.05, 0.05, -0.28);
      ponerHueso(glb, 'LeftForeArm', -0.15, 0, 0.05);
      ponerHueso(glb, 'Spine01', 0.08, 0, 0);
      ponerHueso(glb, 'Head', 0.04, Math.sin(t * 3) * 0.1, 0);
    } else if (nombreGesto === 'bailar') {
      const ritmo = Math.sin(t * 8);
      const ritmo2 = Math.cos(t * 8);
      ponerHueso(glb, 'Hips', 0, ritmo * 0.16, Math.sin(t * 8) * 0.09);
      ponerHueso(glb, 'Spine01', 0.03, -ritmo * 0.14, -ritmo * 0.1);
      ponerHueso(glb, 'Head', 0, ritmo2 * 0.18, ritmo * 0.06);
      ponerHueso(glb, 'LeftArm', -0.4, -0.2, 1.0 + ritmo2 * 0.3);
      ponerHueso(glb, 'RightArm', -0.4, 0.2, -1.0 - ritmo * 0.3);
      ponerHueso(glb, 'LeftForeArm', -0.6, -0.4, 0.55 + ritmo * 0.25);
      ponerHueso(glb, 'RightForeArm', -0.6, 0.4, -0.55 - ritmo2 * 0.25);
      ponerHueso(glb, 'LeftUpLeg', Math.max(0, ritmo) * 0.22, 0, 0);
      ponerHueso(glb, 'RightUpLeg', Math.max(0, -ritmo) * 0.22, 0, 0);
      glb.modelo.position.y = Math.abs(Math.sin(t * 8)) * 0.055;
    } else if (nombreGesto === 'ejecucion') {
      const tg = tiempoGesto ?? t;
      aplicarPosePorClaves(glb, CLAVES_EJECUCION.atacante, tg);
      // Pequeño impulso del cuerpo al golpear.
      const golpe = Math.max(0, 1 - Math.abs(tg - 0.62) / 0.2);
      glb.modelo.position.y = golpe * 0.06;
    } else if (nombreGesto === 'ejecutado') {
      const tg = tiempoGesto ?? t;
      aplicarPosePorClaves(glb, CLAVES_EJECUCION.victima, tg);
      const caida = Math.max(0, Math.min(1, (tg - 0.68) / 0.58));
      const suave = caida * caida * (3 - 2 * caida);
      glb.modelo.rotation.x = -1.42 * suave;
      glb.modelo.position.y = Math.sin(Math.min(1, tg / 0.4) * Math.PI) * 0.08;
    }
  } else {
    if (glb.fusil) glb.fusil.visible = tieneArma;
    glb.modelo.position.y = 0;
    glb.modelo.rotation.x = 0;
    const moviendo = velocidad > 0.25;
    if (!moviendo) {
      if (glb.activa) {
        glb.acciones[glb.activa]?.stop();
        glb.activa = null;
      }
      restaurarHuesos(glb);
      if (tieneArma) {
        aplicarPoseArma(glb, t, 0, fuego, pesoAim);
      } else {
        // Desarmado: brazos relajados junto al cuerpo.
        ponerHueso(glb, 'LeftArm', 0.04, 0.05, -0.28);
        ponerHueso(glb, 'RightArm', 0.04, -0.05, 0.28);
        ponerHueso(glb, 'LeftForeArm', -0.1, 0, 0.05);
        ponerHueso(glb, 'RightForeArm', -0.1, 0, -0.05);
      }
      ponerHueso(glb, 'Spine01', 0.04 + Math.sin(t * 1.5) * 0.012, 0, 0);
      ponerHueso(glb, 'Head', -0.03 + Math.sin(t * 1.1) * 0.015, Math.sin(t * 0.62) * 0.08, 0);
    } else {
      const nombre = velocidad > 3.3 && glb.acciones.run ? 'run' : glb.acciones.walk ? 'walk' : 'run';
      if (glb.activa !== nombre) {
        if (glb.activa) glb.acciones[glb.activa]?.stop();
        const accion = glb.acciones[nombre];
        if (accion) {
          accion.reset();
          accion.setEffectiveWeight(1);
          accion.play();
          glb.activa = nombre;
        } else {
          glb.activa = null;
        }
      }
      if (glb.activa) {
        const base = nombre === 'run' ? 4.3 : 1.5;
        glb.acciones[nombre].timeScale = Math.max(0.65, Math.min(1.75, velocidad / base));
        glb.mixer.update(dt);
        if (tieneArma) {
          aplicarPoseArma(glb, t, 1, fuego, pesoAim);
          ponerHueso(glb, 'Spine01', 0.1, 0, 0);
          ponerHueso(glb, 'Head', -0.08, 0, 0);
        }
      }
    }
  }

  aplicarRetrocesoFusil(glb, tieneArma ? fuego : 0, pesoAim);
  u.anillo.rotation.z = t * 0.8;
  u.anillo.material.opacity =
    (gesto ? 0.55 : 0.42) + (nombreGesto === 'bailar' ? 0.2 : 0.14) * Math.sin(t * (gesto ? 6 : 3.2));
  u.nucleo.scale.setScalar(0.9 + 0.16 * Math.sin(t * 6));
  if (u.placa) u.placa.position.y = u.baseEtiquetaY + Math.sin(t * 2.6) * 0.05;
}

function animarMuerteOperativoGLB(grupo, u, t, duracion) {
  const glb = u.glb;
  if (!glb.muerto) {
    glb.muerto = true;
    if (glb.activa) {
      glb.acciones[glb.activa]?.stop();
      glb.activa = null;
    }
    restaurarHuesos(glb);
    glb.modelo.position.y = 0;
    glb.modelo.rotation.x = 0;
    // Suelta el fusil: cae junto al cuerpo.
    ponerHueso(glb, 'LeftArm', 0.12, -0.15, 0.35);
    ponerHueso(glb, 'RightArm', 0.12, 0.15, -0.35);
    ponerHueso(glb, 'LeftForeArm', -0.35, 0, 0.25);
    ponerHueso(glb, 'RightForeArm', -0.35, 0, -0.25);
    if (glb.fusil) glb.fusil.visible = false;
  }
  const tiempo = Math.max(0, t);
  const aturdido = Math.min(1, tiempo / 0.3);
  const caida = Math.max(0, Math.min(1, (tiempo - 0.28) / 0.62));
  const suave = caida * caida * (3 - 2 * caida);
  grupo.rotation.x = -0.38 * aturdido * (1 - suave) + 1.47 * suave;
  grupo.rotation.z = Math.sin(tiempo * 23) * 0.1 * aturdido * (1 - suave) + 0.2 * suave;
  ponerHueso(glb, 'Spine01', -0.15 * aturdido * (1 - suave) + 0.25 * suave, 0, 0.1 * suave);
  ponerHueso(glb, 'Head', -0.2 * aturdido * (1 - suave) + 0.3 * suave, 0, 0.2 * suave);
  const apagado = Math.max(0, 1 - tiempo / (duracion * 0.85));
  u.anillo.material.opacity = 0.4 * apagado;
  u.nucleo.scale.setScalar(0.9 + 0.25 * Math.abs(Math.sin(tiempo * 42)) * apagado);
  if (u.placa) u.placa.position.y = u.baseEtiquetaY * (1 - 0.45 * suave);
}

export function crearPersonaje({
  color = 0x2ec4d6,
  acento = 0xffd166,
  secundario = null,
  patron = 'liso',
  clase = 'asalto',
  nombre = null,
  etiqueta = false,
  escala = 1,
  arma = true,
  piel = null,
  pelo = null,
  semilla = null,
} = {}) {
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);

  const h = semilla != null ? Math.abs(Number(semilla)) >>> 0 : semillaTexto(nombre);
  const tonoPiel = piel ?? PIELES[h % PIELES.length];
  const tonoPelo = pelo ?? PELOS[(h >>> 3) % PELOS.length];
  const mat = crearMateriales(color, acento, tonoPiel, tonoPelo, {
    secundario,
    patron,
    semilla: h,
  });
  const ladoCyber = 1; // brazo y ojo derechos
  const claseLimpia = clase === 'pesada' || clase === 'explorador' ? clase : 'asalto';
  const esPesada = claseLimpia === 'pesada';
  const esExplorador = claseLimpia === 'explorador';

  // --- Piernas: cadera, muslo, rodilla, espinilla y bota -------------------
  function crearPierna(lado) {
    const pierna = new THREE.Group();
    pierna.position.set(lado * 0.115, 0.94, 0);
    cuerpo.add(pierna);

    esfera(0.105, mat.ropaOscura, pierna, 0, 0, 0, 1, 0.9, 1);
    capsula(0.092, 0.24, mat.ropaOscura, pierna, 0, -0.2, 0);
    caja(0.11, 0.1, 0.04, mat.chaleco, pierna, lado * 0.025, -0.18, 0.095);
    caja(0.025, 0.13, 0.035, mat.goma, pierna, lado * 0.11, -0.16, 0.03);

    const rodilla = new THREE.Group();
    rodilla.position.set(0, -0.43, 0.01);
    pierna.add(rodilla);

    // Rodillera táctica.
    caja(0.13, 0.115, 0.065, mat.chalecoDetalle, rodilla, 0, -0.02, 0.09);
    caja(0.085, 0.05, 0.03, mat.goma, rodilla, 0, -0.02, 0.13);

    if (lado === -1) {
      // Pierna izquierda cibernética: espinilla metálica, pistones y luz.
      const eje = cilindro(0.055, 0.055, 0.17, 10, mat.metal, rodilla, 0, 0, 0);
      eje.rotation.z = Math.PI / 2;
      cilindro(0.068, 0.052, 0.33, 8, mat.metalOscuro, rodilla, 0, -0.22, 0);
      caja(0.05, 0.27, 0.025, mat.acento, rodilla, 0, -0.22, 0.064);
      cilindro(0.017, 0.017, 0.27, 6, mat.metal, rodilla, 0.072, -0.2, -0.015);
      cilindro(0.017, 0.017, 0.25, 6, mat.metal, rodilla, -0.072, -0.21, -0.015);
      caja(0.085, 0.045, 0.08, mat.metal, rodilla, 0, -0.375, 0.02);
    } else {
      capsula(0.075, 0.24, mat.ropaOscura, rodilla, 0, -0.21, 0);
      caja(0.12, 0.22, 0.09, mat.goma, rodilla, 0, -0.24, 0.055);
      caja(0.13, 0.04, 0.115, mat.chaleco, rodilla, 0, -0.15, 0.05);
    }

    // Equipo de clase en las piernas.
    if (esPesada) {
      caja(0.155, 0.17, 0.13, mat.chalecoDetalle, pierna, 0, -0.2, 0.02);
      caja(0.165, 0.045, 0.14, mat.metal, pierna, 0, -0.115, 0.02);
      caja(0.145, 0.085, 0.07, mat.chaleco, rodilla, 0, -0.02, 0.11);
    } else if (esExplorador) {
      caja(0.125, 0.04, 0.11, mat.acento, pierna, lado * 0.08, -0.31, 0.02);
      caja(0.125, 0.045, 0.11, mat.chaleco, pierna, 0, -0.14, 0.01);
    }

    const pie = new THREE.Group();
    pie.position.set(0, -0.45, 0.035);
    rodilla.add(pie);
    caja(0.13, 0.11, 0.27, mat.goma, pie, 0, 0.02, 0.005);
    caja(0.125, 0.055, 0.11, mat.metalOscuro, pie, 0, 0.06, 0.1);
    caja(0.14, 0.04, 0.28, mat.goma, pie, 0, -0.025, 0.005);

    return { pierna, rodilla };
  }

  const { pierna: piernaIzq, rodilla: rodillaIzq } = crearPierna(-1);
  const { pierna: piernaDer, rodilla: rodillaDer } = crearPierna(1);

  // --- Cadera, cinturón y torso --------------------------------------------
  caja(0.32, 0.16, 0.22, mat.ropaOscura, cuerpo, 0, 0.98, 0);
  caja(0.35, 0.065, 0.235, mat.chaleco, cuerpo, 0, 1.065, 0);
  caja(0.06, 0.05, 0.025, mat.metal, cuerpo, 0, 1.065, 0.125);
  for (const x of [-0.13, 0.13]) {
    caja(0.08, 0.1, 0.07, mat.chalecoDetalle, cuerpo, x, 1.03, 0.11);
  }
  // Funda en el muslo derecho.
  caja(0.075, 0.17, 0.09, mat.chaleco, cuerpo, 0.205, 0.92, 0.03);
  caja(0.045, 0.09, 0.045, mat.metalOscuro, cuerpo, 0.225, 0.97, 0.05);

  const pecho = new THREE.Group();
  pecho.position.set(0, 1.34, 0);
  cuerpo.add(pecho);
  const tronco = capsula(0.175, 0.22, mat.ropa, pecho, 0, 0, 0);
  tronco.scale.set(1.18, 1, 0.72);

  // Chaleco táctico con placas, correas y bolsillos.
  caja(0.42, 0.34, 0.25, mat.chaleco, pecho, 0, 0.02, 0);
  caja(0.33, 0.25, 0.045, mat.chalecoDetalle, pecho, 0, 0.03, 0.145);
  caja(0.15, 0.14, 0.03, mat.metalOscuro, pecho, -0.095, 0.065, 0.175);
  caja(0.025, 0.28, 0.02, mat.goma, pecho, -0.16, 0.02, 0.17);
  caja(0.025, 0.28, 0.02, mat.goma, pecho, 0.17, 0.02, 0.17);
  for (const x of [-0.14, -0.035, 0.07, 0.16]) {
    caja(0.075, 0.115, 0.06, mat.chaleco, pecho, x, -0.135, 0.155);
    caja(0.06, 0.02, 0.02, mat.metal, pecho, x, -0.085, 0.19);
  }

  // Equipo de clase en el torso.
  if (esPesada) {
    caja(0.46, 0.12, 0.28, mat.chalecoDetalle, pecho, 0, 0.155, 0);
    caja(0.36, 0.2, 0.05, mat.metalOscuro, pecho, 0, 0.0, 0.168);
    caja(0.24, 0.055, 0.055, mat.acento, pecho, 0, 0.115, 0.17);
    for (const x of [-0.215, 0.215]) {
      caja(0.06, 0.26, 0.22, mat.chaleco, pecho, x, 0.02, 0);
    }
  } else if (esExplorador) {
    caja(0.28, 0.055, 0.055, mat.acento, pecho, 0, 0.145, 0.158);
    caja(0.11, 0.075, 0.05, mat.chalecoDetalle, pecho, -0.11, -0.105, 0.15);
    caja(0.11, 0.075, 0.05, mat.chaleco, pecho, 0.11, -0.105, 0.15);
  }

  // Puerto e implante pectoral (luz que respira).
  const puerto = cilindro(0.055, 0.055, 0.04, 12, mat.metal, pecho, 0.115, 0.05, 0.17);
  puerto.rotation.x = Math.PI / 2;
  const anilloPuerto = cilindro(0.04, 0.04, 0.045, 12, mat.metalOscuro, pecho, 0.115, 0.05, 0.178);
  anilloPuerto.rotation.x = Math.PI / 2;
  const nucleo = cilindro(0.027, 0.027, 0.05, 10, mat.acento, pecho, 0.115, 0.05, 0.184);
  nucleo.rotation.x = Math.PI / 2;
  // Latiguillos del puerto al cuello y al costado.
  const cable1 = caja(0.015, 0.16, 0.018, mat.goma, pecho, 0.125, 0.13, 0.165);
  cable1.rotation.z = -0.28;
  const cable2 = caja(0.14, 0.016, 0.018, mat.goma, pecho, 0.17, 0.015, 0.162);
  cable2.rotation.z = -0.18;

  // Mochila de implante en la espalda: batería, nodos y antena.
  // La pesada lleva una batería más voluminosa; el explorador, una ligera.
  const anchoMochila = esExplorador ? 0.25 : esPesada ? 0.38 : 0.33;
  const altoMochila = esExplorador ? 0.27 : esPesada ? 0.38 : 0.35;
  const fondoMochila = esExplorador ? 0.12 : esPesada ? 0.19 : 0.15;
  caja(anchoMochila, altoMochila, fondoMochila, mat.chaleco, cuerpo, 0, 1.34, -0.21);
  caja(anchoMochila * 0.64, altoMochila * 0.57, 0.045, mat.metalOscuro, cuerpo, 0, 1.36, -0.21 - fondoMochila / 2 - 0.01);
  for (const y of [1.43, 1.36, 1.29]) {
    caja(anchoMochila * 0.36, 0.022, 0.018, mat.acento, cuerpo, 0, y, -0.21 - fondoMochila / 2 - 0.035);
  }
  for (const lado of [-1, 1]) {
    cilindro(0.034, 0.034, esExplorador ? 0.17 : 0.22, 8, mat.metal, cuerpo, lado * (anchoMochila * 0.42), 1.3, -0.21 - fondoMochila / 2 - 0.02);
    caja(0.045, 0.045, 0.02, mat.metal, cuerpo, lado * (anchoMochila * 0.42), 1.42, -0.21 - fondoMochila / 2 - 0.02);
  }
  if (esPesada) {
    caja(0.4, 0.1, 0.21, mat.chalecoDetalle, cuerpo, 0, 1.52, -0.2);
    for (const x of [-0.12, 0, 0.12]) {
      caja(0.07, 0.05, 0.06, mat.acento, cuerpo, x, 1.52, -0.32);
    }
  }
  const antenaH = esExplorador ? 0.14 : 0.22;
  const antenaY = esExplorador ? 1.52 : 1.56;
  const antena = cilindro(0.008, 0.012, antenaH, 6, mat.metal, cuerpo, 0.15, antenaY, -0.26);
  antena.rotation.z = -0.12;
  esfera(0.018, mat.luz, cuerpo, 0.165, antenaY + antenaH / 2 + 0.01, -0.26);

  // --- Brazos: hombro, codo, antebrazo y mano enguantada -------------------
  function crearBrazo(lado) {
    const brazo = new THREE.Group();
    brazo.position.set(lado * 0.255, 1.47, 0);
    cuerpo.add(brazo);

    const esCibernetico = lado === ladoCyber;
    esfera(0.105, esCibernetico ? mat.metalOscuro : mat.ropa, brazo, 0, 0, 0, 1.08, 0.92, 1.0);
    // Hombreras y refuerzos de clase.
    if (esPesada) {
      caja(0.19, 0.1, 0.2, mat.chalecoDetalle, brazo, lado * 0.015, 0.07, 0);
      caja(0.2, 0.04, 0.17, mat.metal, brazo, lado * 0.02, 0.13, 0);
    } else if (esExplorador) {
      caja(0.125, 0.045, 0.14, mat.ropaOscura, brazo, 0, 0.075, 0);
      caja(0.035, 0.13, 0.03, mat.acento, brazo, lado * 0.085, -0.16, 0);
    }
    if (esCibernetico) {
      caja(0.12, 0.055, 0.15, mat.metal, brazo, lado * 0.02, 0.075, 0);
      capsula(0.07, 0.2, mat.metalOscuro, brazo, 0, -0.17, 0);
      caja(0.03, 0.15, 0.025, mat.acento, brazo, lado * 0.074, -0.16, 0);
      cilindro(0.014, 0.014, 0.17, 6, mat.metal, brazo, -lado * 0.05, -0.17, -0.04);
    } else {
      caja(0.13, 0.05, 0.15, mat.ropaOscura, brazo, 0, 0.07, 0);
      capsula(0.075, 0.2, mat.ropa, brazo, 0, -0.17, 0);
      caja(0.125, 0.055, 0.13, mat.ropaOscura, brazo, 0, -0.3, 0);
    }

    const codo = new THREE.Group();
    codo.position.set(0, -0.31, 0);
    brazo.add(codo);

    if (esCibernetico) {
      const eje = cilindro(0.055, 0.055, 0.15, 10, mat.metal, codo, 0, 0, 0);
      eje.rotation.z = Math.PI / 2;
      capsula(0.06, 0.19, mat.metalOscuro, codo, 0, -0.15, 0);
      caja(0.03, 0.16, 0.025, mat.acento, codo, lado * 0.066, -0.15, 0);
      cilindro(0.014, 0.014, 0.17, 6, mat.metal, codo, -lado * 0.052, -0.15, -0.04);
    } else {
      esfera(0.068, mat.ropa, codo, 0, 0, 0);
      capsula(0.065, 0.19, mat.ropa, codo, 0, -0.15, 0);
      caja(0.115, 0.075, 0.125, mat.chaleco, codo, 0, -0.275, 0);
      caja(0.04, 0.03, 0.02, mat.acento, codo, lado * 0.045, -0.275, 0.065);
    }

    const mano = new THREE.Group();
    mano.position.set(0, -0.32, 0.01);
    codo.add(mano);
    caja(0.095, 0.09, 0.105, mat.guante, mano, 0, -0.03, 0.01);
    for (let i = -1.5; i <= 1.5; i++) {
      const dedo = caja(0.022, 0.085, 0.035, mat.guante, mano, i * 0.024, -0.095, 0.055);
      dedo.rotation.x = 0.5;
      caja(
        0.022,
        0.032,
        0.03,
        esCibernetico ? mat.metal : mat.piel,
        mano,
        i * 0.024,
        -0.135,
        0.082
      ).rotation.x = 0.82;
    }
    const pulgar = caja(0.03, 0.06, 0.035, mat.guante, mano, lado * 0.055, -0.04, 0.055);
    pulgar.rotation.set(0.4, 0, lado * 0.5);

    return { brazo, codo, mano };
  }

  const { brazo: brazoIzq, codo: codoIzq } = crearBrazo(-1);
  const { brazo: brazoDer, codo: codoDer } = crearBrazo(1);

  // --- Cabeza: rostro, pelo, ojo cibernético y puertos en la nuca ----------
  cilindro(0.058, 0.068, 0.11, 10, mat.pielOscura, cuerpo, 0, 1.61, 0);
  for (const lado of [-1, 1]) {
    const puertoCuello = cilindro(0.02, 0.02, 0.034, 8, mat.metal, cuerpo, lado * 0.052, 1.61, 0.025);
    puertoCuello.rotation.z = Math.PI / 2;
    esfera(0.011, mat.luz, cuerpo, lado * 0.072, 1.61, 0.025);
  }

  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.76, 0);
  cuerpo.add(cabeza);

  esfera(0.135, mat.piel, cabeza, 0, 0.015, 0, 0.9, 1.08, 0.98);
  caja(0.15, 0.085, 0.12, mat.piel, cabeza, 0, -0.072, 0.034);
  esfera(0.052, mat.piel, cabeza, 0, -0.1, 0.075, 1.0, 0.75, 0.85);
  // Orejas.
  for (const lado of [-1, 1]) {
    esfera(0.035, mat.piel, cabeza, lado * 0.124, 0.01, 0.005, 0.5, 1.0, 0.85);
  }
  // Nariz, cejas y boca.
  const nariz = caja(0.028, 0.06, 0.05, mat.pielOscura, cabeza, 0, -0.015, 0.132);
  nariz.rotation.x = -0.22;
  caja(0.185, 0.022, 0.035, mat.pelo, cabeza, 0, 0.065, 0.112);
  caja(0.075, 0.016, 0.018, mat.pielOscura, cabeza, 0, -0.062, 0.127);

  // Ojo humano izquierdo.
  esfera(0.02, mat.ojo, cabeza, -0.052, 0.032, 0.118, 1, 1, 0.55);
  esfera(0.009, mat.iris, cabeza, -0.052, 0.032, 0.13, 1, 1, 0.6);
  esfera(0.0045, mat.goma, cabeza, -0.052, 0.032, 0.136);

  // Ojo cibernético derecho: placa, anillo metálico y lente encendida.
  caja(0.1, 0.09, 0.035, mat.metalOscuro, cabeza, 0.056, 0.032, 0.112);
  const aroOptico = cilindro(0.042, 0.048, 0.035, 12, mat.metal, cabeza, 0.058, 0.032, 0.128);
  aroOptico.rotation.x = Math.PI / 2;
  esfera(0.031, mat.luz, cabeza, 0.058, 0.032, 0.148, 1.0, 1.0, 0.45);
  esfera(0.011, mat.goma, cabeza, 0.058, 0.032, 0.158, 1.0, 1.0, 0.5);
  // Placa temporal, cable y puerto tras la oreja derecha.
  caja(0.035, 0.085, 0.095, mat.metal, cabeza, 0.118, 0.025, 0.02);
  caja(0.015, 0.04, 0.05, mat.acento, cabeza, 0.137, 0.025, 0.03);
  const cableTemporal = caja(0.012, 0.12, 0.015, mat.goma, cabeza, 0.112, -0.065, -0.02);
  cableTemporal.rotation.z = 0.22;
  esfera(0.022, mat.metal, cabeza, 0.105, -0.02, -0.085, 1, 1, 0.7);
  const antenaCabeza = cilindro(0.006, 0.009, 0.17, 6, mat.metal, cabeza, 0.12, 0.16, -0.04);
  antenaCabeza.rotation.z = -0.18;

  // Pelo: casquete superior desplazado hacia atrás para dejar ver la cara.
  const casquete = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mat.pelo
  );
  casquete.position.set(0, 0.025, -0.012);
  casquete.scale.set(0.93, 1.05, 1.0);
  casquete.rotation.x = -0.14;
  casquete.castShadow = true;
  casquete.receiveShadow = true;
  cabeza.add(casquete);

  // Equipo de clase en la cabeza.
  if (esPesada) {
    caja(0.22, 0.04, 0.06, mat.chalecoDetalle, cabeza, 0, 0.11, 0.075);
    caja(0.035, 0.11, 0.12, mat.metal, cabeza, -0.135, 0.02, 0.01);
    caja(0.035, 0.11, 0.12, mat.metal, cabeza, 0.135, 0.02, 0.01);
    caja(0.16, 0.05, 0.04, mat.chaleco, cabeza, 0, -0.135, 0.075);
  } else if (esExplorador) {
    caja(0.2, 0.075, 0.19, mat.ropaOscura, cabeza, 0, -0.135, 0);
    caja(0.165, 0.06, 0.16, mat.ropaOscura, cabeza, 0, 0.115, -0.015);
    caja(0.165, 0.04, 0.025, mat.acento, cabeza, 0, 0.04, 0.14);
    caja(0.05, 0.2, 0.025, mat.ropaOscura, cabeza, -0.09, -0.22, -0.03);
  }

  // --- Fusil en las manos --------------------------------------------------
  let fusil = null;
  if (arma) {
    fusil = crearFusil(mat);
    fusil.position.set(0.11, 1.1, 0.29);
    fusil.rotation.set(-0.02, 0.06, 0);
    cuerpo.add(fusil);
  }

  // --- Anillo de energía en el suelo --------------------------------------
  const anillo = new THREE.Mesh(
    toroSuave(0.52, 0.034, 12, 48),
    new THREE.MeshBasicMaterial({
      color: acento,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.y = 0.025;
  grupo.add(anillo);

  // Sombra de contacto: asienta al operativo sobre el suelo y lo separa del
  // fondo aunque la luz ambiente sea baja.
  if (!texturaSombraContacto._tex) {
    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sx = sc.getContext('2d');
    const sg = sx.createRadialGradient(32, 32, 4, 32, 32, 31);
    sg.addColorStop(0, 'rgba(0,0,0,0.85)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = sg;
    sx.fillRect(0, 0, 64, 64);
    texturaSombraContacto._tex = new THREE.CanvasTexture(sc);
  }
  const sombraContacto = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: texturaSombraContacto._tex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      toneMapped: false,
    })
  );
  sombraContacto.rotation.x = -Math.PI / 2;
  sombraContacto.position.y = 0.012;
  grupo.add(sombraContacto);

  // --- Placa con el nombre ------------------------------------------------
  let placa = null;
  let baseEtiquetaY = 2.08;
  if (etiqueta && nombre) {
    const tex = texturaEtiqueta(nombre, '#' + new THREE.Color(acento).getHexString());
    placa = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    placa.position.set(0, baseEtiquetaY, 0);
    placa.scale.set(2.7, 0.68, 1);
    grupo.add(placa);
  }

  grupo.scale.setScalar(escala);
  grupo.userData = {
    cuerpo,
    piernaIzq,
    piernaDer,
    rodillaIzq,
    rodillaDer,
    brazoIzq,
    brazoDer,
    codoIzq,
    codoDer,
    manoIzq: brazoIzq.children ? brazoIzq.children[0] : null,
    cabeza,
    nucleo,
    anillo,
    placa,
    baseEtiquetaY,
    fusil,
    tieneArma: !!arma,
    clase: claseLimpia,
    baseY: 0,
    t: Math.random() * 10,
    _mat: mat,
  };

  // Modelo riggeado con animaciones; el procedural queda como respaldo
  // inmediato hasta que termina la carga y la portada deja paso al menú.
  const opcionesMontaje = { color, acento, secundario, patron, arma };
  operativoGLB.pendientes.push((proto) => {
    if (!grupo.userData.cancelado) montarOperadorGLB(grupo, proto, opcionesMontaje);
  });
  cargarOperativoGLB();
  programarMontajeOperativo();

  return grupo;
}

export function animarPersonaje(grupo, dt, velocidad = 0, gesto = null) {
  const u = grupo.userData;
  if (!u || !u.cuerpo) return;
  if (u.glb) {
    animarOperativoGLB(u, dt, velocidad, gesto);
    return;
  }
  u.t += dt;
  const t = u.t;
  if (u.fuegoTiempo > 0) u.fuegoTiempo = Math.max(0, u.fuegoTiempo - dt);
  const retro = u.fuegoTiempo > 0 ? Math.pow(u.fuegoTiempo / DURACION_RETROCESO, 1.5) : 0;
  const rapido = Math.min(1, Math.max(0, velocidad / 6));
  const frecuencia = 7.8 + rapido * 2.2;
  const paso = Math.sin(t * frecuencia);
  const balanceo = paso * (0.12 + rapido * 0.52);

  // Marcha humana: las piernas se alternan y la rodilla se flexiona al volver.
  u.piernaIzq.rotation.set(balanceo, 0, 0);
  u.piernaDer.rotation.set(-balanceo, 0, 0);
  u.rodillaIzq.rotation.x = -0.07 - Math.max(0, -balanceo) * 0.85;
  u.rodillaDer.rotation.x = -0.07 - Math.max(0, balanceo) * 0.85;

  // Postura base con el fusil encarado al pecho; sin arma, los brazos oscilan.
  if (u.tieneArma) {
    u.brazoDer.rotation.set(-0.62 + paso * 0.03 - 0.16 * retro, 0, -0.22);
    u.brazoIzq.rotation.set(-0.82 - paso * 0.025 - 0.1 * retro, 0, 0.58);
    u.codoDer.rotation.set(1.16 - 0.2 * retro, 0, 0);
    u.codoIzq.rotation.set(1.3 - 0.14 * retro, 0, 0);
  } else {
    u.brazoDer.rotation.set(balanceo * 0.6, 0, 0.06);
    u.brazoIzq.rotation.set(-balanceo * 0.7, 0, -0.06);
    u.codoDer.rotation.set(0.1, 0, 0);
    u.codoIzq.rotation.set(0.1, 0, 0);
  }

  u.cuerpo.position.y = Math.abs(paso) * rapido * 0.035 + Math.sin(t * 1.8) * 0.004;
  u.cuerpo.rotation.set(0, 0, Math.sin(t * 4.2) * 0.01);
  u.cabeza.rotation.y = Math.sin(t * 1.5) * 0.06;
  u.cabeza.rotation.x = Math.sin(t * 1.1) * 0.015;
  if (u.fusil) u.fusil.visible = !gesto;

  if (gesto === 'saludar') {
    u.brazoDer.rotation.set(0.15, 0, 2.05 + Math.sin(t * 12) * 0.28);
    u.brazoIzq.rotation.set(0.1, 0, -0.08);
    u.codoDer.rotation.set(0.1, 0, 0);
    u.codoIzq.rotation.set(0.1, 0, 0);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 5.5)) * 0.025;
    u.cuerpo.rotation.z = Math.sin(t * 5.5) * 0.03;
  } else if (gesto === 'celebrar') {
    const ritmo = Math.sin(t * 10);
    u.brazoDer.rotation.set(0.1, 0, 2.45 + ritmo * 0.16);
    u.brazoIzq.rotation.set(0.1, 0, -2.45 - ritmo * 0.16);
    u.codoDer.rotation.set(0, 0, 0);
    u.codoIzq.rotation.set(0, 0, 0);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 7.5)) * 0.08;
    u.cuerpo.rotation.z = ritmo * 0.06;
  } else if (gesto === 'provocar') {
    u.brazoDer.rotation.set(-1.35 + Math.sin(t * 9) * 0.12, 0.1, 0.12);
    u.brazoIzq.rotation.set(0.35, 0, -0.16);
    u.codoDer.rotation.set(0.05, 0, 0);
    u.codoIzq.rotation.set(0.25, 0, 0);
    u.cuerpo.rotation.x = 0.14;
    u.cuerpo.position.y = 0.02;
  } else if (gesto === 'bailar') {
    const ritmo = Math.sin(t * 8);
    const contrario = Math.sin(t * 8 + Math.PI / 2);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 8)) * 0.07;
    u.cuerpo.rotation.z = ritmo * 0.17;
    u.cuerpo.rotation.y = Math.sin(t * 4) * 0.2;
    u.brazoDer.rotation.set(-0.35 + contrario * 0.35, 0, 1.25 + ritmo * 0.65);
    u.brazoIzq.rotation.set(-0.35 - contrario * 0.35, 0, -1.25 + ritmo * 0.65);
    u.codoDer.rotation.set(0.25, 0, 0);
    u.codoIzq.rotation.set(0.25, 0, 0);
    u.piernaDer.rotation.set(Math.max(0, ritmo) * 0.28, 0, -ritmo * 0.14);
    u.piernaIzq.rotation.set(Math.max(0, -ritmo) * 0.28, 0, -ritmo * 0.14);
    u.rodillaDer.rotation.x = -0.2 - Math.max(0, ritmo) * 0.35;
    u.rodillaIzq.rotation.x = -0.2 - Math.max(0, -ritmo) * 0.35;
  } else {
    u.cuerpo.rotation.x = 0;
  }

  u.anillo.rotation.z = t * 0.8;
  u.anillo.material.opacity =
    (gesto ? 0.55 : 0.42) + (gesto === 'bailar' ? 0.2 : 0.14) * Math.sin(t * (gesto ? 6 : 3.2));
  u.nucleo.scale.setScalar(0.9 + 0.16 * Math.sin(t * 6));
  if (u.placa) u.placa.position.y = u.baseEtiquetaY + Math.sin(t * 2.6) * 0.05;
}

// Animación de muerte violenta: el operativo se tambalea, dobla las piernas
// y cae al suelo. La sangre, chispas y despojos los cronometra `combate.js`.
export function animarMuertePersonaje(grupo, t, duracion = 1.3) {
  const u = grupo.userData;
  if (u?.glb) {
    animarMuerteOperativoGLB(grupo, u, t, duracion);
    return;
  }
  if (!u || !u.cuerpo) return;
  const tiempo = Math.max(0, t);
  const aturdido = Math.min(1, tiempo / 0.3);
  const caida = Math.max(0, Math.min(1, (tiempo - 0.28) / 0.62));
  const suave = caida * caida * (3 - 2 * caida);

  // Raíz: primero un tirón hacia atrás y después el cuerpo cae de bruces.
  grupo.rotation.x = -0.38 * aturdido * (1 - suave) + 1.47 * suave;
  grupo.rotation.z = Math.sin(tiempo * 23) * 0.1 * aturdido * (1 - suave) + 0.2 * suave;

  // Torso y cabeza.
  u.cuerpo.rotation.x = -0.24 * aturdido * (1 - suave) + 0.28 * suave;
  u.cuerpo.rotation.z = Math.sin(tiempo * 27) * 0.1 * aturdido * (1 - suave) + 0.16 * suave;
  u.cuerpo.position.y = 0.02 * suave;
  u.cabeza.rotation.x = -0.28 * aturdido * (1 - suave) + 0.35 * suave;
  u.cabeza.rotation.z = 0.24 * suave;

  // Brazos: se abren con el impacto y quedan flácidos en el suelo.
  const sacudida = Math.sin(tiempo * 30) * 0.16 * aturdido * (1 - suave);
  u.brazoDer.rotation.set(-0.55 - 0.75 * aturdido * (1 - suave) + 0.72 * suave + sacudida, 0, -0.5 - 0.8 * suave);
  u.brazoIzq.rotation.set(-0.55 - 0.65 * aturdido * (1 - suave) + 0.62 * suave - sacudida, 0, 0.5 + 0.8 * suave);
  u.codoDer.rotation.set(1.1 * (1 - suave) + 0.32 * suave, 0, 0);
  u.codoIzq.rotation.set(1.1 * (1 - suave) + 0.28 * suave, 0, 0);

  // Piernas: se doblan al tambalearse y se estiran al caer.
  const flex = Math.max(0, 1 - suave);
  u.piernaIzq.rotation.set(-0.25 * flex - 0.06 * suave, 0, -0.12 * suave);
  u.piernaDer.rotation.set(-0.18 * flex - 0.04 * suave, 0, 0.1 * suave);
  u.rodillaIzq.rotation.x = -0.18 - 0.75 * flex;
  u.rodillaDer.rotation.x = -0.14 - 0.6 * flex;

  // El implante parpadea y el anillo de energía se apaga.
  const apagado = Math.max(0, 1 - tiempo / (duracion * 0.85));
  u.anillo.material.opacity = 0.4 * apagado;
  u.nucleo.scale.setScalar(0.9 + 0.25 * Math.abs(Math.sin(tiempo * 42)) * apagado);
  if (u.placa) u.placa.position.y = u.baseEtiquetaY * (1 - 0.45 * suave);
}
