import * as THREE from 'three';

// Render directo a resolución completa. Antes se pintaba en un objetivo de
// 180p y se escalaba con nearest: eso hacía que todo se viera pixelado y que
// las balas y los detalles pequeños desaparecieran. El HUD sigue en DOM.
export function crearPixel(renderer) {
  return {
    ajustar() {},
    render(escena, camara) {
      renderer.render(escena, camara);
      return {
        llamadas: renderer.info.render.calls,
        triangulos: renderer.info.render.triangles,
      };
    },
  };
}

export function configurarRenderer(renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
}
