import * as THREE from 'three';
import { CAJAS, ZONA, CHECKPOINTS } from '../mundo/arena1.js';
import {
  texturaPlataformaLado,
  texturaTapa,
  texturaMuro,
  texturaSuelo,
  texturaPlaneta,
  texturaLetrero,
  texturaGlow,
} from './texturas.js';
import { crearPersonaje, animarPersonaje } from './personaje.js';
import { obtenerCamuflaje } from '../logic/progresion.js';
import { crearCiudad } from './ciudad.js';
import { crearVecindario } from './vecindario.js';
import { crearPodio } from './podio.js';
import { cajaRedondeada, toroSuave } from './geometria.js';
import { metalPBR, aplicarPBR } from './pbr.js';
import { presetCalidad } from './calidad.js';

// Envuelve un personaje reconstruible dentro de un grupo estable: así el menú
// puede cambiar clase y camuflaje sin que la escena pierda la referencia.
function liberarPersonaje(wrapper) {
  for (const hijo of [...wrapper.children]) {
    hijo.traverse((obj) => {
      // Los meshes del operativo GLB comparten geometría y mapas con el
      // prototipo; solo se liberan los materiales clonados por personaje.
      if (obj.userData?.compartido) {
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        for (const m of mats) if (m.dispose) m.dispose();
        return;
      }
      if (obj.geometry?.dispose) obj.geometry.dispose();
      // El equipo táctico usa geometrías propias pero materiales y mapas
      // compartidos entre todos los operativos: no deben destruirse aquí.
      if (obj.userData?.materialCompartido) return;
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        if (m.map?.dispose) m.map.dispose();
        if (m.dispose) m.dispose();
      }
    });
    if (hijo.userData) hijo.userData.cancelado = true;
    wrapper.remove(hijo);
  }
  wrapper.userData = {};
}

function rellenarPersonaje(wrapper, escala, opciones) {
  liberarPersonaje(wrapper);
  const interno = crearPersonaje({ ...opciones, escala });
  wrapper.add(interno);
  // Misma referencia: el montaje asíncrono del GLB actualiza el userData que
  // usa animarPersonaje(wrapper) sin copias desactualizadas.
  wrapper.userData = interno.userData;
  return interno;
}

