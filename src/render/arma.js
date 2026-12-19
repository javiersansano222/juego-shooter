import * as THREE from 'three';

// Fusil de asalto VK-7 en primera persona: escena aparte que se pinta encima
// del mundo para que el cañón no atraviese las paredes. Tiene piezas reales
// (receptor superior e inferior, raíl Picatinny, guardamanos con ranuras
// M-LOK, cañón con freno de boca, cargador curvo, culata regulable, mira
// holográfica, linterna y manos enguantadas), retroceso, fogonazo, humo y
// expulsión de casquillos.

function lienzo(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return { c, ctx: c.getContext('2d') };
}

function texturaAcero() {
  const { c, ctx } = lienzo(256, 256);
  ctx.fillStyle = '#4a505a';
  ctx.fillRect(0, 0, 256, 256);
  // Grano y vetas horizontales del pavonado.
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const l = 20 + Math.random() * 40;
    ctx.fillStyle = `rgba(${l},${l + 4},${l + 9},${0.05 + Math.random() * 0.12})`;
    ctx.fillRect(x, y, 1 + Math.random() * 12, 1);
  }
  // Rayones y desgaste en los bordes.
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 8 + Math.random() * 60;
    ctx.strokeStyle = Math.random() < 0.55
      ? `rgba(185,195,210,${0.04 + Math.random() * 0.1})`
      : `rgba(10,12,16,${0.08 + Math.random() * 0.16})`;
    ctx.lineWidth = 0.5 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 2);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  t.anisotropy = 4;
  return t;
}

