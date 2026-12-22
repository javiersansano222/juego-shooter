import * as THREE from 'three';

// Oclusión ambiental de contacto: manchas suaves bajo vehículos, contenedores,
// mobiliario y al pie de las fachadas. Es un sustituto barato de SSAO (un solo
// lote instanciado, sin postprocesado extra) que asienta los objetos al suelo.

let texturaContacto = null;

function obtenerTextura() {
  if (texturaContacto) return texturaContacto;
  const n = 64;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, n, n);
  const g = ctx.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.92)');
  g.addColorStop(0.42, 'rgba(0,0,0,0.74)');
  g.addColorStop(0.72, 'rgba(0,0,0,0.34)');
  g.addColorStop(0.9, 'rgba(0,0,0,0.1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);
  texturaContacto = new THREE.CanvasTexture(c);
  texturaContacto.colorSpace = THREE.NoColorSpace;
  return texturaContacto;
}

export function crearManchasAO(manchas, { opacidad = 0.72, y = 0.012 } = {}) {
  if (!manchas.length) return null;
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: obtenerTextura(),
    color: 0x05060a,
    transparent: true,
    opacity: opacidad,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const lote = new THREE.InstancedMesh(geo, mat, manchas.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const esc = new THREE.Vector3();
  manchas.forEach((mancha, i) => {
    pos.set(mancha.x, mancha.y ?? y, mancha.z);
    q.setFromAxisAngle(up, mancha.giro ?? 0);
    esc.set(mancha.ancho, 1, mancha.fondo);
    m.compose(pos, q, esc);
    lote.setMatrixAt(i, m);
  });
  lote.instanceMatrix.needsUpdate = true;
  lote.frustumCulled = false;
  lote.renderOrder = 1;
  return lote;
}
