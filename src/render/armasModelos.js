// Modelos procedurales de las seis armas del arsenal de IRON VEIL.
// Convención: cañón hacia -Z, arriba +Y, derecha +X. Cada constructor devuelve
// el grupo del arma, el cargador extraíble, la pieza móvil de acerrojado y los
// puntos donde nacen el fogonazo, el humo y los casquillos.
import * as THREE from 'three';
import { cajaRedondeada, cilindroSuave, esferaSuave, toroSuave } from './geometria.js';

function nodo(padre, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  padre.add(g);
  return g;
}

function malla(padre, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  padre.add(m);
  return m;
}

function caja(padre, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const radio = Math.min(0.006, Math.min(w, h, d) * 0.2);
  return malla(padre, cajaRedondeada(w, h, d, radio, 2), mat, x, y, z, rx, ry, rz);
}

function cil(padre, mat, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) {
  return malla(padre, cilindroSuave(rt, rb, h, seg), mat, x, y, z, rx, ry, rz);
}

function tornillos(padre, mat, x, y, zs, d = 0.012) {
  for (const z of zs) {
    cil(padre, mat, d, d, 0.16, 8, x, y, z, 0, 0, Math.PI / 2);
  }
}

// --- Fusil de asalto VK-7 (asalto · primaria) ------------------------------
function construirVk7(m) {
  const r = new THREE.Group();
  // Receptor superior e inferior, raíl y línea de energía.
  caja(r, m.acero, 0.15, 0.095, 0.36, 0, 0.045, -0.02);
  caja(r, m.aceroOscuro, 0.135, 0.095, 0.23, 0, -0.04, 0.03);
  caja(r, m.aceroClaro, 0.128, 0.028, 0.3, 0, 0.1, -0.02);
  caja(r, m.cian, 0.006, 0.012, 0.24, 0.076, 0.082, -0.04);
  caja(r, m.cian, 0.006, 0.012, 0.14, -0.076, 0.082, 0.0);
  caja(r, m.aceroOscuro, 0.11, 0.03, 0.11, 0, -0.095, 0.055);
  // Ventana de expulsión, portacerrojos y deflector.
  caja(r, m.goma, 0.006, 0.048, 0.095, 0.078, 0.045, 0.015);
  caja(r, m.aceroClaro, 0.01, 0.03, 0.062, 0.082, 0.045, 0.026);
  caja(r, m.aceroOscuro, 0.014, 0.018, 0.03, 0.081, 0.072, 0.072, 0, 0, -0.35);
  // Ayudador de cierre y manivela de carga (móvil durante la recarga).
  const cerrojo = nodo(r);
  cil(cerrojo, m.aceroOscuro, 0.013, 0.013, 0.065, 8, 0.072, 0.067, 0.15, Math.PI / 2);
  caja(cerrojo, m.aceroOscuro, 0.09, 0.022, 0.045, 0, 0.088, 0.195);
  caja(cerrojo, m.acero, 0.026, 0.028, 0.034, 0.06, 0.088, 0.2);
  caja(cerrojo, m.acero, 0.026, 0.028, 0.034, -0.06, 0.088, 0.2);
  // Selector de fuego, pasadores y botón del cargador.
  cil(r, m.aceroOscuro, 0.019, 0.019, 0.02, 10, -0.076, -0.03, 0.09, 0, 0, Math.PI / 2);
  caja(r, m.aceroClaro, 0.016, 0.014, 0.05, -0.083, -0.03, 0.062, 0.3);
  caja(r, m.naranja, 0.01, 0.012, 0.01, -0.086, -0.006, 0.1);
  tornillos(r, m.aceroClaro, 0, -0.012, [-0.08, 0.01, 0.12]);
  cil(r, m.aceroOscuro, 0.018, 0.018, 0.02, 8, 0.074, -0.035, 0.11, 0, 0, Math.PI / 2);
  // Raíl Picatinny superior.
  caja(r, m.aceroOscuro, 0.062, 0.02, 0.5, 0, 0.112, -0.1);
  for (let i = 0; i < 16; i++) caja(r, m.acero, 0.068, 0.015, 0.018, 0, 0.125, -0.33 + i * 0.032);
  // Guardamanos M-LOK, raíl inferior y bloque de gas.
  caja(r, m.polimero, 0.128, 0.118, 0.38, 0, 0.045, -0.39);
  caja(r, m.aceroOscuro, 0.136, 0.028, 0.36, 0, 0.066, -0.39);
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      caja(r, m.goma, 0.006, 0.026, 0.047, lado * 0.066, 0.04, -0.25 - i * 0.055);
    }
  }
  for (let i = 0; i < 6; i++) caja(r, m.acero, 0.065, 0.016, 0.022, 0, 0.119, -0.235 - i * 0.05);
  for (let i = 0; i < 4; i++) caja(r, m.aceroOscuro, 0.05, 0.015, 0.02, 0, -0.028, -0.3 - i * 0.045);
  caja(r, m.polimeroTan, 0.05, 0.055, 0.085, 0, -0.075, -0.27, 0.2);
  caja(r, m.aceroOscuro, 0.078, 0.085, 0.05, 0, 0.052, -0.67);
  cil(r, m.aceroClaro, 0.009, 0.009, 0.25, 6, 0, 0.108, -0.53, Math.PI / 2);
  cil(r, m.aceroOscuro, 0.052, 0.052, 0.04, 10, 0, 0.045, -0.595, Math.PI / 2);
  cil(r, m.acero, 0.02, 0.022, 0.34, 12, 0, 0.045, -0.77, Math.PI / 2);
  // Freno de boca con puertos.
  cil(r, m.aceroOscuro, 0.034, 0.032, 0.125, 12, 0, 0.045, -0.985, Math.PI / 2);
  for (let i = 0; i < 3; i++) caja(r, m.goma, 0.072, 0.014, 0.02, 0, 0.045, -0.955 - i * 0.03);
  caja(r, m.aceroClaro, 0.05, 0.012, 0.02, 0, 0.045, -1.05);
  // Linterna táctica.
  caja(r, m.aceroOscuro, 0.04, 0.045, 0.06, 0.075, -0.005, -0.47);
  cil(r, m.aceroOscuro, 0.025, 0.025, 0.12, 10, 0.093, -0.01, -0.5, Math.PI / 2);
  cil(r, m.acero, 0.028, 0.028, 0.02, 10, 0.093, -0.01, -0.57, Math.PI / 2);
  malla(r, cilindroSuave(0.021, 0.021, 0.006, 12), m.luzFria, 0.093, -0.01, -0.582, Math.PI / 2);
  // Cargador curvo.
  const cargador = nodo(r, 0, -0.06, 0.065, 0.08);
  for (let i = 0; i < 4; i++) {
    caja(cargador, m.polimero, 0.082, 0.09, 0.128, 0, -0.05 - i * 0.078, -i * 0.018, 0.06 * i);
    caja(cargador, m.polimeroTan, 0.086, 0.012, 0.132, 0, -0.09 - i * 0.078, -i * 0.018, 0.06 * i);
    for (const lado of [-1, 1]) {
      caja(cargador, m.goma, 0.004, 0.06, 0.07, lado * 0.043, -0.05 - i * 0.078, -i * 0.018, 0.06 * i);
    }
  }
  caja(cargador, m.aceroOscuro, 0.092, 0.022, 0.145, 0, -0.36, -0.075, 0.2);
  // Empuñadura, guardamonte y disparador.
  const empune = nodo(r, 0, -0.1, 0.17, -0.3);
  caja(empune, m.polimero, 0.07, 0.19, 0.085, 0, -0.09, 0);
  for (let i = 0; i < 3; i++) caja(empune, m.goma, 0.016, 0.018, 0.088, 0, -0.03 - i * 0.045, -0.033);
  caja(empune, m.aceroOscuro, 0.074, 0.02, 0.09, 0, -0.185, 0);
  caja(r, m.aceroOscuro, 0.018, 0.05, 0.018, 0, -0.11, 0.02);
  caja(r, m.aceroOscuro, 0.018, 0.014, 0.105, 0, -0.14, -0.025);
  caja(r, m.aceroOscuro, 0.018, 0.045, 0.018, 0, -0.115, -0.07);
  caja(r, m.aceroClaro, 0.014, 0.05, 0.02, 0, -0.108, -0.015, 0.25);
  // Culata regulable.
  cil(r, m.aceroOscuro, 0.028, 0.028, 0.3, 10, 0, 0.045, 0.3, Math.PI / 2);
  const culata = nodo(r, 0, 0, 0.44);
  caja(culata, m.polimero, 0.098, 0.14, 0.22, 0, 0.015, 0.02);
  caja(culata, m.polimeroTan, 0.082, 0.045, 0.21, 0, 0.095, 0.02);
  caja(culata, m.goma, 0.108, 0.165, 0.035, 0, 0.01, 0.14);
  caja(culata, m.acero, 0.03, 0.018, 0.08, 0.058, -0.015, 0.02);
  caja(culata, m.goma, 0.065, 0.06, 0.02, 0, 0.01, -0.09);
  cil(culata, m.aceroClaro, 0.018, 0.018, 0.02, 8, -0.056, 0.05, 0.02, 0, 0, Math.PI / 2);
  // Miras plegables y holográfica.
  caja(r, m.aceroOscuro, 0.07, 0.022, 0.05, 0, 0.14, 0.17);
  caja(r, m.aceroOscuro, 0.018, 0.06, 0.018, 0, 0.18, 0.16);
  caja(r, m.aceroOscuro, 0.018, 0.06, 0.018, 0, 0.18, 0.18);
  caja(r, m.aceroOscuro, 0.075, 0.022, 0.05, 0, 0.14, -0.54);
  caja(r, m.aceroOscuro, 0.016, 0.058, 0.02, -0.024, 0.18, -0.54);
  caja(r, m.aceroOscuro, 0.016, 0.058, 0.02, 0.024, 0.18, -0.54);
  caja(r, m.aceroClaro, 0.007, 0.04, 0.01, 0, 0.172, -0.54);
  const holo = nodo(r, 0, 0.14, -0.03);
  caja(holo, m.aceroOscuro, 0.086, 0.04, 0.11, 0, 0.015, 0);
  caja(holo, m.aceroOscuro, 0.08, 0.028, 0.03, 0, 0.045, 0.045);
  caja(holo, m.acero, 0.016, 0.09, 0.055, -0.044, 0.09, -0.02);
  caja(holo, m.acero, 0.016, 0.09, 0.055, 0.044, 0.09, -0.02);
  caja(holo, m.acero, 0.104, 0.018, 0.055, 0, 0.14, -0.02);
  caja(holo, m.aceroClaro, 0.02, 0.022, 0.022, 0.058, 0.038, 0.015);
  malla(holo, new THREE.PlaneGeometry(0.072, 0.075), m.lente, 0, 0.095, 0.012);
  malla(holo, toroSuave(0.013, 0.0018, 10, 32), m.ret, 0, 0.095, 0.014);
  malla(holo, esferaSuave(0.0026, 12, 8), m.ret, 0, 0.095, 0.015);
  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, 0.045, -1.09],
    eyeccion: [0.088, 0.055, 0.02],
    mira: { y: 0.235, z: -0.016 },
    pose: { pos: [0.37, -0.31, -0.98], rot: [0.025, 0.22, -0.03], escala: 0.52 },
  };
}

