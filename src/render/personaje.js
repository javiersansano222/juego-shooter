import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as clonarEsqueleto } from 'three/addons/utils/SkeletonUtils.js';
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
  const chalecoColor =
    extra.secundario != null ? new THREE.Color(extra.secundario).multiplyScalar(0.58) : new THREE.Color(0x22262e);
  const chalecoDetalleColor =
    extra.secundario != null
      ? new THREE.Color(extra.secundario).lerp(new THREE.Color(0xffffff), 0.18)
      : new THREE.Color(0x343a45);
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
      emissiveIntensity: 1.45,
      roughness: 0.25,
      metalness: 0.2,
    }),
    luz: new THREE.MeshBasicMaterial({ color: acento, toneMapped: false }),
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

function crearEquipoClase(clase, mat) {
  const eq = new THREE.Group();
  const cajaE = (w, h, d, m, p, x, y, z) => {
    const piezaMesh = caja(w, h, d, m, p, x, y, z);
    piezaMesh.receiveShadow = true;
    return piezaMesh;
  };
  if (clase === 'pesada') {
    cajaE(0.3, 0.2, 0.06, mat.chaleco, eq, 0, 1.31, 0.145);
    cajaE(0.18, 0.028, 0.02, mat.acento, eq, 0, 1.365, 0.178);
    cajaE(0.3, 0.28, 0.12, mat.chaleco, eq, 0, 1.34, -0.19);
    const izq = new THREE.Group();
    const der = new THREE.Group();
    cajaE(0.2, 0.1, 0.22, mat.chaleco, izq, 0.23, 1.49, 0);
    cajaE(0.17, 0.03, 0.13, mat.acento, izq, 0.235, 1.548, 0);
    cajaE(0.2, 0.1, 0.22, mat.chaleco, der, -0.23, 1.49, 0);
    cajaE(0.17, 0.03, 0.13, mat.acento, der, -0.235, 1.548, 0);
    eq.userData.brazos = [
      [izq, 'LeftArm'],
      [der, 'RightArm'],
    ];
  } else if (clase === 'explorador') {
    cajaE(0.24, 0.26, 0.11, mat.chaleco, eq, 0, 1.36, -0.17);
    cajaE(0.17, 0.03, 0.02, mat.acento, eq, 0, 1.43, -0.232);
    cajaE(0.014, 0.32, 0.014, mat.metal, eq, 0.1, 1.62, -0.19);
    cajaE(0.03, 0.03, 0.03, mat.acento, eq, 0.1, 1.79, -0.19);
    const brazalete = new THREE.Group();
    cajaE(0.085, 0.04, 0.085, mat.chaleco, brazalete, 0.265, 1.325, -0.045);
    cajaE(0.03, 0.1, 0.05, mat.acento, brazalete, 0.3, 1.33, -0.045);
    eq.userData.brazos = [[brazalete, 'LeftForeArm']];
  } else {
    cajaE(0.22, 0.13, 0.07, mat.chaleco, eq, -0.1, 1.24, 0.16);
    cajaE(0.07, 0.055, 0.075, mat.acento, eq, -0.11, 1.25, 0.165);
    cajaE(0.14, 0.025, 0.035, mat.acento, eq, 0.13, 1.35, 0.16);
  }
  return eq;
}

