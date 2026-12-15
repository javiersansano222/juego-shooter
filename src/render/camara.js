import * as THREE from 'three';

// Cámara orbital con el ratón (sesión 1). En la sesión 2 la sustituye
// la cámara en primera persona con pointer lock.
export function crearCamaraRaton(camara, dom) {
  let theta = Math.PI / 4;   // ángulo horizontal
  let phi = 1.05;            // ángulo vertical (desde arriba)
  let radio = 22;
  let arrastrando = false;
  let ultimoX = 0;
  let ultimoY = 0;

  const objetivo = new THREE.Vector3(0, 2.5, 0);

  dom.addEventListener('pointerdown', (e) => {
    arrastrando = true;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
    dom.setPointerCapture(e.pointerId);
  });
  dom.addEventListener('pointerup', () => { arrastrando = false; });
  dom.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    theta -= (e.clientX - ultimoX) * 0.005;
    phi -= (e.clientY - ultimoY) * 0.005;
    phi = Math.max(0.15, Math.min(1.45, phi));
    ultimoX = e.clientX;
    ultimoY = e.clientY;
  });
  dom.addEventListener('wheel', (e) => {
    e.preventDefault();
    radio = Math.max(8, Math.min(70, radio + e.deltaY * 0.02));
  }, { passive: false });

  function aplicar() {
    camara.position.set(
      objetivo.x + radio * Math.sin(phi) * Math.sin(theta),
      objetivo.y + radio * Math.cos(phi),
      objetivo.z + radio * Math.sin(phi) * Math.cos(theta)
    );
    camara.lookAt(objetivo);
  }

  aplicar();
  return { aplicar };
}