function texturaPolimero() {
  const { c, ctx } = lienzo(128, 128);
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const l = 24 + Math.random() * 22;
    ctx.fillStyle = `rgba(${l},${l + 2},${l + 5},${0.16 + Math.random() * 0.18})`;
    ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillStyle = `rgba(150,160,175,${0.04 + Math.random() * 0.08})`;
    ctx.fillRect(x, y, 1 + Math.random() * 9, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 4;
  return t;
}

function texturaTejido() {
  const { c, ctx } = lienzo(128, 128);
  ctx.fillStyle = '#2f3538';
  ctx.fillRect(0, 0, 128, 128);
  // Trama de tejido táctico.
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = `rgba(8,10,12,${0.18 + (y % 8 === 0 ? 0.12 : 0)})`;
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = 'rgba(120,130,140,0.06)';
    ctx.fillRect(x, 0, 1, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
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
  // Llamaradas en cruz.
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

export function crearArma() {
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.01, 12);
  camara.position.set(0, 0, 0);

  // Tres luces con intención: clave cálida del atardecer, contraluz cian de
  // la estación y un rebote magenta que separa el arma del fondo oscuro.
  escena.add(new THREE.AmbientLight(0x9fb8d4, 1.45));
  const clave = new THREE.DirectionalLight(0xffe2bc, 4.4);
  clave.position.set(-1.6, 2.2, 1.4);
  escena.add(clave);
  const rim = new THREE.DirectionalLight(0x58e8ff, 2.9);
  rim.position.set(2, 0.6, -1.3);
  escena.add(rim);
  const magenta = new THREE.DirectionalLight(0xff5fa2, 1.35);
  magenta.position.set(0.4, -1.4, -1);
  escena.add(magenta);
  const relleno = new THREE.PointLight(0xffb070, 2.1, 3.5);
  relleno.position.set(-0.4, 0.2, 0.3);
  escena.add(relleno);
  const rimFrio = new THREE.PointLight(0x6fe8ff, 1.5, 3.2);
  rimFrio.position.set(0.55, 0.35, -0.95);
  escena.add(rimFrio);

  const raiz = new THREE.Group();
  // Encuadre más despejado: el arma baja y se aleja para dejar respirar el
  // centro de la pantalla sin perder presencia en el tercio inferior derecho.
  raiz.position.set(0.37, -0.31, -0.98);
  raiz.rotation.set(0.025, 0.22, -0.03);
  raiz.scale.setScalar(0.52);
  escena.add(raiz);

  const texAcero = texturaAcero();
  const texPolimero = texturaPolimero();
  const texTejido = texturaTejido();

  const matAcero = new THREE.MeshStandardMaterial({
    color: 0x9aa4b4,
    map: texAcero,
    roughness: 0.36,
    metalness: 0.86,
  });
  const matAceroClaro = new THREE.MeshStandardMaterial({
    color: 0xc4ccd8,
    map: texAcero,
    roughness: 0.28,
    metalness: 0.92,
  });
  const matAceroOscuro = new THREE.MeshStandardMaterial({
    color: 0x3d434d,
    map: texAcero,
    roughness: 0.44,
    metalness: 0.8,
  });
  const matPolimero = new THREE.MeshStandardMaterial({
    color: 0x2b2e35,
    map: texPolimero,
    roughness: 0.82,
    metalness: 0.08,
  });
  const matPolimeroTan = new THREE.MeshStandardMaterial({
    color: 0x5d5142,
    map: texPolimero,
    roughness: 0.86,
    metalness: 0.06,
  });
  const matGoma = new THREE.MeshStandardMaterial({
    color: 0x111216,
    roughness: 0.96,
    metalness: 0.02,
  });
  const matNaranja = new THREE.MeshStandardMaterial({
    color: 0xf07a3a,
    emissive: 0x8a320a,
    emissiveIntensity: 0.6,
    roughness: 0.42,
    metalness: 0.24,
  });
  const matCian = new THREE.MeshStandardMaterial({
    color: 0x8ffcff,
    emissive: 0x29e6ff,
    emissiveIntensity: 2.4,
    roughness: 0.2,
    metalness: 0.2,
  });
  const matRet = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
  const matLente = new THREE.MeshStandardMaterial({
    color: 0x69dff5,
    transparent: true,
    opacity: 0.2,
    roughness: 0.05,
    metalness: 0.9,
    emissive: 0x1a7a90,
    emissiveIntensity: 0.5,
    depthWrite: false,
  });
  const matGuante = new THREE.MeshStandardMaterial({
    color: 0x3a3d42,
    map: texTejido,
    roughness: 0.9,
    metalness: 0.04,
  });
  const matGuanteCuero = new THREE.MeshStandardMaterial({
    color: 0x202226,
    roughness: 0.78,
    metalness: 0.06,
  });
  const matManga = new THREE.MeshStandardMaterial({
    color: 0x3e453f,
    map: texTejido,
    roughness: 0.92,
    metalness: 0.03,
  });
  const matLatón = new THREE.MeshStandardMaterial({
    color: 0xc49a4a,
    roughness: 0.3,
    metalness: 0.9,
  });

  function malla(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, padre = raiz) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    padre.add(m);
    return m;
  }
  function caja(ancho, alto, fondo, material, x, y, z, rx = 0, ry = 0, rz = 0, padre = raiz) {
    return malla(new THREE.BoxGeometry(ancho, alto, fondo), material, x, y, z, rx, ry, rz, padre);
  }
  function cilindro(rArriba, rAbajo, alto, seg, material, x, y, z, rx = 0, ry = 0, rz = 0, padre = raiz) {
    return malla(
      new THREE.CylinderGeometry(rArriba, rAbajo, alto, seg),
      material,
      x,
      y,
      z,
      rx,
      ry,
      rz,
      padre
    );
  }

  // --- Receptor superior e inferior ---------------------------------------
  caja(0.15, 0.095, 0.36, matAcero, 0, 0.045, -0.02);
  caja(0.135, 0.095, 0.23, matAceroOscuro, 0, -0.04, 0.03);
  caja(0.128, 0.028, 0.3, matAceroClaro, 0, 0.1, -0.02);
  // Línea de energía del arma: guía visual del operativo en primera persona.
  caja(0.006, 0.012, 0.24, matCian, 0.076, 0.082, -0.04);
  caja(0.006, 0.012, 0.14, matCian, -0.076, 0.082, 0.0);
  caja(0.11, 0.03, 0.11, matAceroOscuro, 0, -0.095, 0.055);
  // Ventana de expulsión, portacerrojos y deflector.
  caja(0.006, 0.048, 0.095, matGoma, 0.078, 0.045, 0.015);
  caja(0.01, 0.03, 0.062, matAceroClaro, 0.082, 0.045, 0.026);
  caja(0.014, 0.018, 0.03, matAceroOscuro, 0.081, 0.072, 0.072, 0, 0, -0.35);
  // Ayudador de cierre y manivela de carga.
  cilindro(0.013, 0.013, 0.065, 8, matAceroOscuro, 0.072, 0.067, 0.15, Math.PI / 2);
  caja(0.09, 0.022, 0.045, matAceroOscuro, 0, 0.088, 0.195);
  caja(0.026, 0.028, 0.034, matAcero, 0.06, 0.088, 0.2);
  caja(0.026, 0.028, 0.034, matAcero, -0.06, 0.088, 0.2);
  // Selector de fuego, pasadores y botón del cargador.
  cilindro(0.019, 0.019, 0.02, 10, matAceroOscuro, -0.076, -0.03, 0.09, 0, 0, Math.PI / 2);
  caja(0.016, 0.014, 0.05, matAceroClaro, -0.083, -0.03, 0.062, 0.3);
  caja(0.01, 0.012, 0.01, matNaranja, -0.086, -0.006, 0.1);
  for (const [z, r] of [[-0.08, 0.012], [0.01, 0.014], [0.12, 0.011]]) {
    cilindro(r, r, 0.158, 8, matAceroClaro, 0, -0.012, z, 0, 0, Math.PI / 2);
  }
  cilindro(0.018, 0.018, 0.02, 8, matAceroOscuro, 0.074, -0.035, 0.11, 0, 0, Math.PI / 2);

  // --- Raíl Picatinny superior --------------------------------------------
  caja(0.062, 0.02, 0.5, matAceroOscuro, 0, 0.112, -0.1);
  for (let i = 0; i < 16; i++) {
    caja(0.068, 0.015, 0.018, matAcero, 0, 0.125, -0.33 + i * 0.032);
  }

  // --- Guardamanos con ranuras M-LOK, raíl inferior y bloque de gas -------
  caja(0.128, 0.118, 0.38, matPolimero, 0, 0.045, -0.39);
  caja(0.136, 0.028, 0.36, matAceroOscuro, 0, 0.066, -0.39);
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      caja(0.006, 0.026, 0.047, matGoma, lado * 0.066, 0.04, -0.25 - i * 0.055);
    }
  }
  for (let i = 0; i < 6; i++) {
    caja(0.065, 0.016, 0.022, matAcero, 0, 0.119, -0.235 - i * 0.05);
  }
  for (let i = 0; i < 4; i++) {
    caja(0.05, 0.015, 0.02, matAceroOscuro, 0, -0.028, -0.3 - i * 0.045);
  }
  caja(0.05, 0.055, 0.085, matPolimeroTan, 0, -0.075, -0.27, 0.2);
  // Bloque de gas, tubo y cañón.
  caja(0.078, 0.085, 0.05, matAceroOscuro, 0, 0.052, -0.67);
  cilindro(0.009, 0.009, 0.25, 6, matAceroClaro, 0, 0.108, -0.53, Math.PI / 2);
  cilindro(0.052, 0.052, 0.04, 10, matAceroOscuro, 0, 0.045, -0.595, Math.PI / 2);
  cilindro(0.02, 0.022, 0.34, 12, matAcero, 0, 0.045, -0.77, Math.PI / 2);
  // Freno de boca con puertos.
  cilindro(0.034, 0.032, 0.125, 12, matAceroOscuro, 0, 0.045, -0.985, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    caja(0.072, 0.014, 0.02, matGoma, 0, 0.045, -0.955 - i * 0.03);
  }
  caja(0.05, 0.012, 0.02, matAceroClaro, 0, 0.045, -1.05);
  // Linterna táctica en el lado derecho.
  caja(0.04, 0.045, 0.06, matAceroOscuro, 0.075, -0.005, -0.47);
  cilindro(0.025, 0.025, 0.12, 10, matAceroOscuro, 0.093, -0.01, -0.5, Math.PI / 2);
  cilindro(0.028, 0.028, 0.02, 10, matAcero, 0.093, -0.01, -0.57, Math.PI / 2);
  cilindro(0.021, 0.021, 0.006, 10, new THREE.MeshBasicMaterial({ color: 0xfff3cf, toneMapped: false }), 0.093, -0.01, -0.582, Math.PI / 2);

  // --- Cargador curvo ------------------------------------------------------
  const cargador = new THREE.Group();
  cargador.position.set(0, -0.06, 0.065);
  cargador.rotation.x = 0.08;
  raiz.add(cargador);
  for (let i = 0; i < 4; i++) {
    const tramo = caja(
      0.082,
      0.09,
      0.128,
      matPolimero,
      0,
      -0.05 - i * 0.078,
      -i * 0.018,
      0.06 * i,
      0,
      0,
      cargador
    );
    caja(0.086, 0.012, 0.132, matPolimeroTan, 0, -0.09 - i * 0.078, -i * 0.018, 0.06 * i, 0, 0, cargador);
    for (const lado of [-1, 1]) {
      caja(0.004, 0.06, 0.07, matGoma, lado * 0.043, -0.05 - i * 0.078, -i * 0.018, 0.06 * i, 0, 0, cargador);
    }
    void tramo;
  }
  caja(0.092, 0.022, 0.145, matAceroOscuro, 0, -0.36, -0.075, 0.2, 0, 0, cargador);

  // --- Empuñadura, guardamonte y disparador --------------------------------
  const empune = new THREE.Group();
  empune.position.set(0, -0.1, 0.17);
  empune.rotation.x = -0.3;
  raiz.add(empune);
  caja(0.07, 0.19, 0.085, matPolimero, 0, -0.09, 0, 0, 0, 0, empune);
  for (let i = 0; i < 3; i++) {
    caja(0.016, 0.018, 0.088, matGoma, 0, -0.03 - i * 0.045, -0.033, 0, 0, 0, empune);
  }
  caja(0.074, 0.02, 0.09, matAceroOscuro, 0, -0.185, 0, 0, 0, 0, empune);
  caja(0.018, 0.05, 0.018, matAceroOscuro, 0, -0.11, 0.02);
  caja(0.018, 0.014, 0.105, matAceroOscuro, 0, -0.14, -0.025);
  caja(0.018, 0.045, 0.018, matAceroOscuro, 0, -0.115, -0.07);
  caja(0.014, 0.05, 0.02, matAceroClaro, 0, -0.108, -0.015, 0.25);

  // --- Culata regulable ----------------------------------------------------
  cilindro(0.028, 0.028, 0.3, 10, matAceroOscuro, 0, 0.045, 0.3, Math.PI / 2);
  const culata = new THREE.Group();
  culata.position.set(0, 0, 0.44);
  raiz.add(culata);
  caja(0.098, 0.14, 0.22, matPolimero, 0, 0.015, 0.02, 0, 0, 0, culata);
  caja(0.082, 0.045, 0.21, matPolimeroTan, 0, 0.095, 0.02, 0, 0, 0, culata);
  caja(0.108, 0.165, 0.035, matGoma, 0, 0.01, 0.14, 0, 0, 0, culata);
  caja(0.03, 0.018, 0.08, matAcero, 0.058, -0.015, 0.02, 0, 0, 0, culata);
  caja(0.065, 0.06, 0.02, matGoma, 0, 0.01, -0.09, 0, 0, 0, culata);
  cilindro(0.018, 0.018, 0.02, 8, matAceroClaro, -0.056, 0.05, 0.02, 0, 0, Math.PI / 2, culata);

  // --- Miras: alza y punto plegables + holográfica -------------------------
  caja(0.07, 0.022, 0.05, matAceroOscuro, 0, 0.14, 0.17);
  caja(0.018, 0.06, 0.018, matAceroOscuro, 0, 0.18, 0.16);
  caja(0.018, 0.06, 0.018, matAceroOscuro, 0, 0.18, 0.18);
  caja(0.075, 0.022, 0.05, matAceroOscuro, 0, 0.14, -0.54);
  caja(0.016, 0.058, 0.02, matAceroOscuro, -0.024, 0.18, -0.54);
  caja(0.016, 0.058, 0.02, matAceroOscuro, 0.024, 0.18, -0.54);
  caja(0.007, 0.04, 0.01, matAceroClaro, 0, 0.172, -0.54);

  const holo = new THREE.Group();
  holo.position.set(0, 0.14, -0.03);
  raiz.add(holo);
  caja(0.086, 0.04, 0.11, matAceroOscuro, 0, 0.015, 0, 0, 0, 0, holo);
  caja(0.08, 0.028, 0.03, matAceroOscuro, 0, 0.045, 0.045, 0, 0, 0, holo);
  caja(0.016, 0.09, 0.055, matAcero, -0.044, 0.09, -0.02, 0, 0, 0, holo);
  caja(0.016, 0.09, 0.055, matAcero, 0.044, 0.09, -0.02, 0, 0, 0, holo);
  caja(0.104, 0.018, 0.055, matAcero, 0, 0.14, -0.02, 0, 0, 0, holo);
  caja(0.02, 0.022, 0.022, matAceroClaro, 0.058, 0.038, 0.015, 0, 0, 0, holo);
  const lente = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.075), matLente);
  lente.position.set(0, 0.095, 0.012);
  holo.add(lente);
  const retIC = new THREE.TorusGeometry(0.013, 0.0018, 6, 18);
  const ret = new THREE.Mesh(retIC, matRet);
  ret.position.set(0, 0.095, 0.014);
  holo.add(ret);
  const puntoRet = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 6, 4), matRet);
  puntoRet.position.set(0, 0.095, 0.015);
  holo.add(puntoRet);
  // Centro de la lente en coordenadas locales de la raíz (para la pose de mira).
  const miraLocalY = 0.14 + 0.095;
  const miraLocalZ = -0.03 + 0.014;

  // --- Manos enguantadas y antebrazos -------------------------------------
  const manoDer = new THREE.Group();
  manoDer.position.set(0.005, -0.1, 0.18);
  manoDer.rotation.set(-0.3, 0, 0);
  raiz.add(manoDer);
  caja(0.092, 0.105, 0.095, matGuante, 0.022, -0.07, 0.015, 0, 0, -0.08, manoDer);
  caja(0.025, 0.05, 0.085, matGuanteCuero, -0.035, -0.055, -0.02, 0, 0, 0.25, manoDer);
  for (let i = 0; i < 4; i++) {
    caja(0.085, 0.024, 0.062, matGuante, -0.015, -0.025 - i * 0.027, -0.046, 0.2, 0, 0, manoDer);
    caja(0.02, 0.023, 0.04, matGuanteCuero, 0.03, -0.025 - i * 0.027, -0.078, 0.5, 0, 0, manoDer);
  }
  const antebrazoDer = new THREE.Group();
  antebrazoDer.position.set(0.12, -0.34, 0.34);
  antebrazoDer.rotation.set(0.55, 0.18, 0.1);
  raiz.add(antebrazoDer);
  cilindro(0.075, 0.085, 0.44, 10, matManga, 0, -0.2, 0, 0, 0, 0, antebrazoDer);
  cilindro(0.08, 0.08, 0.07, 10, matGuanteCuero, 0, 0.01, 0, 0, 0, 0, antebrazoDer);
  // Implante de muñeca del operativo (el jugador también lleva uno).
  caja(0.035, 0.012, 0.075, matAceroOscuro, -0.055, -0.03, 0.025, 0, 0.12, 0, antebrazoDer);
  caja(0.02, 0.008, 0.035, matCian, -0.061, -0.03, 0.025, 0, 0.12, 0, antebrazoDer);

  const manoIzq = new THREE.Group();
  manoIzq.position.set(0.005, -0.035, -0.37);
  manoIzq.rotation.set(0.12, 0, 0.08);
  raiz.add(manoIzq);
  caja(0.095, 0.04, 0.13, matGuante, 0, -0.06, 0, 0, 0, 0, manoIzq);
  for (let i = 0; i < 4; i++) {
    caja(0.06, 0.036, 0.025, matGuante, 0.02, 0.005, -0.048 + i * 0.031, 0, 0, 0.15, manoIzq);
    caja(0.022, 0.036, 0.025, matGuanteCuero, -0.02, 0.012, -0.048 + i * 0.031, 0, 0, -0.25, manoIzq);
  }
  caja(0.03, 0.045, 0.06, matGuanteCuero, -0.06, -0.02, 0.015, 0, 0, 0.35, manoIzq);
  const antebrazoIzq = new THREE.Group();
  antebrazoIzq.position.set(-0.13, -0.25, -0.04);
  antebrazoIzq.rotation.set(0.32, -0.1, -0.35);
  raiz.add(antebrazoIzq);
  cilindro(0.07, 0.082, 0.44, 10, matManga, 0, -0.19, 0.02, 0, 0, 0, antebrazoIzq);
  cilindro(0.075, 0.075, 0.065, 10, matGuanteCuero, 0, 0.045, 0, 0, 0, 0, antebrazoIzq);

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
  fogon.position.set(0, 0.045, -1.09);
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
  fogonNucleo.position.set(0, 0.045, -1.075);
  fogonNucleo.scale.set(0.22, 0.22, 1);
  fogonNucleo.visible = false;
  raiz.add(fogonNucleo);

  const luzFogon = new THREE.PointLight(0xffb347, 0, 4.5);
  luzFogon.position.set(0, 0.08, -1.0);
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

  const geoCasquillo = new THREE.CylinderGeometry(0.011, 0.011, 0.034, 8);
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
  const _tmp2 = new THREE.Vector3();
  let t = 0;
  let retroceso = 0;
  let retrocesoYaw = 0;
  let fogonTiempo = 0;
  let visible = false;
  let mira = 0;
  const base = raiz.position.clone();
  const baseRot = raiz.rotation.clone();
  const ESCALA_BASE = 0.52;
  const ESCALA_MIRA = 0.48;
  // Pose de mira: el centro de la lente holográfica queda en el centro exacto
  // de la pantalla, alineado con la retícula del HUD.
  const POSE_MIRA = new THREE.Vector3(0, -ESCALA_MIRA * miraLocalY, -1.02);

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

    // Humo y casquillo salen de la ventana de expulsión / boca del cañón.
    raiz.updateMatrixWorld(true);
    _tmp.set(0.02, 0.07, -1.06);
    raiz.localToWorld(_tmp);
    humo(_tmp.x, _tmp.y, _tmp.z);
    _tmp.set(0.088, 0.055, 0.02);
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

  function actualizar(dt, { velocidad = 0, enSuelo = true, apuntando = false } = {}) {
    if (!visible) return;
    t += dt;
    retroceso = Math.max(0, retroceso - dt * 7.2);
    retrocesoYaw += (0 - retrocesoYaw) * Math.min(1, dt * 14);
    fogonTiempo = Math.max(0, fogonTiempo - dt);
    mira += ((apuntando ? 1 : 0) - mira) * Math.min(1, dt * 13);

    const rapido = Math.min(1, velocidad / 7) * (1 - mira * 0.86);
    const bobX = Math.sin(t * 10.5) * 0.013 * rapido;
    const bobY = Math.abs(Math.cos(t * 10.5)) * (enSuelo ? 0.015 : 0.004) * rapido;
    const respiraX = Math.sin(t * 1.25) * 0.0035 * (1 - mira * 0.8);
    const respiraY = Math.sin(t * 1.7) * 0.0038 * (1 - mira * 0.8);
    const empuje = retroceso * (1 - mira * 0.58);

    raiz.position.set(
      base.x + (POSE_MIRA.x - base.x) * mira + bobX + respiraX,
      base.y + (POSE_MIRA.y - base.y) * mira + bobY + respiraY - empuje * 0.012,
      base.z + (POSE_MIRA.z - base.z) * mira + empuje * 0.085
    );
    raiz.rotation.set(
      baseRot.x * (1 - mira) + empuje * 0.12,
      baseRot.y * (1 - mira) - bobX * 0.55 + retrocesoYaw * (1 - mira * 0.4),
      baseRot.z * (1 - mira) + bobX * 0.9 + empuje * 0.018
    );
    raiz.scale.setScalar(ESCALA_BASE + (ESCALA_MIRA - ESCALA_BASE) * mira);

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
    void _tmp2;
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

  return {
    actualizar,
    disparar,
    render,
    redimensionar,
    mostrar(valor) { visible = !!valor; },
    get visible() { return visible; },
    get retroceso() { return retroceso; },
    get fogonazo() { return fogonTiempo > 0 ? fogonTiempo / 0.055 : 0; },
    ponerAcento(color) {
      if (color == null) return;
      matCian.color.setHex(color);
      matCian.emissive.setHex(color);
      matRet.color.setHex(color);
    },
  };
}
