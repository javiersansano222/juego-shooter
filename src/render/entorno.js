import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

// Entornos HDR procedurales para reflexiones PBR (metal, asfalto húmedo,
// cristal, blindaje). Se generan una sola vez con PMREMGenerator: dos cielos
// (atardecer de la estación y noche del Distrito 09) sin archivos externos.

function escenaAtardecer() {
  const escena = new THREE.Scene();
  const geo = new THREE.SphereGeometry(24, 40, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      arriba: { value: new THREE.Color(0x131a40) },
      medio: { value: new THREE.Color(0x53327f) },
      horizonte: { value: new THREE.Color(0xff9458) },
      suelo: { value: new THREE.Color(0x1a1028) },
      solDir: { value: new THREE.Vector3(-0.55, 0.26, -0.79).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 arriba;
      uniform vec3 medio;
      uniform vec3 horizonte;
      uniform vec3 suelo;
      uniform vec3 solDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = mix(horizonte, medio, smoothstep(0.0, 0.22, h));
        c = mix(c, arriba, smoothstep(0.18, 0.72, h));
        c = mix(c, suelo, smoothstep(0.02, -0.35, h));
        // Banda cálida del sol y disco HDR para reflejos especulares.
        float s = max(dot(d, solDir), 0.0);
        c += vec3(1.0, 0.55, 0.28) * pow(s, 5.0) * 1.4;
        c += vec3(1.0, 0.82, 0.6) * pow(s, 80.0) * 6.0;
        c += vec3(1.0, 0.94, 0.86) * smoothstep(0.9982, 0.9994, s) * 22.0;
        // Franjas de neón lejanas: dan reflejos cian/magenta a los metales.
        float a = atan(d.z, d.x);
        float cian = smoothstep(0.92, 1.0, cos(a * 3.0 + 1.2)) * smoothstep(0.02, 0.16, h) * (1.0 - smoothstep(0.2, 0.42, h));
        float rosa = smoothstep(0.9, 1.0, cos(a * 4.0 - 0.6)) * smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.16, 0.34, h));
        c += vec3(0.25, 0.85, 1.0) * cian * 2.6;
        c += vec3(1.0, 0.32, 0.62) * rosa * 2.2;
        // Línea de horizonte brillante.
        c += vec3(1.0, 0.48, 0.24) * exp(-abs(h) * 22.0) * 0.55;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  escena.add(new THREE.Mesh(geo, mat));

  // Paneles emisivos que aportan reflejos direccionales ricos al arma/armadura.
  const panel = (color, intensidad, x, y, z, sx, sy) => {
    const c = new THREE.Color(color).multiplyScalar(intensidad);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    escena.add(m);
  };
  panel(0x8ffcff, 7, -16, 7, -6, 9, 3);
  panel(0xff6fae, 4.5, 14, 5, 8, 8, 4);
  panel(0xffc46b, 5, 2, -9, 12, 14, 5);
  return escena;
}

function escenaCiudad() {
  const escena = new THREE.Scene();
  const geo = new THREE.SphereGeometry(24, 40, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      arriba: { value: new THREE.Color(0x3c6ea3) },
      medio: { value: new THREE.Color(0x92b5d2) },
      horizonte: { value: new THREE.Color(0xf0d6b4) },
      suelo: { value: new THREE.Color(0x484a4c) },
      solDir: { value: new THREE.Vector3(-0.51, 0.42, -0.69).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 arriba;
      uniform vec3 medio;
      uniform vec3 horizonte;
      uniform vec3 suelo;
      uniform vec3 solDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = mix(horizonte, medio, smoothstep(0.0, 0.26, h));
        c = mix(c, arriba, smoothstep(0.2, 0.75, h));
        c = mix(c, suelo, smoothstep(0.03, -0.3, h));
        float s = max(dot(d, solDir), 0.0);
        c += vec3(1.0, 0.5, 0.34) * pow(s, 6.0) * 1.1;
        c += vec3(1.0, 0.72, 0.5) * pow(s, 110.0) * 5.0;
        // Ventanas y neones de la ciudad alrededor del horizonte.
        float a = atan(d.z, d.x);
        float banda = smoothstep(-0.02, 0.04, h) * (1.0 - smoothstep(0.1, 0.32, h));
        float vent = smoothstep(0.72, 0.98, sin(a * 46.0) * sin(a * 17.0 + 1.3));
        float neonC = smoothstep(0.94, 1.0, cos(a * 3.0 + 0.4)) * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.14, 0.34, h));
        float neonM = smoothstep(0.92, 1.0, cos(a * 4.0 - 1.4)) * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.12, 0.28, h));
        c += vec3(1.0, 0.78, 0.48) * banda * vent * 1.8;
        c += vec3(0.25, 0.86, 1.0) * neonC * 3.2;
        c += vec3(1.0, 0.34, 0.66) * neonM * 2.4;
        c += vec3(1.0, 0.45, 0.26) * exp(-abs(h) * 16.0) * 0.45;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  escena.add(new THREE.Mesh(geo, mat));

  const panel = (color, intensidad, x, y, z, sx, sy) => {
    const c = new THREE.Color(color).multiplyScalar(intensidad);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    escena.add(m);
  };
  panel(0xffc46b, 5, 10, 7, -8, 7, 3);
  panel(0x8ffcff, 6, -15, 6, 4, 8, 3);
  panel(0xff6fae, 4, 9, 4, 12, 6, 3);
  return escena;
}