// --- Pistola P-9 Cóndor (asalto · secundaria) ------------------------------
function construirK9(m) {
  const r = new THREE.Group();
  // Corredera, puerto de expulsión y estrías traseras.
  caja(r, m.acero, 0.076, 0.064, 0.34, 0, 0.098, -0.1);
  caja(r, m.aceroOscuro, 0.08, 0.018, 0.3, 0, 0.064, -0.09);
  caja(r, m.goma, 0.008, 0.03, 0.07, 0.039, 0.108, -0.08);
  caja(r, m.aceroClaro, 0.082, 0.008, 0.24, 0, 0.126, -0.11);
  for (let i = 0; i < 6; i++) {
    for (const lado of [-1, 1]) {
      caja(r, m.aceroOscuro, 0.006, 0.046, 0.012, lado * 0.039, 0.098, 0.015 + i * 0.022, 0, 0, 0.2 * lado);
    }
  }
  caja(r, m.acento, 0.008, 0.012, 0.07, 0.04, 0.078, -0.15);
  caja(r, m.acento, 0.008, 0.012, 0.07, -0.04, 0.078, -0.15);
  // Cañón, guía de retroceso y boca roscada.
  cil(r, m.aceroOscuro, 0.017, 0.017, 0.13, 10, 0, 0.1, -0.32, Math.PI / 2);
  cil(r, m.aceroClaro, 0.021, 0.021, 0.035, 10, 0, 0.1, -0.36, Math.PI / 2);
  cil(r, m.aceroClaro, 0.009, 0.009, 0.12, 8, 0, 0.066, -0.3, Math.PI / 2);
  // Armazón polimérica, raíl y guardamonte.
  caja(r, m.polimero, 0.068, 0.058, 0.27, 0, 0.036, -0.06);
  caja(r, m.aceroOscuro, 0.046, 0.016, 0.11, 0, 0.002, -0.19);
  for (let i = 0; i < 4; i++) caja(r, m.goma, 0.05, 0.012, 0.014, 0, -0.01, -0.15 - i * 0.026);
  caja(r, m.acento, 0.006, 0.012, 0.12, 0.035, 0.036, -0.1);
  caja(r, m.acento, 0.006, 0.012, 0.12, -0.035, 0.036, -0.1);
  caja(r, m.polimero, 0.02, 0.052, 0.024, 0, -0.045, -0.015);
  caja(r, m.polimero, 0.022, 0.018, 0.12, 0, -0.07, 0.035);
  caja(r, m.polimero, 0.022, 0.045, 0.02, 0, -0.048, 0.09);
  caja(r, m.aceroClaro, 0.012, 0.048, 0.016, 0, -0.04, 0.025, 0.35);
  // Empuñadura, cargador y base.
  const empune = nodo(r, 0, 0.01, 0.09, -0.3);
  caja(empune, m.polimero, 0.068, 0.2, 0.09, 0, -0.095, 0);
  caja(empune, m.polimeroTan, 0.072, 0.12, 0.07, 0, -0.1, 0.012);
  for (let i = 0; i < 5; i++) caja(empune, m.goma, 0.074, 0.01, 0.076, 0, -0.055 - i * 0.025, 0.012);
  caja(empune, m.aceroOscuro, 0.076, 0.022, 0.095, 0, -0.2, 0);
  const cargador = nodo(empune, 0, -0.07, 0, 0);
  caja(cargador, m.aceroOscuro, 0.05, 0.18, 0.062, 0, -0.1, 0);
  caja(cargador, m.aceroClaro, 0.054, 0.012, 0.066, 0, -0.025, 0);
  caja(cargador, m.acento, 0.078, 0.02, 0.095, 0, -0.19, 0);
  // Punto de mira trasero y mini visor réflex.
  caja(r, m.aceroOscuro, 0.06, 0.016, 0.035, 0, 0.137, 0.04);
  caja(r, m.aceroOscuro, 0.012, 0.022, 0.02, -0.018, 0.152, 0.04);
  caja(r, m.aceroOscuro, 0.012, 0.022, 0.02, 0.018, 0.152, 0.04);
  caja(r, m.acento, 0.008, 0.012, 0.008, 0, 0.142, -0.245);
  const visor = nodo(r, 0, 0.132, -0.04);
  caja(visor, m.aceroOscuro, 0.06, 0.018, 0.07, 0, 0.004, 0);
  caja(visor, m.acero, 0.012, 0.042, 0.036, -0.026, 0.034, 0);
  caja(visor, m.acero, 0.012, 0.042, 0.036, 0.026, 0.034, 0);
  malla(visor, new THREE.PlaneGeometry(0.042, 0.042), m.lente, 0, 0.034, 0.0);
  malla(visor, toroSuave(0.009, 0.0014, 10, 28), m.ret, 0, 0.034, 0.002);
  malla(visor, esferaSuave(0.002, 12, 8), m.ret, 0, 0.034, 0.003);
  // Cerrojo/percutor visible por la ventana.
  const cerrojo = nodo(r, 0, 0.108, -0.08);
  caja(cerrojo, m.aceroClaro, 0.066, 0.02, 0.09, 0, 0, 0);
  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, 0.1, -0.38],
    eyeccion: [0.05, 0.11, -0.06],
    mira: { y: 0.166, z: -0.038 },
    pose: { pos: [0.34, -0.29, -0.9], rot: [0.02, 0.2, -0.02], escala: 0.78 },
    manos: {
      derecha: [0.005, -0.21, 0.13, -0.32, 0, 0],
      izquierda: [-0.02, -0.23, 0.075, -0.32, 0.1, 0.28],
    },
  };
}

