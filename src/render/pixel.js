import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { pixelRatioDeCalidad, presetCalidad } from './calidad.js';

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
    velocidad: { value: 0 },
    entorno: { value: 0 },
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
    uniform float velocidad;
    uniform float entorno;
    varying vec2 vUv;
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      float r = sqrt(r2);

      // Centro con desenfoque radial muy leve al correr/deslizarse: solo
      // actúa en los bordes para no emborronar la mira.
      vec3 centro = texture2D(tDiffuse, vUv).rgb;
      if (velocidad > 0.002) {
        vec2 paso = c * (r2 * 0.02 * velocidad);
        vec3 barrido = centro * 0.4
          + texture2D(tDiffuse, vUv - paso).rgb * 0.2
          + texture2D(tDiffuse, vUv - paso * 0.5).rgb * 0.2
          + texture2D(tDiffuse, vUv + paso * 0.5).rgb * 0.2;
        centro = mix(centro, barrido, smoothstep(0.025, 0.32, r) * 0.6);
      }

      // Aberración cromática muy leve, crece un punto con la velocidad.
      vec2 off = c * r2 * (0.004 + 0.006 * velocidad);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = centro.g;
      col.b = texture2D(tDiffuse, vUv - off).b;

      // Curva fílmica suave: contraste en sombras y luces sin aplastar tonos.
      col = col * col * (3.0 - 2.0 * col) * 0.16 + col * 0.84;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float esVec = step(1.5, entorno);
      float esCiu = clamp(entorno, 0.0, 1.0) * (1.0 - esVec);
      float esAre = (1.0 - esCiu) * (1.0 - esVec);
      float saturacion = mix(1.0, 0.98, esCiu) + esVec * 0.07;
      col = mix(vec3(luma), col, saturacion);
      // Etalonaje: estación cálida-violeta, ciudad azul fría y vecindario
      // diurno limpio y luminoso.
      vec3 sombraTinte = vec3(0.012, 0.004, 0.028) * esAre
                       + vec3(0.0, 0.008, 0.024) * esCiu
                       + vec3(0.0, 0.006, 0.010) * esVec;
      vec3 luzTinte = vec3(0.02, 0.008, -0.01) * esAre
                    + vec3(0.016, 0.007, -0.006) * esCiu
                    + vec3(0.006, 0.008, 0.006) * esVec;
      col.rgb += sombraTinte * (1.0 - luma);
      col.rgb += luzTinte * luma;

      // Viñeta óptica suave.
      float vig = smoothstep(0.98, 0.28, length(c * vec2(1.04, 1.0)));
      col *= mix(0.8, 1.0, vig);

      // Grano de película fino y estático por píxel/tiempo.
      float n = hash(floor(vUv * resolucion * 0.75) + floor(tiempo * 24.0) * 7.13) - 0.5;
      col += n * 0.01;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

export function configurarRenderer(renderer, calidad = 'media') {
  const preset = presetCalidad(calidad);
  renderer.setPixelRatio(pixelRatioDeCalidad(preset, window.devicePixelRatio || 1));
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
  let smaa = null;
  let grado = null;
  let armaPass = null;
  let renderPass = null;
  let tiempo = 0;
  let usaCompositor = false;
  let calidad = presetCalidad(opciones.calidad ?? 'media');

  function construir() {
    try {
      const tam = renderer.getSize(new THREE.Vector2());
      const w = Math.max(2, Math.floor(tam.x));
      const h = Math.max(2, Math.floor(tam.y));
      const dpr = renderer.getPixelRatio();
      calidad = presetCalidad(opciones.calidad ?? 'media');
      const objetivo = new THREE.WebGLRenderTarget(Math.floor(w * dpr), Math.floor(h * dpr), {
        type: THREE.HalfFloatType,
        samples: calidad.smaa ? 4 : 0,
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

      // Antialiasing morfológico antes del bloom y del tone mapping. En baja
      // se apagan SMAA y bloom para aliviar GPU en equipos modestos.
      smaa = new SMAAPass();
      smaa.enabled = calidad.smaa;
      composer.addPass(smaa);

      bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.55, 0.92);
      bloom.enabled = calidad.bloom;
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

  function ajustarResolucion() {
    const tam = renderer.getSize(new THREE.Vector2());
    const w = Math.max(2, Math.floor(tam.x));
    const h = Math.max(2, Math.floor(tam.y));
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
    }
    if (grado) grado.uniforms.resolucion.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  }

  return {
    get calidad() {
      return calidad.id;
    },
    ajustar() {
      ajustarResolucion();
    },
    aplicarCalidad(valor) {
      calidad = presetCalidad(valor);
      renderer.setPixelRatio(pixelRatioDeCalidad(calidad, window.devicePixelRatio || 1));
      if (smaa) smaa.enabled = calidad.smaa;
      if (bloom) bloom.enabled = calidad.bloom;
      ajustarResolucion();
      return calidad.id;
    },
    // Escalón adaptativo del preset AUTO: ajusta resolución interna, SMAA y
    // bloom sin cambiar texturas, sombras ni el resto de la escena.
    aplicarAdaptativo(escalon) {
      const razon = Math.max(0.5, Number(escalon?.pixelRatio) || 1);
      calidad = {
        ...calidad,
        id: 'auto',
        pixelRatio: razon,
        smaa: escalon?.smaa !== false,
        bloom: escalon?.bloom !== false,
      };
      renderer.setPixelRatio(pixelRatioDeCalidad(calidad, window.devicePixelRatio || 1));
      if (smaa) smaa.enabled = calidad.smaa;
      if (bloom) bloom.enabled = calidad.bloom;
      ajustarResolucion();
      return {
        pixelRatio: renderer.getPixelRatio(),
        smaa: calidad.smaa,
        bloom: calidad.bloom,
      };
    },
    render(escena, camara, dt = 1 / 60, armaVisible = null, efectos = {}) {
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
        tiempo += dt;
        grado.uniforms.tiempo.value = tiempo;
        grado.uniforms.velocidad.value = Math.max(0, Math.min(1, efectos.velocidad ?? 0));
        const esVecindario = efectos.entorno === 'vecindario' || efectos.entorno === 2;
        grado.uniforms.entorno.value =
          efectos.entorno === 'ciudad' || efectos.entorno === 1 ? 1 : esVecindario ? 2 : 0;
        if (bloom) {
          bloom.threshold = esVecindario ? 0.98 : 0.92;
          bloom.strength = esVecindario ? 0.11 : 0.22;
        }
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