function montarOperadorGLB(grupo, proto, opciones) {
  const u = grupo.userData;
  if (!u || u.cancelado || !proto) return;
  const mat = u._mat;
  const modelo = clonarEsqueleto(proto.escena);
  modelo.name = 'operativo_glb';

  // El tinte se mezcla en sRGB (no en lineal): así los camuflajes oscuros
  // siguen siendo oscuros y los colores no se lavan hacia el blanco.
  const tinte = new THREE.Color(opciones.color ?? 0x2ec4d6).getRGB({}, THREE.SRGBColorSpace);
  if (opciones.patron && opciones.patron !== 'liso' && opciones.secundario != null) {
    const sec = new THREE.Color(opciones.secundario).getRGB({}, THREE.SRGBColorSpace);
    tinte.r += (sec.r - tinte.r) * 0.3;
    tinte.g += (sec.g - tinte.g) * 0.3;
    tinte.b += (sec.b - tinte.b) * 0.3;
  }
  tinte.r += (1 - tinte.r) * 0.12;
  tinte.g += (1 - tinte.g) * 0.12;
  tinte.b += (1 - tinte.b) * 0.12;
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
    material.color.copy(colorTinte);
    material.envMapIntensity = 1.05;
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

  let fusil = null;
  if (opciones.arma !== false) {
    fusil = crearFusilOperativo(mat);
    fusil.position.set(0.1, 1.29, 0.31);
    fusil.rotation.set(-0.02, 0.04, -0.05);
    anclar(fusil, torso);
  }
  const luzPecho = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 10, 8),
    new THREE.MeshBasicMaterial({ color: opciones.acento ?? 0xffd166, toneMapped: false })
  );
  luzPecho.position.set(0.12, 1.42, 0.2);
  anclar(luzPecho, torso);

  // Equipo distintivo de clase sobre el traje blindado (mismo lenguaje visual
  // que el respaldo procedural, ahora rígido sobre los huesos).
  const equipo = crearEquipoClase(u.clase, mat);
  if (equipo) {
    anclar(equipo, torso);
    if (equipo.userData.brazos) {
      for (const [objeto, nombreHueso] of equipo.userData.brazos) {
        anclar(objeto, huesos[nombreHueso]);
      }
    }
  }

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
    luzPecho,
  };
}

const POSE_ARMA = [
  ['LeftArm', -0.25, -0.6, -0.15],
  ['RightArm', -0.25, 0.45, 0.45],
  ['LeftForeArm', -0.9, -0.7, 0],
  ['RightForeArm', -0.7, 1.6, 0],
  ['LeftHand', 0.2, 0, 0.2],
  ['RightHand', 0.2, 0, -0.1],
];

function aplicarPoseArma(glb, t, movimiento = 0) {
  const resp = Math.sin(t * 1.6) * 0.012;
  const paso = movimiento ? Math.sin(t * 9) : 0;
  ponerHueso(glb, POSE_ARMA[0][0], POSE_ARMA[0][1] + resp, POSE_ARMA[0][2], POSE_ARMA[0][3] - resp * 0.5);
  ponerHueso(glb, POSE_ARMA[1][0], POSE_ARMA[1][1] + resp, POSE_ARMA[1][2], POSE_ARMA[1][3] + resp * 0.5);
  ponerHueso(glb, POSE_ARMA[2][0], POSE_ARMA[2][1] - resp + paso * 0.04, POSE_ARMA[2][2], POSE_ARMA[2][3] + paso * 0.03);
  ponerHueso(glb, POSE_ARMA[3][0], POSE_ARMA[3][1] - resp + paso * 0.04, POSE_ARMA[3][2], POSE_ARMA[3][3] - paso * 0.03);
  ponerHueso(glb, POSE_ARMA[4][0], POSE_ARMA[4][1], POSE_ARMA[4][2], POSE_ARMA[4][3]);
  ponerHueso(glb, POSE_ARMA[5][0], POSE_ARMA[5][1], POSE_ARMA[5][2], POSE_ARMA[5][3]);
}

