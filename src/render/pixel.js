import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

// Render directo a resolución completa con cadena de posprocesado ligera:
// escena (+ arma en primera persona) -> bloom HDR -> ACES Filmic -> etalonaje
// (contraste, viñeta, grano fino y aberración cromática muy sutil en bordes).
// El HUD sigue en DOM. Si el compositor no estuviera disponible, se vuelve al
// render directo sin romper nada.

const GradoShader = {
  uniforms: {
    tDiffuse: { value: null },
    tiempo: { value: 0 },
    resolucion: { value: new THREE.Vector2(1280, 720) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float tiempo;
    uniform vec2 resolucion;
    varying vec2 vUv;
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      // Aberración cromática muy leve, solo hacia los bordes.
      vec2 off = c * r2 * 0.004;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;

      // Contraste fílmico suave y separación cálida/fría.
      col = col * col * (3.0 - 2.0 * col) * 0.16 + col * 0.84;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 1.06);
      col.rgb += vec3(0.012, 0.004, -0.012) * (1.0 - luma);
      col.rgb += vec3(-0.004, 0.002, 0.010) * luma;

      // Viñeta óptica.
      float vig = smoothstep(0.98, 0.28, length(c * vec2(1.04, 1.0)));
      col *= mix(0.78, 1.0, vig);

      // Grano de película fino y estático por píxel/tiempo.
      float n = hash(floor(vUv * resolucion * 0.75) + floor(tiempo * 24.0) * 7.13) - 0.5;
      col += n * 0.012;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

export function configurarRenderer(renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}

export function crearPixel(renderer, opciones = {}) {
  const arma = opciones.arma || null;
  let composer = null;
  let bloom = null;
  let grado = null;
  let armaPass = null;
  let renderPass = null;
  let gtaoPass = null;
  let tiempo = 0;
  let usaCompositor = false;

  function construir() {
    try {
      const tam = renderer.getSize(new THREE.Vector2());
      const w = Math.max(2, Math.floor(tam.x));
      const h = Math.max(2, Math.floor(tam.y));
      const dpr = renderer.getPixelRatio();
      const objetivo = new THREE.WebGLRenderTarget(Math.floor(w * dpr), Math.floor(h * dpr), {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      composer = new EffectComposer(renderer, objetivo);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);

      renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
      renderPass.enabled = false;
      composer.addPass(renderPass);

      if (arma && arma.escena && arma.camara) {
        armaPass = new RenderPass(arma.escena, arma.camara);
        armaPass.clear = false;
        armaPass.clearDepth = true;
        armaPass.enabled = false;
        composer.addPass(armaPass);
      }

      // Antialiasing morfológico antes del bloom y del tone mapping.
      composer.addPass(new SMAAPass());

      // Oclusión ambiental a media resolución para asentar superficies y
      // dar profundidad sin encarecer demasiado el fotograma.
      try {
        gtaoPass = new GTAOPass(new THREE.Scene(), new THREE.PerspectiveCamera(), Math.max(2, Math.floor(w * dpr / 2)), Math.max(2, Math.floor(h * dpr / 2)));
        gtaoPass.output = GTAOPass.OUTPUT.Default;
        gtaoPass.blendIntensity = 0.5;
        gtaoPass.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 0.5, scale: 1, samples: 8, screenSpaceRadius: false });
        gtaoPass.updatePdMaterial({ rings: 2, samples: 8, radius: 4 });
        composer.addPass(gtaoPass);
      } catch (error) {
        console.warn('GTAO no disponible; se omite la oclusión ambiental.', error);
        gtaoPass = null;
      }

      bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.26, 0.5, 0.9);
      composer.addPass(bloom);

      composer.addPass(new OutputPass());

      grado = new ShaderPass(GradoShader);
      grado.uniforms.resolucion.value.set(w * dpr, h * dpr);
      composer.addPass(grado);
      usaCompositor = true;
    } catch (error) {
      console.warn('Posprocesado no disponible; render directo.', error);
      composer = null;
      usaCompositor = false;
    }
  }

  construir();
  renderer.info.autoReset = false;

  return {
    ajustar() {
      const tam = renderer.getSize(new THREE.Vector2());
      const w = Math.max(2, Math.floor(tam.x));
      const h = Math.max(2, Math.floor(tam.y));
      if (composer) {
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(w, h);
        if (gtaoPass) {
          const dpr = renderer.getPixelRatio();
          gtaoPass.setSize(Math.max(2, Math.floor(w * dpr / 2)), Math.max(2, Math.floor(h * dpr / 2)));
        }
      }
      if (grado) grado.uniforms.resolucion.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    },
    render(escena, camara, dt = 1 / 60, armaVisible = null) {
      renderer.info.reset();
      const mostrarArma =
        armaVisible == null ? !!(arma && arma.visible) : !!armaVisible && !!arma;
      if (composer && usaCompositor) {
        renderPass.scene = escena;
        renderPass.camera = camara;
        renderPass.enabled = true;
        if (armaPass) {
          armaPass.scene = arma.escena;
          armaPass.camera = arma.camara;
          armaPass.enabled = mostrarArma;
        }
        if (gtaoPass) {
          gtaoPass.scene = escena;
          gtaoPass.camera = camara;
        }
        tiempo += dt;
        grado.uniforms.tiempo.value = tiempo;
        composer.render(dt);
      } else {
        renderer.autoClear = true;
        renderer.render(escena, camara);
        if (mostrarArma && arma) {
          renderer.autoClear = false;
          renderer.clearDepth();
          renderer.render(arma.escena, arma.camara);
          renderer.autoClear = true;
        }
      }
      return {
        llamadas: renderer.info.render.calls,
        triangulos: renderer.info.render.triangles,
      };
    },
  };
}
