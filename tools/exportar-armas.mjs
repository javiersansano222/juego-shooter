// Genera los GLB optimizados de las seis armas de IRON VEIL a partir de los
// constructores procedurales (src/render/armasModelos.js).
//
// - Agrupa toda la geometría estática por material (una malla por material)
//   para reducir drásticamente las llamadas de dibujo en primera persona.
// - Mantiene `cargador` y `cerrojo` como nodos propios para la animación de
//   recarga y acerrojado.
// - Guarda en extras (userData) los puntos de boca, eyección, mira, pose y
//   anclajes de las manos; las texturas PBR se aplican en runtime por nombre
//   de material (acero, aceroClaro, aceroOscuro, polímero, goma, cian...).
//
// Uso: npm run armas

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { construirModelo } from '../src/render/armasModelos.js';

// GLTFExporter usa FileReader para ensamblar el binario; Node no lo trae.
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buffer) => {
        this.result = buffer;
        if (this.onloadend) this.onloadend();
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buffer) => {
        this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString('base64')}`;
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const salida = path.join(raiz, 'public', 'modelos', 'armas');
fs.mkdirSync(salida, { recursive: true });

const ARMAS = ['vk7', 'k9', 'titan12', 'avispa9', 'colmillo50', 'halcon2'];
const MATERIALES = [
  'acero', 'aceroOscuro', 'aceroClaro', 'polimero', 'polimeroTan',
  'polimeroGrip', 'goma', 'hueco', 'naranja', 'cian', 'acento', 'ret',
  'lente', 'luzFria', 'laton', 'marca_vk7', 'marca_k9', 'marca_titan12',
  'marca_avispa9', 'marca_colmillo50', 'marca_halcon2',
];

function materialesDummy() {
  const salidaMats = {};
  for (const nombre of MATERIALES) {
    const mat = new THREE.MeshStandardMaterial();
    mat.name = nombre;
    salidaMats[nombre] = mat;
  }
  return new Proxy(salidaMats, {
    get(obj, prop) {
      if (typeof prop !== 'string') return obj[prop];
      if (!obj[prop]) {
        const mat = new THREE.MeshStandardMaterial();
        mat.name = prop;
        obj[prop] = mat;
      }
      return obj[prop];
    },
  });
}

function esDescendiente(obj, ancestro) {
  let actual = obj;
  while (actual) {
    if (actual === ancestro) return true;
    actual = actual.parent;
  }
  return false;
}

function normalizarGeometria(geo, matriz) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const nombre of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv'].includes(nombre)) g.deleteAttribute(nombre);
  }
  g.morphAttributes = {};
  g.clearGroups();
  g.applyMatrix4(matriz);
  return g;
}

const _invRaiz = new THREE.Matrix4();
const _relativa = new THREE.Matrix4();

// Fusiona por material todo lo que cuelga de `origen` (excepto los nodos en
// `excluir`) y lo coloca en `destino`, expresado en el espacio de `invRaiz`.
function fusionar(origen, destino, excluir, invRaiz) {
  const porMaterial = new Map();
  origen.updateMatrixWorld(true);
  origen.traverse((obj) => {
    if (!obj.isMesh) return;
    if (excluir.some((ex) => esDescendiente(obj, ex))) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const clave = mat?.name || 'acero';
    _relativa.multiplyMatrices(invRaiz, obj.matrixWorld);
    const geo = normalizarGeometria(obj.geometry, _relativa);
    if (!porMaterial.has(clave)) porMaterial.set(clave, []);
    porMaterial.get(clave).push(geo);
  });
  for (const [clave, lista] of porMaterial) {
    const geo = lista.length === 1 ? lista[0] : mergeGeometries(lista, false);
    if (!geo) throw new Error(`No se pudo fusionar la geometría de ${clave}`);
    const mat = new THREE.MeshStandardMaterial();
    mat.name = clave;
    const malla = new THREE.Mesh(geo, mat);
    malla.name = `cuerpo_${clave}`;
    destino.add(malla);
  }
}

function extraerNodo(datos, nodo, nombre, invRoot) {
  if (!nodo) throw new Error(`Falta el nodo ${nombre}`);
  const grupo = new THREE.Group();
  grupo.name = nombre;
  const matrizRel = new THREE.Matrix4().multiplyMatrices(invRoot, nodo.matrixWorld);
  matrizRel.decompose(grupo.position, grupo.quaternion, grupo.scale);
  const invNodo = new THREE.Matrix4().copy(nodo.matrixWorld).invert();
  fusionar(nodo, grupo, [], invNodo);
  return grupo;
}

async function exportarArma(id) {
  const datos = construirModelo(id, materialesDummy());
  datos.grupo.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(datos.grupo.matrixWorld).invert();

  const contenedor = new THREE.Group();
  contenedor.name = id;
  fusionar(datos.grupo, contenedor, [datos.cargador, datos.cerrojo], invRoot);
  contenedor.add(extraerNodo(datos, datos.cargador, 'cargador', invRoot));
  contenedor.add(extraerNodo(datos, datos.cerrojo, 'cerrojo', invRoot));
  contenedor.userData = {
    arma: id,
    boca: datos.boca,
    eyeccion: datos.eyeccion,
    mira: datos.mira,
    pose: datos.pose,
    manos: datos.manos,
  };

  const exporter = new GLTFExporter();
  const binario = await exporter.parseAsync(contenedor, { binary: true, onlyVisible: true });
  const buffer = Buffer.from(binario);
  const destino = path.join(salida, `${id}.glb`);
  fs.writeFileSync(destino, buffer);

  let triangulos = 0;
  let mallas = 0;
  contenedor.traverse((obj) => {
    if (!obj.isMesh) return;
    mallas++;
    triangulos += obj.geometry.getAttribute('position').count / 3;
  });
  console.log(`${id}.glb  ${(buffer.length / 1024).toFixed(0)} KB  mallas=${mallas}  triángulos=${Math.round(triangulos)}`);
}

for (const id of ARMAS) await exportarArma(id);
console.log(`GLB de armas generados en ${path.relative(raiz, salida)}`);
