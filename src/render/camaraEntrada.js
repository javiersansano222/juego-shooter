import * as THREE from 'three';

// Plano de presentación de la entrada: un movimiento corto y suave sobre el
// escenario. No toca la lógica; main.js lo aplica mientras la entrada está
// activa y devuelve la cámara a la vista del jugador al terminar.
const suavizar = (t) => t * t * (3 - 2 * t);

export function crearCamaraEntrada(camara) {
  const desde = new THREE.Vector3();
  const hasta = new THREE.Vector3();
  const miraDesde = new THREE.Vector3();
  const miraHasta = new THREE.Vector3();
  const miraActual = new THREE.Vector3();
  let lista = false;

  function configurar({ tipo = 'campana', mision = 'm1', aparicion = null } = {}) {
    if (tipo === 'red') {
      const x = Number(aparicion?.x) || 0;
      const z = Number(aparicion?.z) || 0;
      const sx = x === 0 ? 1 : Math.sign(x);
      const sz = z === 0 ? 1 : Math.sign(z);
      // Empieza alto y fuera de la plaza; termina sobre la calle de aparición.
      desde.set(x + sx * 26, 34, z + sz * 26);
      hasta.set(x * 0.42 + (x === 0 ? 7 : 0), 11.5, z * 0.52 + (z === 0 ? 9 : 0));
      miraDesde.set(0, 4, 0);
      miraHasta.set(0, 3, 0);
    } else {
      // La arena se recorre de la plataforma de inicio hacia el pozo final.
      desde.set(26, 18, 35);
      hasta.set(9, 9.5, 14);
      miraDesde.set(0, 4, -2);
      miraHasta.set(0, mision === 'm1' ? 5.5 : 3.5, mision === 'm1' ? -22 : 4);
    }
    lista = true;
  }

  function aplicar(progreso, tiempo = 0) {
    if (!lista) return;
    const p = suavizar(Math.min(1, Math.max(0, progreso)));
    camara.position.lerpVectors(desde, hasta, p);
    camara.position.x += Math.sin(tiempo * 0.7) * 0.16;
    camara.position.y += Math.sin(tiempo * 1.05) * 0.07;
    miraActual.lerpVectors(miraDesde, miraHasta, p);
    camara.lookAt(miraActual);
  }

  return { configurar, aplicar };
}