// --- Ametralladora ligera Titán-12 (pesada · primaria) ----------------------
function construirTitan12(m) {
  const r = new THREE.Group();
  // Receptor voluminoso, tapa de alimentación y raíl.
  caja(r, m.acero, 0.156, 0.125, 0.46, 0, 0.05, -0.05);
  caja(r, m.aceroOscuro, 0.144, 0.04, 0.34, 0, 0.127, -0.09);
  caja(r, m.aceroClaro, 0.1, 0.022, 0.42, 0, 0.15, -0.1);
  for (let i = 0; i < 12; i++) caja(r, m.aceroOscuro, 0.104, 0.012, 0.018, 0, 0.166, -0.29 + i * 0.035);
  caja(r, m.acento, 0.008, 0.022, 0.3, 0.08, 0.075, -0.06);
  caja(r, m.acento, 0.008, 0.022, 0.3, -0.08, 0.075, -0.06);
  caja(r, m.goma, 0.01, 0.062, 0.12, 0.081, 0.055, 0.04);
  tornillos(r, m.aceroClaro, 0, 0.0, [-0.16, 0.0, 0.16], 0.014);
  // Asa de transporte.
  caja(r, m.aceroOscuro, 0.03, 0.075, 0.03, 0, 0.195, -0.2);
  caja(r, m.aceroOscuro, 0.03, 0.075, 0.03, 0, 0.195, -0.02);
  caja(r, m.acero, 0.034, 0.026, 0.24, 0, 0.235, -0.11);
  caja(r, m.goma, 0.04, 0.03, 0.13, 0, 0.238, -0.11);
  // Guardamanos perforado y cañón pesado.
  caja(r, m.aceroOscuro, 0.13, 0.105, 0.3, 0, 0.06, -0.45);
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      cil(r, m.goma, 0.02, 0.02, 0.008, 8, lado * 0.066, 0.06, -0.34 - i * 0.055, 0, 0, Math.PI / 2);
    }
  }
  for (let i = 0; i < 5; i++) caja(r, m.goma, 0.056, 0.008, 0.034, 0, 0.114, -0.34 - i * 0.055);
  caja(r, m.acento, 0.014, 0.02, 0.26, 0, -0.002, -0.45);
  cil(r, m.acero, 0.026, 0.028, 0.62, 12, 0, 0.085, -0.86, Math.PI / 2);
  cil(r, m.aceroOscuro, 0.034, 0.034, 0.055, 10, 0, 0.085, -0.59, Math.PI / 2);
  cil(r, m.aceroClaro, 0.013, 0.013, 0.3, 8, 0, 0.028, -0.75, Math.PI / 2);
  // Freno de boca grande con puertos laterales.
  cil(r, m.aceroOscuro, 0.044, 0.04, 0.16, 12, 0, 0.085, -1.17, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    caja(r, m.goma, 0.1, 0.022, 0.032, 0, 0.085, -1.12 - i * 0.042);
    caja(r, m.aceroClaro, 0.092, 0.006, 0.02, 0, 0.085, -1.102 - i * 0.042);
  }
  // Bípode plegado bajo el guardamanos.
  caja(r, m.aceroOscuro, 0.04, 0.035, 0.06, 0, 0.005, -0.57);
  for (const lado of [-1, 1]) {
    cil(r, m.acero, 0.011, 0.011, 0.28, 8, lado * 0.026, -0.02, -0.67, Math.PI / 2 + 0.12, 0, lado * 0.14);
    cil(r, m.goma, 0.017, 0.017, 0.035, 8, lado * 0.044, -0.036, -0.81, Math.PI / 2);
  }
  // Cargador de caja grande.
  const cargador = nodo(r, 0, -0.06, -0.04, 0.06);
  caja(cargador, m.polimero, 0.118, 0.2, 0.16, 0, -0.1, 0);
  caja(cargador, m.polimeroTan, 0.122, 0.06, 0.164, 0, -0.02, 0);
  caja(cargador, m.acento, 0.124, 0.022, 0.166, 0, -0.13, 0);
  caja(cargador, m.aceroOscuro, 0.128, 0.024, 0.172, 0, -0.205, 0);
  for (let i = 0; i < 3; i++) caja(cargador, m.goma, 0.12, 0.008, 0.168, 0, -0.06 - i * 0.035, 0.002);
  // Empuñadura, disparador y culata.
  const empune = nodo(r, 0, -0.08, 0.17, -0.32);
  caja(empune, m.polimero, 0.076, 0.2, 0.09, 0, -0.1, 0);
  for (let i = 0; i < 4; i++) caja(empune, m.goma, 0.018, 0.016, 0.094, 0, -0.04 - i * 0.04, -0.036);
  caja(empune, m.aceroOscuro, 0.08, 0.022, 0.096, 0, -0.2, 0);
  caja(r, m.aceroOscuro, 0.02, 0.055, 0.02, 0, -0.105, 0.02);
  caja(r, m.aceroOscuro, 0.02, 0.016, 0.11, 0, -0.138, -0.025);
  caja(r, m.aceroOscuro, 0.02, 0.05, 0.02, 0, -0.112, -0.075);
  caja(r, m.aceroClaro, 0.014, 0.05, 0.02, 0, -0.102, -0.018, 0.3);
  cil(r, m.aceroOscuro, 0.03, 0.03, 0.2, 10, 0, 0.05, 0.27, Math.PI / 2);
  const culata = nodo(r, 0, 0, 0.34);
  caja(culata, m.polimero, 0.11, 0.15, 0.28, 0, 0.015, 0.14);
  caja(culata, m.polimeroTan, 0.09, 0.05, 0.22, 0, 0.105, 0.12);
  caja(culata, m.goma, 0.12, 0.185, 0.04, 0, 0.005, 0.29);
  caja(culata, m.acento, 0.008, 0.04, 0.14, 0.058, 0.02, 0.12);
  caja(culata, m.acento, 0.008, 0.04, 0.14, -0.058, 0.02, 0.12);
  caja(culata, m.aceroOscuro, 0.06, 0.022, 0.08, 0, -0.07, 0.26);
  // Cerrojo de carga lateral.
  const cerrojo = nodo(r, 0, 0, 0);
  cil(cerrojo, m.aceroClaro, 0.014, 0.014, 0.08, 8, 0.086, 0.09, 0.08, Math.PI / 2);
  cil(cerrojo, m.aceroOscuro, 0.024, 0.024, 0.034, 8, 0.09, 0.09, 0.12, Math.PI / 2);
  caja(cerrojo, m.aceroOscuro, 0.03, 0.03, 0.08, 0.078, 0.09, 0.05);
  // Miras de hierro.
  caja(r, m.aceroOscuro, 0.08, 0.026, 0.055, 0, 0.17, 0.14);
  caja(r, m.aceroOscuro, 0.018, 0.066, 0.02, -0.028, 0.215, 0.14);
  caja(r, m.aceroOscuro, 0.018, 0.066, 0.02, 0.028, 0.215, 0.14);
  caja(r, m.acento, 0.01, 0.034, 0.012, 0, 0.212, 0.14);
  caja(r, m.aceroOscuro, 0.075, 0.03, 0.05, 0, 0.172, -0.56);
  caja(r, m.aceroOscuro, 0.012, 0.06, 0.022, 0, 0.216, -0.56);
  caja(r, m.acento, 0.008, 0.02, 0.008, 0, 0.222, -0.572);
  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, 0.085, -1.26],
    eyeccion: [0.088, 0.07, 0.01],
    mira: { y: 0.25, z: 0.14 },
    pose: { pos: [0.39, -0.33, -1.03], rot: [0.025, 0.22, -0.03], escala: 0.5 },
    manos: {
      derecha: [0.005, -0.11, 0.19, -0.3, 0, 0],
      izquierda: [0.005, -0.115, -0.5, 0.08, 0, 0.12],
    },
  };
}

