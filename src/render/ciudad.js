import * as THREE from 'three';
import { CIUDAD, APARICIONES_RED } from '../mundo/ciudad.js';
import {
  texturaLetrero,
  texturaGlow,
} from './texturas.js';
import { cajaRedondeada } from './geometria.js';
import { crearVegetacion } from './vegetacion.js';
import { crearManchasAO } from './ao.js';
import { metalPBR } from './pbr.js';
import { presetCalidad } from './calidad.js';
import { cargarPropGLB, clonarProp } from './propsGLB.js';

// Escala real de una plantilla de fachada (ancho x alto en metros): cada
// textura cubre varias plantas y crujías; las UVs se generan por posición
// para que las ventanas midan lo mismo en todos los edificios.
const FACADAS_PBR = [
  { id: 'fachada-024a', tileAncho: 20.0, tileAlto: 34.0, metalMapa: true, metal: 1.0, env: 1.12, normal: 1.0, emisivo: 0.035 },
  { id: 'fachada-018a', tileAncho: 19.0, tileAlto: 21.7, metalMapa: false, metal: 0.04, env: 0.9, normal: 0.95, emisivo: 0.02 },
  { id: 'fachada-021a', tileAncho: 22.5, tileAlto: 40.3, metalMapa: true, metal: 1.0, env: 1.08, normal: 1.0, emisivo: 0.03 },
];
const TILE_TECHO = 4.2;

