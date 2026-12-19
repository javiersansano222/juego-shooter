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

// Envuelve un personaje reconstruible dentro de un grupo estable: así el menú
// puede cambiar clase y camuflaje sin que la escena pierda la referencia.
function liberarPersonaje(wrapper) {
  for (const hijo of [...wrapper.children]) {
    hijo.traverse((obj) => {
      if (obj.geometry?.dispose) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        if (m.map?.dispose) m.map.dispose();
        if (m.dispose) m.dispose();
      }
    });
    wrapper.remove(hijo);
  }
  wrapper.userData = {};
}

function rellenarPersonaje(wrapper, escala, opciones) {
  liberarPersonaje(wrapper);
  const interno = crearPersonaje({ ...opciones, escala });
  wrapper.add(interno);
  // Las animaciones leen las piezas desde `wrapper.userData`.
  wrapper.userData = { ...interno.userData };
  return interno;
}

export function crearEscena() {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x130726);
  escena.fog = new THREE.Fog(0x2c1248, 70, 240);

  const camara = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.05, 400);
  camara.rotation.order = 'YXZ';

  // Dos entornos conviven en la misma escena: la estación de la campaña y el
  // Distrito 09 del multijugador. Solo uno está visible a la vez.
  const grupoArena = new THREE.Group();
  escena.add(grupoArena);
  const ciudad = crearCiudad();
  escena.add(ciudad.grupo);

  // --- Cielo ilustrado: degradado de atardecer espacial -------------------
  const cieloMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      arriba: { value: new THREE.Color(0x0b0620) },
      medio: { value: new THREE.Color(0x54205f) },
      abajo: { value: new THREE.Color(0xff7c58) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vPos;
      uniform vec3 arriba;
      uniform vec3 medio;
      uniform vec3 abajo;
      void main() {
        float h = normalize(vPos).y;
        vec3 c = mix(abajo, medio, smoothstep(-0.15, 0.28, h));
        c = mix(c, arriba, smoothstep(0.24, 0.85, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), cieloMat);
  escena.add(cielo);

  // Estrellas de colores.
  const posEstrellas = [];
  const colEstrellas = [];
  const paletaEstrellas = [
    new THREE.Color(0xffffff),
    new THREE.Color(0x9ffcff),
    new THREE.Color(0xffc46b),
    new THREE.Color(0xff7ab8),
  ];
  for (let i = 0; i < 850; i++) {
    const radio = 170 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    posEstrellas.push(
      radio * Math.sin(phi) * Math.cos(theta),
      radio * Math.cos(phi) * 0.8 + 20,
      radio * Math.sin(phi) * Math.sin(theta)
    );
    const c = paletaEstrellas[Math.floor(Math.random() * paletaEstrellas.length)];
    colEstrellas.push(c.r, c.g, c.b);
  }
  const geoEstrellas = new THREE.BufferGeometry();
  geoEstrellas.setAttribute('position', new THREE.Float32BufferAttribute(posEstrellas, 3));
  geoEstrellas.setAttribute('color', new THREE.Float32BufferAttribute(colEstrellas, 3));
  const estrellas = new THREE.Points(
    geoEstrellas,
    new THREE.PointsMaterial({
      size: 1.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    })
  );
  escena.add(estrellas);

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
      opacity: 0.5,
      fog: false,
      toneMapped: false,
    })
  );
  halo.scale.set(120, 120, 1);
  planeta.add(halo);
  const anillos = new THREE.Mesh(
    new THREE.RingGeometry(47, 66, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffc46b,
      transparent: true,
      opacity: 0.34,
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
  for (let i = 0; i < 26; i++) {
    const alto = 8 + Math.random() * 42;
    const ancho = 5 + Math.random() * 12;
    const torre = new THREE.Mesh(
      new THREE.BoxGeometry(ancho, alto, ancho * 0.8),
      new THREE.MeshStandardMaterial({
        color: 0x1b1034,
        roughness: 0.85,
        metalness: 0.2,
        emissive: 0x140827,
        emissiveIntensity: 0.5,
      })
    );
    torre.position.set(-90 + Math.random() * 180, -20 + alto / 2, -105 - Math.random() * 70);
    ciudadLejana.add(torre);

    if (i % 3 === 0) {
      const ventana = new THREE.Mesh(
        new THREE.PlaneGeometry(ancho * 0.55, 1.2),
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0x69f5ff : 0xff9b6a,
          transparent: true,
          opacity: 0.55,
          toneMapped: false,
        })
      );
      ventana.position.set(torre.position.x, torre.position.y + alto * 0.22, torre.position.z + ancho * 0.42);
      ciudadLejana.add(ventana);
    }
  }
  grupoArena.add(ciudadLejana);

  // Rejilla de energía en el vacío: referencia de profundidad.
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 460),
    new THREE.MeshBasicMaterial({
      map: texturaSuelo(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      toneMapped: false,
      fog: true,
    })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = -24;
  grupoArena.add(suelo);

  // --- Luces -------------------------------------------------------------
  const cieloLuz = new THREE.HemisphereLight(0xffd8b8, 0x2a1040, 1.0);
  grupoArena.add(cieloLuz);

  const sol = new THREE.DirectionalLight(0xffc48a, 2.5);
  sol.position.set(28, 42, 18);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.camera.left = -60;
  sol.shadow.camera.right = 60;
  sol.shadow.camera.top = 60;
  sol.shadow.camera.bottom = -60;
  sol.shadow.camera.far = 160;
  sol.shadow.bias = -0.0004;
  grupoArena.add(sol, sol.target);
  sol.target.position.set(0, 2, -8);

  const relleno = new THREE.DirectionalLight(0x58d8ff, 1.15);
  relleno.position.set(-34, 18, -46);
  grupoArena.add(relleno);

  const rim = new THREE.DirectionalLight(0xff5fa2, 0.8);
  rim.position.set(34, 12, 34);
  grupoArena.add(rim);

  const contraluz = new THREE.PointLight(0xff9b5a, 34, 55, 1.7);
  contraluz.position.set(0, 12, 2);
  grupoArena.add(contraluz);

  const luzCian = new THREE.PointLight(0x4de8ff, 40, 60, 1.8);
  luzCian.position.set(-13, 9, -15);
  grupoArena.add(luzCian);

  // --- Materiales de la arena -------------------------------------------
  const matTapa = new THREE.MeshStandardMaterial({
    map: texturaTapa(),
    roughness: 0.84,
    metalness: 0.08,
    color: 0xffe1b0,
  });
  const matLado = new THREE.MeshStandardMaterial({
    map: texturaPlataformaLado(),
    roughness: 0.66,
    metalness: 0.24,
  });
  const matMuro = new THREE.MeshStandardMaterial({
    map: texturaMuro(),
    roughness: 0.55,
    metalness: 0.36,
    emissive: 0x0c2634,
    emissiveIntensity: 0.45,
  });

  const neonCian = new THREE.MeshBasicMaterial({ color: 0x8ffcff, toneMapped: false });
  const neonNaranja = new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false });
  const neonRosa = new THREE.MeshBasicMaterial({ color: 0xff6fae, toneMapped: false });
  const bordesMat = new THREE.LineBasicMaterial({
    color: 0xfff0c4,
    transparent: true,
    opacity: 0.7,
    toneMapped: false,
  });

  function cinta(ancho, alto, fondo, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), material);
    m.position.set(x, y, z);
    grupoArena.add(m);
    return m;
  }

  for (const caja of CAJAS) {
    const ancho = caja.max[0] - caja.min[0];
    const alto = caja.max[1] - caja.min[1];
    const fondo = caja.max[2] - caja.min[2];
    const geo = new THREE.BoxGeometry(ancho, alto, fondo);
    const esPlataforma = caja.tipo !== 'muro';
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

    const bordes = new THREE.LineSegments(new THREE.EdgesGeometry(geo), bordesMat);
    bordes.position.copy(malla.position);
    grupoArena.add(bordes);

    if (esPlataforma) {
      const y = caja.max[1] + 0.025;
      cinta(ancho + 0.12, 0.07, 0.1, neonCian, cx, y, caja.min[2] - 0.04);
      cinta(ancho + 0.12, 0.07, 0.1, neonNaranja, cx, y, caja.max[2] + 0.04);
      cinta(0.1, 0.07, fondo + 0.12, neonNaranja, caja.min[0] - 0.04, y, cz);
      cinta(0.1, 0.07, fondo + 0.12, neonCian, caja.max[0] + 0.04, y, cz);

      // Luz bajo la plataforma: refuerza que flota.
      const bajo = cinta(ancho * 0.72, 0.05, 0.06, neonRosa, cx, caja.min[1] - 0.03, cz);
      bajo.material = neonRosa;
    } else {
      // Franjas verticales en los muros.
      for (let y = caja.min[1] + 2; y < caja.max[1]; y += 3.1) {
        cinta(0.09, 1.4, 0.09, neonNaranja, caja.max[0] + 0.03, y, cz + fondo * 0.28);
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

  const letreroPrincipal = letrero('VATIO', 'ESTACIÓN RELÁMPAGO', 0, 10.5, -31, 15, 3.75, '#8ffcff');
  letrero('ARENA 01', 'DUELOS DE CORRIENTE', 20, 6.8, -18, 9, 2.25, '#ffb347').rotation.y = -0.55;

  const anillosHolo = [];
  for (let i = 0; i < 3; i++) {
    const anillo = new THREE.Mesh(
      new THREE.TorusGeometry(6.4 + i * 1.6, 0.045, 6, 56),
      new THREE.MeshBasicMaterial({
        color: [0x8ffcff, 0xffb347, 0xff6fae][i],
        transparent: true,
        opacity: 0.42 - i * 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    anillo.position.set(0, 8.5 + i * 1.1, -30);
    anillo.rotation.set(Math.PI / 2 + i * 0.18, 0, i * 0.4);
    grupoArena.add(anillo);
    anillosHolo.push(anillo);
  }

  // Haces de luz que caen desde arriba.
  const haces = [];
  for (const [x, z, color] of [
    [-15, -14, 0x5be8ff],
    [15, -10, 0xff9b5a],
  ]) {
    const haz = new THREE.Mesh(
      new THREE.ConeGeometry(5.4, 34, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.055,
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
      opacity: 0.09,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  columna.position.set(0, ZONA.min[1] + 2.8, (ZONA.min[2] + ZONA.max[2]) / 2);
  grupoArena.add(columna);

  const anillo = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.07, 6, 30),
    new THREE.MeshBasicMaterial({ color: 0xd8ffff, toneMapped: false })
  );
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.set(0, ZONA.min[1] + 0.45, (ZONA.min[2] + ZONA.max[2]) / 2);
  grupoArena.add(anillo);

  const luzZona = new THREE.PointLight(0x29e6ff, 45, 24, 1.8);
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
    new THREE.CylinderGeometry(2.1, 2.45, 0.5, 28),
    new THREE.MeshStandardMaterial({
      color: 0x2b2340,
      roughness: 0.5,
      metalness: 0.55,
      emissive: 0x190f2a,
      emissiveIntensity: 0.6,
    })
  );
  pedestal.position.set(0, 0.25, 0);
  pedestal.receiveShadow = true;
  vitrina.add(pedestal);

  const aroTitulo = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.06, 8, 48),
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
  aroTitulo.position.set(0, 0.56, 0);
  vitrina.add(aroTitulo);

  const aspectoInicial = {
    color: 0x2ec4d6,
    acento: 0xffd166,
    secundario: null,
    patron: 'liso',
    clase: 'asalto',
  };
  let aspectoActual = { ...aspectoInicial };

  const heroe = new THREE.Group();
  heroe.position.set(0, 0.52, 0);
  heroe.rotation.y = -0.35;
  vitrina.add(heroe);
  rellenarPersonaje(heroe, 1.8, {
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
    rellenarPersonaje(heroe, 1.8, {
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

  const letreroTitulo = letrero('CHISPA', 'ESTACIÓN RELÁMPAGO', 0, 6.7, 0.2, 8.2, 2.05, '#8ffcff');
  letreroTitulo.rotation.y = 0;
  vitrina.add(letreroTitulo);

  const focoTitulo = new THREE.SpotLight(0xffd8a8, 82, 30, 0.55, 0.45, 1.4);
  focoTitulo.position.set(0, 13, 1.8);
  focoTitulo.target = heroe;
  vitrina.add(focoTitulo);

  const luzVitrina = new THREE.PointLight(0xfff0d0, 16, 18, 1.5);
  luzVitrina.position.set(0, 4.2, 5.5);
  vitrina.add(luzVitrina);

  const rimVitrina = new THREE.PointLight(0x58e8ff, 22, 16, 1.6);
  rimVitrina.position.set(-3.6, 4.6, -2.4);
  vitrina.add(rimVitrina);
  vitrina.position.set(2.2, 0, 12.5);
  vitrina.visible = true;
  grupoArena.add(vitrina);

  // --- Motas de energía flotando ----------------------------------------
  const motasPos = [];
  for (let i = 0; i < 180; i++) {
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
    new THREE.PointsMaterial({
      color: 0xffd08a,
      size: 0.19,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  grupoArena.add(motas);

  // --- Cristales flotantes: dan profundidad y color al fondo --------------
  const cristales = [];
  const geoCristal = new THREE.OctahedronGeometry(0.5, 0);
  const coloresCristal = [0x8ffcff, 0xff6fae, 0xffd166, 0x9b8cff];
  for (let i = 0; i < 22; i++) {
    const color = coloresCristal[i % coloresCristal.length];
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.55,
      transparent: true,
      opacity: 0.82,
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
    grupoArena.visible = !esCiudad;
    ciudad.grupo.visible = esCiudad;

    if (esCiudad) {
      escena.background.setHex(0x0a0c17);
      escena.fog.color.setHex(0x1b2032);
      escena.fog.near = 55;
      escena.fog.far = 235;
      cieloMat.uniforms.arriba.value.setHex(0x04060f);
      cieloMat.uniforms.medio.value.setHex(0x222a48);
      cieloMat.uniforms.abajo.value.setHex(0xc07048);
      return;
    }

    escena.background.setHex(lucesBajasActivo ? 0x08040f : 0x130726);
    escena.fog.color.setHex(lucesBajasActivo ? 0x120720 : 0x2c1248);
    escena.fog.near = 70;
    escena.fog.far = 240;
    cieloMat.uniforms.arriba.value.setHex(lucesBajasActivo ? 0x03020a : 0x0b0620);
    cieloMat.uniforms.medio.value.setHex(lucesBajasActivo ? 0x180a2a : 0x54205f);
    cieloMat.uniforms.abajo.value.setHex(lucesBajasActivo ? 0x3a1430 : 0xff7c58);
    ciudadLejana.visible = !lucesBajasActivo;
    suelo.material.opacity = lucesBajasActivo ? 0.3 : 0.72;
  }

  function ponerEntorno(nuevo) {
    const limpio = nuevo === 'ciudad' ? 'ciudad' : 'arena';
    if (limpio === entornoActivo) return;
    entornoActivo = limpio;
    aplicarEntorno();
  }

  function actualizar(dt, { vitrinaVisible = false, enMenu = false, entorno = 'arena' } = {}) {
    ponerEntorno(entorno);
    t += dt;

    if (ciudad.grupo.visible) ciudad.actualizar(dt);

    if (!grupoArena.visible) return;

    letreroPrincipal.visible = !enMenu;
    const pulso = 0.5 + 0.5 * Math.sin(t * 2.4);
    luzZona.intensity = 16 + pulso * 9;
    pad.material.emissiveIntensity = 1.0 + pulso * 0.45;
    anillo.rotation.z = t * 0.7;
    columna.material.opacity = 0.05 + pulso * 0.035;
    for (const d of discos) d.material.opacity = 0.16 + pulso * 0.14;
    for (let i = 0; i < anillosHolo.length; i++) {
      anillosHolo[i].rotation.z = t * (0.12 + i * 0.05);
      anillosHolo[i].rotation.y = Math.sin(t * 0.3 + i) * 0.2;
    }
    planeta.rotation.y = t * 0.012;
    anillos.rotation.z = 0.34 + t * 0.018;
    motas.rotation.y = t * 0.012;
    for (const c of cristales) {
      c.malla.rotation.y += dt * c.giro;
      c.malla.rotation.z += dt * c.giro * 0.5;
      c.malla.position.y = c.baseY + Math.sin(t * 0.5 + c.fase) * 0.55;
    }
    for (let i = 0; i < haces.length; i++) {
      haces[i].rotation.y = t * (0.16 + i * 0.07);
      haces[i].material.opacity = 0.028 + pulso * 0.014;
    }
    vitrina.visible = vitrinaVisible;
    if (vitrinaVisible) {
      animarPersonaje(heroe, dt, 0);
      aroTitulo.rotation.z = t * 0.35;
      aroTitulo.material.opacity = 0.38 + pulso * 0.16;
    }
  }

  // La final se juega con las luces bajas: más contraste, neón intacto.
  function ponerLucesBajas(activo) {
    lucesBajasActivo = activo;
    cieloLuz.intensity = activo ? 0.42 : 1.0;
    sol.intensity = activo ? 0.8 : 2.5;
    relleno.intensity = activo ? 0.4 : 1.15;
    rim.intensity = activo ? 0.5 : 0.8;
    contraluz.intensity = activo ? 16 : 34;
    luzCian.intensity = activo ? 22 : 40;
    if (entornoActivo === 'arena') aplicarEntorno();
  }

  aplicarEntorno();

  return { escena, camara, actualizar, ponerLucesBajas, ponerEntorno, avatarJugador, aplicarAspecto };
}