function escenaVecindario() {
  const escena = new THREE.Scene();
  const geo = new THREE.SphereGeometry(24, 40, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      arriba: { value: new THREE.Color(0x3f8fe0) },
      medio: { value: new THREE.Color(0x9fd4fa) },
      horizonte: { value: new THREE.Color(0xe8f4ff) },
      suelo: { value: new THREE.Color(0x6f8f52) },
      solDir: { value: new THREE.Vector3(0.42, 0.62, 0.32).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 arriba;
      uniform vec3 medio;
      uniform vec3 horizonte;
      uniform vec3 suelo;
      uniform vec3 solDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = mix(horizonte, medio, smoothstep(0.0, 0.22, h));
        c = mix(c, arriba, smoothstep(0.2, 0.78, h));
        c = mix(c, suelo, smoothstep(0.02, -0.33, h));
        float s = max(dot(d, solDir), 0.0);
        c += vec3(1.0, 0.96, 0.86) * pow(s, 6.0) * 0.9;
        c += vec3(1.0, 0.98, 0.92) * pow(s, 90.0) * 4.0;
        c += vec3(0.95, 1.0, 0.86) * pow(max(-d.y, 0.0), 1.3) * 0.35;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  escena.add(new THREE.Mesh(geo, mat));
  const panel = (color, intensidad, x, y, z, sx, sy) => {
    const c = new THREE.Color(color).multiplyScalar(intensidad);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    escena.add(m);
  };
  panel(0xbfe6ff, 2.4, 8, 10, -7, 9, 4);
  panel(0x7fc46b, 0.9, 0, -8, 2, 18, 9);
  panel(0xfff0c8, 3.0, 4, 8, 8, 7, 5);
  return escena;
}

export function crearEntornos(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const arenaEscena = escenaAtardecer();
  const ciudadEscena = escenaCiudad();
  const vecindarioEscena = escenaVecindario();
  const arena = pmrem.fromScene(arenaEscena, 0.035).texture;
  const ciudad = pmrem.fromScene(ciudadEscena, 0.035).texture;
  const vecindario = pmrem.fromScene(vecindarioEscena, 0.035).texture;
  arenaEscena.traverse((o) => {
    o.geometry?.dispose?.();
    o.material?.dispose?.();
  });
  ciudadEscena.traverse((o) => {
    o.geometry?.dispose?.();
    o.material?.dispose?.();
  });
  vecindarioEscena.traverse((o) => {
    o.geometry?.dispose?.();
    o.material?.dispose?.();
  });
  pmrem.dispose();
  return { arena, ciudad, vecindario, fuente: 'procedural' };
}

// Entornos HDRI 2K (Poly Haven, CC0) para reflejos e iluminación indirecta
// más realistas. Se cargan de forma asíncrona: si fallan, el juego conserva
// los entornos procedurales de crearEntornos() sin romper nada.
export async function cargarEntornosHDRI(renderer, { base = import.meta.env.BASE_URL + 'hdri/' } = {}) {
  let pmrem = null;
  const cargador = new RGBELoader();
  try {
    const [atardecer, tarde] = await Promise.all([
      cargador.loadAsync(base + 'estacion_atardecer_2k.hdr'),
      cargador.loadAsync(base + 'distrito_tarde_2k.hdr'),
    ]);
    atardecer.mapping = THREE.EquirectangularReflectionMapping;
    tarde.mapping = THREE.EquirectangularReflectionMapping;
    atardecer.colorSpace = THREE.LinearSRGBColorSpace;
    tarde.colorSpace = THREE.LinearSRGBColorSpace;
    pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const arena = pmrem.fromEquirectangular(atardecer).texture;
    const ciudad = pmrem.fromEquirectangular(tarde).texture;
    // El Vecindario usa un cielo diurno procedural aunque el resto venga de HDRI.
    const escenaDia = escenaVecindario();
    const vecindario = pmrem.fromScene(escenaDia, 0.035).texture;
    escenaDia.traverse((o) => {
      o.geometry?.dispose?.();
      o.material?.dispose?.();
    });
    atardecer.dispose();
    tarde.dispose();
    return { arena, ciudad, vecindario, fuente: 'hdri' };
  } catch (error) {
    console.warn('HDRI no disponible; se mantienen los entornos procedurales.', error);
    return null;
  } finally {
    pmrem?.dispose();
  }
}
