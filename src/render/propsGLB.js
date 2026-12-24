import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Cargador caché de props GLB (Poly Haven CC0) para la ciudad. Devuelve la
// escena lista para clonar; si el archivo falta o falla, resuelve null y la
// ciudad conserva su versión procedural.

const cache = new Map();

export function cargarPropGLB(carpeta, archivo, { quitar = [], anisotropia = 8 } = {}) {
  const clave = `${carpeta}/${archivo}`;
  if (cache.has(clave)) return cache.get(clave);
  const ruta = import.meta.env.BASE_URL + 'modelos/' + carpeta + '/' + archivo;
  const promesa = new GLTFLoader()
    .loadAsync(ruta)
    .then((gltf) => {
      const raiz = gltf.scene;
      if (quitar.length) {
        const sobrantes = [];
        raiz.traverse((obj) => {
          if (quitar.some((patron) => patron.test(obj.name))) sobrantes.push(obj);
        });
        for (const obj of sobrantes) obj.removeFromParent();
      }
      raiz.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat) continue;
          mat.envMapIntensity = 0.9;
          for (const prop of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
            if (mat[prop]) mat[prop].anisotropy = anisotropia;
          }
          mat.needsUpdate = true;
        }
      });
      return raiz;
    })
    .catch((error) => {
      console.warn('No se pudo cargar el modelo GLB', clave, error);
      return null;
    });
  cache.set(clave, promesa);
  return promesa;
}

export function clonarProp(proto) {
  if (!proto) return null;
  return proto.clone(true);
}