function animarOperativoGLB(u, dt, velocidad, gesto) {
  const glb = u.glb;
  u.t += dt;
  const t = u.t;
  if (glb.muerto) {
    glb.muerto = false;
    glb.modelo.position.y = 0;
    if (glb.fusil) glb.fusil.visible = true;
  }
  const tieneArma = !!u.tieneArma;

  if (gesto) {
    if (glb.activa) {
      glb.acciones[glb.activa]?.stop();
      glb.activa = null;
    }
    restaurarHuesos(glb);
    if (glb.fusil) glb.fusil.visible = false;
    glb.modelo.position.y = 0;
    if (gesto === 'saludar') {
      // Brazo derecho en alto, saludo con antebrazo; el izquierdo relajado.
      ponerHueso(glb, 'RightArm', -0.1, 0.25, -2.0);
      ponerHueso(glb, 'RightForeArm', -0.2, 0, -1.2 + Math.sin(t * 9) * 0.32);
      ponerHueso(glb, 'RightHand', 0, 0, Math.sin(t * 9 + 0.6) * 0.2);
      ponerHueso(glb, 'LeftArm', -0.05, 0.05, -0.28);
      ponerHueso(glb, 'LeftForeArm', -0.12, 0, 0.05);
      ponerHueso(glb, 'Spine01', 0, 0, Math.sin(t * 5) * 0.03);
      ponerHueso(glb, 'Head', -0.05, -0.08, 0.04);
    } else if (gesto === 'celebrar') {
      // Ambos brazos en victoria, puños al ritmo.
      const ritmo = Math.sin(t * 9);
      ponerHueso(glb, 'LeftArm', -0.2, -0.2, 1.55 + ritmo * 0.16);
      ponerHueso(glb, 'RightArm', -0.2, 0.2, -1.55 - ritmo * 0.16);
      ponerHueso(glb, 'LeftForeArm', 0, -0.2, 0.85 + ritmo * 0.22);
      ponerHueso(glb, 'RightForeArm', 0, 0.2, -0.85 - ritmo * 0.22);
      ponerHueso(glb, 'Spine01', -0.08, Math.sin(t * 4.5) * 0.1, 0);
      ponerHueso(glb, 'Head', -0.12 + Math.sin(t * 4.5) * 0.04, 0, 0);
      glb.modelo.position.y = Math.abs(Math.sin(t * 7.5)) * 0.07;
    } else if (gesto === 'provocar') {
      // Seña con la mano derecha a la altura del pecho, palma arriba.
      ponerHueso(glb, 'RightArm', -1.05, 0.15, 0.2);
      ponerHueso(glb, 'RightForeArm', -0.3, 0.85 + Math.sin(t * 8) * 0.3, 0);
      ponerHueso(glb, 'RightHand', 0, 0, 0.2 + Math.sin(t * 8 + 1) * 0.25);
      ponerHueso(glb, 'LeftArm', -0.05, 0.05, -0.28);
      ponerHueso(glb, 'LeftForeArm', -0.15, 0, 0.05);
      ponerHueso(glb, 'Spine01', 0.08, 0, 0);
      ponerHueso(glb, 'Head', 0.04, Math.sin(t * 3) * 0.1, 0);
    } else if (gesto === 'bailar') {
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
    }
  } else {
    if (glb.fusil) glb.fusil.visible = tieneArma;
    glb.modelo.position.y = 0;
    const moviendo = velocidad > 0.25;
    if (!moviendo) {
      if (glb.activa) {
        glb.acciones[glb.activa]?.stop();
        glb.activa = null;
      }
      restaurarHuesos(glb);
      if (tieneArma) {
        aplicarPoseArma(glb, t, 0);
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
          aplicarPoseArma(glb, t, 1);
          ponerHueso(glb, 'Spine01', 0.1, 0, 0);
          ponerHueso(glb, 'Head', -0.08, 0, 0);
        }
      }
    }
  }

  u.anillo.rotation.z = t * 0.8;
  u.anillo.material.opacity =
    (gesto ? 0.55 : 0.42) + (gesto === 'bailar' ? 0.2 : 0.14) * Math.sin(t * (gesto ? 6 : 3.2));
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
    u.brazoDer.rotation.set(-0.62 + paso * 0.03, 0, -0.22);
    u.brazoIzq.rotation.set(-0.82 - paso * 0.025, 0, 0.58);
    u.codoDer.rotation.set(1.16, 0, 0);
    u.codoIzq.rotation.set(1.3, 0, 0);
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
