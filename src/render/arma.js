import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { crearManos, crearManoApoyo } from './manos.js';
import { construirModelo } from './armasModelos.js';
import { cilindroSuave } from './geometria.js';
import { presetCalidad } from './calidad.js';

// Armas de primera persona de IRON VEIL: escena aparte que se pinta encima del
// mundo para que el cañón no atraviese las paredes. Cada arma del arsenal tiene
// su modelo procedural, su pose y su acento; el cargador y el cerrojo/ariete se
// animan durante la recarga (inclinar el arma, sacar el cargador, insertar otro,
// acerrojar y volver a la pose de tiro). Incluye retroceso, fogonazo, humo y
// casquillos.

function lienzo(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return { c, ctx: c.getContext('2d') };
}

function texturaFogon() {
  const { c, ctx } = lienzo(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.16, 'rgba(255,236,160,0.98)');
  g.addColorStop(0.4, 'rgba(255,150,50,0.72)');
  g.addColorStop(1, 'rgba(255,80,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,214,130,0.85)';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate((i * Math.PI) / 2 + 0.2);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(56, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaHumo() {
  const { c, ctx } = lienzo(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(210,215,225,0.55)');
  g.addColorStop(0.5, 'rgba(150,155,165,0.22)');
  g.addColorStop(1, 'rgba(120,125,135,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function limitar(x, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x));
}

function suave(x) {
  const k = limitar(x);
  return k * k * (3 - 2 * k);
}

// Generador determinista de mapas de detalle para materiales de arma: grano
// fino, manchas suaves, micro-rayas y motas. Evita el aspecto plástico plano
// sin depender de recursos externos.
// Rótulo grabado del arma (marca, calibre y número de serie) sobre una
// tarjeta alfa; se aplica como calcamonía fina en el lateral del receptor.
function texturaMarca(principal, secundaria, serial = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(224,228,234,0.94)';
  ctx.font = '900 104px Arial, Helvetica, sans-serif';
  ctx.fillText(principal, 256, 112);
  ctx.fillStyle = 'rgba(204,210,218,0.88)';
  ctx.font = '700 34px Arial, Helvetica, sans-serif';
  ctx.fillText(secundaria, 256, 168);
  if (serial) {
    ctx.fillStyle = 'rgba(188,194,202,0.82)';
    ctx.font = '600 28px Consolas, monospace';
    ctx.fillText(serial, 256, 220);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function materialMarca(principal, secundaria, serial) {
  return new THREE.MeshStandardMaterial({
    map: texturaMarca(principal, secundaria, serial),
    transparent: true,
    roughness: 0.52,
    metalness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    depthWrite: false,
  });
}

function prngArmas(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function mapaDetalleArma({
  base = 200, variacion = 14, tam = 512, semilla = 1,
  manchas = 0, lineas = 0, motas = 0, color = false,
} = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = tam;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(tam, tam);
  const d = img.data;
  const rnd = prngArmas(semilla);
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      let v = base + (rnd() - 0.5) * variacion * 2;
      if (manchas > 0) {
        v += (Math.sin(x * 0.019 + semilla * 1.31) * Math.cos(y * 0.023 + semilla * 0.77)
          + Math.sin((x - y) * 0.041 + semilla * 1.9)) * manchas * 0.45;
      }
      const entero = Math.max(0, Math.min(255, Math.round(v)));
      const i = (y * tam + x) * 4;
      d[i] = entero;
      d[i + 1] = entero;
      d[i + 2] = entero;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (lineas > 0) {
    for (let k = 0; k < lineas; k++) {
      const x = rnd() * tam;
      const y = rnd() * tam;
      const largo = 8 + rnd() * 70;
      const ang = (rnd() - 0.5) * 0.45;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.26)';
      ctx.lineWidth = 0.4 + rnd() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * largo, y + Math.sin(ang) * largo);
      ctx.stroke();
    }
  }
  if (motas > 0) {
    for (let k = 0; k < motas; k++) {
      const x = rnd() * tam;
      const y = rnd() * tam;
      const r = 0.35 + rnd() * 1.1;
      ctx.fillStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.20)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export function crearArma({ renderer, entorno = null, armaId = 'vk7', acento = 0x29e6ff, calidad = 'media' } = {}) {
  const escena = new THREE.Scene();
  if (entorno) {
    escena.environment = entorno;
    escena.environmentIntensity = 1.1;
  }
  const camara = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.01, 12);
  camara.position.set(0, 0, 0);
  void renderer;

  // Iluminación de estudio sobria: clave cálida, relleno frío suave y
  // contraluz neutro para definir los cantos del metal sin tintes de neón.
  // El entorno HDR aporta los reflejos reales sobre el arma.
  escena.add(new THREE.HemisphereLight(0xe6eef8, 0x34363a, 0.85));
  const clave = new THREE.DirectionalLight(0xfff2e0, 3.1);
  clave.position.set(-1.5, 2.4, 1.7);
  escena.add(clave);
  const relleno = new THREE.DirectionalLight(0xc2d8f0, 1.15);
  relleno.position.set(2.1, 0.9, 1.3);
  escena.add(relleno);
  const contraluz = new THREE.DirectionalLight(0xeaf2ff, 1.65);
  contraluz.position.set(0.9, 1.7, -2.3);
  escena.add(contraluz);
  const rebote = new THREE.PointLight(0xffd8b4, 0.8, 3.2);
  rebote.position.set(0.35, -1.1, 0.45);
  escena.add(rebote);

  const raiz = new THREE.Group();
  escena.add(raiz);

  // Mano de apoyo para el wall-run: vive en la escena del arma (espacio de
  // cámara) para plantarse en la pared sin atravesar el mundo.
  const manoPared = crearManoApoyo();
  manoPared.visible = false;
  manoPared.scale.setScalar(1.12);
  escena.add(manoPared);
  let apoyoPared = 0;
  let ladoPared = 1;

  // --- Texturas PBR reales del arma (1K por defecto, 2K en calidad alta) ----
  // Mapas CC0 de ambientCG: Metal009 (acero cepillado) y Plastic006 (polímero).
  const presetInicial = presetCalidad(calidad);
  let resolucionArmas = presetInicial.texturas;
  const cargadorTexturas = new THREE.TextureLoader();
  const cacheTexturasArmas = new Map();
  const registrosTexturasArmas = [];

  function pedirTexturaArma(nombre, color, rep, resolucion) {
    const clave = `${nombre}|${rep}|${color ? 'srgb' : 'lin'}|${resolucion}`;
    const enCache = cacheTexturasArmas.get(clave);
    if (enCache) return enCache;
    const mapa = new THREE.Texture();
    mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
    mapa.repeat.set(rep, rep);
    mapa.anisotropy = 8;
    mapa.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    mapa.userData = { listo: false, esperas: [] };
    const base = import.meta.env.BASE_URL + 'materiales/';
    const url = base + (resolucion === '2k' ? '2k/' : '') + nombre + '.jpg';
    const cargar = (direccion, respaldo) => {
      cargadorTexturas.load(
        direccion,
        (cargada) => {
          mapa.image = cargada.image;
          mapa.needsUpdate = true;
          mapa.userData.listo = true;
          for (const espera of mapa.userData.esperas.splice(0)) espera(mapa);
        },
        undefined,
        () => {
          if (respaldo) cargar(respaldo, null);
          else {
            mapa.userData.listo = true;
            for (const espera of mapa.userData.esperas.splice(0)) espera(mapa);
          }
        }
      );
    };
    cargar(url, resolucion === '2k' ? base + nombre + '.jpg' : null);
    cacheTexturasArmas.set(clave, mapa);
    return mapa;
  }

  function registrarTexturaArma(material, propiedad, nombre, color, rep) {
    registrosTexturasArmas.push({ material, propiedad, nombre, color, rep });
    material[propiedad] = pedirTexturaArma(nombre, color, rep, '1k');
  }

  function aplicarResolucionArmas(resolucion) {
    resolucionArmas = resolucion;
    for (const reg of registrosTexturasArmas) {
      const mapa = pedirTexturaArma(reg.nombre, reg.color, reg.rep, resolucion);
      const asignar = () => {
        if (resolucionArmas !== resolucion) return;
        if (reg.material[reg.propiedad] === mapa) return;
        reg.material[reg.propiedad] = mapa;
        reg.material.needsUpdate = true;
      };
      if (mapa.userData.listo) asignar();
      else mapa.userData.esperas.push(asignar);
    }
  }

  // --- Mapas procedurales de detalle (rugosidad, grano, desgaste) ---------
  const texPolDetalle = mapaDetalleArma({
    base: 214, variacion: 8, manchas: 16, lineas: 22, motas: 650,
    semilla: 11, color: true,
  });
  texPolDetalle.repeat.set(2, 2);
  const texPolRug = mapaDetalleArma({ base: 196, variacion: 18, manchas: 18, semilla: 12 });
  texPolRug.repeat.set(2, 2);
  const texGripRug = mapaDetalleArma({ base: 222, variacion: 13, manchas: 10, semilla: 13 });
  texGripRug.repeat.set(2.4, 2.4);
  const texMetalRug = mapaDetalleArma({ base: 112, variacion: 14, manchas: 10, lineas: 42, semilla: 21 });
  texMetalRug.repeat.set(2.4, 2.4);
  const texMetalOscuroRug = mapaDetalleArma({ base: 164, variacion: 18, manchas: 14, lineas: 26, semilla: 22 });
  texMetalOscuroRug.repeat.set(2.4, 2.4);

  // --- Metales: aluminio anodizado, acero pavonado y acero mecanizado -----
  const matAcero = new THREE.MeshPhysicalMaterial({
    color: 0x9da3ad, roughness: 1, metalness: 0.9,
    clearcoat: 0.14, clearcoatRoughness: 0.4, envMapIntensity: 1.25,
    roughnessMap: texMetalRug,
  });
  registrarTexturaArma(matAcero, 'map', 'arma-acero-color', true, 1.4);
  registrarTexturaArma(matAcero, 'normalMap', 'arma-acero-normal', false, 1.4);
  matAcero.normalScale.set(0.5, 0.5);

  const matAceroClaro = new THREE.MeshPhysicalMaterial({
    color: 0xe4e9f0, roughness: 1, metalness: 0.95,
    clearcoat: 0.18, clearcoatRoughness: 0.3, envMapIntensity: 1.35,
    roughnessMap: texMetalRug,
  });
  registrarTexturaArma(matAceroClaro, 'map', 'arma-acero-color', true, 1.4);
  registrarTexturaArma(matAceroClaro, 'normalMap', 'arma-acero-normal', false, 1.4);
  matAceroClaro.normalScale.set(0.5, 0.5);

  const matAceroOscuro = new THREE.MeshPhysicalMaterial({
    color: 0x6a717d, roughness: 1, metalness: 0.86,
    clearcoat: 0.07, clearcoatRoughness: 0.58, envMapIntensity: 1.15,
    roughnessMap: texMetalOscuroRug,
  });
  registrarTexturaArma(matAceroOscuro, 'map', 'arma-acero-color', true, 1.4);
  registrarTexturaArma(matAceroOscuro, 'normalMap', 'arma-acero-normal', false, 1.4);
  matAceroOscuro.normalScale.set(0.62, 0.62);

  // --- Polímeros: negro técnico, FDE y goma texturizada de empuñadura ------
  const matPolimero = new THREE.MeshPhysicalMaterial({
    color: 0x35383d, map: texPolDetalle, roughness: 1, metalness: 0.0,
    clearcoat: 0.06, clearcoatRoughness: 0.76, envMapIntensity: 0.8,
    roughnessMap: texPolRug,
  });
  registrarTexturaArma(matPolimero, 'normalMap', 'arma-polimero-normal', false, 2.6);
  matPolimero.normalScale.set(0.55, 0.55);

  const matPolimeroTan = new THREE.MeshPhysicalMaterial({
    color: 0x6d5d49, map: texPolDetalle, roughness: 1, metalness: 0.0,
    clearcoat: 0.05, clearcoatRoughness: 0.78, envMapIntensity: 0.75,
    roughnessMap: texPolRug,
  });
  registrarTexturaArma(matPolimeroTan, 'normalMap', 'arma-polimero-normal', false, 2.6);
  matPolimeroTan.normalScale.set(0.55, 0.55);

  const matPolimeroGrip = new THREE.MeshPhysicalMaterial({
    color: 0x272a2e, map: texPolDetalle, roughness: 1, metalness: 0.0,
    clearcoat: 0.02, clearcoatRoughness: 0.88, envMapIntensity: 0.62,
    roughnessMap: texGripRug,
  });
  registrarTexturaArma(matPolimeroGrip, 'normalMap', 'arma-polimero-normal', false, 3.2);
  matPolimeroGrip.normalScale.set(1.25, 1.25);
  aplicarResolucionArmas(resolucionArmas);

  const matGoma = new THREE.MeshPhysicalMaterial({
    color: 0x141518, roughness: 0.92, metalness: 0.0,
    clearcoat: 0.02, clearcoatRoughness: 0.85, envMapIntensity: 0.55,
  });
  // Huecos, calados y bocas: negro mate sin reflejos para dar profundidad.
  const matHueco = new THREE.MeshBasicMaterial({ color: 0x050607 });
  const matNaranja = new THREE.MeshStandardMaterial({
    color: 0xc85f24, roughness: 0.5, metalness: 0.15,
  });
  // Acento de camuflaje: metal anodizado con un punto de emisión (solo se usa
  // en detalles diminutos: retícula, LED o marca de selector).
  const matCian = new THREE.MeshStandardMaterial({
    color: acento, emissive: acento, emissiveIntensity: 0.2, roughness: 0.38, metalness: 0.5,
  });
  const matAcento = new THREE.MeshStandardMaterial({
    color: acento, emissive: acento, emissiveIntensity: 0.16, roughness: 0.42, metalness: 0.55,
  });
  const matRet = new THREE.MeshBasicMaterial({ color: acento, toneMapped: false });
  const matLuzFria = new THREE.MeshBasicMaterial({ color: 0xffedc8 });
  // Cristal de óptica: vidrio oscuro con recubrimiento antirreflejo.
  const matLente = new THREE.MeshPhysicalMaterial({
    color: 0x0a1218,
    transparent: true,
    opacity: 0.42,
    roughness: 0.04,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: 0x06121a,
    emissiveIntensity: 0.25,
    envMapIntensity: 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const matLatón = new THREE.MeshPhysicalMaterial({
    color: 0xb08a3e, roughness: 0.32, metalness: 0.92,
    clearcoat: 0.22, clearcoatRoughness: 0.3,
  });
  const mats = {
    acero: matAcero,
    aceroClaro: matAceroClaro,
    aceroOscuro: matAceroOscuro,
    polimero: matPolimero,
    polimeroTan: matPolimeroTan,
    polimeroGrip: matPolimeroGrip,
    goma: matGoma,
    hueco: matHueco,
    naranja: matNaranja,
    cian: matCian,
    acento: matAcento,
    ret: matRet,
    lente: matLente,
    luzFria: matLuzFria,
    laton: matLatón,
    marca_vk7: materialMarca('VK-7', '5.56×45  CAL.  IRON VEIL', 'SER. IV-0472'),
    marca_k9: materialMarca('P-9 CÓNDOR', '9×19  CAL.  IRON VEIL', 'SER. IV-1108'),
    marca_titan12: materialMarca('TITÁN-12', '7.62×51  LMG  IRON VEIL', 'SER. IV-0321'),
    marca_avispa9: materialMarca('AVISPA-9', '9×19  SMG  IRON VEIL', 'SER. IV-0917'),
    marca_colmillo50: materialMarca('COLMILLO .50', '.50 MAGNUM  IRON VEIL', 'SER. IV-0500'),
    marca_halcon2: materialMarca('HALCÓN-2', '7.62×51  DMR  IRON VEIL', 'SER. IV-0244'),
  };

  // --- Modelo activo y cambio de arma -------------------------------------
  let modelo = null;
  let grupoModelo = null;
  let manos = null;
  let magBase = { y: 0, x: 0, z: 0, rx: 0 };
  let boltBaseZ = 0;
  let armaActual = null;
  const base = new THREE.Vector3();
  const baseRot = new THREE.Euler();
  const poseMira = new THREE.Vector3();
  let escalaBase = 0.52;
  let escalaMira = 0.48;

  const ARMAS_VALIDAS = ['vk7', 'titan12', 'avispa9', 'k9', 'colmillo50', 'halcon2'];
  const cargadorGLB = new GLTFLoader();
  const promesasGLB = new Map();
  const prototiposGLB = new Map();
  let tokenEquipar = 0;
  let precargaIniciada = false;

  function prepararPrototipoGLB(id, gltf) {
    let prototipo = gltf.scene.getObjectByName(id);
    if (!prototipo && gltf.scene.children.length === 1) prototipo = gltf.scene.children[0];
    if (!prototipo) return null;
    const extra = prototipo.userData ?? {};
    if (!extra.boca || !extra.pose || !extra.mira) return null;
    if (!prototipo.getObjectByName('cargador') || !prototipo.getObjectByName('cerrojo')) return null;
    prototipo.traverse((obj) => {
      if (!obj.isMesh) return;
      const origen = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const nombre = origen?.name || 'acero';
      obj.material = mats[nombre] || matAcero;
      obj.frustumCulled = false;
    });
    return {
      prototipo,
      boca: extra.boca,
      eyeccion: extra.eyeccion ?? [0, 0.07, 0],
      mira: extra.mira,
      pose: extra.pose,
      manos: extra.manos ?? null,
    };
  }

  function cargarGLB(id) {
    if (prototiposGLB.has(id)) return Promise.resolve(prototiposGLB.get(id));
    if (promesasGLB.has(id)) return promesasGLB.get(id);
    const promesa = cargadorGLB
      .loadAsync(import.meta.env.BASE_URL + `modelos/armas/${id}.glb`)
      .then((gltf) => {
        const proto = prepararPrototipoGLB(id, gltf);
        if (proto) prototiposGLB.set(id, proto);
        return proto;
      })
      .catch((error) => {
        console.warn('No se pudo cargar el GLB del arma', id, '; se mantiene el modelo procedural.', error);
        return null;
      });
    promesasGLB.set(id, promesa);
    return promesa;
  }

  function datosDesdePrototipo(proto) {
    const grupo = proto.prototipo.clone(true);
    grupo.name = 'arma_glb';
    grupo.userData.esGLB = true;
    return {
      grupo,
      cargador: grupo.getObjectByName('cargador'),
      cerrojo: grupo.getObjectByName('cerrojo'),
      boca: proto.boca,
      eyeccion: proto.eyeccion,
      mira: proto.mira,
      pose: proto.pose,
      manos: proto.manos,
    };
  }

  function instalarModelo(datos, id, opciones, esGLB) {
    if (grupoModelo) {
      // Las manos son compartidas entre armas: se desenganchan antes de
      // liberar el modelo anterior para reutilizarlas sin reconstruirlas.
      if (manos) {
        grupoModelo.remove(manos.derecha);
        grupoModelo.remove(manos.izquierda);
      }
      raiz.remove(grupoModelo);
      // Las geometrías del GLB se comparten entre clones: solo se liberan las
      // del modelo procedural de respaldo.
      if (!grupoModelo.userData.esGLB) {
        grupoModelo.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      }
    }
    grupoModelo = datos.grupo;
    grupoModelo.userData.esGLB = !!esGLB;
    raiz.add(grupoModelo);
    modelo = datos;
    armaActual = id;
    if (!manos) manos = crearManos(null);
    grupoModelo.add(manos.derecha);
    grupoModelo.add(manos.izquierda);
    const pos = datos.manos ?? {};
    for (const nombre of ['derecha', 'izquierda']) {
      const g = manos[nombre];
      const d = pos[nombre];
      if (!g || !d) continue;
      g.position.set(d[0], d[1], d[2]);
      g.rotation.set(d[3] ?? 0, d[4] ?? 0, d[5] ?? 0);
    }
    base.fromArray(datos.pose.pos);
    baseRot.set(datos.pose.rot[0], datos.pose.rot[1], datos.pose.rot[2]);
    escalaBase = datos.pose.escala;
    escalaMira = escalaBase * 0.92;
    poseMira.set(0, -escalaMira * datos.mira.y, datos.mira.ojo ?? -1.02);
    magBase = {
      x: datos.cargador.position.x,
      y: datos.cargador.position.y,
      z: datos.cargador.position.z,
      rx: datos.cargador.rotation.x,
    };
    boltBaseZ = datos.cerrojo.position.z;
    if (opciones.acento != null) {
      const c = new THREE.Color(opciones.acento);
      matAcento.color.copy(c);
      matAcento.emissive.copy(c);
    }
    // Fija de inmediato pose y piezas para que el primer fotograma sea correcto.
    raiz.position.copy(base);
    raiz.rotation.copy(baseRot);
    raiz.scale.setScalar(escalaBase);
    datos.cargador.position.set(magBase.x, magBase.y, magBase.z);
    datos.cargador.rotation.x = magBase.rx;
    datos.cargador.visible = true;
    datos.cerrojo.position.z = boltBaseZ;
    return armaActual;
  }

  function equipar(id, opciones = {}) {
    const limpio = ARMAS_VALIDAS.includes(id) ? id : 'vk7';
    const token = ++tokenEquipar;
    if (prototiposGLB.has(limpio)) {
      return instalarModelo(datosDesdePrototipo(prototiposGLB.get(limpio)), limpio, opciones, true);
    }
    // Respaldo procedural inmediato; cuando el GLB termina se cambia en caliente
    // solo si sigue siendo el arma equipada.
    const fallback = instalarModelo(construirModelo(limpio, mats), limpio, opciones, false);
    cargarGLB(limpio).then((proto) => {
      if (!proto || token !== tokenEquipar || armaActual !== limpio) return;
      instalarModelo(datosDesdePrototipo(proto), limpio, opciones, true);
    });
    return fallback;
  }

  // --- Fogonazo, humo y casquillos ----------------------------------------
  const texFogon = texturaFogon();
  const fogon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texFogon,
      color: 0xffd28a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
  fogon.scale.set(0.45, 0.45, 1);
  fogon.visible = false;
  raiz.add(fogon);
  const fogonNucleo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texFogon,
      color: 0xfff5d6,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
  fogonNucleo.scale.set(0.22, 0.22, 1);
  fogonNucleo.visible = false;
  raiz.add(fogonNucleo);

  const luzFogon = new THREE.PointLight(0xffb347, 0, 4.5);
  raiz.add(luzFogon);

  const texHumo = texturaHumo();
  const humos = [];
  for (let i = 0; i < 12; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texHumo,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sprite.visible = false;
    escena.add(sprite);
    humos.push({ sprite, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0 });
  }
  function humo(x, y, z) {
    const h = humos.find((u) => u.vida <= 0) ?? humos[0];
    h.vida = 0.38 + Math.random() * 0.22;
    h.vidaMax = h.vida;
    h.vx = (Math.random() - 0.5) * 0.18;
    h.vy = 0.25 + Math.random() * 0.25;
    h.vz = 0.22 + Math.random() * 0.2;
    h.sprite.position.set(x, y, z);
    h.sprite.material.opacity = 0.42;
    h.sprite.material.rotation = Math.random() * Math.PI * 2;
    h.sprite.scale.setScalar(0.22 + Math.random() * 0.12);
    h.sprite.visible = true;
  }

  const geoCasquillo = cilindroSuave(0.011, 0.011, 0.034, 16);
  const casquillos = [];
  function obtenerCasquillo() {
    let c = casquillos.find((u) => u.vida <= 0);
    if (c) return c;
    const mallaCasquillo = new THREE.Mesh(geoCasquillo, matLatón);
    mallaCasquillo.visible = false;
    escena.add(mallaCasquillo);
    c = { malla: mallaCasquillo, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0 };
    casquillos.push(c);
    return c;
  }

  const _tmp = new THREE.Vector3();
  let t = 0;
  let retroceso = 0;
  let retrocesoYaw = 0;
  let fogonTiempo = 0;
  let visible = false;
  let mira = 0;
  let recargaActual = { activa: false, progreso: 0 };

  equipar(armaId, { acento });

  function disparar() {
    retroceso = Math.min(1.3, retroceso + 0.62);
    retrocesoYaw = (Math.random() - 0.5) * 0.02;
    fogonTiempo = 0.055;
    const giro = Math.random() * Math.PI * 2;
    fogon.material.rotation = giro;
    fogonNucleo.material.rotation = giro + 0.5;
    const escala = 0.42 + Math.random() * 0.2;
    fogon.scale.set(escala * 1.15, escala, 1);
    fogonNucleo.scale.setScalar(escala * 0.55);

    // Humo y casquillo salen de la boca del cañón y de la ventana de expulsión.
    raiz.updateMatrixWorld(true);
    const [bx, by, bz] = modelo.boca;
    _tmp.set(bx, by + 0.03, bz + 0.05);
    raiz.localToWorld(_tmp);
    humo(_tmp.x, _tmp.y, _tmp.z);
    _tmp.fromArray(modelo.eyeccion);
    raiz.localToWorld(_tmp);
    const c = obtenerCasquillo();
    c.vida = 0.85;
    c.vidaMax = c.vida;
    c.malla.position.copy(_tmp);
    c.vx = 0.65 + Math.random() * 0.55;
    c.vy = 0.55 + Math.random() * 0.4;
    c.vz = 0.12 + Math.random() * 0.22;
    c.rx = (Math.random() - 0.5) * 18;
    c.ry = (Math.random() - 0.5) * 14;
    c.rz = (Math.random() - 0.5) * 20;
    c.malla.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    c.malla.visible = true;
  }

  function actualizar(dt, { velocidad = 0, enSuelo = true, apuntando = false, recarga = null, pared = null } = {}) {
    if (!visible) return;
    t += dt;
    retroceso = Math.max(0, retroceso - dt * 7.2);
    retrocesoYaw += (0 - retrocesoYaw) * Math.min(1, dt * 14);
    fogonTiempo = Math.max(0, fogonTiempo - dt);

    // --- Apoyo de mano en pared (wall-run) ---------------------------------
    const enParedAhora = !!pared?.activo;
    apoyoPared += ((enParedAhora ? 1 : 0) - apoyoPared) * Math.min(1, dt * 13);
    if (pared?.lado === 1 || pared?.lado === -1) ladoPared = pared.lado;
    const ladoSuave = ladoPared >= 0 ? 1 : -1;
    const plantillaApoyo = Math.max(0, Math.min(1, Number(pared?.intensidad) || 0));
    if (apoyoPared > 0.015) {
      manoPared.visible = true;
      const vibracion = Math.sin(t * 11.5) * (0.012 - 0.009 * plantillaApoyo);
      manoPared.position.set(
        ladoSuave * (0.34 + 0.07 * apoyoPared) + vibracion * ladoSuave,
        -0.16 + 0.07 * plantillaApoyo * apoyoPared + Math.sin(t * 11.5) * 0.008,
        -0.44 - 0.03 * apoyoPared
      );
      // La palma (normal local -Z) mira a la pared (±X); los dedos barren hacia
      // delante y el antebrazo sale por abajo.
      manoPared.rotation.set(
        0.1 + 0.14 * plantillaApoyo,
        -ladoSuave * Math.PI * 0.5,
        ladoSuave * (0.42 + 0.08 * plantillaApoyo)
      );
    } else {
      manoPared.visible = false;
    }

    const rec = recarga && recarga.activa ? limitar(Number(recarga.progreso) || 0) : null;
    recargaActual = { activa: rec != null, progreso: rec ?? 0 };
    mira += ((apuntando && rec == null ? 1 : 0) - mira) * Math.min(1, dt * 13);

    const rapido = Math.min(1, velocidad / 7) * (1 - mira * 0.86);
    const bobX = Math.sin(t * 10.5) * 0.013 * rapido;
    const bobY = Math.abs(Math.cos(t * 10.5)) * (enSuelo ? 0.015 : 0.004) * rapido;
    const respiraX = Math.sin(t * 1.25) * 0.0035 * (1 - mira * 0.8);
    const respiraY = Math.sin(t * 1.7) * 0.0038 * (1 - mira * 0.8);
    const empuje = retroceso * (1 - mira * 0.58);

    // --- Animación de recarga: fases sobre el progreso 0..1 -----------------
    // 0.00-0.16 inclina el arma · 0.14-0.32 saca el cargador ·
    // 0.38-0.60 inserta el nuevo · 0.54-0.66 lo asienta · 0.68-0.85 acerroja ·
    // 0.84-1.00 vuelve a la pose de tiro.
    const p = rec ?? 0;
    const inclinar = rec == null
      ? 0
      : Math.min(suave(p / 0.16), 1 - suave((p - 0.84) / 0.16));
    const sacar = rec == null ? 0 : suave((p - 0.14) / 0.18);
    const meter = rec == null ? 0 : suave((p - 0.38) / 0.22);
    const magFuera = rec == null ? 0 : Math.max(0, 1 - meter) * sacar;
    const asentar = rec == null ? 0 : Math.sin(Math.PI * limitar((p - 0.54) / 0.12));
    const bolt = rec == null ? 0 : Math.sin(Math.PI * limitar((p - 0.68) / 0.17));

    if (modelo) {
      const mag = modelo.cargador;
      mag.visible = magFuera < 0.88;
      mag.position.set(magBase.x, magBase.y - 0.72 * magFuera, magBase.z - 0.06 * magFuera);
      mag.rotation.x = magBase.rx + 0.42 * magFuera;
      mag.rotation.z = 0.12 * magFuera;
      modelo.cerrojo.position.z = boltBaseZ + 0.085 * bolt;
      const [bx, by, bz] = modelo.boca;
      fogon.position.set(bx, by, bz);
      fogonNucleo.position.set(bx, by, bz + 0.015);
      luzFogon.position.set(bx, by + 0.035, bz + 0.09);
    }

    raiz.position.set(
      base.x + (poseMira.x - base.x) * mira + bobX + respiraX,
      base.y + (poseMira.y - base.y) * mira + bobY + respiraY - empuje * 0.012,
      base.z + (poseMira.z - base.z) * mira + empuje * 0.085
    );
    raiz.rotation.set(
      baseRot.x * (1 - mira) + empuje * 0.12,
      baseRot.y * (1 - mira) - bobX * 0.55 + retrocesoYaw * (1 - mira * 0.4),
      baseRot.z * (1 - mira) + bobX * 0.9 + empuje * 0.018
    );
    raiz.position.x += -0.15 * inclinar - 0.018 * asentar;
    raiz.position.y += -0.13 * inclinar - 0.022 * asentar;
    raiz.position.z += 0.035 * inclinar + 0.02 * asentar;
    raiz.rotation.x += 0.3 * inclinar + 0.045 * asentar;
    raiz.rotation.y += -0.2 * inclinar;
    raiz.rotation.z += 0.58 * inclinar + 0.055 * asentar;
    // Con la mano apoyada, el arma se aparta al lado contrario y baja.
    if (apoyoPared > 0.001) {
      const k = apoyoPared;
      raiz.position.x += -ladoSuave * 0.17 * k;
      raiz.position.y += -0.12 * k;
      raiz.position.z += 0.035 * k;
      raiz.rotation.x += 0.08 * k;
      raiz.rotation.y += ladoSuave * 0.22 * k;
      raiz.rotation.z += -ladoSuave * 0.3 * k;
    }
    raiz.scale.setScalar(escalaBase + (escalaMira - escalaBase) * mira);

    fogon.visible = fogonTiempo > 0;
    fogonNucleo.visible = fogonTiempo > 0;
    if (fogon.visible) {
      const k = fogonTiempo / 0.055;
      fogon.material.opacity = Math.min(1, k * 1.5);
      fogonNucleo.material.opacity = Math.min(1, k * 1.8);
      fogon.scale.multiplyScalar(1 + dt * 8);
      fogonNucleo.scale.multiplyScalar(1 + dt * 5);
    }
    luzFogon.intensity = fogonTiempo > 0 ? 5.5 * (fogonTiempo / 0.055) : 0;

    for (const h of humos) {
      if (h.vida <= 0) {
        h.sprite.visible = false;
        continue;
      }
      h.vida -= dt;
      h.sprite.position.x += h.vx * dt;
      h.sprite.position.y += h.vy * dt;
      h.sprite.position.z += h.vz * dt;
      const k = Math.max(0, h.vida / h.vidaMax);
      h.sprite.material.opacity = k * 0.4;
      h.sprite.scale.setScalar(h.sprite.scale.x + dt * 0.65);
      if (h.vida <= 0) h.sprite.visible = false;
    }
    for (const c of casquillos) {
      if (c.vida <= 0) {
        c.malla.visible = false;
        continue;
      }
      c.vida -= dt;
      c.vy -= 3.2 * dt;
      c.malla.position.x += c.vx * dt;
      c.malla.position.y += c.vy * dt;
      c.malla.position.z += c.vz * dt;
      c.malla.rotation.x += c.rx * dt;
      c.malla.rotation.y += c.ry * dt;
      c.malla.rotation.z += c.rz * dt;
      if (c.vida <= 0) c.malla.visible = false;
    }
  }

  function render(renderer) {
    if (!visible) return;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(escena, camara);
    renderer.autoClear = true;
  }

  function redimensionar(aspecto) {
    camara.aspect = aspecto;
    camara.updateProjectionMatrix();
  }

  // Precarga de los GLB en segundo plano: el primer equipamiento de cada arma
  // arranca con el procedural y cambia al GLB en cuanto está listo.
  for (const id of ARMAS_VALIDAS) cargarGLB(id);

  return {
    escena,
    camara,
    actualizar,
    disparar,
    render,
    redimensionar,
    equipar,
    // Precarga en segundo plano los GLB de las seis armas, de una en una y en
    // tiempo muerto, para que el primer cambio de arma no provoque tirones.
    precargar() {
      if (precargaIniciada) return;
      precargaIniciada = true;
      const cola = ARMAS_VALIDAS.filter((id) => !prototiposGLB.has(id) && !promesasGLB.has(id));
      if (!cola.length) return;
      const enReposo = (fn) =>
        typeof requestIdleCallback === 'function'
          ? requestIdleCallback(fn, { timeout: 1800 })
          : setTimeout(fn, 500);
      const siguiente = () => {
        const id = cola.shift();
        if (!id) return;
        cargarGLB(id).then(() => enReposo(siguiente));
      };
      enReposo(siguiente);
    },
    get armasListas() { return prototiposGLB.size; },
    mostrar(valor) { visible = !!valor; },
    get visible() { return visible; },
    get retroceso() { return retroceso; },
    get fogonazo() { return fogonTiempo > 0 ? fogonTiempo / 0.055 : 0; },
    get armaId() { return armaActual; },
    get recargando() { return recargaActual.activa; },
    get progresoRecarga() { return recargaActual.progreso; },
    get apoyoPared() { return apoyoPared; },
    get manoParedVisible() { return manoPared.visible; },
    get modeloGLB() { return !!(grupoModelo && grupoModelo.userData.esGLB); },
    aplicarCalidad(calidadId) {
      const preset = presetCalidad(calidadId);
      aplicarResolucionArmas(preset.texturas);
      return preset.id;
    },
    ponerEntorno(entorno, intensidad = 1.1) {
      if (!entorno) return;
      escena.environment = entorno;
      escena.environmentIntensity = intensidad;
    },
    ponerAcento(color) {
      if (color == null) return;
      matCian.color.setHex(color);
      matCian.emissive.setHex(color);
      matRet.color.setHex(color);
    },
  };
}