// Reescala las UV de una caja redondeada a unidades de mundo: las caras X/Z
// usan la plantilla de fachada (ancho x alto en metros) y las caras Y la
// plantilla del techo. Así las ventanas y el hormigón mantienen su tamaño
// real aunque los edificios tengan alturas y anchuras muy distintas.
function escalarUVEdificio(geo, ancho, alto, fondo, tileAncho, tileAlto) {
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (const grupo of geo.groups) {
    const indiceMaterial = grupo.materialIndex;
    const fin = grupo.start + grupo.count;
    for (let i = grupo.start; i < fin; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (indiceMaterial === 0 || indiceMaterial === 1) {
        uv.setXY(i, (z + fondo / 2) / tileAncho, (y + alto / 2) / tileAlto);
      } else if (indiceMaterial === 2 || indiceMaterial === 3) {
        uv.setXY(i, (x + ancho / 2) / TILE_TECHO, (z + fondo / 2) / TILE_TECHO);
      } else {
        uv.setXY(i, (x + ancho / 2) / tileAncho, (y + alto / 2) / tileAlto);
      }
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// Construye el Distrito 09: calles, manzanas, azoteas, pasarelas, farolas,
// carteles y el horizonte de rascacielos. Toda la colisión vive en
// mundo/ciudad.js; aquí solo se pinta lo que la lógica ya conoce.
export function crearCiudad({ calidad = 'media' } = {}) {
  const grupo = new THREE.Group();
  grupo.visible = false;

  const animados = {
    anillos: [],
    letreros: [],
    balizas: [],
    esferas: [],
    drones: [],
  };

  // --- Carga de texturas con resolución 1K/2K conmutable -------------------
  // Los materiales se crean con 1K (por defecto) y en calidad alta se cambian
  // a los mapas 2K cuando terminan de cargar, sin dejar fotogramas en blanco.
  let presetActual = presetCalidad(calidad);
  let resolucionTexturas = presetActual.texturas;
  const cargador = new THREE.TextureLoader();
  const cacheMapas = new Map();
  const registrosTexturas = [];

  function pedirMapa(nombre, repX, repY, color, resolucion) {
    const clave = `${nombre}|${repX}|${repY}|${color ? 'srgb' : 'lin'}|${resolucion}`;
    const enCache = cacheMapas.get(clave);
    if (enCache) return enCache;
    const mapa = new THREE.Texture();
    mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
    mapa.repeat.set(repX, repY);
    mapa.anisotropy = presetActual.anisotropia;
    mapa.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    mapa.userData = { listo: false, esperas: [] };
    const base = import.meta.env.BASE_URL + 'materiales/';
    const url = base + (resolucion === '2k' ? '2k/' : '') + nombre + '.jpg';
    const cargar = (direccion, respaldo) => {
      cargador.load(
        direccion,
        (cargada) => {
          mapa.image = cargada.image;
          mapa.needsUpdate = true;
          mapa.userData.listo = true;
          for (const espera of mapa.userData.esperas.splice(0)) espera(mapa);
        },
        undefined,
        () => {
          if (respaldo) {
            cargar(respaldo, null);
          } else {
            mapa.userData.listo = true;
            for (const espera of mapa.userData.esperas.splice(0)) espera(mapa);
          }
        }
      );
    };
    // Si un 2K faltara en el despliegue, se usa automáticamente el 1K.
    cargar(url, resolucion === '2k' ? base + nombre + '.jpg' : null);
    cacheMapas.set(clave, mapa);
    return mapa;
  }

  function registrarTextura(material, propiedad, nombre, repX, repY, color = false) {
    registrosTexturas.push({ material, propiedad, nombre, repX, repY, color });
    // Se arranca siempre con 1K (rápido) y, si la calidad es alta, se cambia
    // a 2K en cuanto cada mapa termina de cargar.
    material[propiedad] = pedirMapa(nombre, repX, repY, color, '1k');
  }

  function aplicarResolucionTexturas(resolucion) {
    resolucionTexturas = resolucion;
    for (const reg of registrosTexturas) {
      const mapa = pedirMapa(reg.nombre, reg.repX, reg.repY, reg.color, resolucion);
      const asignar = () => {
        // Evita que una carga 2K tardía pise una vuelta a 1K ya aplicada.
        if (resolucionTexturas !== resolucion) return;
        if (reg.material[reg.propiedad] === mapa) return;
        reg.material[reg.propiedad] = mapa;
        reg.material.needsUpdate = true;
      };
      if (mapa.userData.listo) asignar();
      else mapa.userData.esperas.push(asignar);
    }
  }

  const matAsfalto = new THREE.MeshPhysicalMaterial({
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 1,
    metalness: 0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.45,
    envMapIntensity: 1.3,
  });
  registrarTextura(matAsfalto, 'map', 'asphalt_02-color', 18, 18, true);
  registrarTextura(matAsfalto, 'normalMap', 'asphalt_02-normal', 18, 18);
  registrarTextura(matAsfalto, 'roughnessMap', 'asphalt_02-roughness', 18, 18);
  const matSuelo = new THREE.MeshPhysicalMaterial({
    color: 0x15171d,
    roughness: 0.9,
    metalness: 0.08,
    clearcoat: 0.05,
    clearcoatRoughness: 0.7,
  });

  const matTechos = [
    new THREE.MeshPhysicalMaterial({ color: 0x24262e, roughness: 0.9, metalness: 0.12, clearcoat: 0.04, clearcoatRoughness: 0.7 }),
    new THREE.MeshPhysicalMaterial({ color: 0x2a2c35, roughness: 0.86, metalness: 0.16, clearcoat: 0.05, clearcoatRoughness: 0.65 }),
    new THREE.MeshPhysicalMaterial({ color: 0x30303a, roughness: 0.82, metalness: 0.2, clearcoat: 0.06, clearcoatRoughness: 0.6 }),
  ];
  for (const techo of matTechos) {
    registrarTextura(techo, 'map', 'granular_concrete-color', 1, 1, true);
    registrarTextura(techo, 'normalMap', 'granular_concrete-normal', 1, 1);
    registrarTextura(techo, 'roughnessMap', 'granular_concrete-roughness', 1, 1);
    techo.normalScale.set(0.5, 0.5);
    techo.color.setHex(0xb7b5af);
    techo.roughness = 1;
    techo.metalness = 0;
  }
  // Fachadas PBR reales (ambientCG, CC0): hormigón/metal/glass y ladrillo.
  // La plantilla se repite por mundo mediante UV, con mapas de color, normal,
  // rugosidad, oclusión y metalizado; 1K por defecto y 2K en calidad alta.
  const fachadas = FACADAS_PBR.map((def, i) => {
    const lado = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      normalScale: new THREE.Vector2(def.normal, def.normal),
      roughness: 1,
      metalness: def.metal,
      clearcoat: 0.06,
      clearcoatRoughness: i === 0 ? 0.35 : 0.55,
      emissive: 0xffffff,
      emissiveIntensity: def.emisivo,
      aoMapIntensity: 0.85,
      envMapIntensity: def.env,
    });
    registrarTextura(lado, 'map', `${def.id}-color`, 1, 1, true);
    registrarTextura(lado, 'emissiveMap', `${def.id}-color`, 1, 1, true);
    registrarTextura(lado, 'normalMap', `${def.id}-normal`, 1, 1);
    registrarTextura(lado, 'roughnessMap', `${def.id}-roughness`, 1, 1);
    registrarTextura(lado, 'aoMap', `${def.id}-ao`, 1, 1);
    if (def.metalMapa) registrarTextura(lado, 'metalnessMap', `${def.id}-metalness`, 1, 1);
    return [lado, lado, matTechos[i], matTechos[i], lado, lado];
  });

  const matMuro = new THREE.MeshPhysicalMaterial({
    color: 0x3a3d47,
    roughness: 0.88,
    metalness: 0.12,
    clearcoat: 0.05,
    clearcoatRoughness: 0.7,
  });
  const matMetal = new THREE.MeshPhysicalMaterial({
    color: 0x4a5260,
    roughness: 0.5,
    metalness: 0.68,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.2,
  });
  const matMetalOscuro = new THREE.MeshPhysicalMaterial({
    color: 0x23262e,
    roughness: 0.6,
    metalness: 0.6,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    envMapIntensity: 1.1,
  });
  const matOxido = new THREE.MeshPhysicalMaterial({
    color: 0x6d4432,
    roughness: 0.86,
    metalness: 0.24,
    clearcoat: 0.04,
    clearcoatRoughness: 0.8,
  });
  const matGoma = new THREE.MeshPhysicalMaterial({
    color: 0x101116,
    roughness: 0.94,
    metalness: 0.04,
    clearcoat: 0.04,
    clearcoatRoughness: 0.8,
  });
  const matCristal = new THREE.MeshPhysicalMaterial({
    color: 0x0c1220,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
    emissive: 0x132b3a,
    emissiveIntensity: 0.5,
    envMapIntensity: 1.4,
  });
  const matLuzFria = new THREE.MeshBasicMaterial({ color: 0x9feaff, toneMapped: false });
  const matLuzCalida = new THREE.MeshBasicMaterial({ color: 0xffd18a, toneMapped: false });
  const matBaliza = new THREE.MeshBasicMaterial({
    color: 0xff5a48,
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  });
  const matCinta = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.75,
    toneMapped: false,
  });
  // Neones compartidos por fachadas, rutas y balizas: pocos materiales, mucho
  // contraste frente al asfalto azulado.
  const neonFrio = new THREE.MeshBasicMaterial({ color: 0x8ffcff, toneMapped: false });
  const neonCalido = new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false });
  const neonRosa = new THREE.MeshBasicMaterial({ color: 0xff6fae, toneMapped: false });
  const neonSueloFrio = new THREE.MeshBasicMaterial({
    color: 0x7defff,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const neonSueloCalido = new THREE.MeshBasicMaterial({
    color: 0xffc46b,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const neonRuta = new THREE.MeshBasicMaterial({
    color: 0x9ffcff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const neonRutaCalida = new THREE.MeshBasicMaterial({
    color: 0xffc46b,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const texGlowFrio = texturaGlow('rgba(190,246,255,0.95)', 'rgba(80,200,255,0)');
  const texGlowCalido = texturaGlow('rgba(255,226,170,1)', 'rgba(255,140,50,0)');

  // Acero pintado con remaches y desgaste para contenedores y chapa urbana.
  const setMetalUrbano = metalPBR({
    key: 'urbano-d09', base: '#8b9097', base2: '#6c7179', brillo: '#c7ced8',
    repeticiones: [1, 1], remaches: true, golpes: 1, rayas: 1, oxido: 0.38, semilla: 63,
  });
  const matsContenedor = new Map();
  function materialContenedor(color) {
    if (matsContenedor.has(color)) return matsContenedor.get(color);
    const base = new THREE.Color(color).multiplyScalar(0.86);
    const mat = new THREE.MeshPhysicalMaterial({
      color: base,
      map: setMetalUrbano.map,
      normalMap: setMetalUrbano.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: setMetalUrbano.roughnessMap,
      roughness: 1,
      metalness: 0.42,
      clearcoat: 0.22,
      clearcoatRoughness: 0.55,
      envMapIntensity: 1.05,
    });
    matsContenedor.set(color, mat);
    return mat;
  }
  const matsPinturaCoche = new Map();
  function materialPintura(color) {
    if (matsPinturaCoche.has(color)) return matsPinturaCoche.get(color);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color).multiplyScalar(0.64),
      roughness: 0.36,
      metalness: 0.5,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.15,
    });
    matsPinturaCoche.set(color, mat);
    return mat;
  }
  const matCristalCoche = new THREE.MeshPhysicalMaterial({
    color: 0x0a1018,
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.7,
  });
  const matPiloto = new THREE.MeshBasicMaterial({ color: 0xd8392e, toneMapped: false });

  // Oclusión de contacto acumulada para coches, contenedores y props.
  const manchasCiudad = [];

  function caja(ancho, alto, fondo, material, x, y, z) {
    const radio = Math.min(0.06, Math.min(ancho, alto, fondo) * 0.14);
    const malla = new THREE.Mesh(cajaRedondeada(ancho, alto, fondo, radio, 2), material);
    malla.position.set(x, y, z);
    malla.castShadow = true;
    malla.receiveShadow = true;
    return malla;
  }

  function letrero(texto, sub, x, y, z, ancho, alto, color, rotY = 0) {
    const material = new THREE.MeshBasicMaterial({
      map: texturaLetrero(texto, color, sub),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), material);
    malla.position.set(x, y, z);
    malla.rotation.y = rotY;
    grupo.add(malla);
    animados.letreros.push({ material, base: 1, fase: Math.random() * 6.28 });
    return malla;
  }

  function glowSprite(textura, color, escala, x, y, z, opacidad = 0.65) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textura,
        color,
        transparent: true,
        opacity: opacidad,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(escala, escala, 1);
    grupo.add(sprite);
    return sprite;
  }

  // --- Suelo, calles y aceras --------------------------------------------
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), matAsfalto);
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = 0.006;
  suelo.receiveShadow = true;
  grupo.add(suelo);

  // Marco oscuro bajo el asfalto (se ve en los bordes del mapa).
  const base = new THREE.Mesh(new THREE.BoxGeometry(140, 1.4, 140), matSuelo);
  base.position.y = -0.7;
  base.receiveShadow = true;
  grupo.add(base);

  // Aceras planas: guían la vista y separan calzada de fachada.
  function materialAcera(rx, ry) {
    const mat = new THREE.MeshStandardMaterial({
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 1,
      metalness: 0,
    });
    registrarTextura(mat, 'map', 'concrete_pavement_02-color', rx, ry, true);
    registrarTextura(mat, 'normalMap', 'concrete_pavement_02-normal', rx, ry);
    registrarTextura(mat, 'roughnessMap', 'concrete_pavement_02-roughness', rx, ry);
    return mat;
  }
  const matAcera = materialAcera(35, 1);
  const matAceraCruzada = materialAcera(1, 35);
  for (const lado of [-1, 1]) {
    grupo.add(caja(140, 0.05, 3.4, matAcera, 0, 0.03, lado * 12.1));
    grupo.add(caja(3.4, 0.05, 140, matAceraCruzada, lado * 12.1, 0.03, 0));
  }
  // Guías de neón en los bordes de la calzada: dibujan las dos avenidas hasta
  // la plaza y separan con claridad calle, acera y fachada.
  for (const lado of [-1, 1]) {
    for (const [desde, hasta] of [[-62, -14], [14, 62]]) {
      const largo = hasta - desde;
      const medio = (desde + hasta) / 2;
      const guiaX = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, largo), lado < 0 ? neonSueloFrio : neonSueloCalido);
      guiaX.position.set(lado * 10.35, 0.045, medio);
      grupo.add(guiaX);
      const guiaZ = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.016, 0.09), lado < 0 ? neonSueloFrio : neonSueloCalido);
      guiaZ.position.set(medio, 0.045, lado * 10.35);
      grupo.add(guiaZ);
    }
  }
  // Cuñas de dirección hacia la plaza en el centro de cada avenida.
  for (let z = -54; z <= 54; z += 9) {
    if (Math.abs(z) < 13) continue;
    for (const ox of [-0.9, 0.9]) {
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.3, 3), neonSueloCalido);
      punta.rotation.x = z < 0 ? Math.PI / 2 : -Math.PI / 2;
      punta.position.set(ox, 0.045, z);
      grupo.add(punta);
    }
  }
  for (let x = -54; x <= 54; x += 9) {
    if (Math.abs(x) < 13) continue;
    for (const oz of [-0.9, 0.9]) {
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.3, 3), neonSueloFrio);
      punta.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      punta.position.set(x, 0.045, oz);
      grupo.add(punta);
    }
  }

  // Líneas discontinuas de las dos avenidas: pintura desgastada que recibe luz
  // y sombra en vez de brillar plana.
  const matLinea = new THREE.MeshStandardMaterial({
    color: 0xb9b39d,
    roughness: 0.82,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (let z = -60; z <= 60; z += 8) {
    if (Math.abs(z) < 12) continue;
    const linea = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 3.4), matLinea);
    linea.rotation.x = -Math.PI / 2;
    linea.position.set(-0.9, 0.02, z);
    linea.receiveShadow = true;
    grupo.add(linea);
    const linea2 = linea.clone();
    linea2.position.x = 0.9;
    grupo.add(linea2);
  }
  for (let x = -60; x <= 60; x += 8) {
    if (Math.abs(x) < 12) continue;
    const linea = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.3), matLinea);
    linea.rotation.x = -Math.PI / 2;
    linea.position.set(x, 0.02, 0.9);
    linea.receiveShadow = true;
    grupo.add(linea);
    const linea2 = linea.clone();
    linea2.position.z = -0.9;
    grupo.add(linea2);
  }

  // Pasos de cebra en las cuatro bocacalles.
  for (const [cx, cz, ejeX] of [
    [0, -12.6, true],
    [0, 12.6, true],
    [-12.6, 0, false],
    [12.6, 0, false],
  ]) {
    for (let i = -5; i <= 5; i++) {
      const franja = new THREE.Mesh(
        ejeX ? new THREE.PlaneGeometry(1.1, 3.2) : new THREE.PlaneGeometry(3.2, 1.1),
        matLinea
      );
      franja.rotation.x = -Math.PI / 2;
      franja.position.set(cx + (ejeX ? i * 2.1 : 0), 0.021, cz + (ejeX ? 0 : i * 2.1));
      franja.receiveShadow = true;
      grupo.add(franja);
    }
  }

  // Tapas de alcantarilla y charcos.
  const matCharca = new THREE.MeshPhysicalMaterial({
    color: 0x1b2732,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.4,
    envMapIntensity: 2.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (let i = 0; i < 14; i++) {
    const charco = new THREE.Mesh(new THREE.CircleGeometry(0.55 + Math.random() * 1.5, 28), matCharca);
    charco.rotation.x = -Math.PI / 2;
    charco.scale.set(1 + Math.random() * 0.7, 0.7 + Math.random() * 0.5, 1);
    charco.position.set(-11 + Math.random() * 22, 0.013, -11 + Math.random() * 22);
    charco.renderOrder = 1;
    grupo.add(charco);
  }
  for (let i = 0; i < 10; i++) {
    const tapa = new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), matMetalOscuro);
    tapa.rotation.x = -Math.PI / 2;
    tapa.position.set(-30 + Math.random() * 60, 0.016, -30 + Math.random() * 60);
    tapa.receiveShadow = true;
    grupo.add(tapa);
  }

  // --- Edificios y props --------------------------------------------------
  const torres = [];

  // Detalles arquitectónicos agrupados para reducir las llamadas de dibujo.
  const detallesArquitectonicos = new Map();
  // Equipos de aire acondicionado que se montan como GLB real cuando carga.
  const acUnidades = [];
  function detalleArquitectonico(material, ancho, alto, fondo, x, y, z) {
    if (!detallesArquitectonicos.has(material)) detallesArquitectonicos.set(material, []);
    const matriz = new THREE.Matrix4().makeScale(ancho, alto, fondo);
    matriz.setPosition(x, y, z);
    detallesArquitectonicos.get(material).push(matriz);
  }
  function anadirEdificio(c) {
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    const x = (c.min[0] + c.max[0]) / 2;
    const y = (c.min[1] + c.max[1]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const variante = (c.variante ?? 0) % fachadas.length;
    const plantilla = FACADAS_PBR[variante];
    const geoEdificio = cajaRedondeada(ancho, alto, fondo, Math.min(0.06, Math.min(ancho, alto, fondo) * 0.04), 2);
    escalarUVEdificio(geoEdificio, ancho, alto, fondo, plantilla.tileAncho, plantilla.tileAlto);
    const malla = new THREE.Mesh(geoEdificio, fachadas[variante]);
    malla.position.set(x, y, z);
    malla.castShadow = true;
    malla.receiveShadow = true;
    grupo.add(malla);
    torres.push({ malla, alto, x, z });
    // Oclusión al pie de la fachada: oscurece la acera junto al muro.
    manchasCiudad.push({ x, z, ancho: ancho + 3.6, fondo: fondo + 3.6, y: 0.014 });

    // Remate de azotea: cornisa y franja de neón en las torres altas.
    const cornisa = caja(ancho + 0.35, 0.22, fondo + 0.35, matTechos[0], x, c.max[1] - 0.02, z);
    grupo.add(cornisa);
    // Petos de cubierta y equipos de ventilación con rejillas.
    const techoY = c.max[1];
    const peto = 0.18;
    for (const lado of [-1, 1]) {
      detalleArquitectonico(matTechos[0], ancho, 0.48, peto, x, techoY + 0.24, z + lado * (fondo / 2 - peto / 2));
      detalleArquitectonico(matTechos[0], peto, 0.48, fondo, x + lado * (ancho / 2 - peto / 2), techoY + 0.24, z);
    }
    if (ancho > 5 && fondo > 5) {
      const ux = x - ancho * 0.24;
      const uz = z + fondo * 0.2;
      const uw = Math.min(2.4, ancho * 0.27);
      const ud = Math.min(2.8, fondo * 0.3);
      detalleArquitectonico(matMetalOscuro, uw + 0.18, 0.16, ud + 0.18, ux, techoY + 0.08, uz);
      detalleArquitectonico(matMetal, uw, 0.85, ud, ux, techoY + 0.58, uz);
      detalleArquitectonico(matGoma, uw * 0.88, 0.035, ud * 0.86, ux, techoY + 1.02, uz);
      for (let l = 0; l < 7; l++) {
        detalleArquitectonico(matMetal, uw * 0.86, 0.04, 0.07, ux, techoY + 1.05, uz + (l - 3) * ud * 0.115);
      }
    }
    // Repisas de forjado en las fachadas que dan a la calle (instanciadas).
    const ladoX = x >= 0 ? -1 : 1;
    const ladoZ = z >= 0 ? -1 : 1;
    for (let altura = 3.1; altura < alto - 0.6; altura += 3.1) {
      detalleArquitectonico(matTechos[0], 0.22, 0.12, fondo + 0.12, x + ladoX * (ancho / 2 + 0.04), c.min[1] + altura, z);
      detalleArquitectonico(matTechos[0], ancho + 0.12, 0.12, 0.22, x, c.min[1] + altura, z + ladoZ * (fondo / 2 + 0.04));
    }
    // Caja de escalera en algunas azoteas (silueta reconocible).
    if (alto >= 9 && alto % 2 === 0) {
      grupo.add(caja(3.2, 2.1, 3.2, matTechos[1], x + ancho * 0.2, c.max[1] + 1.05, z - fondo * 0.18));
    }

    // --- Presencia nocturna de la torre -----------------------------------
    const neon = [neonFrio, neonCalido, neonRosa][(Math.abs(Math.round(x + z)) + (c.variante ?? 0)) % 3];
    const sx = x >= 0 ? -1 : 1;
    const sz = z >= 0 ? -1 : 1;
    const caraX = x + sx * (ancho / 2 + 0.035);
    const caraZ = z + sz * (fondo / 2 + 0.035);

    // Zócalo de hormigón, bajantes metálicas y abrazaderas en las dos caras
    // que dan a la calle. Todo entra en los lotes instanciados existentes.
    detalleArquitectonico(matTechos[0], 0.08, 0.62, fondo, x + sx * (ancho / 2 + 0.03), c.min[1] + 0.31, z);
    detalleArquitectonico(matTechos[0], ancho, 0.62, 0.08, x, c.min[1] + 0.31, z + sz * (fondo / 2 + 0.03));
    const altoBajante = Math.max(1, alto - 0.15);
    const esquinaZ = z + sz * (fondo / 2 - 0.42);
    const esquinaX = x + sx * (ancho / 2 - 0.42);
    detalleArquitectonico(matMetalOscuro, 0.1, altoBajante, 0.1, caraX + sx * 0.03, c.min[1] + altoBajante / 2, esquinaZ);
    detalleArquitectonico(matMetalOscuro, 0.1, altoBajante, 0.1, esquinaX, c.min[1] + altoBajante / 2, caraZ + sz * 0.03);
    for (let yy = 2.6; yy < alto; yy += 4.2) {
      detalleArquitectonico(matMetal, 0.16, 0.07, 0.16, caraX + sx * 0.03, c.min[1] + yy, esquinaZ);
      detalleArquitectonico(matMetal, 0.16, 0.07, 0.16, esquinaX, c.min[1] + yy, caraZ + sz * 0.03);
    }

    // Unidades de aire acondicionado exteriores (GLB CC0) sobre las fachadas.
    if (alto >= 11.5) {
      const semilla = Math.abs(Math.round(x * 3.1 + z * 5.3 + alto * 2.7));
      const plantas = Math.max(1, Math.floor((alto - 2.4) / 3.1));
      const piso = 1 + (semilla % plantas);
      const yAC = c.min[1] + piso * 3.1 + 1.02;
      const paredX = sx > 0 ? c.max[0] : c.min[0];
      acUnidades.push({
        x: paredX + sx * 0.2,
        y: yAC,
        z: z + (semilla % 2 ? 1 : -1) * Math.min(fondo * 0.24, 2.4),
        rot: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
        escala: 0.88,
      });
      if (alto >= 18.5) {
        const piso2 = 1 + ((semilla + 2) % plantas);
        const paredZ = sz > 0 ? c.max[2] : c.min[2];
        acUnidades.push({
          x: x + (semilla % 2 ? 1 : -1) * Math.min(ancho * 0.22, 2.4),
          y: c.min[1] + piso2 * 3.1 + 1.02,
          z: paredZ + sz * 0.2,
          rot: sz > 0 ? 0 : Math.PI,
          escala: 0.88,
        });
      }
    }

    if (alto >= 6) {
      // Aristas luminosas en las dos esquinas que miran a la calle.
      const altoLuz = alto * 0.86;
      const arista1 = caja(0.1, altoLuz, 0.1, neon, caraX, c.min[1] + altoLuz / 2, caraZ);
      arista1.castShadow = false;
      grupo.add(arista1);
      const arista2 = caja(0.1, altoLuz, 0.1, neon, x - sx * (ancho / 2 - 0.5), c.min[1] + altoLuz / 2, caraZ);
      arista2.castShadow = false;
      grupo.add(arista2);
      // Toldo de luz sobre la planta baja.
      const toldo = caja(0.06, 0.16, fondo * 0.72, neon, caraX, c.min[1] + Math.min(4.4, alto * 0.3), z);
      toldo.castShadow = false;
      grupo.add(toldo);
    }
    if (alto >= 14) {
      // Antena de neón y ventanal superior: hitos del perfil de la ciudad.
      const aguja = caja(0.09, 3.2, 0.09, neon, x + ancho * 0.28, c.max[1] + 1.7, z - fondo * 0.22);
      aguja.castShadow = false;
      grupo.add(aguja);
      const panel = caja(ancho * 0.44, 0.22, 0.08, neon, x, c.max[1] - 2.2, caraZ);
      panel.castShadow = false;
      grupo.add(panel);
    }

    // --- Carriles de wall-run en las fachadas que dan a las avenidas ------
    if (alto >= 8) {
      const caras = [];
      if (c.max[0] >= -17 && c.max[0] <= -12) caras.push({ eje: 'x', pos: c.max[0] + 0.06, rotY: Math.PI / 2 });
      if (c.min[0] >= 12 && c.min[0] <= 17) caras.push({ eje: 'x', pos: c.min[0] - 0.06, rotY: -Math.PI / 2 });
      if (c.max[2] >= -17 && c.max[2] <= -12) caras.push({ eje: 'z', pos: c.max[2] + 0.06, rotY: 0 });
      if (c.min[2] >= 12 && c.min[2] <= 17) caras.push({ eje: 'z', pos: c.min[2] - 0.06, rotY: Math.PI });
      for (const cara of caras) {
        const desde = cara.eje === 'x' ? c.min[2] + 2.2 : c.min[0] + 2.2;
        const hasta = cara.eje === 'x' ? c.max[2] - 1.6 : c.max[0] - 1.6;
        let i = 0;
        for (let p = desde; p <= hasta && i < 14; p += 3.2, i++) {
          for (const yy of [3.0, 4.15]) {
            const raya = new THREE.Mesh(
              new THREE.PlaneGeometry(2.2, 0.14),
              i % 2 === 0 ? neonRuta : neonRutaCalida
            );
            if (cara.eje === 'x') raya.position.set(cara.pos, yy, p);
            else raya.position.set(p, yy, cara.pos);
            raya.rotation.y = cara.rotY;
            grupo.add(raya);
          }
        }
      }
    }
  }

  function anadirProp(c) {
    const x = (c.min[0] + c.max[0]) / 2;
    const y = (c.min[1] + c.max[1]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    grupo.add(caja(ancho, alto, fondo, matMetalOscuro, x, y, z));
    manchasCiudad.push({ x, z, ancho: ancho + 1.6, fondo: fondo + 1.6, y: 0.013 });
    // Rejilla del ventilador.
    const ventilador = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(ancho, fondo) * 0.32, Math.min(ancho, fondo) * 0.32, 0.08, 20),
      matMetal
    );
    ventilador.position.set(x, c.max[1] + 0.05, z);
    grupo.add(ventilador);
    const aspa = caja(Math.min(ancho, fondo) * 0.5, 0.05, 0.14, matMetalOscuro, x, c.max[1] + 0.11, z);
    grupo.add(aspa);
    animados.esferas.push(aspa);
  }

  function anadirContenedor(c) {
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    const x = (c.min[0] + c.max[0]) / 2;
    const y = (c.min[1] + c.max[1]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const color = c.color ?? 0xb85a3c;
    const mat = materialContenedor(color);
    grupo.add(caja(ancho, alto, fondo, mat, x, y, z));
    manchasCiudad.push({ x, z, ancho: ancho + 2, fondo: fondo + 2, y: 0.014 });
    // Costillas y puertas.
    for (let i = -2; i <= 2; i++) {
      grupo.add(caja(ancho + 0.04, alto - 0.2, 0.06, matMetalOscuro, x, y, z + i * (fondo / 6)));
    }
    grupo.add(caja(0.08, alto - 0.28, fondo + 0.04, matMetalOscuro, x - ancho * 0.18, y, z));
    const marca = caja(ancho * 0.55, 0.34, 0.04, matCinta, x, y + alto * 0.24, z + fondo / 2 + 0.04);
    grupo.add(marca);
  }

  const geoRuedaCoche = new THREE.CylinderGeometry(1, 1, 1, 20);
  geoRuedaCoche.rotateZ(Math.PI / 2);
  const geoLlanta = new THREE.CylinderGeometry(1, 1, 1, 16);
  geoLlanta.rotateZ(Math.PI / 2);

  function anadirCoche(c) {
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    const x = (c.min[0] + c.max[0]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const baseY = c.min[1];
    const paint = materialPintura(c.color ?? 0x9aa4b1);
    const anchoCab = ancho * 0.86;
    const largoCab = fondo * 0.52;
    const zCab = z - fondo * 0.04;
    // Carrocería baja, cabina y techo con bordes redondeados.
    grupo.add(caja(ancho, alto * 0.44, fondo, paint, x, baseY + alto * 0.38, z));
    grupo.add(caja(anchoCab, alto * 0.4, largoCab, paint, x, baseY + alto * 0.72, zCab));
    grupo.add(caja(anchoCab * 0.9, alto * 0.07, largoCab * 0.84, paint, x, baseY + alto * 0.93, zCab));
    // Parabrisas y luneta inclinados y ventanillas laterales.
    const parabrisas = caja(anchoCab * 0.82, alto * 0.3, 0.05, matCristalCoche, x, baseY + alto * 0.76, zCab + largoCab * 0.49);
    parabrisas.rotation.x = -0.52;
    grupo.add(parabrisas);
    const luneta = caja(anchoCab * 0.82, alto * 0.26, 0.05, matCristalCoche, x, baseY + alto * 0.77, zCab - largoCab * 0.49);
    luneta.rotation.x = 0.5;
    grupo.add(luneta);
    for (const lado of [-1, 1]) {
      grupo.add(caja(0.05, alto * 0.24, largoCab * 0.72, matCristalCoche, x + lado * (anchoCab / 2 + 0.015), baseY + alto * 0.76, zCab));
      // Retrovisores.
      grupo.add(caja(0.16, 0.07, 0.14, paint, x + lado * (ancho / 2 + 0.07), baseY + alto * 0.68, zCab + largoCab * 0.34));
    }
    // Ruedas con neumático y llanta.
    const radio = alto * 0.21;
    for (const lado of [-1, 1]) {
      for (const delante of [-1, 1]) {
        const wx = x + lado * ancho * 0.45;
        const wz = z + delante * fondo * 0.31;
        const neumatico = new THREE.Mesh(geoRuedaCoche, matGoma);
        neumatico.position.set(wx, baseY + radio, wz);
        neumatico.scale.set(0.2, radio, radio);
        neumatico.castShadow = true;
        grupo.add(neumatico);
        const llanta = new THREE.Mesh(geoLlanta, matMetal);
        llanta.position.set(wx + lado * 0.105, baseY + radio, wz);
        llanta.scale.set(0.02, radio * 0.55, radio * 0.55);
        grupo.add(llanta);
      }
    }
    // Parachoques, faros y pilotos.
    for (const delante of [-1, 1]) {
      grupo.add(caja(ancho * 1.02, alto * 0.11, 0.14, matMetalOscuro, x, baseY + alto * 0.32, z + delante * (fondo / 2 + 0.02)));
    }
    for (const lado of [-1, 1]) {
      const faro = caja(ancho * 0.2, alto * 0.1, 0.06, matLuzCalida, x + lado * ancho * 0.3, baseY + alto * 0.46, z + fondo / 2 + 0.06);
      faro.castShadow = false;
      grupo.add(faro);
      const piloto = caja(ancho * 0.18, alto * 0.08, 0.06, matPiloto, x + lado * ancho * 0.3, baseY + alto * 0.46, z - fondo / 2 - 0.06);
      grupo.add(piloto);
    }
    manchasCiudad.push({ x, z, ancho: ancho + 1.8, fondo: fondo + 1.8, y: 0.013 });
  }

  for (const c of CIUDAD) {
    switch (c.tipo) {
      case 'suelo':
        break;
      case 'edificio':
        anadirEdificio(c);
        break;
      case 'prop':
        anadirProp(c);
        break;
      case 'contenedor':
        anadirContenedor(c);
        break;
      case 'coche':
        anadirCoche(c);
        break;
      case 'muro': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMuro, x, y, z));
        // Banda reflectante y valla superior.
        grupo.add(caja(Math.min(ancho, 0.12), 0.22, Math.min(fondo, 0.12), matCinta, x, c.max[1] - 0.5, z + (c.max[2] > 0 ? -0.08 : 0.08)));
        break;
      }
      case 'plaza': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMetal, x, y, z));
        const borde = caja(ancho + 0.12, 0.08, fondo + 0.12, matLuzFria, x, c.max[1] + 0.04, z);
        grupo.add(borde);
        animados.esferas.push(borde);
        break;
      }
      case 'puente': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMetal, x, y, z));
        // Barandillas y chapa antideslizante.
        for (const lado of [-1, 1]) {
          grupo.add(caja(ancho, 0.95, 0.08, matMetalOscuro, x, c.max[1] + 0.475, z + lado * (fondo / 2 - 0.04)));
          grupo.add(caja(ancho, 0.07, 0.1, matLuzFria, x, c.max[1] + 0.95, z + lado * (fondo / 2 - 0.04)));
        }
        for (let px = -0.4; px <= 0.4; px += 0.2) {
          grupo.add(caja(ancho * 0.2 - 0.04, 0.03, fondo - 0.3, matMetalOscuro, x + ancho * px, c.max[1] + 0.02, z));
        }
        break;
      }
      case 'pilar': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMuro, x, y, z));
        grupo.add(caja(ancho + 0.12, 0.16, fondo + 0.12, matCinta, x, 0.9, z));
        break;
      }
      case 'barrera': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMuro, x, y, z));
        grupo.add(caja(ancho * 0.94, 0.16, fondo + 0.02, matCinta, x, y + alto * 0.22, z + 0.02));
        break;
      }
      case 'plataforma': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMetal, x, y, z));
        grupo.add(caja(ancho + 0.05, 0.05, fondo + 0.05, matLuzCalida, x, c.max[1] + 0.025, z));
        // Barandilla de escalera de incendios: pasamanos, barrote central y
        // postes en los cuatro bordes (instanciados con el resto de detalles).
        const ySup = c.max[1] + 0.06;
        const altoBarandilla = 0.95;
        const grosor = 0.055;
        const postesZ = Math.max(2, Math.round(fondo / 1.5));
        const postesX = Math.max(2, Math.round(ancho / 1.1));
        for (const lado of [-1, 1]) {
          const bx = x + lado * (ancho / 2 - 0.04);
          detalleArquitectonico(matMetalOscuro, grosor, grosor, fondo, bx, ySup + altoBarandilla, z);
          detalleArquitectonico(matMetalOscuro, grosor * 0.7, grosor * 0.7, fondo, bx, ySup + altoBarandilla * 0.54, z);
          for (let k = 0; k <= postesZ; k++) {
            const pz = z - fondo / 2 + 0.08 + ((fondo - 0.16) * k) / postesZ;
            detalleArquitectonico(matMetalOscuro, grosor, altoBarandilla, grosor, bx, ySup + altoBarandilla / 2, pz);
          }
          const bz = z + lado * (fondo / 2 - 0.04);
          detalleArquitectonico(matMetalOscuro, ancho, grosor, grosor, x, ySup + altoBarandilla, bz);
          for (let k = 0; k <= postesX; k++) {
            const px = x - ancho / 2 + 0.08 + ((ancho - 0.16) * k) / postesX;
            detalleArquitectonico(matMetalOscuro, grosor, altoBarandilla, grosor, px, ySup + altoBarandilla / 2, bz);
          }
        }
        break;
      }
      default:
        break;
    }
  }

  // --- Vegetación de calle ------------------------------------------------
  // Macetas de hormigón con árboles, arbustos, hierba y flores a lo largo de
  // las aceras de las dos avenidas, lejos de rutas y escalerillas.
  const ARBOLES_D09 = [
    { x: -12.15, z: -33.0, escala: 0.95, tono: 0 },
    { x: -12.15, z: -17.0, escala: 1.06, tono: 2 },
    { x: -12.15, z: 32.0, escala: 0.98, tono: 1 },
    { x: -12.15, z: 46.5, escala: 1.08, tono: 0 },
    { x: -12.15, z: 52.5, escala: 0.9, tono: 3 },
    { x: 12.15, z: -37.0, escala: 1.0, tono: 1 },
    { x: 12.15, z: -31.0, escala: 0.94, tono: 4 },
    { x: 12.15, z: -18.0, escala: 1.08, tono: 2 },
    { x: 12.15, z: 33.0, escala: 0.96, tono: 0 },
    { x: 12.15, z: 46.0, escala: 1.06, tono: 3 },
    { x: 12.15, z: 52.0, escala: 0.92, tono: 1 },
    { x: -48.0, z: -12.15, escala: 1.0, tono: 2 },
    { x: -32.0, z: -12.15, escala: 0.92, tono: 4 },
    { x: 30.0, z: -12.15, escala: 0.98, tono: 0 },
    { x: 47.0, z: -12.15, escala: 1.06, tono: 3 },
    { x: -48.0, z: 12.15, escala: 1.04, tono: 1 },
    { x: -32.0, z: 12.15, escala: 0.94, tono: 2 },
    { x: 31.0, z: 12.15, escala: 0.98, tono: 4 },
    { x: 47.0, z: 12.15, escala: 1.05, tono: 0 },
  ];
  const vegetacion = crearVegetacion({ arboles: ARBOLES_D09 });
  grupo.add(vegetacion.grupo);

  // --- Mobiliario urbano: bolardos, papeleras, hidrantes y bancos ----------
  const matBolardo = new THREE.MeshPhysicalMaterial({
    color: 0x3a3f48,
    roughness: 0.42,
    metalness: 0.8,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.2,
  });
  const matMadera = new THREE.MeshPhysicalMaterial({
    color: 0x6d5038,
    roughness: 0.72,
    metalness: 0.02,
    clearcoat: 0.15,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.6,
  });
  const geoBolardo = new THREE.CylinderGeometry(0.09, 0.11, 0.9, 14);
  const bolardos = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      bolardos.push({ x: sx * 11.4, z: sz * 11.4 });
      bolardos.push({ x: sx * 13.0, z: sz * 11.4 });
    }
  }
  {
    const lote = new THREE.InstancedMesh(geoBolardo, matBolardo, bolardos.length);
    const m = new THREE.Matrix4();
    bolardos.forEach((b, i) => {
      m.makeTranslation(b.x, 0.48, b.z);
      lote.setMatrixAt(i, m);
      manchasCiudad.push({ x: b.x, z: b.z, ancho: 0.85, fondo: 0.85, y: 0.062 });
    });
    lote.castShadow = true;
    lote.receiveShadow = true;
    lote.instanceMatrix.needsUpdate = true;
    grupo.add(lote);
  }
  // Banda reflectante en cada bolardo (mismo lote, un poco más ancho).
  {
    const geoBanda = new THREE.CylinderGeometry(0.098, 0.098, 0.1, 14);
    const matBanda = new THREE.MeshStandardMaterial({
      color: 0xd9d2bc,
      roughness: 0.5,
      metalness: 0.1,
      emissive: 0x3a3528,
      emissiveIntensity: 0.3,
    });
    const lote = new THREE.InstancedMesh(geoBanda, matBanda, bolardos.length);
    const m = new THREE.Matrix4();
    bolardos.forEach((b, i) => {
      m.makeTranslation(b.x, 0.74, b.z);
      lote.setMatrixAt(i, m);
    });
    lote.instanceMatrix.needsUpdate = true;
    grupo.add(lote);
  }

  // Papeleras y hidrantes junto a los árboles de las aceras.
  const geoPapelera = cajaRedondeada(0.5, 0.82, 0.5, 0.2, 2);
  const geoHidrante = new THREE.CylinderGeometry(0.11, 0.14, 0.62, 16);
  const matHidrante = new THREE.MeshPhysicalMaterial({
    color: 0xa63a2c,
    roughness: 0.42,
    metalness: 0.35,
    clearcoat: 0.55,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.1,
  });
  const papeleras = [
    [-12.1, -27.5], [12.1, -24.5], [-12.1, 40.0], [12.1, 39.0],
    [-41.0, 12.15], [39.0, -12.15],
  ];
  const hidrantes = [[-10.8, -10.8], [10.8, 10.8], [12.1, -43.0], [-12.1, 44.0]];
  const gruposPapeleras = [];
  for (const [x, z] of papeleras) {
    const g = new THREE.Group();
    g.position.set(x, 0.055, z);
    const papelera = new THREE.Mesh(geoPapelera, matMetalOscuro);
    papelera.position.y = 0.41;
    papelera.castShadow = true;
    papelera.receiveShadow = true;
    g.add(papelera);
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16), matMetal);
    aro.position.y = 0.85;
    g.add(aro);
    grupo.add(g);
    gruposPapeleras.push(g);
    manchasCiudad.push({ x, z, ancho: 1.1, fondo: 1.1, y: 0.062 });
  }
  for (const [x, z] of hidrantes) {
    const hidrante = new THREE.Mesh(geoHidrante, matHidrante);
    hidrante.position.set(x, 0.055 + 0.31, z);
    hidrante.castShadow = true;
    grupo.add(hidrante);
    const tapa = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), matHidrante);
    tapa.position.set(x, 0.055 + 0.64, z);
    grupo.add(tapa);
    const boca = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 12), matHidrante);
    boca.rotation.z = Math.PI / 2;
    boca.position.set(x, 0.055 + 0.36, z);
    grupo.add(boca);
    manchasCiudad.push({ x, z, ancho: 0.8, fondo: 0.8, y: 0.062 });
  }

  // Bancos de listones de madera junto a las macetas.
  const geoListon = cajaRedondeada(1.45, 0.06, 0.11, 0.015, 1);
  const geoPata = cajaRedondeada(0.08, 0.42, 0.42, 0.02, 1);
  const bancos = [
    { x: -12.15, z: -27.8, giro: 0 },
    { x: 12.15, z: -14.6, giro: 0 },
    { x: -12.15, z: 42.6, giro: 0 },
    { x: 12.15, z: 39.5, giro: 0 },
  ];
  const gruposBancos = [];
  for (const banco of bancos) {
    const b = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const liston = new THREE.Mesh(geoListon, matMadera);
      liston.position.set(0, 0.44, (i - 1) * 0.14);
      liston.castShadow = true;
      liston.receiveShadow = true;
      b.add(liston);
    }
    for (let i = 0; i < 2; i++) {
      const respaldo = new THREE.Mesh(geoListon, matMadera);
      respaldo.position.set(0, 0.68 + i * 0.15, -0.24);
      respaldo.rotation.x = -0.2;
      respaldo.castShadow = true;
      b.add(respaldo);
    }
    for (const lado of [-1, 1]) {
      const pata = new THREE.Mesh(geoPata, matMetalOscuro);
      pata.position.set(lado * 0.58, 0.26, 0);
      pata.castShadow = true;
      b.add(pata);
    }
    b.position.set(banco.x, 0.055, banco.z);
    b.rotation.y = banco.giro;
    grupo.add(b);
    gruposBancos.push(b);
    manchasCiudad.push({ x: banco.x, z: banco.z, ancho: 2.4, fondo: 1.5, y: 0.062 });
  }

  // --- Props GLB reales (Poly Haven, CC0) --------------------------------
  // Bancos, papeleras y equipos de aire acondicionado sustituyen a los modelos
  // procedurales en cuanto cargan; si el GLB falla, se queda el fallback.
  const grupoACGLB = new THREE.Group();
  grupo.add(grupoACGLB);
  cargarPropGLB('banco', 'painted_wooden_bench_1k.gltf').then((proto) => {
    if (!proto) return;
    for (const b of gruposBancos) {
      for (const hijo of [...b.children]) b.remove(hijo);
      const clon = clonarProp(proto);
      clon.rotation.y = b.position.x < 0 ? -Math.PI / 2 : Math.PI / 2;
      clon.scale.setScalar(1.28);
      b.add(clon);
    }
  });
  cargarPropGLB('papelera', 'metal_trash_can_1k.gltf', { quitar: [/rust/i] }).then((proto) => {
    if (!proto) return;
    let i = 0;
    for (const g of gruposPapeleras) {
      for (const hijo of [...g.children]) g.remove(hijo);
      const clon = clonarProp(proto);
      clon.rotation.y = (i++ * 1.7) % (Math.PI * 2);
      clon.scale.setScalar(0.92);
      g.add(clon);
    }
  });
  cargarPropGLB('aire', 'exterior_aircon_unit_1k.gltf', { quitar: [/rusted/i] }).then((proto) => {
    if (!proto) return;
    for (const ac of acUnidades) {
      const clon = clonarProp(proto);
      clon.position.set(ac.x, ac.y, ac.z);
      clon.rotation.y = ac.rot;
      clon.scale.setScalar(ac.escala);
      grupoACGLB.add(clon);
    }
    grupoACGLB.visible = presetActual.vegetacionCompleta;
  });
  grupoACGLB.visible = presetActual.vegetacionCompleta;

  // Manchas de oclusión bajo plaza, coches, contenedores, props y fachadas.
  manchasCiudad.push({ x: 0, z: 0, ancho: 15.5, fondo: 15.5, y: 0.012 });
  const loteAO = crearManchasAO(manchasCiudad, { opacidad: 0.72 });
  if (loteAO) grupo.add(loteAO);

  // La plaza central se convierte en faro holográfico.
  for (let i = 0; i < 3; i++) {
    const anillo = new THREE.Mesh(
      new THREE.TorusGeometry(3.6 + i * 1.05, 0.045, 6, 56),
      new THREE.MeshBasicMaterial({
        color: [0x8ffcff, 0xffb347, 0xff6fae][i],
        transparent: true,
        opacity: 0.55 - i * 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    anillo.position.set(0, 4.6 + i * 1.15, 0);
    anillo.rotation.set(Math.PI / 2 + i * 0.2, 0, i * 0.4);
    grupo.add(anillo);
    animados.anillos.push(anillo);
  }
  const hazPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 2.6, 18, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x7ff4ff,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  hazPlaza.position.set(0, 11, 0);
  grupo.add(hazPlaza);
  glowSprite(texGlowFrio, 0x8ffcff, 12, 0, 4.5, 0, 0.18);

  // Carteles del distrito.
  letrero('DISTRITO 09', 'SECTOR URBANO', 0, 6.65, -25.94, 10.5, 1.6, '#8ffcff');
  letrero('ANGEL CITY', 'ZONA DE GUERRA', 26, 4.35, -13.88, 8.4, 2.1, '#ffb347');
  letrero('NOVA//', 'RECARGA · 24H', -13.88, 10.5, 28, 6.6, 1.65, '#8ffcff', Math.PI / 2);
  letrero('DISTRITO 09', 'ACCESO RESTRINGIDO', 39.88, 9.2, -22, 7.4, 1.85, '#ff6fae', -Math.PI / 2);
  letrero('SECTOR 7', null, -30, 6.2, -13.88, 4.8, 1.2, '#8ffcff', 0);
  letrero('MANTENIMIENTO', null, 14.12, 8.5, 24, 5.6, 1.4, '#ffb347', -Math.PI / 2);

  // --- Farolas ------------------------------------------------------------
  // Charco de luz cálida sobre el asfalto: ancla cada farola al suelo y da
  // contraste cálido/frío a las avenidas.
  const geoCharcoLuz = new THREE.CircleGeometry(3.9, 20);
  const matCharcoLuz = new THREE.MeshBasicMaterial({
    map: texGlowCalido,
    color: 0xffc070,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  function farola(x, z, giro = 0) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.2, 8), matMetalOscuro);
    poste.position.set(x, 3.1, z);
    poste.castShadow = true;
    grupo.add(poste);
    const brazo = caja(1.3, 0.12, 0.12, matMetalOscuro, x + Math.cos(giro) * 0.6, 6.1, z + Math.sin(giro) * 0.6);
    brazo.rotation.y = giro;
    grupo.add(brazo);
    const lx = x + Math.cos(giro) * 1.15;
    const lz = z + Math.sin(giro) * 1.15;
    const bulbo = caja(0.34, 0.13, 0.2, matLuzCalida, lx, 6.02, lz);
    grupo.add(bulbo);
    glowSprite(texGlowCalido, 0xffd18a, 1.9, lx, 6.0, lz, 0.52);
    const charcoLuz = new THREE.Mesh(geoCharcoLuz, matCharcoLuz);
    charcoLuz.rotation.x = -Math.PI / 2;
    charcoLuz.position.set(lx, 0.033, lz);
    grupo.add(charcoLuz);
  }
  for (let z = -56; z <= 56; z += 16) {
    if (Math.abs(z) < 12) continue;
    farola(-13.4, z, 0);
    farola(13.4, z, Math.PI);
  }
  for (let x = -56; x <= 56; x += 16) {
    if (Math.abs(x) < 12) continue;
    farola(x, -13.4, Math.PI / 2);
    farola(x, 13.4, -Math.PI / 2);
  }

  // Semáforos en la intersección.
  function semaforo(x, z, giro) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8), matMetalOscuro);
    poste.position.set(x, 2.3, z);
    grupo.add(poste);
    const cajaLuz = caja(0.28, 0.72, 0.24, matMetalOscuro, x, 4.45, z);
    cajaLuz.rotation.y = giro;
    grupo.add(cajaLuz);
    const verde = caja(0.14, 0.14, 0.06, new THREE.MeshBasicMaterial({ color: 0x54ffb0, toneMapped: false }), x, 4.28, z + 0.14);
    verde.rotation.y = giro;
    grupo.add(verde);
    animados.balizas.push({ malla: verde, fase: Math.random() * 6.28, tipo: 'verde' });
  }
  semaforo(-13.2, -13.2, Math.PI / 4);
  semaforo(13.2, 13.2, -Math.PI / 4);

  // --- Apariciones: anillos de energía y haces guía ----------------------
  const geoHazSpawn = new THREE.CylinderGeometry(1.05, 1.35, 9, 16, 1, true);
  const matHazFrio = new THREE.MeshBasicMaterial({
    color: 0x7defff,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const matHazCalido = new THREE.MeshBasicMaterial({
    color: 0xffc46b,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const geoDiscoSpawn = new THREE.CircleGeometry(2.2, 22);
  const matDiscoSpawn = new THREE.MeshBasicMaterial({
    map: texGlowFrio,
    color: 0x8ffcff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  APARICIONES_RED.forEach((a, i) => {
    const calido = i % 2 === 1;
    const anillo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.04, 6, 28),
      new THREE.MeshBasicMaterial({
        color: calido ? 0xffc46b : 0x8ffcff,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    anillo.rotation.x = -Math.PI / 2;
    anillo.position.set(a.x, a.y + 0.045, a.z);
    grupo.add(anillo);
    animados.anillos.push(anillo);
    const disco = new THREE.Mesh(geoDiscoSpawn, matDiscoSpawn);
    disco.rotation.x = -Math.PI / 2;
    disco.position.set(a.x, a.y + 0.03, a.z);
    grupo.add(disco);
    const haz = new THREE.Mesh(geoHazSpawn, calido ? matHazCalido : matHazFrio);
    haz.position.set(a.x, a.y + 4.5, a.z);
    grupo.add(haz);
  });

  // --- Antenas y balizas de azotea ---------------------------------------
  for (const t of torres) {
    if (t.alto < 14) continue;
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.6, 6), matMetalOscuro);
    mastil.position.set(t.x + 1.2, t.alto + 2.3, t.z - 1.4);
    grupo.add(mastil);
    const baliza = caja(0.22, 0.18, 0.22, matBaliza, t.x + 1.2, t.alto + 4.6, t.z - 1.4);
    grupo.add(baliza);
    animados.balizas.push({ malla: baliza, fase: Math.random() * 6.28, tipo: 'roja' });
  }

  // --- Horizonte: rascacielos fuera del mapa -----------------------------
  const matLejano = new THREE.MeshStandardMaterial({
    color: 0x141926,
    roughness: 0.86,
    metalness: 0.28,
    emissive: 0x0a1420,
    emissiveIntensity: 0.5,
  });
  const matVentanaLejana = new THREE.MeshBasicMaterial({
    color: 0xffcf8a,
    transparent: true,
    opacity: 0.34,
    toneMapped: false,
  });
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * Math.PI * 2 + Math.random() * 0.06;
    const radio = 88 + Math.random() * 66;
    const alto = 12 + Math.random() * 62;
    const ancho = 6 + Math.random() * 14;
    const torre = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, ancho * 0.85), matLejano);
    torre.position.set(Math.cos(ang) * radio, alto / 2 - 1, Math.sin(ang) * radio);
    grupo.add(torre);
    if (Math.random() < 0.36) {
      const ventana = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 0.55, 1.1), matVentanaLejana);
      ventana.position.set(torre.position.x, alto * 0.35, torre.position.z + ancho * 0.43);
      ventana.rotation.y = Math.PI;
      grupo.add(ventana);
    }
    if (i % 9 === 0) {
      const baliza = caja(0.35, 0.35, 0.35, matBaliza, torre.position.x, alto + 0.3, torre.position.z);
      grupo.add(baliza);
      animados.balizas.push({ malla: baliza, fase: Math.random() * 6.28, tipo: 'roja' });
    }
  }

  // --- Luces de la ciudad -------------------------------------------------
  // Tarde baja: sol cálido y rasante desde el noroeste, relleno frío suave y
  // hemisférica con rebote terreno. Sombras más largas y legibles.
  const hemi = new THREE.HemisphereLight(0xcfe3f5, 0x6a5a4b, 0.92);
  grupo.add(hemi);

  const sol = new THREE.DirectionalLight(0xffd8ae, 2.65);
  sol.position.set(-46, 44, -62);
  sol.castShadow = true;
  sol.shadow.mapSize.set(presetActual.sombra, presetActual.sombra);
  sol.shadow.camera.left = -66;
  sol.shadow.camera.right = 66;
  sol.shadow.camera.top = 66;
  sol.shadow.camera.bottom = -66;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 220;
  sol.shadow.bias = -0.00035;
  sol.shadow.normalBias = 0.028;
  sol.target.position.set(0, 2, 0);
  grupo.add(sol, sol.target);

  const relleno = new THREE.DirectionalLight(0xa9cdf2, 0.55);
  relleno.position.set(52, 30, 46);
  grupo.add(relleno);

  const luzPlaza = new THREE.PointLight(0xd4e9f2, 10, 22, 1.7);
  luzPlaza.position.set(0, 6, 0);
  grupo.add(luzPlaza);

  const luzCalle = new THREE.PointLight(0xffdbad, 12, 24, 1.8);
  luzCalle.position.set(0, 7, 24);
  grupo.add(luzCalle);

  const luzNorte = new THREE.PointLight(0x5fe4ff, 26, 42, 1.8);
  luzNorte.position.set(0, 9, -30);
  grupo.add(luzNorte);

  const luzEste = new THREE.PointLight(0xff6fae, 26, 42, 1.8);
  luzEste.position.set(32, 8, 0);
  grupo.add(luzEste);

  // --- Drones de tráfico aéreo -------------------------------------------
  for (let i = 0; i < 7; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texGlowCalido,
        color: i % 2 ? 0x9feaff : 0xffd18a,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.scale.set(1.3, 1.3, 1);
    grupo.add(sprite);
    animados.drones.push({
      sprite,
      radio: 32 + Math.random() * 38,
      altura: 18 + Math.random() * 20,
      fase: Math.random() * 6.28,
      velocidad: 0.035 + Math.random() * 0.05,
    });
  }

  // --- Animación ----------------------------------------------------------
  let t = 0;
  for (const [material, matrices] of detallesArquitectonicos) {
    const lote = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, matrices.length);
    matrices.forEach((matriz, i) => lote.setMatrixAt(i, matriz));
    lote.instanceMatrix.needsUpdate = true;
    lote.receiveShadow = true;
    grupo.add(lote);
  }
  function actualizar(dt) {
    t += dt;
    vegetacion.actualizar(dt, t);
    for (let i = 0; i < animados.anillos.length; i++) {
      const a = animados.anillos[i];
      a.rotation.z = t * (0.12 + (i % 4) * 0.03) + i;
      if (i < 3) a.rotation.y = Math.sin(t * 0.3 + i) * 0.22;
      if (a.material) {
        a.material.opacity = 0.24 + Math.sin(t * 1.8 + i) * 0.08;
      }
    }
    for (const l of animados.letreros) {
      l.material.opacity = 0.86 + Math.sin(t * 2.2 + l.fase) * 0.1;
      if (Math.sin(t * 0.7 + l.fase) > 0.996) l.material.opacity = 0.35;
    }
    for (const b of animados.balizas) {
      if (b.tipo === 'roja') {
        b.malla.material.opacity = 0.35 + Math.abs(Math.sin(t * 2.2 + b.fase)) * 0.65;
      } else {
        b.malla.material.color.setHex(Math.sin(t * 4 + b.fase) > 0 ? 0x54ffb0 : 0x3a1f24);
      }
    }
    for (const e of animados.esferas) {
      if (e.material && e.material.color) e.material.color.offsetHSL(0, 0, Math.sin(t * 2) * 0.001);
      e.rotation.y = t * 0.4;
    }
    for (const d of animados.drones) {
      const ang = t * d.velocidad + d.fase;
      d.sprite.position.set(
        Math.cos(ang) * d.radio,
        d.altura + Math.sin(t * 0.7 + d.fase) * 1.2,
        Math.sin(ang) * d.radio
      );
    }
    luzPlaza.intensity = 20 + Math.sin(t * 1.7) * 5;
    luzEste.intensity = 22 + Math.sin(t * 1.25 + 1.2) * 6;
    luzNorte.intensity = 22 + Math.sin(t * 1.4 + 2.4) * 6;
    neonRuta.opacity = 0.34 + 0.14 * Math.sin(t * 2.6);
    neonRutaCalida.opacity = 0.34 + 0.14 * Math.sin(t * 2.6 + 1.7);
    matHazFrio.opacity = 0.07 + 0.035 * (0.5 + 0.5 * Math.sin(t * 2.1));
    matHazCalido.opacity = 0.07 + 0.035 * (0.5 + 0.5 * Math.sin(t * 2.1 + 2.0));
  }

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
    vegetacion.aplicarCalidad(presetActual);
    grupoACGLB.visible = presetActual.vegetacionCompleta;
    aplicarResolucionTexturas(presetActual.texturas);
    return presetActual.id;
  }

  vegetacion.aplicarCalidad(presetActual);
  aplicarResolucionTexturas(presetActual.texturas);

  return { grupo, actualizar, aplicarCalidad };
}
