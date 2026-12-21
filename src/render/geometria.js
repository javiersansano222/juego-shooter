import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Geometría suavizada para reducir el aspecto de bloques poligonales.
// Las cajas llevan aristas redondeadas; cilindros, esferas y cápsulas usan
// más segmentos para que las normales se lean continuas bajo la luz PBR.

export function cajaRedondeada(ancho, alto, fondo, radio = 0.02, segmentos = 2) {
  const r = Math.max(0.0005, Math.min(radio, Math.min(ancho, alto, fondo) * 0.45));
  return new RoundedBoxGeometry(ancho, alto, fondo, segmentos, r);
}

export function cilindroSuave(radioArriba, radioAbajo, alto, segmentos = 16) {
  return new THREE.CylinderGeometry(radioArriba, radioAbajo, alto, Math.max(12, segmentos), 1);
}

export function esferaSuave(radio, segmentosAncho = 24, segmentosAlto = 16) {
  return new THREE.SphereGeometry(radio, segmentosAncho, segmentosAlto);
}

export function capsulaSuave(radio, largo, segmentosTapa = 8, segmentosRadial = 16) {
  return new THREE.CapsuleGeometry(radio, largo, segmentosTapa, segmentosRadial);
}

export function toroSuave(radio, tubo, segmentosRadial = 12, segmentosTubular = 48) {
  return new THREE.TorusGeometry(radio, tubo, segmentosRadial, segmentosTubular);
}
