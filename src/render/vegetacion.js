import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { cajaRedondeada, cilindroSuave, esferaSuave } from './geometria.js';
import { cortezaPBR, hormigonPBR, aplicarPBR } from './pbr.js';
import { crearManchasAO } from './ao.js';

// Vegetación procedural del Distrito 09: árboles de calle en macetas de
// hormigón, arbustos, hierba y flores. Todo se agrupa en lotes instanciados
// (un draw call por tipo) y las hojas/hierba se mecen con un pequeño shader
// inyectado en el material, sin coste en CPU.

function azar(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function aplicarViento(material, fuerza, porAltura) {
  const uniforme = material.userData.vientoUniforme;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uViento = uniforme;
    shader.vertexShader = 'uniform float uViento;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 posInst = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float faseV = posInst.x * 0.33 + posInst.z * 0.21 + posInst.y * 0.12;
        float olaV = sin(uViento * 1.25 + faseV) + 0.45 * sin(uViento * 2.35 + faseV * 1.6);
        float pesoV = ${porAltura ? 'max(transformed.y, 0.0)' : '1.0'};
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

// Masa de follaje orgánica: icosaedro suavizado y deformado con ondas para
// romper la silueta de esfera perfecta.
function geometriaFollaje() {
  const geo = mergeVertices(new THREE.IcosahedronGeometry(1, 2));
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      1 +
      0.16 * Math.sin(x * 5.1 + y * 3.7 + 1.3) +
      0.11 * Math.sin(z * 6.3 + x * 2.1) +
      0.07 * Math.sin(y * 8.0 + z * 4.0);
    pos.setXYZ(i, x * n, y * n, z * n);
  }
  geo.computeVertexNormals();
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
  const matricesFollaje = [];
  const matricesHierba = [];
  const matricesFlor = [];
  const coloresTronco = [];
  const coloresFollaje = [];
  const coloresHierba = [];
  const coloresFlor = [];
  const manchasAO = [];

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

  const vientoFollaje = { value: 0 };
  const vientoHierba = { value: 0 };
  const matFollaje = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.14,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0x4f6430),
    clearcoat: 0.02,
    clearcoatRoughness: 0.85,
    envMapIntensity: 0.3,
  });
  matFollaje.userData.vientoUniforme = vientoFollaje;
  aplicarViento(matFollaje, 0.022, false);

  const matHierba = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });
  matHierba.userData.vientoUniforme = vientoHierba;
  aplicarViento(matHierba, 0.24, true);

  const matFlor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.0,
    emissive: 0x1c140a,
    emissiveIntensity: 0.35,
    envMapIntensity: 0.5,
  });

  const paletteFollaje = [
    new THREE.Color(0x263f1d),
    new THREE.Color(0x2f4c22),
    new THREE.Color(0x395828),
    new THREE.Color(0x435f2c),
    new THREE.Color(0x2b4524),
    new THREE.Color(0x4c6530),
  ];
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

  function poner(matrizLista, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    _p.set(x, y, z);
    _q.setFromEuler(_e.set(rx, ry, rz));
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    matrizLista.push(_m.clone());
  }

  arboles.forEach((a, indice) => {
    const escala = a.escala ?? 1;
    const tono = a.tono ?? indice % 6;
    const anchoMaceta = 1.72 * escala;
    const altoMaceta = 0.58;
    const baseY = 0.055;
    const topY = baseY + altoMaceta;
    // Maceta de hormigón y tierra.
    poner(matricesMaceta, a.x, baseY + altoMaceta / 2, a.z, anchoMaceta, altoMaceta, anchoMaceta, 0, (rnd() - 0.5) * 0.1, 0);
    poner(matricesTierra, a.x, topY - 0.02, a.z, anchoMaceta - 0.16, 0.07, anchoMaceta - 0.16);
    manchasAO.push({ x: a.x, z: a.z, ancho: anchoMaceta + 1.9, fondo: anchoMaceta + 1.9, y: 0.063 });

    // Tronco en dos tramos con ligera inclinación para que no sea un poste.
    const alturaTronco = (2.1 + rnd() * 0.7) * escala;
    const inclinacionX = (rnd() - 0.5) * 0.08;
    const inclinacionZ = (rnd() - 0.5) * 0.08;
    const rTronco = 0.13 * escala;
    const colorTronco = new THREE.Color(0xffffff).multiplyScalar(0.85 + rnd() * 0.22);
    poner(matricesTronco, a.x, topY + alturaTronco * 0.36, a.z, rTronco, alturaTronco * 0.78, rTronco, inclinacionX, rnd() * 6.28, inclinacionZ);
    coloresTronco.push(colorTronco);
    const yCopa = topY + alturaTronco;
    const xCopa = a.x + inclinacionZ * alturaTronco * 0.5;
    const zCopa = a.z - inclinacionX * alturaTronco * 0.35;
    poner(matricesTronco, xCopa, topY + alturaTronco * 0.86, zCopa, rTronco * 0.72, alturaTronco * 0.5, rTronco * 0.72, inclinacionX * 1.6, rnd() * 6.28, inclinacionZ * 1.6);
    coloresTronco.push(colorTronco.clone().multiplyScalar(0.88));

    // Copa: varios bloques elípticos alrededor de un centro, con 2-3 ramas
    // bajas para romper la silueta redonda.
    const base = paletteFollaje[tono % paletteFollaje.length];
    const racimos = 10 + Math.floor(rnd() * 4);
    for (let i = 0; i < racimos; i++) {
      const ang = rnd() * Math.PI * 2;
      const radio = i === 0 ? 0 : (0.38 + rnd() * 1.02) * escala;
      const bx = xCopa + Math.cos(ang) * radio;
      const bz = zCopa + Math.sin(ang) * radio;
      const by = yCopa + (rnd() - 0.42) * 1.35 * escala;
      const sx = (0.56 + rnd() * 0.56) * escala;
      const sy = (0.46 + rnd() * 0.42) * escala;
      const sz = (0.56 + rnd() * 0.56) * escala;
      poner(matricesFollaje, bx, by, bz, sx, sy, sz, rnd() * 3, rnd() * 6.28, rnd() * 3);
      const color = base.clone().offsetHSL((rnd() - 0.5) * 0.03, (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.1);
      coloresFollaje.push(color);
    }
    // Ramas bajas / arbustos en la maceta.
    const arbustos = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < arbustos; i++) {
      const ang = rnd() * Math.PI * 2;
      const r = (0.42 + rnd() * 0.36) * escala;
      const bx = a.x + Math.cos(ang) * r;
      const bz = a.z + Math.sin(ang) * r;
      const by = topY + (0.16 + rnd() * 0.16) * escala;
      const sx = (0.28 + rnd() * 0.22) * escala;
      const sy = (0.22 + rnd() * 0.16) * escala;
      poner(matricesFollaje, bx, by, bz, sx, sy, sx * (0.85 + rnd() * 0.3), 0, rnd() * 6.28, 0);
      const color = paletteFollaje[(i + indice + 2) % paletteFollaje.length].clone().lerp(base, 0.35).multiplyScalar(0.85 + rnd() * 0.12);
      coloresFollaje.push(color);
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
      const r = (0.28 + rnd() * (radioTierra - 0.26)) * 1.0;
      const fx = a.x + Math.cos(ang) * r;
      const fz = a.z + Math.sin(ang) * r;
      const fy = topY + 0.22 + rnd() * 0.2;
      const s = (0.032 + rnd() * 0.024) * escala;
      poner(matricesFlor, fx, fy, fz, s, s * 0.8, s);
      coloresFlor.push(paletteFlor[Math.floor(rnd() * paletteFlor.length)]);
    }
  });

  let loteFollaje = null;
  let loteHierba = null;
  let loteFlores = null;
  let loteTroncos = null;
  if (matricesMaceta.length) {
    // La caja unitaria redondeada se escala por instancia a la maceta.
    const geoMaceta = cajaRedondeada(1, 1, 1, 0.06, 2);
    grupo.add(crearLote(geoMaceta, matMaceta, matricesMaceta));
    grupo.add(crearLote(new THREE.BoxGeometry(1, 1, 1), matTierra, matricesTierra, null, false));
    const geoTronco = cilindroSuave(0.62, 1.0, 1.0, 10);
    loteTroncos = crearLote(geoTronco, matTronco, matricesTronco, coloresTronco);
    grupo.add(loteTroncos);
    const geoFollaje = geometriaFollaje();
    loteFollaje = crearLote(geoFollaje, matFollaje, matricesFollaje, coloresFollaje);
    grupo.add(loteFollaje);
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
      vientoFollaje.value = tiempo;
      vientoHierba.value = tiempo;
      void dt;
    },
    aplicarCalidad(preset) {
      const completo = preset?.vegetacionCompleta !== false;
      if (loteFlores) loteFlores.visible = completo;
      if (loteHierba) loteHierba.visible = completo;
      if (loteFollaje) loteFollaje.castShadow = completo;
      if (loteTroncos) loteTroncos.castShadow = true;
    },
    cantidadArboles: matricesTronco.length / 2,
  };
}
