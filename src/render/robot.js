import * as THREE from 'three';
import { texturaEtiqueta } from './texturas.js';

// Robot industrial con placas de blindaje, articulaciones hidráulicas y un
// fusil de servicio. Mantiene la silueta legible del juego (visor encendido,
// anillo en los pies y placa con el nombre), pero con muchas más piezas que
// antes: hombreras redondeadas, codos y rodillas con eje, manos, sensores,
// pistones y desgaste en los materiales.

function crearMateriales(color, acento) {
  const c = new THREE.Color(color);
  const oscuro = c.clone().multiplyScalar(0.52);
  return {
    color: new THREE.MeshStandardMaterial({
      color,
      roughness: 0.5,
      metalness: 0.34,
      emissive: c.clone().multiplyScalar(0.055),
    }),
    oscuro: new THREE.MeshStandardMaterial({
      color: oscuro,
      roughness: 0.58,
      metalness: 0.42,
    }),
    claro: new THREE.MeshStandardMaterial({
      color: 0xdfe4ea,
      roughness: 0.46,
      metalness: 0.22,
    }),
    metal: new THREE.MeshStandardMaterial({
      color: 0x9aa3af,
      roughness: 0.32,
      metalness: 0.9,
    }),
    junta: new THREE.MeshStandardMaterial({
      color: 0x1b1d24,
      roughness: 0.72,
      metalness: 0.55,
    }),
    goma: new THREE.MeshStandardMaterial({
      color: 0x0c0d11,
      roughness: 0.96,
      metalness: 0.06,
    }),
    acento: new THREE.MeshStandardMaterial({
      color: acento,
      emissive: acento,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.18,
    }),
    visor: new THREE.MeshBasicMaterial({ color: acento, toneMapped: false }),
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
  return pieza(new THREE.BoxGeometry(ancho, alto, fondo), material, padre, x, y, z);
}

function cilindro(radioArriba, radioAbajo, alto, segmentos, material, padre, x = 0, y = 0, z = 0) {
  return pieza(
    new THREE.CylinderGeometry(radioArriba, radioAbajo, alto, segmentos),
    material,
    padre,
    x,
    y,
    z
  );
}

function esfera(radio, material, padre, x = 0, y = 0, z = 0) {
  return pieza(new THREE.SphereGeometry(radio, 14, 10), material, padre, x, y, z);
}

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

  const mat = crearMateriales(color, acento);

  // --- Piernas: cadera, muslo, rodilla con eje, espinilla y bota ----------
  function crearPierna(lado) {
    const pierna = new THREE.Group();
    pierna.position.set(lado * 0.19, 0.98, 0);
    cuerpo.add(pierna);

    esfera(0.145, mat.junta, pierna, 0, 0, 0);
    caja(0.24, 0.32, 0.28, mat.color, pierna, 0, -0.2, 0);
    caja(0.2, 0.19, 0.06, mat.claro, pierna, 0, -0.18, 0.15);
    // Pistón hidráulico del muslo.
    cilindro(0.028, 0.028, 0.24, 6, mat.metal, pierna, lado * 0.12, -0.2, -0.08);

    const rodilla = new THREE.Group();
    rodilla.position.set(0, -0.4, 0.01);
    pierna.add(rodilla);

    const eje = cilindro(0.095, 0.095, 0.24, 10, mat.junta, rodilla, 0, 0, 0);
    eje.rotation.z = Math.PI / 2;
    caja(0.21, 0.33, 0.23, mat.color, rodilla, 0, -0.2, 0);
    caja(0.23, 0.13, 0.26, mat.claro, rodilla, 0, -0.35, 0.03);
    // Rodillera.
    caja(0.17, 0.12, 0.06, mat.acento, rodilla, 0, -0.1, 0.14);

    const pie = new THREE.Group();
    pie.position.set(0, -0.48, 0.04);
    rodilla.add(pie);
    caja(0.25, 0.15, 0.4, mat.goma, pie, 0, 0, 0);
    caja(0.23, 0.08, 0.16, mat.claro, pie, 0, 0.07, 0.14);
    caja(0.2, 0.04, 0.1, mat.acento, pie, 0, 0.02, 0.22);

    return { pierna, rodilla };
  }

  const { pierna: piernaIzq, rodilla: rodillaIzq } = crearPierna(-1);
  const { pierna: piernaDer, rodilla: rodillaDer } = crearPierna(1);

  // --- Cadera y torso -----------------------------------------------------
  caja(0.48, 0.2, 0.34, mat.oscuro, cuerpo, 0, 1.0, 0);
  caja(0.34, 0.1, 0.38, mat.claro, cuerpo, 0, 0.94, 0.01);
  caja(0.38, 0.12, 0.3, mat.junta, cuerpo, 0, 1.13, 0);

  const pecho = new THREE.Group();
  pecho.position.set(0, 1.42, 0);
  cuerpo.add(pecho);
  caja(0.62, 0.4, 0.4, mat.color, pecho, 0, 0, 0);
  caja(0.7, 0.18, 0.42, mat.oscuro, pecho, 0, 0.13, 0);
  caja(0.5, 0.26, 0.06, mat.claro, pecho, 0, -0.03, 0.22);
  caja(0.34, 0.12, 0.05, mat.junta, pecho, 0, -0.17, 0.22);
  const nucleo = caja(0.11, 0.11, 0.05, mat.acento, pecho, 0, 0.03, 0.26);
  // Rejillas laterales y remaches.
  for (const lado of [-1, 1]) {
    caja(0.12, 0.03, 0.03, mat.metal, pecho, lado * 0.2, -0.1, 0.23);
    caja(0.03, 0.3, 0.03, mat.metal, pecho, lado * 0.31, 0, 0.2);
  }

  // Mochila con disipadores.
  caja(0.5, 0.38, 0.2, mat.junta, cuerpo, 0, 1.4, -0.3);
  caja(0.42, 0.3, 0.05, mat.oscuro, cuerpo, 0, 1.4, -0.41);
  caja(0.3, 0.045, 0.02, mat.acento, cuerpo, 0, 1.48, -0.44);
  caja(0.3, 0.045, 0.02, mat.acento, cuerpo, 0, 1.32, -0.44);
  for (const lado of [-1, 1]) {
    const tanque = cilindro(0.05, 0.05, 0.22, 8, mat.metal, cuerpo, lado * 0.17, 1.17, -0.36);
    tanque.rotation.x = 0.1;
  }

  // --- Brazos: hombro, codo, antebrazo y mano ----------------------------
  function crearBrazo(lado) {
    const brazo = new THREE.Group();
    brazo.position.set(lado * 0.43, 1.56, 0);
    cuerpo.add(brazo);

    const hombro = esfera(0.16, mat.oscuro, brazo, 0, 0, 0);
    hombro.scale.set(1.15, 0.78, 1.05);
    caja(0.27, 0.08, 0.28, mat.claro, brazo, lado * 0.02, 0.07, 0);
    // Brazo superior blindado.
    caja(0.18, 0.28, 0.2, mat.junta, brazo, 0, -0.18, 0);
    caja(0.21, 0.22, 0.06, mat.color, brazo, 0, -0.16, 0.11);

    const codo = new THREE.Group();
    codo.position.set(0, -0.34, 0);
    brazo.add(codo);
    const eje = cilindro(0.08, 0.08, 0.2, 8, mat.junta, codo, 0, 0, 0);
    eje.rotation.z = Math.PI / 2;
    caja(0.16, 0.3, 0.18, mat.color, codo, 0, -0.18, 0);
    caja(0.19, 0.07, 0.21, mat.claro, codo, 0, -0.33, 0.02);
    cilindro(0.024, 0.024, 0.22, 6, mat.metal, codo, lado * 0.085, -0.18, -0.07);

    const mano = new THREE.Group();
    mano.position.set(0, -0.39, 0.02);
    codo.add(mano);
    caja(0.13, 0.12, 0.14, mat.junta, mano, 0, 0, 0);
    for (let i = -1; i <= 1; i++) {
      const dedo = caja(0.032, 0.09, 0.05, mat.metal, mano, i * 0.045, -0.02, 0.1);
      dedo.rotation.x = 0.35;
    }
    caja(0.045, 0.08, 0.05, mat.metal, mano, lado * 0.07, -0.02, 0.03);

    return { brazo, codo, mano };
  }

  const { brazo: brazoIzq, codo: codoIzq } = crearBrazo(-1);
  const { brazo: brazoDer, codo: codoDer } = crearBrazo(1);

  // --- Cabeza: cuello, casco, visor, sensores y antena --------------------
  cilindro(0.09, 0.1, 0.12, 10, mat.junta, cuerpo, 0, 1.66, 0);
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.84, 0);
  cuerpo.add(cabeza);
  caja(0.4, 0.32, 0.36, mat.color, cabeza, 0, 0, 0);
  caja(0.34, 0.08, 0.38, mat.oscuro, cabeza, 0, 0.16, -0.01);
  caja(0.32, 0.16, 0.05, mat.junta, cabeza, 0, -0.02, 0.19);
  caja(0.29, 0.075, 0.035, mat.visor, cabeza, 0, 0.024, 0.224);
  caja(0.16, 0.02, 0.02, mat.acento, cabeza, 0, 0.075, 0.21);
  caja(0.36, 0.055, 0.06, mat.claro, cabeza, 0, 0.12, 0.16);
  caja(0.08, 0.12, 0.08, mat.oscuro, cabeza, 0.22, 0.02, 0);
  caja(0.08, 0.12, 0.08, mat.oscuro, cabeza, -0.22, 0.02, 0);
  for (const lado of [-1, 1]) {
    const sensor = cilindro(0.055, 0.055, 0.1, 8, mat.metal, cabeza, lado * 0.225, 0.03, 0.1);
    sensor.rotation.z = Math.PI / 2;
    const lente = esfera(0.043, mat.acento, cabeza, lado * 0.28, 0.03, 0.1);
    lente.scale.set(0.7, 1, 1);
  }
  const antena = cilindro(0.014, 0.02, 0.3, 6, mat.metal, cabeza, 0.14, 0.25, -0.07);
  antena.rotation.z = -0.16;
  esfera(0.028, mat.acento, cabeza, 0.165, 0.4, -0.07);
  caja(0.2, 0.06, 0.05, mat.junta, cabeza, 0, -0.16, -0.16);

  // --- Fusil de servicio -------------------------------------------------
  let fusil = null;
  if (arma) {
    fusil = new THREE.Group();
    fusil.position.set(0.2, 1.16, 0.34);
    fusil.rotation.set(0, 0.06, 0);
    cuerpo.add(fusil);

    caja(0.13, 0.16, 0.56, mat.junta, fusil, 0, 0, 0);
    caja(0.1, 0.1, 0.34, mat.metal, fusil, 0, 0.012, 0.4);
    const canon = cilindro(0.027, 0.027, 0.26, 8, mat.metal, fusil, 0, 0.012, 0.68);
    canon.rotation.x = Math.PI / 2;
    caja(0.075, 0.16, 0.11, mat.oscuro, fusil, 0, -0.14, 0.02);
    caja(0.11, 0.1, 0.24, mat.claro, fusil, 0, 0.105, -0.04);
    caja(0.05, 0.05, 0.13, mat.acento, fusil, 0, 0.17, 0.06);
    caja(0.12, 0.14, 0.2, mat.color, fusil, 0, 0.02, -0.34);
    caja(0.03, 0.06, 0.1, mat.acento, fusil, 0.075, 0.02, 0.12);
    const boca = esfera(0.035, mat.acento, fusil, 0, 0.012, 0.82);
    boca.scale.z = 0.5;
  }

  // --- Anillo de energía en el suelo -------------------------------------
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

  // --- Placa con el nombre ----------------------------------------------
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
    rodillaIzq,
    rodillaDer,
    brazoIzq,
    brazoDer,
    codoIzq,
    codoDer,
    cabeza,
    nucleo,
    anillo,
    placa,
    fusil,
    tieneArma: !!arma,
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

  // Piernas: la rodilla acompaña al paso y la bota se mantiene plantada.
  u.piernaIzq.rotation.set(balanceo, 0, 0);
  u.piernaDer.rotation.set(-balanceo, 0, 0);
  u.rodillaIzq.rotation.x = -0.05 - Math.abs(balanceo) * 0.55;
  u.rodillaDer.rotation.x = -0.05 - Math.abs(balanceo) * 0.55;

  // Postura base: el arma se lleva a la altura del pecho; los brazos casi no
  // se separan de ella. Sin arma, los brazos acompañan la marcha.
  if (u.tieneArma) {
    // Las dos manos sujetan el fusil delante del pecho: el codo derecho va al
    // pistolete y el izquierdo cruza para sostener el guardamanos.
    u.brazoDer.rotation.set(-0.34 + paso * 0.035, 0, -0.2);
    u.brazoIzq.rotation.set(-0.52 - paso * 0.03, 0, 0.58);
    u.codoDer.rotation.set(1.12, 0, 0);
    u.codoIzq.rotation.set(1.32, 0, 0);
  } else {
    u.brazoDer.rotation.set(balanceo * 0.55, 0, 0.06);
    u.brazoIzq.rotation.set(-balanceo * 0.65, 0, -0.06);
    u.codoDer.rotation.set(0.08, 0, 0);
    u.codoIzq.rotation.set(0.08, 0, 0);
  }

  u.cuerpo.position.y = Math.abs(Math.sin(t * 9.5)) * rapido * 0.045;
  u.cuerpo.rotation.set(0, 0, Math.sin(t * 4.7) * 0.012);
  u.cabeza.rotation.y = Math.sin(t * 1.6) * 0.045;
  if (u.fusil) u.fusil.visible = !gesto;

  if (gesto === 'saludar') {
    u.brazoDer.rotation.set(0.15, 0, 2.05 + Math.sin(t * 12) * 0.28);
    u.brazoIzq.rotation.set(0.1, 0, -0.08);
    u.codoDer.rotation.set(0.1, 0, 0);
    u.codoIzq.rotation.set(0.1, 0, 0);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 5.5)) * 0.03;
    u.cuerpo.rotation.z = Math.sin(t * 5.5) * 0.03;
  } else if (gesto === 'celebrar') {
    const ritmo = Math.sin(t * 10);
    u.brazoDer.rotation.set(0.1, 0, 2.45 + ritmo * 0.16);
    u.brazoIzq.rotation.set(0.1, 0, -2.45 - ritmo * 0.16);
    u.codoDer.rotation.set(0, 0, 0);
    u.codoIzq.rotation.set(0, 0, 0);
    u.cuerpo.position.y = Math.abs(Math.sin(t * 7.5)) * 0.09;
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
    u.cuerpo.position.y = Math.abs(Math.sin(t * 8)) * 0.08;
    u.cuerpo.rotation.z = ritmo * 0.18;
    u.cuerpo.rotation.y = Math.sin(t * 4) * 0.22;
    u.brazoDer.rotation.set(-0.35 + contrario * 0.35, 0, 1.25 + ritmo * 0.65);
    u.brazoIzq.rotation.set(-0.35 - contrario * 0.35, 0, -1.25 + ritmo * 0.65);
    u.codoDer.rotation.set(0.25, 0, 0);
    u.codoIzq.rotation.set(0.25, 0, 0);
    u.piernaDer.rotation.set(Math.max(0, ritmo) * 0.28, 0, -ritmo * 0.14);
    u.piernaIzq.rotation.set(Math.max(0, -ritmo) * 0.28, 0, -ritmo * 0.14);
    u.rodillaDer.rotation.x = -0.2 - Math.max(0, ritmo) * 0.35;
    u.rodillaIzq.rotation.x = -0.2 - Math.max(0, -ritmo) * 0.35;
  }

  u.anillo.rotation.z = t * 0.8;
  u.anillo.material.opacity =
    (gesto ? 0.68 : 0.5) + (gesto === 'bailar' ? 0.2 : 0.16) * Math.sin(t * (gesto ? 6 : 3.2));
  u.nucleo.scale.setScalar(0.9 + 0.16 * Math.sin(t * 6));
  if (u.placa) u.placa.position.y = 2.42 + Math.sin(t * 2.6) * 0.05;
}