// --- Subfusil Avispa-9 (explorador · primaria) ------------------------------
function construirAvispa9(m) {
  const r = new THREE.Group();
  // Receptor compacto y raíl superior.
  caja(r, m.polimero, 0.102, 0.086, 0.3, 0, 0.05, -0.03);
  caja(r, m.acero, 0.092, 0.034, 0.28, 0, 0.098, -0.05);
  caja(r, m.aceroOscuro, 0.074, 0.016, 0.42, 0, 0.125, -0.12);
  for (let i = 0; i < 14; i++) caja(r, m.acero, 0.078, 0.01, 0.015, 0, 0.137, -0.31 + i * 0.03);
  caja(r, m.acento, 0.008, 0.014, 0.24, 0.052, 0.072, -0.08);
  caja(r, m.acento, 0.008, 0.014, 0.24, -0.052, 0.072, -0.08);
  caja(r, m.goma, 0.008, 0.044, 0.09, 0.053, 0.045, 0.015);
  caja(r, m.aceroClaro, 0.01, 0.022, 0.06, 0.056, 0.045, 0.03);
  tornillos(r, m.aceroClaro, 0, 0.07, [-0.14, 0.09], 0.01);
  // Cañón corto con funda perforada y bocacha.
  caja(r, m.polimero, 0.092, 0.09, 0.2, 0, 0.058, -0.26);
  for (let i = 0; i < 5; i++) {
    caja(r, m.goma, 0.096, 0.016, 0.024, 0, 0.058, -0.19 - i * 0.034);
    for (const lado of [-1, 1]) {
      cil(r, m.goma, 0.012, 0.012, 0.01, 8, lado * 0.048, 0.07, -0.24 - i * 0.03, 0, 0, Math.PI / 2);
    }
  }
  cil(r, m.aceroOscuro, 0.03, 0.03, 0.17, 12, 0, 0.06, -0.4, Math.PI / 2);
  for (let i = 0; i < 4; i++) cil(r, m.acento, 0.033, 0.033, 0.012, 12, 0, 0.06, -0.35 - i * 0.04, Math.PI / 2);
  cil(r, m.aceroClaro, 0.021, 0.024, 0.06, 10, 0, 0.06, -0.49, Math.PI / 2);
  caja(r, m.goma, 0.034, 0.012, 0.03, 0, 0.082, -0.49);
  // Guardamanos con empuñadura vertical.
  caja(r, m.aceroOscuro, 0.07, 0.03, 0.16, 0, -0.005, -0.29);
  const fore = nodo(r, 0, -0.02, -0.29, 0.12, 0, 0);
  caja(fore, m.polimero, 0.054, 0.13, 0.062, 0, -0.065, 0);
  for (let i = 0; i < 3; i++) caja(fore, m.goma, 0.058, 0.016, 0.068, 0, -0.03 - i * 0.038, 0);
  caja(fore, m.aceroOscuro, 0.06, 0.018, 0.068, 0, -0.135, 0);
  // Cargador recto extraíble.
  const cargador = nodo(r, 0, -0.055, 0.015, 0.1);
  caja(cargador, m.aceroOscuro, 0.05, 0.24, 0.078, 0, -0.12, 0);
  for (let i = 0; i < 6; i++) caja(cargador, m.goma, 0.054, 0.008, 0.082, 0, -0.04 - i * 0.035, 0);
  caja(cargador, m.acento, 0.058, 0.022, 0.088, 0, -0.25, 0.015);
  // Empuñadura y guardamonte.
  const empune = nodo(r, 0, -0.07, 0.16, -0.28);
  caja(empune, m.polimero, 0.066, 0.185, 0.082, 0, -0.09, 0);
  for (let i = 0; i < 3; i++) caja(empune, m.goma, 0.016, 0.016, 0.086, 0, -0.04 - i * 0.042, -0.034);
  caja(empune, m.aceroOscuro, 0.07, 0.02, 0.088, 0, -0.185, 0);
  caja(r, m.aceroOscuro, 0.018, 0.05, 0.018, 0, -0.1, 0.02);
  caja(r, m.aceroOscuro, 0.018, 0.014, 0.1, 0, -0.13, -0.022);
  caja(r, m.aceroOscuro, 0.018, 0.045, 0.018, 0, -0.108, -0.07);
  caja(r, m.aceroClaro, 0.014, 0.048, 0.02, 0, -0.098, -0.015, 0.25);
  // Culata esqueleto.
  for (const lado of [-1, 1]) {
    caja(r, m.aceroOscuro, 0.02, 0.026, 0.28, lado * 0.038, 0.06, 0.31, 0.02, 0, 0);
    caja(r, m.aceroOscuro, 0.018, 0.08, 0.022, lado * 0.04, 0.02, 0.44);
  }
  caja(r, m.goma, 0.104, 0.14, 0.035, 0, 0.02, 0.46);
  caja(r, m.acero, 0.06, 0.018, 0.035, 0, 0.095, 0.44);
  caja(r, m.acento, 0.068, 0.012, 0.014, 0, 0.018, 0.44);
  // Cerrojo lateral y punto de mira.
  const cerrojo = nodo(r, 0, 0, 0);
  cil(cerrojo, m.aceroClaro, 0.012, 0.012, 0.07, 8, -0.06, 0.085, 0.09, Math.PI / 2);
  cil(cerrojo, m.aceroOscuro, 0.02, 0.02, 0.03, 8, -0.065, 0.085, 0.125, Math.PI / 2);
  caja(r, m.aceroOscuro, 0.05, 0.03, 0.035, 0, 0.145, 0.03);
  caja(r, m.aceroOscuro, 0.02, 0.042, 0.018, -0.02, 0.176, 0.03);
  caja(r, m.aceroOscuro, 0.02, 0.042, 0.018, 0.02, 0.176, 0.03);
  // Mira holográfica compacta.
  const holo = nodo(r, 0, 0.145, -0.085);
  caja(holo, m.aceroOscuro, 0.07, 0.026, 0.08, 0, 0.01, 0);
  caja(holo, m.acero, 0.012, 0.066, 0.045, -0.035, 0.06, -0.012);
  caja(holo, m.acero, 0.012, 0.066, 0.045, 0.035, 0.06, -0.012);
  caja(holo, m.acero, 0.082, 0.014, 0.045, 0, 0.096, -0.012);
  caja(holo, m.acento, 0.022, 0.014, 0.02, 0.052, 0.02, 0.02);
  malla(holo, new THREE.PlaneGeometry(0.056, 0.058), m.lente, 0, 0.058, -0.008);
  malla(holo, toroSuave(0.011, 0.0016, 10, 28), m.ret, 0, 0.058, -0.006);
  malla(holo, esferaSuave(0.0022, 12, 8), m.ret, 0, 0.058, -0.005);
  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, 0.06, -0.53],
    eyeccion: [0.062, 0.055, 0.015],
    mira: { y: 0.203, z: -0.093 },
    pose: { pos: [0.36, -0.31, -0.93], rot: [0.025, 0.22, -0.03], escala: 0.56 },
    manos: {
      derecha: [0.005, -0.105, 0.17, -0.28, 0, 0],
      izquierda: [0.005, -0.135, -0.29, 0.16, 0, 0.1],
    },
  };
}

