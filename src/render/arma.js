import * as THREE from 'three';
import { texturaGlow } from './texturas.js';

// Arma en primera persona: escena aparte que se pinta encima del mundo para que
// el cañón no atraviese las paredes. Tiene retroceso, balanceo y fogonazo.
export function crearArma() {
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.01, 12);
  camara.position.set(0, 0, 0);

  escena.add(new THREE.AmbientLight(0xbfe8ff, 2.2));
  const clave = new THREE.DirectionalLight(0xffe0b8, 3.6);
  clave.position.set(-1.4, 2, 1.6);
  escena.add(clave);
  const rim = new THREE.DirectionalLight(0x58e8ff, 2.2);
  rim.position.set(2, 0.4, -1.2);
  escena.add(rim);
  const magenta = new THREE.DirectionalLight(0xff5fa2, 1.2);
  magenta.position.set(0.4, -1.4, -1);
  escena.add(magenta);

  const raiz = new THREE.Group();
  raiz.position.set(0.34, -0.29, -0.8);
  raiz.rotation.set(0.035, 0.27, -0.045);
  raiz.scale.setScalar(0.6);
  escena.add(raiz);

  const matBlanco = new THREE.MeshStandardMaterial({
    color: 0xf4eee2,
    roughness: 0.34,
    metalness: 0.5,
  });
  const matGris = new THREE.MeshStandardMaterial({
    color: 0x59607a,
    roughness: 0.42,
    metalness: 0.65,
  });
  const matOscuro = new THREE.MeshStandardMaterial({
    color: 0x22213a,
    roughness: 0.55,
    metalness: 0.5,
  });
  const matNaranja = new THREE.MeshStandardMaterial({
    color: 0xff7a45,
    emissive: 0xff5a2a,
    emissiveIntensity: 0.5,
    roughness: 0.38,
    metalness: 0.25,
  });
  const matCian = new THREE.MeshStandardMaterial({
    color: 0x8ffcff,
    emissive: 0x29e6ff,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.2,
  });
  const matGuante = new THREE.MeshStandardMaterial({
    color: 0xd9905f,
    roughness: 0.72,
    metalness: 0.05,
  });
  const matManga = new THREE.MeshStandardMaterial({
    color: 0x2b3150,
    roughness: 0.8,
    metalness: 0.1,
  });

  function caja(ancho, alto, fondo, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), material);
    m.position.set(x, y, z);
    return m;
  }

  // Cuerpo principal del rifle.
  raiz.add(caja(0.2, 0.2, 0.66, matBlanco, 0, 0, 0));
  raiz.add(caja(0.145, 0.075, 0.54, matOscuro, 0, 0.135, -0.015));
  raiz.add(caja(0.09, 0.09, 0.32, matGris, 0, 0.045, -0.46));
  raiz.add(caja(0.215, 0.07, 0.3, matNaranja, 0, -0.11, 0.08));
  raiz.add(caja(0.16, 0.24, 0.22, matOscuro, 0, -0.17, 0.08));
  raiz.add(caja(0.14, 0.25, 0.18, matGris, 0, -0.22, -0.14));
  raiz.add(caja(0.18, 0.16, 0.26, matOscuro, 0, -0.02, 0.4));
  raiz.add(caja(0.13, 0.06, 0.18, matCian, 0.103, 0.09, -0.02));
  raiz.add(caja(0.13, 0.06, 0.18, matCian, -0.103, 0.09, -0.02));
  raiz.add(caja(0.025, 0.1, 0.34, matNaranja, -0.112, -0.06, -0.16));
  raiz.add(caja(0.02, 0.03, 0.4, matCian, -0.115, 0.045, -0.22));
  raiz.add(caja(0.02, 0.02, 0.3, matCian, 0.115, 0.045, -0.22));

  const canon = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.56, 10), matGris);
  canon.rotation.x = Math.PI / 2;
  canon.position.set(0, 0.025, -0.66);
  raiz.add(canon);

  const boca = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 10), matNaranja);
  boca.rotation.x = Math.PI / 2;
  boca.position.set(0, 0.025, -0.95);
  raiz.add(boca);

  // Mira holográfica compacta.
  raiz.add(caja(0.12, 0.07, 0.11, matOscuro, 0, 0.19, 0.03));
  raiz.add(caja(0.07, 0.035, 0.055, matCian, 0, 0.2, 0.065));
  raiz.add(caja(0.045, 0.08, 0.045, matNaranja, 0, 0.14, -0.02));

  // Manos enguantadas.
  const manoDer = new THREE.Group();
  manoDer.position.set(-0.02, -0.17, 0.16);
  manoDer.rotation.set(0.22, 0, -0.1);
  manoDer.add(caja(0.16, 0.2, 0.16, matGuante, 0, 0, 0));
  manoDer.add(caja(0.17, 0.09, 0.17, matManga, 0, -0.13, 0.02));
  raiz.add(manoDer);

  const manoIzq = new THREE.Group();
  manoIzq.position.set(-0.06, -0.09, -0.34);
  manoIzq.rotation.set(-0.18, 0, 0.2);
  manoIzq.scale.setScalar(1.15);
  manoIzq.add(caja(0.18, 0.17, 0.2, matGuante, 0, 0, 0));
  manoIzq.add(caja(0.16, 0.09, 0.18, matManga, 0.01, -0.12, 0.08));
  raiz.add(manoIzq);

  const antebrazoDer = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.46), matManga);
  antebrazoDer.position.set(0.07, -0.33, 0.36);
  antebrazoDer.rotation.set(0.42, 0, -0.16);
  raiz.add(antebrazoDer);

  const antebrazoIzq = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.44), matManga);
  antebrazoIzq.position.set(-0.12, -0.3, 0.26);
  antebrazoIzq.rotation.set(0.38, 0, 0.24);
  raiz.add(antebrazoIzq);

  // Fogonazo.
  const texturaFogon = texturaGlow('rgba(255,244,190,1)', 'rgba(255,110,30,0)');
  const fogon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texturaFogon,
      color: 0xffc46b,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
  fogon.position.set(0, 0.025, -1.02);
  fogon.scale.set(0.58, 0.58, 1);
  fogon.visible = false;
  raiz.add(fogon);

  const luzFogon = new THREE.PointLight(0xffb347, 0, 4);
  luzFogon.position.set(0, 0.05, -0.95);
  raiz.add(luzFogon);

  let t = 0;
  let retroceso = 0;
  let fogonTiempo = 0;
  let visible = false;
  let mira = 0;
  const base = raiz.position.clone();
  const baseRot = raiz.rotation.clone();
  // Pose centrada para apuntar con la mira holográfica: el arma se echa al
  // centro de la pantalla, se aleja un poco y el balanceo se reduce casi por
  // completo. La mira queda alineada con la retícula del HUD.
  const POSE_MIRA = new THREE.Vector3(0, -0.085, -1.15);
  const ESCALA_BASE = 0.6;
  const ESCALA_MIRA = 0.5;

  function disparar() {
    retroceso = 1;
    fogonTiempo = 0.06;
    fogon.material.rotation = Math.random() * Math.PI * 2;
    fogon.scale.setScalar(0.46 + Math.random() * 0.25);
  }

  function actualizar(dt, { velocidad = 0, enSuelo = true, apuntando = false } = {}) {
    if (!visible) return;
    t += dt;
    retroceso = Math.max(0, retroceso - dt * 8.5);
    fogonTiempo = Math.max(0, fogonTiempo - dt);
    mira += ((apuntando ? 1 : 0) - mira) * Math.min(1, dt * 13);

    const rapido = Math.min(1, velocidad / 7) * (1 - mira * 0.85);
    const bobX = Math.sin(t * 10.5) * 0.012 * rapido;
    const bobY = Math.abs(Math.cos(t * 10.5)) * (enSuelo ? 0.014 : 0.004) * rapido;
    const respira = Math.sin(t * 1.7) * 0.0025 * (1 - mira * 0.8);
    const empuje = retroceso * (1 - mira * 0.55);

    raiz.position.set(
      base.x + (POSE_MIRA.x - base.x) * mira + bobX,
      base.y + (POSE_MIRA.y - base.y) * mira + bobY + respira - empuje * 0.012,
      base.z + (POSE_MIRA.z - base.z) * mira + empuje * 0.11
    );
    raiz.rotation.set(
      baseRot.x * (1 - mira) + empuje * 0.13,
      baseRot.y * (1 - mira) - bobX * 0.5,
      baseRot.z * (1 - mira) + bobX * 0.8
    );
    raiz.scale.setScalar(ESCALA_BASE + (ESCALA_MIRA - ESCALA_BASE) * mira);

    fogon.visible = fogonTiempo > 0;
    if (fogon.visible) {
      const escala = 0.38 + fogonTiempo * 4;
      fogon.scale.setScalar(escala);
      fogon.material.opacity = Math.min(0.72, fogonTiempo / 0.03);
    }
    luzFogon.intensity = fogonTiempo > 0 ? 3 : 0;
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
  };
}
