import * as THREE from 'three';
import { texturaEtiqueta } from './texturas.js';

// Robot dibujado con piezas simples: silueta clara, visor encendido, anillo en
// los pies y una placa con el nombre. Se reutiliza para bots, remotos y la
// figura de la pantalla de título.
export function crearRobot({
  color = 0x2ec4d6,
  acento = 0xffd166,
  nombre = null,
  etiqueta = false,
  escala = 1,
  arma = true,
} = {}) {
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);

  const matColor = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.46,
    metalness: 0.32,
    emissive: new THREE.Color(color).multiplyScalar(0.18),
  });
  const matClaro = new THREE.MeshStandardMaterial({
    color: 0xf2f0ea,
    roughness: 0.52,
    metalness: 0.16,
  });
  const matOscuro = new THREE.MeshStandardMaterial({
    color: 0x242238,
    roughness: 0.62,
    metalness: 0.42,
  });
  const matAcento = new THREE.MeshStandardMaterial({
    color: acento,
    emissive: acento,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.2,
  });
  const matVisor = new THREE.MeshBasicMaterial({ color: acento });

  function caja(ancho, alto, fondo, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Piernas con pivote en la cadera para poder animarlas.
  function crearPierna(lado) {
    const pierna = new THREE.Group();
    pierna.position.set(lado * 0.19, 0.94, 0);
    pierna.add(caja(0.25, 0.4, 0.28, matColor, 0, -0.2, 0));
    pierna.add(caja(0.2, 0.38, 0.23, matOscuro, 0, -0.57, 0.01));
    pierna.add(caja(0.27, 0.18, 0.38, matClaro, 0, -0.82, 0.07));
    pierna.add(caja(0.21, 0.1, 0.22, matAcento, 0, -0.68, 0.13));
    return pierna;
  }

  const piernaIzq = crearPierna(-1);
  const piernaDer = crearPierna(1);
  cuerpo.add(piernaIzq, piernaDer);

  // Cadera y torso.
  cuerpo.add(caja(0.58, 0.22, 0.34, matOscuro, 0, 0.92, 0));
  cuerpo.add(caja(0.74, 0.6, 0.46, matColor, 0, 1.28, 0));
  cuerpo.add(caja(0.56, 0.3, 0.1, matClaro, 0, 1.33, 0.27));
  const nucleo = caja(0.14, 0.14, 0.08, matAcento, 0, 1.33, 0.33);
  nucleo.material = matAcento;
  cuerpo.add(nucleo);

  // Hombreras y brazos.
  function crearBrazo(lado) {
    const brazo = new THREE.Group();
    brazo.position.set(lado * 0.49, 1.47, 0);
    brazo.add(caja(0.3, 0.22, 0.34, matClaro, lado * 0.02, 0.02, 0));
    brazo.add(caja(0.19, 0.38, 0.22, matColor, 0, -0.22, 0));
    brazo.add(caja(0.17, 0.3, 0.2, matOscuro, 0, -0.52, 0.02));
    brazo.add(caja(0.2, 0.17, 0.22, matClaro, 0, -0.72, 0.03));
    return brazo;
  }

  const brazoIzq = crearBrazo(-1);
  const brazoDer = crearBrazo(1);
  cuerpo.add(brazoIzq, brazoDer);

  if (arma) {
    const fusil = new THREE.Group();
    fusil.position.set(0.34, 1.12, 0.28);
    fusil.rotation.set(-0.08, 0.12, 0);
    fusil.add(caja(0.16, 0.18, 0.72, matOscuro, 0, 0, 0.1));
    fusil.add(caja(0.1, 0.1, 0.34, matClaro, 0, 0.01, 0.58));
    fusil.add(caja(0.12, 0.3, 0.14, matColor, 0, -0.2, 0.06));
    fusil.add(caja(0.08, 0.08, 0.16, matAcento, 0, 0.11, 0.18));
    cuerpo.add(fusil);
  }

  // Cabeza, visor y antena.
  cuerpo.add(caja(0.46, 0.38, 0.42, matColor, 0, 1.79, 0));
  cuerpo.add(caja(0.34, 0.11, 0.07, matVisor, 0, 1.81, 0.23));
  cuerpo.add(caja(0.1, 0.14, 0.16, matOscuro, 0.28, 1.8, 0));
  cuerpo.add(caja(0.1, 0.14, 0.16, matOscuro, -0.28, 1.8, 0));
  const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 5), matAcento);
  antena.position.set(0.14, 2.12, -0.08);
  antena.rotation.z = -0.18;
  cuerpo.add(antena);

  // Mochila con dos respiraderos encendidos.
  cuerpo.add(caja(0.5, 0.42, 0.2, matOscuro, 0, 1.3, -0.32));
  cuerpo.add(caja(0.3, 0.08, 0.04, matAcento, 0, 1.38, -0.44));
  cuerpo.add(caja(0.3, 0.08, 0.04, matAcento, 0, 1.22, -0.44));

  // Anillo de energía en el suelo: ayuda a leer la posición del rival.
  const anillo = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.035, 6, 28),
    new THREE.MeshBasicMaterial({
      color: acento,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.y = 0.025;
  grupo.add(anillo);

  let placa = null;
  if (etiqueta && nombre) {
    const tex = texturaEtiqueta(nombre, '#' + new THREE.Color(acento).getHexString());
    placa = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    placa.position.set(0, 2.42, 0);
    placa.scale.set(2.7, 0.68, 1);
    grupo.add(placa);
  }

  grupo.scale.setScalar(escala);
  grupo.userData = {
    cuerpo,
    piernaIzq,
    piernaDer,
    brazoIzq,
    brazoDer,
    nucleo,
    anillo,
    placa,
    baseY: 0,
    t: Math.random() * 10,
  };

  return grupo;
}

export function animarRobot(grupo, dt, velocidad = 0, gesto = null) {
  const u = grupo.userData;
  if (!u || !u.cuerpo) return;
  u.t += dt;
  const t = u.t;
  const rapido = Math.min(1, Math.max(0, velocidad / 6));
  const paso = Math.sin(t * 9.5);
  const balanceo = paso * (0.18 + rapido * 0.5);

  // Base: caminar / respirar. Se reinician los ejes que usan los gestos.
  u.piernaIzq.rotation.set(balanceo, 0, 0);
  u.piernaDer.rotation.set(-balanceo, 0, 0);
  u.brazoIzq.rotation.set(-balanceo * 0.65, 0, 0);
  u.brazoDer.rotation.set(balanceo * 0.55, 0, 0);
  u.cuerpo.position.y = Math.abs(Math.sin(t * 9.5)) * rapido * 0.045;
  u.cuerpo.rotation.set(0, 0, Math.sin(t * 4.7) * 0.012);

  if (gesto === 'saludar') {
    // Mano derecha arriba, saludando.
    u.brazoDer.rotation.set(0.15, 0, 2.05 + Math.sin(t * 12) * 0.28);
    u.brazoIzq.rotation.set(0.1, 0, -0.08);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 5.5)) * 0.03;
    u.cuerpo.rotation.z = Math.sin(t * 5.5) * 0.03;
  } else if (gesto === 'celebrar') {
    // Dos brazos arriba y saltitos.
    const ritmo = Math.sin(t * 10);
    u.brazoDer.rotation.set(0.1, 0, 2.45 + ritmo * 0.16);
    u.brazoIzq.rotation.set(0.1, 0, -2.45 - ritmo * 0.16);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 7.5)) * 0.09;
    u.cuerpo.rotation.z = ritmo * 0.06;
  } else if (gesto === 'provocar') {
    // Inclinado hacia delante, señalando.
    u.brazoDer.rotation.set(-1.35 + Math.sin(t * 9) * 0.12, 0.1, 0.12);
    u.brazoIzq.rotation.set(0.35, 0, -0.16);
    u.cuerpo.rotation.x = 0.14;
    u.cuerpo.position.y = 0.02;
  } else if (gesto === 'bailar') {
    // Baile con cadera, brazos alternos y piernas.
    const ritmo = Math.sin(t * 8);
    const contrario = Math.sin(t * 8 + Math.PI / 2);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 8)) * 0.08;
    u.cuerpo.rotation.z = ritmo * 0.18;
    u.cuerpo.rotation.y = Math.sin(t * 4) * 0.22;
    u.brazoDer.rotation.set(-0.35 + contrario * 0.35, 0, 1.25 + ritmo * 0.65);
    u.brazoIzq.rotation.set(-0.35 - contrario * 0.35, 0, -1.25 + ritmo * 0.65);
    u.piernaDer.rotation.set(Math.max(0, ritmo) * 0.28, 0, -ritmo * 0.14);
    u.piernaIzq.rotation.set(Math.max(0, -ritmo) * 0.28, 0, -ritmo * 0.14);
  }

  u.anillo.rotation.z = t * 0.8;
  u.anillo.material.opacity =
    (gesto ? 0.68 : 0.5) + (gesto === 'bailar' ? 0.2 : 0.16) * Math.sin(t * (gesto ? 6 : 3.2));
  u.nucleo.scale.setScalar(0.9 + 0.16 * Math.sin(t * 6));
  if (u.placa) u.placa.position.y = 2.42 + Math.sin(t * 2.6) * 0.05;
}