// --- Revólver pesado Colmillo .50 (pesada · secundaria) --------------------
function construirColmillo50(m) {
  const r = new THREE.Group();
  // Armazón macizo y banda superior.
  caja(r, m.acero, 0.068, 0.086, 0.27, 0, 0.078, -0.06);
  caja(r, m.aceroClaro, 0.072, 0.022, 0.13, 0, 0.132, -0.02);
  caja(r, m.aceroOscuro, 0.064, 0.05, 0.1, 0, 0.02, -0.05);
  caja(r, m.acento, 0.072, 0.012, 0.18, 0, 0.06, -0.1);
  // Cañón largo octogonal con alza de ventilación y bajo cañón.
  const canon = new THREE.Group();
  canon.rotation.z = Math.PI / 4;
  caja(canon, m.aceroOscuro, 0.046, 0.046, 0.46, 0, 0, 0);
  canon.position.set(0, 0.092, -0.43);
  r.add(canon);
  caja(r, m.acero, 0.03, 0.026, 0.44, 0, 0.135, -0.43);
  for (let i = 0; i < 5; i++) caja(r, m.goma, 0.034, 0.014, 0.026, 0, 0.132, -0.27 - i * 0.07);
  caja(r, m.aceroClaro, 0.034, 0.03, 0.34, 0, 0.042, -0.37);
  cil(r, m.aceroClaro, 0.016, 0.016, 0.15, 8, 0, 0.042, -0.47, Math.PI / 2);
  // Freno de boca con puertos.
  cil(r, m.aceroOscuro, 0.04, 0.036, 0.15, 12, 0, 0.092, -0.72, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    caja(r, m.goma, 0.09, 0.018, 0.028, 0, 0.092, -0.68 - i * 0.036);
  }
  caja(r, m.acento, 0.05, 0.012, 0.026, 0, 0.092, -0.79);
  // Tambor móvil de seis recámaras.
  const cargador = nodo(r, 0, 0.085, 0.035);
  cil(cargador, m.aceroClaro, 0.057, 0.057, 0.135, 14, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const y = Math.cos(a) * 0.067;
    const x = Math.sin(a) * 0.067;
    cil(cargador, m.aceroOscuro, 0.015, 0.015, 0.06, 8, x, y, -0.055, Math.PI / 2);
    caja(cargador, m.goma, 0.016, 0.014, 0.11, Math.sin(a + Math.PI / 6) * 0.05, Math.cos(a + Math.PI / 6) * 0.05, 0.005, 0, 0, a);
  }
  cil(cargador, m.acento, 0.06, 0.06, 0.012, 14, 0, 0, -0.07, Math.PI / 2);
  cil(cargador, m.acento, 0.06, 0.06, 0.012, 14, 0, 0, 0.07, Math.PI / 2);
  cil(cargador, m.aceroOscuro, 0.015, 0.015, 0.165, 8, 0, 0, 0, Math.PI / 2);
  // Martillo móvil.
  const cerrojo = nodo(r, 0, 0.135, 0.15);
  caja(cerrojo, m.aceroOscuro, 0.026, 0.07, 0.03, 0, 0.03, 0.015, -0.35);
  caja(cerrojo, m.aceroClaro, 0.03, 0.018, 0.045, 0, 0.065, 0.002, -0.35);
  // Disparador y guardamonte grueso.
  caja(r, m.aceroOscuro, 0.018, 0.058, 0.02, 0, -0.04, 0.0);
  caja(r, m.aceroOscuro, 0.018, 0.016, 0.11, 0, -0.07, -0.035);
  caja(r, m.aceroOscuro, 0.018, 0.05, 0.02, 0, -0.048, -0.085);
  caja(r, m.aceroClaro, 0.014, 0.05, 0.02, 0, -0.04, -0.038, 0.3);
  // Empuñadura grande de madera/polímero con surcos.
  const empune = nodo(r, 0, -0.01, 0.12, -0.36);
  caja(empune, m.polimero, 0.078, 0.22, 0.1, 0, -0.1, 0);
  caja(empune, m.polimeroTan, 0.086, 0.17, 0.07, 0, -0.1, 0.012);
  for (let i = 0; i < 5; i++) caja(empune, m.goma, 0.088, 0.012, 0.074, 0, -0.04 - i * 0.034, 0.012, 0, 0, 0.35);
  caja(empune, m.aceroOscuro, 0.086, 0.024, 0.105, 0, -0.215, 0);
  cil(empune, m.acento, 0.016, 0.016, 0.012, 10, 0, -0.06, -0.046, Math.PI / 2);
  // Miras: rampa delantera con punto y alza trasera regulable.
  caja(r, m.aceroOscuro, 0.026, 0.03, 0.05, 0, 0.148, -0.7);
  caja(r, m.acento, 0.008, 0.016, 0.01, 0, 0.168, -0.715);
  caja(r, m.aceroOscuro, 0.05, 0.022, 0.04, 0, 0.155, 0.115);
  caja(r, m.aceroOscuro, 0.014, 0.026, 0.016, -0.022, 0.172, 0.115);
  caja(r, m.aceroOscuro, 0.014, 0.026, 0.016, 0.022, 0.172, 0.115);
  caja(r, m.acento, 0.014, 0.008, 0.008, 0, 0.166, 0.095);
  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, 0.092, -0.805],
    eyeccion: [0.06, 0.1, 0.035],
    mira: { y: 0.18, z: 0.1 },
    pose: { pos: [0.35, -0.3, -0.9], rot: [0.02, 0.2, -0.02], escala: 0.7 },
    manos: {
      derecha: [0.005, -0.2, 0.18, -0.36, 0, 0],
      izquierda: [-0.015, -0.225, 0.115, -0.36, 0.1, 0.3],
    },
  };
}