export function crearEscena({ entornos = null, calidad = 'media' } = {}) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x383c86);
  escena.fog = new THREE.Fog(0x5a3c8e, 70, 240);
  let presetActual = presetCalidad(calidad);
  let entornosVivos = entornos;
  if (entornosVivos?.arena) {
    escena.environment = entornosVivos.arena;
    escena.environmentIntensity = 0.9;
  }

  const camara = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.05, 400);
  camara.rotation.order = 'YXZ';

  // Dos entornos conviven en la misma escena: la estación de la campaña y el
  // Distrito 09 del multijugador. Solo uno está visible a la vez.
  const grupoArena = new THREE.Group();
  escena.add(grupoArena);
  const ciudad = crearCiudad({ calidad });
  escena.add(ciudad.grupo);
  const vecindario = crearVecindario({ calidad });
  escena.add(vecindario.grupo);
  const podio = crearPodio();
  escena.add(podio.grupo);

  // --- Cielo ilustrado: degradado de atardecer espacial -------------------
  const cieloMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      modoCiudad: { value: 0 },
      modoVecindario: { value: 0 },
      tiempoNubes: { value: 0 },
      pasosNubes: { value: 8 },
      arriba: { value: new THREE.Color(0x33448f) },
      medio: { value: new THREE.Color(0x6d4aa6) },
      abajo: { value: new THREE.Color(0xff9e6c) },
      solDir: { value: new THREE.Vector3(0.42, 0.06, -0.9).normalize() },
      solColor: { value: new THREE.Color(0xffd08a) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform float modoCiudad;
      uniform float modoVecindario;
      uniform float tiempoNubes;
      uniform float pasosNubes;
      float hashCielo(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float ruidoCielo(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hashCielo(i), hashCielo(i+vec2(1.0,0.0)), f.x),
                   mix(hashCielo(i+vec2(0.0,1.0)), hashCielo(i+vec2(1.0)), f.x), f.y);
      }
      uniform vec3 arriba;
      uniform vec3 medio;
      uniform vec3 abajo;
      uniform vec3 solDir;
      uniform vec3 solColor;
      float fbmCielo(vec2 p) {
        return ruidoCielo(p) * 0.55
             + ruidoCielo(p * 2.03 + vec2(17.3, 9.1)) * 0.28
             + ruidoCielo(p * 4.11 + vec2(5.7, 23.4)) * 0.17;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        if (modoVecindario > 0.5) {
          // Cielo diurno limpio con degradado azul (valores contenidos para
          // que el bloom no lave la escena).
          vec3 cielo = mix(vec3(0.58, 0.77, 0.93), vec3(0.13, 0.36, 0.80), smoothstep(0.0, 0.72, h));
          // Luna/planeta lejano con halo: toque de colonia futurista.
          vec3 dLuna = normalize(vec3(0.56, 0.4, -0.72));
          float dl = max(dot(d, dLuna), 0.0);
          cielo += vec3(0.3, 0.5, 0.92) * pow(dl, 140.0) * 0.42;
          cielo += vec3(0.78, 0.88, 1.0) * smoothstep(0.9972, 0.9982, dl) * 0.85;
          float sDia = max(dot(d, normalize(vec3(0.42, 0.62, 0.32))), 0.0);
          cielo += vec3(1.0, 0.94, 0.80) * (pow(sDia, 48.0) * 0.28 + smoothstep(0.9992, 0.9998, sDia) * 1.4);
          // Nubes volumétricas: marcha por una capa de 0.24..0.62 de altura
          // con ruido fbm desplazado por el viento y sombreado hacia el sol.
          if (d.y > 0.015) {
            float pasos = min(10.0, max(2.0, pasosNubes));
            float h0 = 0.22;
            float h1 = 0.64;
            float dh = (h1 - h0) / pasos;
            float invY = 1.0 / max(d.y, 0.035);
            float transm = 1.0;
            vec3 acum = vec3(0.0);
            vec2 viento = vec2(tiempoNubes * 0.010, tiempoNubes * 0.0035);
            float jitter = 0.5;
            vec2 base = d.xz / (max(d.y, 0.0) + 0.38) * 2.35 + viento;
            for (int i = 0; i < 10; i++) {
              if (float(i) >= pasos) break;
              float hM = h0 + dh * (float(i) + jitter);
              vec2 p = base + vec2(hM * 0.85, hM * 0.55);
              float n = fbmCielo(p);
              float perfil = smoothstep(h0, h0 + 0.12, hM) * (1.0 - smoothstep(h1 - 0.16, h1, hM));
              float dens = smoothstep(0.44, 0.68, n) * perfil;
              if (dens > 0.002) {
                float nl = fbmCielo(p + normalize(vec3(0.42, 0.62, 0.32)).xz * 0.20);
                float luz = clamp(0.52 + (n - nl) * 3.0, 0.0, 1.0);
                vec3 colNube = mix(vec3(0.42, 0.52, 0.70), vec3(0.88, 0.91, 0.95), luz);
                colNube += vec3(1.0, 0.92, 0.78) * pow(sDia, 4.0) * 0.18;
                float a = 1.0 - exp(-dens * dh * 22.0);
                acum += transm * a * colNube;
                transm *= 1.0 - a;
                if (transm < 0.04) break;
              }
            }
            cielo = cielo * transm + acum;
          }
          // Calima cálida en el horizonte y grano fino.
          float calima = exp(-max(h, 0.0) * 9.0);
          cielo = mix(cielo, vec3(0.66, 0.80, 0.90), calima * 0.30 * (1.0 - smoothstep(0.0, 0.08, h)));
          cielo = mix(cielo, vec3(0.62, 0.76, 0.88), (1.0 - smoothstep(-0.04, 0.04, h)) * 0.72);
          cielo = max(cielo, vec3(0.06, 0.09, 0.13));
          float granoDia = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          cielo += (granoDia - 0.5) * 0.004;
          gl_FragColor = vec4(cielo, 1.0);
          return;
        }
        vec3 c = mix(abajo, medio, smoothstep(-0.12, 0.26, h));
        c = mix(c, arriba, smoothstep(0.22, 0.8, h));
        // Banda cálida justo sobre el horizonte.
        float horizonte = exp(-abs(h - 0.02) * 14.0);
        c += vec3(1.0, 0.44, 0.30) * horizonte * 0.30;
        // Resplandor del sol poniente y disco.
        float s = max(dot(d, solDir), 0.0);
        c += solColor * (pow(s, 12.0) * 0.24 + pow(s, 160.0) * 0.5);
        c += vec3(1.0, 0.9, 0.72) * smoothstep(0.9985, 0.9994, s) * 0.9;
        if (modoCiudad > 0.5) {
          vec2 uv = d.xz / max(d.y + 0.12, 0.08) * 2.8;
          float n = ruidoCielo(uv) * 0.50
                  + ruidoCielo(uv * 2.03 + 11.7) * 0.25
                  + ruidoCielo(uv * 4.11 + 23.1) * 0.15
                  + ruidoCielo(uv * 8.23 + 5.2) * 0.10;
          // Nubes suaves solo en la bóveda baja: cerca del cenit el cielo queda
          // limpio y sin manchas oscuras de ruido.
          float techoNubes = 1.0 - smoothstep(0.28, 0.64, d.y);
          float nube = smoothstep(0.46, 0.80, n)
                     * smoothstep(0.01, 0.14, d.y) * techoNubes;
          vec3 luzNube = mix(vec3(0.52, 0.60, 0.72), vec3(0.95, 0.82, 0.68), pow(s, 3.0));
          c = mix(c, luzNube, nube * 0.50);
        } else {
          // Vapor espacial y una banda suave de Vía Láctea que cruza el cenit:
          // mirar hacia arriba muestra cielo profundo con color, nunca negro.
          vec2 uvNeb = d.xz / max(abs(d.y) + 0.38, 0.28) * 1.8;
          float gas = ruidoCielo(uvNeb * 1.7 + 3.1) * 0.62
                    + ruidoCielo(uvNeb * 3.6 + 17.4) * 0.28
                    + ruidoCielo(uvNeb * 7.2 + 41.0) * 0.10;
          float surco = d.x * 0.62 - d.z * 0.78 + (gas - 0.5) * 0.10;
          float banda = exp(-surco * surco * 10.0);
          vec3 neb = mix(vec3(0.16, 0.10, 0.42), vec3(0.46, 0.20, 0.54), gas);
          c += neb * banda * (0.14 + 0.22 * gas) * smoothstep(0.0, 0.42, h);
          // Airglow frío en el cenit para dar profundidad y evitar el negro.
          c += vec3(0.055, 0.085, 0.24) * smoothstep(0.22, 1.0, h) * (0.6 + 0.4 * gas);
          // Un velo tenue de vapor estelar uniforme: incluso sin banda, el
          // cielo profundo siempre conserva color y luminosidad.
          c += vec3(0.045, 0.06, 0.17) * smoothstep(0.12, 0.7, h) * (0.45 + 0.55 * gas);
        }
        // Suelo de color: en cualquier dirección el cielo conserva un azul
        // profundo legible, de modo que nunca puede verse negro.
        c = max(c, vec3(0.045, 0.055, 0.13));
        // Dithering para evitar escalones en el degradado.
        float grano = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        c += (grano - 0.5) * 0.012;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), cieloMat);
  escena.add(cielo);

  // Estrellas redondas y suaves, en dos capas para dar profundidad. El shader
  // dibuja un núcleo brillante con halo circular (no píxeles cuadrados).
  const paletaEstrellas = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbfe8ff),
    new THREE.Color(0xffd9a8),
    new THREE.Color(0xffb7d9),
    new THREE.Color(0xd7c8ff),
  ];
  const estrellaMat = (tamano, opacidad) => new THREE.ShaderMaterial({
    uniforms: {
      tamano: { value: tamano },
      opacidad: { value: opacidad },
    },
    vertexShader: `
      attribute vec3 color;
      varying vec3 vColor;
      uniform float tamano;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = tamano * (320.0 / max(1.0, -mv.z));
      }`,
    fragmentShader: `
      varying vec3 vColor;
      uniform float opacidad;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        if (d > 0.5) discard;
        float halo = smoothstep(0.5, 0.04, d);
        float nucleo = smoothstep(0.16, 0.0, d);
        float a = halo * halo * 0.62 + nucleo;
        gl_FragColor = vec4(vColor * (0.8 + nucleo * 1.7), a * opacidad);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  function capaEstrellas(cantidad, tamano, opacidad, radioMin, radioMax) {
    const pos = [];
    const col = [];
    for (let i = 0; i < cantidad; i++) {
      const radio = radioMin + Math.random() * (radioMax - radioMin);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos.push(
        radio * Math.sin(phi) * Math.cos(theta),
        radio * Math.cos(phi) * 0.82 + 18,
        radio * Math.sin(phi) * Math.sin(theta)
      );
      const c = paletaEstrellas[Math.floor(Math.random() * paletaEstrellas.length)];
      const brillo = 0.65 + Math.random() * 0.35;
      col.push(c.r * brillo, c.g * brillo, c.b * brillo);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return new THREE.Points(geo, estrellaMat(tamano, opacidad));
  }
  const estrellasGrupo = new THREE.Group();
  estrellasGrupo.add(capaEstrellas(950, 1.45, 0.95, 170, 250));
  estrellasGrupo.add(capaEstrellas(120, 5.2, 0.9, 165, 235));
  escena.add(estrellasGrupo);

  // Planeta anillado al fondo: da color y escala al conjunto.
  const planeta = new THREE.Group();
  const esfera = new THREE.Mesh(
    new THREE.SphereGeometry(38, 48, 32),
    new THREE.MeshBasicMaterial({ map: texturaPlaneta(), fog: false, toneMapped: false })
  );
  planeta.add(esfera);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texturaGlow('rgba(255,166,120,0.95)', 'rgba(255,80,120,0)'),
      color: 0xffb27a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.6,
      fog: false,
      toneMapped: false,
    })
  );
  halo.scale.set(132, 132, 1);
  planeta.add(halo);
  const anillos = new THREE.Mesh(
    new THREE.RingGeometry(47, 66, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffc46b,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    })
  );
  anillos.rotation.set(-1.18, 0.18, 0.34);
  planeta.add(anillos);
  planeta.position.set(-105, 78, -205);
  grupoArena.add(planeta);

  // Silueta de ciudad lejana para llenar el horizonte de la arena.
  const ciudadLejana = new THREE.Group();
  for (let i = 0; i < 28; i++) {
    const alto = 8 + Math.random() * 44;
    const ancho = 5 + Math.random() * 12;
    const torre = new THREE.Mesh(
      new THREE.BoxGeometry(ancho, alto, ancho * 0.8),
      new THREE.MeshStandardMaterial({
        color: 0x241448,
        roughness: 0.85,
        metalness: 0.2,
        emissive: 0x2a1248,
        emissiveIntensity: 0.65,
      })
    );
    torre.position.set(-90 + Math.random() * 180, -20 + alto / 2, -105 - Math.random() * 70);
    ciudadLejana.add(torre);

    const alturaVentana = torre.position.y + alto * 0.22;
    const ventana = new THREE.Mesh(
      new THREE.PlaneGeometry(ancho * 0.62, 1.4),
      new THREE.MeshBasicMaterial({
        color: i % 2 ? 0x69f5ff : 0xffb070,
        transparent: true,
        opacity: 0.62,
        toneMapped: false,
      })
    );
    ventana.position.set(torre.position.x, alturaVentana, torre.position.z + ancho * 0.42);
    ciudadLejana.add(ventana);
    if (i % 3 === 0) {
      const remate = new THREE.Mesh(
        new THREE.PlaneGeometry(ancho * 1.02, 0.5),
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0xff6fae : 0x8ffcff,
          transparent: true,
          opacity: 0.8,
          toneMapped: false,
        })
      );
      remate.position.set(torre.position.x, torre.position.y + alto / 2, torre.position.z + ancho * 0.41);
      ciudadLejana.add(remate);
    }
  }
  grupoArena.add(ciudadLejana);

  // Rejilla de energía en el vacío: referencia de profundidad.
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 460),
    new THREE.MeshBasicMaterial({
      map: texturaSuelo(),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      toneMapped: false,
      fog: true,
    })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = -24;
  grupoArena.add(suelo);

  // --- Luces -------------------------------------------------------------
  // Atardecer con sol bajo y cálido como luz clave, relleno cian y
  // contraluz magenta: volumen y sombras largas sin aplanar los materiales.
  const cieloLuz = new THREE.HemisphereLight(0xffd2b8, 0x2b1c45, 0.9);
  grupoArena.add(cieloLuz);

  const sol = new THREE.DirectionalLight(0xffc48a, 3.1);
  sol.position.set(-34, 22, -36);
  sol.castShadow = true;
  sol.shadow.mapSize.set(presetActual.sombra, presetActual.sombra);
  sol.shadow.camera.left = -44;
  sol.shadow.camera.right = 44;
  sol.shadow.camera.top = 44;
  sol.shadow.camera.bottom = -44;
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 150;
  sol.shadow.bias = -0.00035;
  sol.shadow.normalBias = 0.026;
  grupoArena.add(sol, sol.target);
  sol.target.position.set(0, 2, -8);

  const relleno = new THREE.DirectionalLight(0x6fd8ff, 1.05);
  relleno.position.set(34, 16, 18);
  grupoArena.add(relleno);

  const rim = new THREE.DirectionalLight(0xff6fb0, 0.95);
  rim.position.set(-30, 10, -42);
  grupoArena.add(rim);

  const contraluz = new THREE.PointLight(0xff9b5a, 32, 58, 1.7);
  contraluz.position.set(0, 12, 2);
  grupoArena.add(contraluz);

  const luzCian = new THREE.PointLight(0x4de8ff, 38, 62, 1.8);
  luzCian.position.set(-13, 9, -15);
  grupoArena.add(luzCian);

  const luzRosa = new THREE.PointLight(0xff6fae, 22, 48, 1.8);
  luzRosa.position.set(12, 6, 10);
  grupoArena.add(luzRosa);

  // --- Materiales de la arena -------------------------------------------
  const setMetalArena = metalPBR({
    key: 'arena', base: '#3a3f4a', base2: '#23262e', brillo: '#8a94a4',
    repeticiones: [2, 2], oxido: 0.12, semilla: 11,
  });
  const matTapa = new THREE.MeshPhysicalMaterial({
    map: texturaTapa(),
    normalMap: setMetalArena.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: setMetalArena.roughnessMap,
    roughness: 0.96,
    metalness: 0.12,
    clearcoat: 0.06,
    clearcoatRoughness: 0.7,
    color: 0xf1ede6,
    emissive: 0x120c08,
    emissiveIntensity: 0.05,
    envMapIntensity: 0.8,
  });
  const matLado = new THREE.MeshPhysicalMaterial({
    map: texturaPlataformaLado(),
    normalMap: setMetalArena.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: setMetalArena.roughnessMap,
    roughness: 0.56,
    metalness: 0.32,
    clearcoat: 0.14,
    clearcoatRoughness: 0.45,
    emissive: 0x2a1420,
    emissiveIntensity: 0.12,
    envMapIntensity: 1.1,
  });
  const matMuro = new THREE.MeshPhysicalMaterial({
    map: texturaMuro(),
    normalMap: setMetalArena.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: setMetalArena.roughnessMap,
    roughness: 0.5,
    metalness: 0.4,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    emissive: 0x123a4a,
    emissiveIntensity: 0.26,
    envMapIntensity: 1.15,
  });

  const neonCian = new THREE.MeshBasicMaterial({ color: 0x8ffcff, toneMapped: false });
  const neonNaranja = new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false });
  const neonRosa = new THREE.MeshBasicMaterial({ color: 0xff6fae, toneMapped: false });
  const neonHaloCian = new THREE.MeshBasicMaterial({
    color: 0x8ffcff,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const texGlowCian = texturaGlow('rgba(180,248,255,0.95)', 'rgba(60,200,255,0)');
  const texGlowCalido = texturaGlow('rgba(255,226,170,1)', 'rgba(255,120,40,0)');

  function cinta(ancho, alto, fondo, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), material);
    m.position.set(x, y, z);
    grupoArena.add(m);
    return m;
  }

  function glowSprite(textura, color, escala, x, y, z, opacidad = 0.6) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textura,
        color,
        transparent: true,
        opacity: opacidad,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(escala, escala, 1);
    grupoArena.add(sprite);
    return sprite;
  }

  const balizasCamino = [];
  for (const caja of CAJAS) {
    const ancho = caja.max[0] - caja.min[0];
    const alto = caja.max[1] - caja.min[1];
    const fondo = caja.max[2] - caja.min[2];
    const esCobertura = caja.tipo === 'cobertura';
    const geo = cajaRedondeada(ancho, alto, fondo, Math.min(0.08, Math.min(ancho, alto, fondo) * 0.12), esCobertura ? 1 : 2);
    const esPlataforma = caja.tipo !== 'muro' && !esCobertura;
    const materiales = esPlataforma
      ? [matLado, matLado, matTapa, matLado, matLado, matLado]
      : matMuro;
    const malla = new THREE.Mesh(geo, materiales);
    const cx = (caja.min[0] + caja.max[0]) / 2;
    const cy = (caja.min[1] + caja.max[1]) / 2;
    const cz = (caja.min[2] + caja.max[2]) / 2;
    malla.position.set(cx, cy, cz);
    malla.castShadow = true;
    malla.receiveShadow = true;
    grupoArena.add(malla);

    if (esCobertura) {
      // Contenedores de cobertura: marco ámbar en la tapa para leerlos como
      // obstáculo táctico y no como plataforma pisable.
      const y = caja.max[1] - 0.05;
      cinta(ancho + 0.1, 0.07, 0.1, neonNaranja, cx, y, caja.min[2] - 0.04);
      cinta(ancho + 0.1, 0.07, 0.1, neonNaranja, cx, y, caja.max[2] + 0.04);
      cinta(0.1, 0.07, fondo + 0.1, neonNaranja, caja.min[0] - 0.04, y, cz);
      cinta(0.1, 0.07, fondo + 0.1, neonNaranja, caja.max[0] + 0.04, y, cz);
      // Asas / refuerzos laterales discretos.
      for (const lado of [-1, 1]) {
        cinta(0.05, alto * 0.62, 0.06, neonCian, cx + lado * (ancho / 2 + 0.03), cy, cz + fondo * 0.3);
        cinta(0.05, alto * 0.62, 0.06, neonCian, cx + lado * (ancho / 2 + 0.03), cy, cz - fondo * 0.3);
      }
    } else if (esPlataforma) {
      const y = caja.max[1] + 0.035;
      // Marco de neón en el borde superior: cada plataforma se lee al instante.
      cinta(ancho + 0.14, 0.075, 0.12, neonCian, cx, y, caja.min[2] - 0.05);
      cinta(ancho + 0.14, 0.075, 0.12, neonNaranja, cx, y, caja.max[2] + 0.05);
      cinta(0.12, 0.075, fondo + 0.14, neonNaranja, caja.min[0] - 0.05, y, cz);
      cinta(0.12, 0.075, fondo + 0.14, neonCian, caja.max[0] + 0.05, y, cz);
      // Halo suave sobre el borde.
      cinta(ancho + 0.3, 0.02, 0.34, neonHaloCian, cx, y + 0.05, caja.max[2] + 0.05);
      cinta(0.34, 0.02, fondo + 0.3, neonHaloCian, cx - ancho / 2 - 0.05, y + 0.05, cz);

      // Luz bajo la plataforma: refuerza que flota.
      cinta(ancho * 0.78, 0.06, 0.08, neonRosa, cx, caja.min[1] - 0.04, caja.min[2] + 0.2);
      cinta(ancho * 0.78, 0.06, 0.08, neonCian, cx, caja.min[1] - 0.04, caja.max[2] - 0.2);
      // Costillas laterales.
      for (const lado of [-1, 1]) {
        cinta(0.09, alto * 0.72, 0.1, neonNaranja, cx + lado * (ancho / 2 + 0.045), cy, caja.min[2] + 0.35);
        cinta(0.09, alto * 0.72, 0.1, neonNaranja, cx + lado * (ancho / 2 + 0.045), cy, caja.max[2] - 0.35);
      }

      // Balizas flotantes en las esquinas de la plataforma.
      for (const [sx, sz] of [[-1, -1], [1, 1]]) {
        const baliza = glowSprite(
          texGlowCian,
          0x8ffcff,
          1.5,
          cx + sx * (ancho / 2 - 0.1),
          caja.max[1] + 0.55,
          cz + sz * (fondo / 2 - 0.1),
          0.55
        );
        balizasCamino.push({ sprite: baliza, baseY: baliza.position.y, fase: Math.random() * 6.28 });
      }
    } else {
      // Franjas verticales en los muros.
      for (let y = caja.min[1] + 2; y < caja.max[1]; y += 3.1) {
        cinta(0.09, 1.4, 0.09, neonNaranja, caja.max[0] + 0.04, y, cz + fondo * 0.28);
        cinta(0.09, 0.5, 0.09, neonCian, caja.max[0] + 0.04, y + 0.9, cz - fondo * 0.3);
      }
    }
  }

  // --- Letreros y holografía --------------------------------------------
  function letrero(texto, sub, x, y, z, ancho, alto, color) {
    const malla = new THREE.Mesh(
      new THREE.PlaneGeometry(ancho, alto),
      new THREE.MeshBasicMaterial({
        map: texturaLetrero(texto, color, sub),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      })
    );
    malla.position.set(x, y, z);
    grupoArena.add(malla);
    return malla;
  }

  const letreroPrincipal = letrero('IRON VEIL', 'SECTOR 09', 0, 11.2, -31, 16, 4, '#8ffcff');
  letrero('ARENA 01', 'DUELOS DE CORRIENTE', 20, 7.4, -18, 9.6, 2.4, '#ffb347').rotation.y = -0.55;

  const anillosHolo = [];
  for (let i = 0; i < 3; i++) {
    const anillo = new THREE.Mesh(
      toroSuave(6.4 + i * 1.6, 0.055, 10, 72),
      new THREE.MeshBasicMaterial({
        color: [0x8ffcff, 0xffb347, 0xff6fae][i],
        transparent: true,
        opacity: 0.5 - i * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    anillo.position.set(0, 8.9 + i * 1.15, -30);
    anillo.rotation.set(Math.PI / 2 + i * 0.18, 0, i * 0.4);
    grupoArena.add(anillo);
    anillosHolo.push(anillo);
  }

  // Haces de luz que caen desde arriba.
  const haces = [];
  for (const [x, z, color] of [
    [-15, -14, 0x5be8ff],
    [15, -10, 0xff9b5a],
    [0, 6, 0xff6fae],
  ]) {
    const haz = new THREE.Mesh(
      new THREE.ConeGeometry(5.8, 36, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.07,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      })
    );
    haz.position.set(x, 12, z);
    grupoArena.add(haz);
    haces.push(haz);
  }

  // --- Balizas de ruta: migas de luz entre plataformas --------------------
  const ruta = [
    [0, 3.4, 8.8], [0, 5.0, -1.4], [-5.1, 4.4, -12], [-5.1, 6.2, -19], [0, 4.6, -24.6], [0, 10.6, -33.4],
  ];
  const migasRuta = ruta.map(([x, y, z], i) => {
    const malla = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({
        color: i % 2 ? 0xffb347 : 0x8ffcff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    malla.position.set(x, y, z);
    grupoArena.add(malla);
    return { malla, baseY: y, fase: i * 1.3 };
  });

  // --- Zona de recarga ---------------------------------------------------
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(ZONA.max[0] - ZONA.min[0], 0.16, ZONA.max[2] - ZONA.min[2]),
    new THREE.MeshStandardMaterial({
      color: 0x0d4a52,
      emissive: 0x29e6ff,
      emissiveIntensity: 2.1,
      roughness: 0.3,
      metalness: 0.2,
    })
  );
  pad.position.set(0, ZONA.min[1] + 0.08, (ZONA.min[2] + ZONA.max[2]) / 2);
  grupoArena.add(pad);

  const columna = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.6, 5.5, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x6ff9ff,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  columna.position.set(0, ZONA.min[1] + 2.8, (ZONA.min[2] + ZONA.max[2]) / 2);
  grupoArena.add(columna);

  const anillo = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.075, 6, 32),
    new THREE.MeshBasicMaterial({ color: 0xd8ffff, toneMapped: false })
  );
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.set(0, ZONA.min[1] + 0.45, (ZONA.min[2] + ZONA.max[2]) / 2);
  grupoArena.add(anillo);

  // Portal vertical de la meta: un aro gigante que señala la recarga desde lejos.
  const portal = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.07, 8, 48),
    new THREE.MeshBasicMaterial({
      color: 0x8ffcff,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  portal.position.set(0, ZONA.min[1] + 0.4, ZONA.min[2] - 0.2);
  portal.rotation.y = 0;
  grupoArena.add(portal);
  for (const lado of [-1, 1]) {
    const pilar = cinta(0.16, 6.4, 0.16, neonCian, lado * 2.5, ZONA.min[1] + 2.8, ZONA.min[2] - 0.2);
    pilar.material = neonCian;
    glowSprite(texGlowCian, 0x8ffcff, 4.2, lado * 2.5, ZONA.min[1] + 6.1, ZONA.min[2] - 0.2, 0.6);
  }

  const luzZona = new THREE.PointLight(0x29e6ff, 45, 26, 1.8);
  luzZona.position.set(0, ZONA.min[1] + 1.4, (ZONA.min[2] + ZONA.max[2]) / 2);
  grupoArena.add(luzZona);

  // --- Discos de checkpoint ---------------------------------------------
  const discos = CHECKPOINTS.slice(1).map((cp) => {
    const disco = new THREE.Mesh(
      new THREE.CircleGeometry(1.1, 20),
      new THREE.MeshBasicMaterial({
        color: 0x3df0a8,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    disco.rotation.x = -Math.PI / 2;
    disco.position.set(
      (cp.min[0] + cp.max[0]) / 2,
      cp.min[1] + 0.04,
      (cp.min[2] + cp.max[2]) / 2
    );
    grupoArena.add(disco);
    return disco;
  });

  // --- Figura de la pantalla de título ----------------------------------
  const vitrina = new THREE.Group();
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.55, 0.55, 32),
    new THREE.MeshStandardMaterial({
      color: 0x2c2448,
      roughness: 0.42,
      metalness: 0.6,
      emissive: 0x1c1032,
      emissiveIntensity: 0.7,
    })
  );
  pedestal.position.set(0, 0.28, 0);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  vitrina.add(pedestal);

  const pedestalAro = new THREE.Mesh(
    new THREE.CylinderGeometry(2.62, 2.7, 0.12, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x8ffcff,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  pedestalAro.position.set(0, 0.5, 0);
  vitrina.add(pedestalAro);

  const aroTitulo = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.06, 8, 56),
    new THREE.MeshBasicMaterial({
      color: 0x8ffcff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  aroTitulo.rotation.x = -Math.PI / 2;
  aroTitulo.position.set(0, 0.62, 0);
  vitrina.add(aroTitulo);

  const aroTitulo2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.035, 6, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  aroTitulo2.rotation.x = -Math.PI / 2;
  aroTitulo2.position.set(0, 0.7, 0);
  vitrina.add(aroTitulo2);

  // Haz vertical que escolta al operativo en la vitrina.
  const hazVitrina = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 2.3, 7.6, 22, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x7defff,
      transparent: true,
      opacity: 0.065,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  hazVitrina.position.set(0, 4.2, 0);
  vitrina.add(hazVitrina);

  const aspectoInicial = {
    color: 0x2ec4d6,
    acento: 0xffd166,
    secundario: null,
    patron: 'liso',
    clase: 'asalto',
  };
  let aspectoActual = { ...aspectoInicial };

  const heroe = new THREE.Group();
  heroe.position.set(0, 0.55, 0);
  heroe.rotation.y = -0.3;
  vitrina.add(heroe);
  rellenarPersonaje(heroe, 1.9, {
    ...aspectoInicial,
    arma: true,
    nombre: 'Chispa',
    semilla: 3,
  });

  // Avatar en tercera persona: solo se muestra durante gestos y bailes.
  const avatarJugador = new THREE.Group();
  avatarJugador.visible = false;
  escena.add(avatarJugador);
  rellenarPersonaje(avatarJugador, 1, {
    ...aspectoInicial,
    arma: true,
    nombre: 'Chispa',
    semilla: 3,
  });

  function aplicarAspecto(opciones = {}) {
    const camo =
      opciones.camuflaje != null
        ? typeof opciones.camuflaje === 'string'
          ? obtenerCamuflaje(opciones.camuflaje)
          : opciones.camuflaje
        : null;
    aspectoActual = {
      color: opciones.color ?? camo?.color ?? aspectoInicial.color,
      acento: opciones.acento ?? camo?.acento ?? aspectoInicial.acento,
      secundario: opciones.secundario ?? camo?.secundario ?? null,
      patron: opciones.patron ?? camo?.patron ?? 'liso',
      clase: opciones.clase ?? aspectoActual.clase ?? 'asalto',
    };
    rellenarPersonaje(heroe, 1.9, {
      ...aspectoActual,
      arma: true,
      nombre: 'Chispa',
      semilla: 3,
    });
    rellenarPersonaje(avatarJugador, 1, {
      ...aspectoActual,
      arma: true,
      nombre: 'Chispa',
      semilla: 3,
    });
    return { ...aspectoActual };
  }

  const letreroTitulo = letrero('CHISPA', 'OPERATIVO DE LA ESTACIÓN', 0, 6.2, 0.2, 6.8, 1.7, '#8ffcff');
  letreroTitulo.rotation.y = 0;
  vitrina.add(letreroTitulo);

  const focoTitulo = new THREE.SpotLight(0xffe0b8, 110, 32, 0.6, 0.5, 1.4);
  focoTitulo.position.set(0, 14, 2.2);
  focoTitulo.target = heroe;
  vitrina.add(focoTitulo);

  const luzVitrina = new THREE.PointLight(0xfff0d0, 24, 20, 1.5);
  luzVitrina.position.set(0, 4.4, 5.5);
  vitrina.add(luzVitrina);

  const rimVitrina = new THREE.PointLight(0x58e8ff, 32, 18, 1.6);
  rimVitrina.position.set(-3.8, 4.8, -2.6);
  vitrina.add(rimVitrina);

  const rimVitrina2 = new THREE.PointLight(0xff6fae, 24, 18, 1.6);
  rimVitrina2.position.set(3.8, 3.2, -1.6);
  vitrina.add(rimVitrina2);

  vitrina.position.set(2.2, 0, 12.5);
  vitrina.visible = true;
  grupoArena.add(vitrina);

  // --- Motas de energía flotando ----------------------------------------
  const motasPos = [];
  for (let i = 0; i < 220; i++) {
    motasPos.push(
      -28 + Math.random() * 56,
      -2 + Math.random() * 22,
      -45 + Math.random() * 70
    );
  }
  const geoMotas = new THREE.BufferGeometry();
  geoMotas.setAttribute('position', new THREE.Float32BufferAttribute(motasPos, 3));
  const motas = new THREE.Points(
    geoMotas,
    new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color(0xffd08a) },
        opacidad: { value: 0.62 },
      },
      vertexShader: `
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 0.25 * (320.0 / max(1.0, -mv.z));
        }`,
      fragmentShader: `
        uniform vec3 color;
        uniform float opacidad;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(color * (0.7 + a * 0.7), a * a * opacidad);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  grupoArena.add(motas);

  // --- Cristales flotantes: dan profundidad y color al fondo --------------
  const cristales = [];
  const geoCristal = new THREE.OctahedronGeometry(0.5, 0);
  const coloresCristal = [0x8ffcff, 0xff6fae, 0xffd166, 0x9b8cff];
  for (let i = 0; i < 26; i++) {
    const color = coloresCristal[i % coloresCristal.length];
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.8,
      roughness: 0.24,
      metalness: 0.55,
      transparent: true,
      opacity: 0.9,
    });
    const malla = new THREE.Mesh(geoCristal, mat);
    const ang = Math.random() * Math.PI * 2;
    const radio = 20 + Math.random() * 24;
    const y = 1.5 + Math.random() * 15;
    malla.position.set(Math.cos(ang) * radio, y, Math.sin(ang) * radio - 6);
    malla.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    const s = 0.45 + Math.random() * 1.4;
    malla.scale.set(s * 0.55, s * 2.1, s * 0.55);
    grupoArena.add(malla);
    cristales.push({ malla, baseY: y, fase: Math.random() * 6.28, giro: 0.12 + Math.random() * 0.24 });
  }

  // --- Animación y entornos ---------------------------------------------
  let t = 0;
  let entornoActivo = 'arena';
  let lucesBajasActivo = false;

  function aplicarEntorno() {
    const esCiudad = entornoActivo === 'ciudad';
    const esVecindario = entornoActivo === 'vecindario';
    cieloMat.uniforms.modoCiudad.value = esCiudad ? 1 : 0;
    cieloMat.uniforms.modoVecindario.value = esVecindario ? 1 : 0;
    estrellasGrupo.visible = !esCiudad && !esVecindario;
    grupoArena.visible = !esCiudad && !esVecindario;
    ciudad.grupo.visible = esCiudad;
    vecindario.grupo.visible = esVecindario;

    if (esVecindario) {
      if (entornosVivos?.vecindario) {
        escena.environment = entornosVivos.vecindario;
        escena.environmentIntensity = 0.68;
      }
      escena.background.setHex(0x6fa8da);
      escena.fog.color.setHex(0xaac8dc);
      escena.fog.near = 78;
      escena.fog.far = 285;
      cieloMat.uniforms.solDir.value.set(0.42, 0.62, 0.32).normalize();
      cieloMat.uniforms.solColor.value.setHex(0xfff2d6);
      return;
    }

    if (esCiudad) {
      if (entornosVivos?.ciudad) {
        escena.environment = entornosVivos.ciudad;
        // El HDRI 2K ya trae mucha luz de cielo: se contiene para mantener
        // contraste y no lavar la escena.
        escena.environmentIntensity = entornosVivos.fuente === 'hdri' ? 0.52 : 1.08;
      }
      escena.background.setHex(0xa8bccb);
      escena.fog.color.setHex(0xa3b5c3);
      escena.fog.near = 58;
      escena.fog.far = 310;
      cieloMat.uniforms.arriba.value.setHex(0x5582b3);
      cieloMat.uniforms.medio.value.setHex(0x9fbcd4);
      cieloMat.uniforms.abajo.value.setHex(0xefd8bc);
      cieloMat.uniforms.solDir.value.set(-0.51, 0.42, -0.69).normalize();
      cieloMat.uniforms.solColor.value.setHex(0xffd9ae);
      return;
    }

    if (entornosVivos?.arena) {
      escena.environment = entornosVivos.arena;
      escena.environmentIntensity =
        entornosVivos.fuente === 'hdri'
          ? (lucesBajasActivo ? 0.38 : 0.52)
          : (lucesBajasActivo ? 0.7 : 0.9);
    }
    escena.background.setHex(lucesBajasActivo ? 0x2a2a66 : 0x383c86);
    escena.fog.color.setHex(lucesBajasActivo ? 0x4c3a80 : 0x5a3c8e);
    escena.fog.near = 70;
    escena.fog.far = 240;
    cieloMat.uniforms.arriba.value.setHex(lucesBajasActivo ? 0x2c3679 : 0x33448f);
    cieloMat.uniforms.medio.value.setHex(lucesBajasActivo ? 0x5a3a8e : 0x6d4aa6);
    cieloMat.uniforms.abajo.value.setHex(lucesBajasActivo ? 0xc2607e : 0xff9e6c);
    cieloMat.uniforms.solDir.value.set(0.42, 0.06, -0.9).normalize();
    cieloMat.uniforms.solColor.value.setHex(lucesBajasActivo ? 0xff6fae : 0xffd08a);
    ciudadLejana.visible = !lucesBajasActivo;
    suelo.material.opacity = lucesBajasActivo ? 0.34 : 0.8;
  }

  function ponerEntorno(nuevo) {
    const limpio = nuevo === 'ciudad' ? 'ciudad' : nuevo === 'vecindario' ? 'vecindario' : 'arena';
    if (limpio === entornoActivo) return;
    entornoActivo = limpio;
    aplicarEntorno();
  }

  function actualizar(dt, { vitrinaVisible = false, vitrinaEnMenu = false, enMenu = false, entorno = 'arena' } = {}) {
    ponerEntorno(entorno);
    t += dt;
    cieloMat.uniforms.tiempoNubes.value = t;
    // El cielo acompaña a la cámara para que nunca se vea el borde de la
    // esfera al girar o desplazarse por el escenario.
    cielo.position.copy(camara.position);

    if (ciudad.grupo.visible) ciudad.actualizar(dt);
    if (vecindario.grupo.visible) vecindario.actualizar(dt);
    podio.actualizar(dt);

    if (!grupoArena.visible) return;

    letreroPrincipal.visible = !enMenu;
    const pulso = 0.5 + 0.5 * Math.sin(t * 2.4);
    luzZona.intensity = 22 + pulso * 12;
    pad.material.emissiveIntensity = 1.1 + pulso * 0.45;
    anillo.rotation.z = t * 0.7;
    portal.scale.setScalar(1 + pulso * 0.03);
    portal.material.opacity = 0.55 + pulso * 0.25;
    columna.material.opacity = 0.07 + pulso * 0.04;
    for (const d of discos) d.material.opacity = 0.18 + pulso * 0.16;
    for (let i = 0; i < anillosHolo.length; i++) {
      anillosHolo[i].rotation.z = t * (0.12 + i * 0.05);
      anillosHolo[i].rotation.y = Math.sin(t * 0.3 + i) * 0.2;
      anillosHolo[i].material.opacity = 0.42 + Math.sin(t * 1.8 + i) * 0.1;
    }
    planeta.rotation.y = t * 0.012;
    anillos.rotation.z = 0.34 + t * 0.018;
    halo.material.opacity = 0.5 + Math.sin(t * 0.9) * 0.08;
    motas.rotation.y = t * 0.012;
    for (const c of cristales) {
      c.malla.rotation.y += dt * c.giro;
      c.malla.rotation.z += dt * c.giro * 0.5;
      c.malla.position.y = c.baseY + Math.sin(t * 0.5 + c.fase) * 0.55;
    }
    for (const b of balizasCamino) {
      b.sprite.position.y = b.baseY + Math.sin(t * 1.8 + b.fase) * 0.12;
      b.sprite.material.opacity = 0.4 + 0.25 * Math.sin(t * 2.6 + b.fase);
    }
    for (const m of migasRuta) {
      m.malla.position.y = m.baseY + Math.sin(t * 1.6 + m.fase) * 0.22;
      m.malla.rotation.y = t * 1.1 + m.fase;
      m.malla.material.opacity = 0.55 + 0.35 * Math.sin(t * 2.4 + m.fase);
    }
    for (let i = 0; i < haces.length; i++) {
      haces[i].rotation.y = t * (0.16 + i * 0.07);
      haces[i].material.opacity = 0.04 + pulso * 0.025;
    }
    vitrina.visible = vitrinaVisible;
    if (vitrinaVisible) {
      letreroTitulo.visible = !vitrinaEnMenu;
      animarPersonaje(heroe, dt, 0);
      aroTitulo.rotation.z = t * 0.35;
      aroTitulo2.rotation.z = -t * 0.5;
      aroTitulo.material.opacity = 0.55 + pulso * 0.25;
      haxPulse(pulso);
    }
  }

  function haxPulse(pulso) {
    hazVitrina.material.opacity = 0.05 + pulso * 0.04;
    pedestalAro.material.opacity = 0.5 + pulso * 0.3;
  }

  // La final se juega con las luces bajas: más contraste, neón intacto.
  function ponerLucesBajas(activo) {
    lucesBajasActivo = activo;
    cieloLuz.intensity = activo ? 0.62 : 0.9;
    sol.intensity = activo ? 2.1 : 3.1;
    relleno.intensity = activo ? 0.72 : 1.05;
    rim.intensity = activo ? 0.8 : 0.95;
    contraluz.intensity = activo ? 18 : 32;
    luzCian.intensity = activo ? 24 : 38;
    luzRosa.intensity = activo ? 12 : 22;
    if (entornoActivo === 'arena') aplicarEntorno();
  }

  // Sustituye los entornos procedurales por HDRI 2K (o vuelve a ellos) y
  // refresca el escenario activo sin recargar texturas ni geometría.
  function ponerEntornos(nuevos) {
    if (!nuevos) return;
    entornosVivos = nuevos;
    aplicarEntorno();
  }

  function aplicarCalidad(calidadId) {
    presetActual = presetCalidad(calidadId);
    const tam = presetActual.sombra;
    if (sol.shadow.mapSize.x !== tam) {
      sol.shadow.mapSize.set(tam, tam);
      if (sol.shadow.map) {
        sol.shadow.map.dispose();
        sol.shadow.map = null;
      }
    }
    ciudad.aplicarCalidad(presetActual.id);
    vecindario.aplicarCalidad(presetActual.id);
    cieloMat.uniforms.pasosNubes.value =
      presetActual.id === 'baja' ? 5 : presetActual.id === 'alta' ? 10 : 8;
    return presetActual.id;
  }

  aplicarEntorno();

  return {
    escena,
    camara,
    actualizar,
    ponerLucesBajas,
    ponerEntorno,
    ponerEntornos,
    aplicarCalidad,
    avatarJugador,
    aplicarAspecto,
    vitrina,
    podio,
  };
}