// --- Carabina de precisión Halcón-2 (explorador · secundaria) ---------------
function construirHalcon2(m) {
  const r = new THREE.Group();
  // Receptor estilizado, raíl completo y línea de energía.
  caja(r, m.acero, 0.1, 0.09, 0.38, 0, 0.05, -0.02);
  caja(r, m.aceroOscuro, 0.09, 0.05, 0.24, 0, -0.01, 0.02);
  caja(r, m.aceroClaro, 0.084, 0.018, 0.46, 0, 0.115, -0.18);
  for (let i = 0; i < 18; i++) caja(r, m.aceroOscuro, 0.088, 0.012, 0.018, 0, 0.127, -0.39 + i * 0.03);
  caja(r, m.acento, 0.008, 0.012, 0.3, 0.052, 0.076, -0.06);
  caja(r, m.acento, 0.008, 0.012, 0.3, -0.052, 0.076, -0.06);
  caja(r, m.goma, 0.008, 0.044, 0.085, 0.053, 0.048, 0.06);
  tornillos(r, m.aceroClaro, 0, 0.055, [-0.1, 0.11], 0.011);
  // Guardamanos estilizado con ranuras y cañón largo flotante.
  caja(r, m.polimero, 0.096, 0.09, 0.36, 0, 0.05, -0.36);
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 5; i++) caja(r, m.goma, 0.006, 0.03, 0.042, lado * 0.051, 0.045, -0.23 - i * 0.06);
  }
  for (let i = 0; i < 5; i++) caja(r, m.aceroOscuro, 0.056, 0.012, 0.02, 0, 0.1, -0.23 - i * 0.06);
  caja(r, m.acento, 0.012, 0.02, 0.3, 0, 0.012, -0.36);
  cil(r, m.aceroOscuro, 0.036, 0.036, 0.045, 10, 0, 0.06, -0.55, Math.PI / 2);
  cil(r, m.acero, 0.018, 0.02, 0.46, 12, 0, 0.06, -0.79, Math.PI / 2);
  for (let i = 0; i < 4; i++) cil(r, m.aceroOscuro, 0.022, 0.022, 0.012, 10, 0, 0.06, -0.64 - i * 0.09, Math.PI / 2);
  // Freno de boca tipo jaula.
  cil(r, m.aceroOscuro, 0.036, 0.032, 0.14, 12, 0, 0.06, -1.04, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    caja(r, m.goma, 0.084, 0.018, 0.03, 0, 0.06, -1.0 - i * 0.034);
    caja(r, m.goma, 0.03, 0.076, 0.03, 0, 0.06, -1.0 - i * 0.034);
  }
  caja(r, m.acento, 0.05, 0.01, 0.02, 0, 0.06, -1.115);
  // Bípode plegado.
  caja(r, m.aceroOscuro, 0.038, 0.032, 0.055, 0, 0.0, -0.5);
  for (const lado of [-1, 1]) {
    cil(r, m.acero, 0.009, 0.009, 0.26, 8, lado * 0.022, -0.018, -0.6, Math.PI / 2 + 0.14, 0, lado * 0.14);
    cil(r, m.goma, 0.015, 0.015, 0.032, 8, lado * 0.038, -0.036, -0.72, Math.PI / 2);
  }
  // Cargador extraíble pequeño.
  const cargador = nodo(r, 0, -0.045, 0.0, 0.04);
  caja(cargador, m.aceroOscuro, 0.064, 0.12, 0.11, 0, -0.06, 0);
  caja(cargador, m.acento, 0.068, 0.016, 0.115, 0, -0.125, 0);
  for (let i = 0; i < 2; i++) caja(cargador, m.goma, 0.068, 0.008, 0.114, 0, -0.04 - i * 0.03, 0);
  // Empuñadura ergonómica, disparador y guardamonte.
  const empune = nodo(r, 0, -0.075, 0.17, -0.28);
  caja(empune, m.polimero, 0.066, 0.19, 0.086, 0, -0.09, 0);
  caja(empune, m.polimeroTan, 0.072, 0.075, 0.088, 0, -0.065, 0);
  for (let i = 0; i < 3; i++) caja(empune, m.goma, 0.016, 0.016, 0.09, 0, -0.035 - i * 0.042, -0.034);
  caja(empune, m.aceroOscuro, 0.07, 0.02, 0.09, 0, -0.188, 0);
  caja(r, m.aceroOscuro, 0.018, 0.052, 0.018, 0, -0.105, 0.02);
  caja(r, m.aceroOscuro, 0.018, 0.014, 0.11, 0, -0.136, -0.025);
  caja(r, m.aceroOscuro, 0.018, 0.045, 0.018, 0, -0.112, -0.078);
  caja(r, m.aceroClaro, 0.014, 0.05, 0.02, 0, -0.102, -0.02, 0.28);
  // Cerrojo de cerrojo con palanca y bola.
  const cerrojo = nodo(r, 0, 0, 0);
  cil(cerrojo, m.aceroClaro, 0.012, 0.012, 0.14, 8, 0.068, 0.075, 0.09, 0, 0, Math.PI / 2.6);
  malla(cerrojo, esferaSuave(0.022, 18, 12), m.aceroOscuro, 0.1, 0.032, 0.09);
  caja(cerrojo, m.aceroOscuro, 0.024, 0.024, 0.12, 0.062, 0.06, 0.09);
  // Culata de precisión con carrillera y apoyo trasero.
  cil(r, m.aceroOscuro, 0.026, 0.026, 0.1, 10, 0, 0.05, 0.22, Math.PI / 2);
  caja(r, m.polimero, 0.08, 0.13, 0.38, 0, 0.015, 0.44);
  caja(r, m.polimeroTan, 0.078, 0.05, 0.2, 0, 0.105, 0.42);
  caja(r, m.goma, 0.094, 0.17, 0.035, 0, 0.005, 0.64);
  caja(r, m.acento, 0.008, 0.03, 0.2, 0.042, 0.02, 0.44);
  caja(r, m.acento, 0.008, 0.03, 0.2, -0.042, 0.02, 0.44);
  caja(r, m.aceroOscuro, 0.056, 0.03, 0.085, 0, -0.068, 0.56);
  cil(r, m.aceroClaro, 0.014, 0.014, 0.05, 8, 0.03, -0.098, 0.56, 0, 0, 0);
  caja(r, m.goma, 0.04, 0.022, 0.13, 0.07, 0.02, 0.4);
  // Mira telescópica con lentes, torretas y anillas.
  const mira = nodo(r, 0, 0.2, -0.04);
  cil(mira, m.aceroOscuro, 0.032, 0.032, 0.34, 14, 0, 0, 0, Math.PI / 2);
  cil(mira, m.aceroOscuro, 0.03, 0.049, 0.12, 14, 0, 0, -0.22, Math.PI / 2);
  cil(mira, m.aceroOscuro, 0.043, 0.036, 0.1, 14, 0, 0, 0.2, Math.PI / 2);
  cil(mira, m.acento, 0.0495, 0.0495, 0.016, 14, 0, 0, -0.272, Math.PI / 2);
  cil(mira, m.acento, 0.037, 0.037, 0.014, 14, 0, 0, 0.245, Math.PI / 2);
  cil(mira, m.aceroClaro, 0.026, 0.026, 0.02, 10, 0, 0.045, 0, 0, 0, 0);
  cil(mira, m.aceroClaro, 0.024, 0.024, 0.02, 10, 0.038, 0, 0, 0, 0, Math.PI / 2);
  malla(mira, new THREE.CircleGeometry(0.044, 18), m.lente, 0, 0, -0.281, 0, Math.PI, 0);
  malla(mira, new THREE.CircleGeometry(0.035, 18), m.lente, 0, 0, 0.251);
  malla(mira, toroSuave(0.016, 0.0016, 10, 32), m.ret, 0, 0, -0.283);
  for (const z of [-0.1, 0.07]) {
    caja(mira, m.aceroOscuro, 0.04, 0.07, 0.03, 0, -0.06, z);
    caja(mira, m.acero, 0.057, 0.058, 0.03, 0, 0, z);
  }
  // Miras de respaldo plegadas.
  caja(r, m.aceroOscuro, 0.06, 0.02, 0.04, 0, 0.145, -0.42);
  caja(r, m.aceroOscuro, 0.05, 0.022, 0.035, 0, 0.145, 0.16);
  return {
    grupo: r,
    cargador,
    cerrojo,
    boca: [0, 0.06, -1.12],
    eyeccion: [0.06, 0.075, 0.06],
    mira: { y: 0.2, z: -0.04 },
    pose: { pos: [0.38, -0.31, -1.0], rot: [0.025, 0.22, -0.03], escala: 0.5 },
    manos: {
      derecha: [0.005, -0.105, 0.185, -0.28, 0, 0],
      izquierda: [0.005, -0.075, -0.43, 0.12, 0, 0.08],
    },
  };
}


export function construirModelo(id, mats) {
  switch (id) {
    case 'k9': return construirK9(mats);
    case 'titan12': return construirTitan12(mats);
    case 'avispa9': return construirAvispa9(mats);
    case 'colmillo50': return construirColmillo50(mats);
    case 'halcon2': return construirHalcon2(mats);
    case 'vk7':
    default: return construirVk7(mats);
  }
}
