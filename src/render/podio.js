import * as THREE from 'three';
import { crearPersonaje, animarPersonaje } from './personaje.js';
import { obtenerCamuflaje } from '../logic/progresion.js';

// Podio 3D de la pantalla de resultado: tres operativos reales (los tres
// mejores de la partida) sobre bloques de oro, plata y bronce, con cartelas,
// focos y confeti. Vive en una zona elevada del mundo para que la cámara lo
// enfoque sin que se vea el mapa de juego.

const ALTURA = {
  1: 1.22,
  2: 0.84,
  3: 0.62,
};
const POSX = { 1: 0, 2: -2.1, 3: 2.1 };
const COLORES = {
  1: { base: 0xffc94d, luz: 0xffe7a0, emisivo: 0xffb347 },
  2: { base: 0xc5d2e4, luz: 0xf4f8ff, emisivo: 0xa8c4e8 },
  3: { base: 0xd08b52, luz: 0xffc28e, emisivo: 0xd97a36 },
};
const NOMBRES_CLASE = { asalto: 'ASALTO', pesada: 'PESADA', explorador: 'EXPLORADOR' };

function lienzoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function texturaLienzo(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function crearCartela(jugador, puesto, idPropio) {
  const { c, ctx } = lienzoCanvas(512, 176);
  const col = COLORES[puesto];
  const esPropio = idPropio != null && String(jugador.id) === String(idPropio);
  ctx.clearRect(0, 0, 512, 176);
  const hex = (n) => '#' + new THREE.Color(n).getHexString();
  // Panel con esquinas achaflanadas.
  ctx.beginPath();
  ctx.moveTo(24, 10);
  ctx.lineTo(470, 10);
  ctx.lineTo(502, 42);
  ctx.lineTo(502, 160);
  ctx.lineTo(42, 160);
  ctx.lineTo(10, 128);
  ctx.lineTo(10, 42);
  ctx.closePath();
  ctx.fillStyle = 'rgba(6, 10, 24, 0.86)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = esPropio ? '#7dffcf' : hex(col.base);
  ctx.stroke();
  // Puesto.
  ctx.fillStyle = hex(col.luz);
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${puesto}`, 62, 74);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('PUESTO', 62, 108);
  // Nombre.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4fbff';
  const nombre = String(jugador.nombre ?? 'UNIDAD').slice(0, 16).toUpperCase();
  let tam = 48;
  ctx.font = `bold ${tam}px sans-serif`;
  while (ctx.measureText(nombre).width > 330 && tam > 24) {
    tam -= 3;
    ctx.font = `bold ${tam}px sans-serif`;
  }
  ctx.fillText(nombre, 122, 76);
  // Clase, puntos y equipo.
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = hex(col.luz);
  const puntos = `${jugador.puntos ?? 0} BAJAS`;
  ctx.fillText(puntos, 122, 116);
  ctx.fillStyle = '#8fa9cf';
  ctx.font = 'bold 20px sans-serif';
  const clase = NOMBRES_CLASE[jugador.clase] ?? String(jugador.clase ?? 'ASALTO').toUpperCase();
  let extra = `${clase}${esPropio ? ' · TÚ' : ''}`;
  if (jugador.equipo === 0) extra += ' · CIAN';
  else if (jugador.equipo === 1) extra += ' · ÁMBAR';
  ctx.fillText(extra, 122, 144);
  const tex = texturaLienzo(c);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.55, 0.88, 1);
  sprite.renderOrder = 5;
  sprite.userData.textura = tex;
  return sprite;
}

function texturaNumero(puesto) {
  const { c, ctx } = lienzoCanvas(256, 256);
  const col = COLORES[puesto];
  const hex = (n) => '#' + new THREE.Color(n).getHexString();
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(8, 10, 22, 0.35)';
  roundRect(ctx, 26, 26, 204, 204, 36);
  ctx.fill();
  ctx.strokeStyle = hex(col.base);
  ctx.lineWidth = 10;
  roundRect(ctx, 26, 26, 204, 204, 36);
  ctx.stroke();
  ctx.fillStyle = hex(col.luz);
  ctx.font = 'bold 150px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(puesto), 128, 140);
  return texturaLienzo(c);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function crearFondo() {
  const { c, ctx } = lienzoCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#070b1c');
  grad.addColorStop(0.55, '#101a38');
  grad.addColorStop(1, '#04060f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);
  // Retícula holográfica y halo central.
  const halo = ctx.createRadialGradient(512, 300, 20, 512, 300, 420);
  halo.addColorStop(0, 'rgba(80, 180, 255, 0.26)');
  halo.addColorStop(0.5, 'rgba(90, 70, 220, 0.10)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = 'rgba(110, 200, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  // Marco decorativo superior.
  ctx.strokeStyle = 'rgba(125, 239, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(40, 44);
  ctx.lineTo(984, 44);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.75)';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IRON VEIL · PODIO DE LA PARTIDA', 512, 86);
  return texturaLienzo(c);
}

function crearConfeti(cantidad = 140) {
  const pos = new Float32Array(cantidad * 3);
  const vel = new Float32Array(cantidad * 3);
  const sem = new Float32Array(cantidad);
  for (let i = 0; i < cantidad; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 5.2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 1.5 + Math.random() * 6.5;
    pos[i * 3 + 2] = Math.sin(a) * r - 0.4;
    vel[i * 3] = (Math.random() - 0.5) * 0.35;
    vel[i * 3 + 1] = -0.5 - Math.random() * 0.9;
    vel[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    sem[i] = Math.random() * 10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  geo.setAttribute('aSem', new THREE.BufferAttribute(sem, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTiempo: { value: 0 }, uPixel: { value: 700 } },
    vertexShader: `
      attribute vec3 aVel;
      attribute float aSem;
      uniform float uTiempo;
      uniform float uPixel;
      varying float vSem;
      void main() {
        vec3 p = position + aVel * mod(uTiempo * 0.6 + aSem, 5.0);
        p.y = mod(p.y, 7.2) + 0.35;
        p.x += sin(uTiempo * 1.3 + aSem * 4.0) * 0.22;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(26.0, (0.05 + 0.04 * fract(aSem)) * uPixel / max(0.8, -mv.z));
        vSem = aSem;
      }`,
    fragmentShader: `
      varying float vSem;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p * vec2(1.0, 1.6));
        if (d > 0.5) discard;
        vec3 col = mix(vec3(1.0, 0.82, 0.3), vec3(0.4, 0.9, 1.0), step(0.5, fract(vSem)));
        col = mix(col, vec3(1.0, 0.45, 0.75), step(0.78, fract(vSem * 3.7)));
        gl_FragColor = vec4(col, 0.9);
      }`,
    transparent: true,
    depthWrite: false,
  });
  const puntos = new THREE.Points(geo, mat);
  puntos.frustumCulled = false;
  return puntos;
}

export function crearPodio() {
  const grupo = new THREE.Group();
  grupo.name = 'podio';
  grupo.position.set(0, 120, 0);
  grupo.visible = false;

  const escenario = new THREE.Group();
  grupo.add(escenario);

  // Fondo y suelo.
  const fondo = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 23),
    new THREE.MeshBasicMaterial({ map: crearFondo(), toneMapped: false, fog: false })
  );
  fondo.position.set(0, 6.6, -5.6);
  escenario.add(fondo);

  const suelo = new THREE.Mesh(
    new THREE.CircleGeometry(18, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0x0a1024,
      roughness: 0.22,
      metalness: 0.65,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.8,
    })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = 0.015;
  escenario.add(suelo);
  const aroSuelo = new THREE.Mesh(
    new THREE.RingGeometry(5.8, 6.0, 64),
    new THREE.MeshBasicMaterial({
      color: 0x5fe8ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    })
  );
  aroSuelo.rotation.x = -Math.PI / 2;
  aroSuelo.position.y = 0.03;
  escenario.add(aroSuelo);

  // Luces del podio (independientes del mapa).
  const hemi = new THREE.HemisphereLight(0xcfdfff, 0x161226, 1.35);
  escenario.add(hemi);
  const foco = new THREE.SpotLight(0xfff2d6, 170, 34, 0.62, 0.45, 1.2);
  foco.position.set(0, 8.4, 6.2);
  foco.target.position.set(0, 1.7, 0);
  escenario.add(foco, foco.target);
  const luzIzq = new THREE.PointLight(0x55dfff, 55, 16, 1.8);
  luzIzq.position.set(-4.2, 3.4, 2.6);
  escenario.add(luzIzq);
  const luzDer = new THREE.PointLight(0xffc46b, 55, 16, 1.8);
  luzDer.position.set(4.2, 3.4, 2.6);
  escenario.add(luzDer);
  const luzAtras = new THREE.PointLight(0xff6fae, 38, 16, 1.8);
  luzAtras.position.set(0, 4.6, -2.8);
  escenario.add(luzAtras);

  // Bloques fijos de los tres puestos.
  const bloques = {};
  const numeros = [];
  for (const puesto of [1, 2, 3]) {
    const col = COLORES[puesto];
    const h = ALTURA[puesto];
    const g = new THREE.Group();
    g.position.set(POSX[puesto], 0, 0);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.14, 2.0),
      new THREE.MeshPhysicalMaterial({ color: 0x10162c, roughness: 0.35, metalness: 0.7, clearcoat: 0.5 })
    );
    base.position.y = 0.09;
    g.add(base);
    const cuerpo = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, h, 1.7),
      new THREE.MeshPhysicalMaterial({
        color: col.base,
        roughness: 0.26,
        metalness: 0.86,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.25,
        emissive: col.emisivo,
        emissiveIntensity: 0.14,
      })
    );
    cuerpo.position.y = 0.16 + h / 2;
    g.add(cuerpo);
    const tapa = new THREE.Mesh(
      new THREE.BoxGeometry(2.02, 0.09, 1.86),
      new THREE.MeshStandardMaterial({ color: col.luz, roughness: 0.28, metalness: 0.75, emissive: col.base, emissiveIntensity: 0.3 })
    );
    tapa.position.y = 0.16 + h + 0.02;
    g.add(tapa);
    const tira = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.055, 1.74),
      new THREE.MeshBasicMaterial({ color: col.luz, toneMapped: false })
    );
    tira.position.y = 0.2;
    g.add(tira);
    const numMat = new THREE.MeshBasicMaterial({
      map: texturaNumero(puesto),
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    });
    const numero = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), numMat);
    numero.position.set(0, 0.16 + h * 0.54, 0.861);
    g.add(numero);
    const anillo = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.022, 6, 40),
      new THREE.MeshBasicMaterial({ color: col.luz, transparent: true, opacity: 0.65, toneMapped: false })
    );
    anillo.rotation.x = Math.PI / 2;
    anillo.position.y = 0.16 + h + 0.09;
    g.add(anillo);
    escenario.add(g);
    bloques[puesto] = { grupo: g, altura: 0.16 + h + 0.06, anillo };
    numeros.push(numero);
  }

  // Confeti.
  const confeti = crearConfeti(150);
  escenario.add(confeti);

  // Operativos del podio (se crean al mostrar).
  const capaPersonajes = new THREE.Group();
  escenario.add(capaPersonajes);
  let tarjetas = [];
  let operativos = [];
  let tiempo = 0;
  let activo = false;
  let cantidad = 0;

  function limpiarPersonajes() {
    for (const tarjeta of tarjetas) {
      if (tarjeta.userData.textura) tarjeta.userData.textura.dispose();
      tarjeta.material?.dispose?.();
    }
    tarjetas = [];
    for (const hijo of [...capaPersonajes.children]) {
      hijo.traverse((obj) => {
        if (obj.userData?.compartido) return;
        if (obj.geometry?.dispose) obj.geometry.dispose();
        if (obj.userData?.materialCompartido) return;
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        for (const m of mats) if (m.dispose) m.dispose();
      });
      if (hijo.userData) hijo.userData.cancelado = true;
      capaPersonajes.remove(hijo);
    }
    operativos = [];
  }

  function mostrar(jugadores = [], { idPropio = null } = {}) {
    limpiarPersonajes();
    const top = (jugadores || []).filter(Boolean).slice(0, 3);
    cantidad = top.length;
    if (!cantidad) {
      ocultar();
      return false;
    }
    top.forEach((jugador, indice) => {
      const puesto = indice + 1;
      const bloque = bloques[puesto];
      const camo = obtenerCamuflaje(jugador.camuflaje);
      const wrapper = new THREE.Group();
      wrapper.position.set(POSX[puesto], bloque.altura, 0.05);
      wrapper.rotation.y = (puesto === 1 ? 0 : puesto === 2 ? 0.16 : -0.16);
      const personaje = crearPersonaje({
        color: camo?.color ?? 0x2ec4d6,
        acento: camo?.acento ?? 0xffd166,
        secundario: camo?.secundario ?? null,
        patron: camo?.patron ?? 'liso',
        clase: jugador.clase,
        nombre: jugador.nombre,
        semilla: 7 + puesto * 13,
      });
      personaje.scale.setScalar(1.2);
      wrapper.add(personaje);
      wrapper.userData.personaje = personaje;
      wrapper.userData.puesto = puesto;
      capaPersonajes.add(wrapper);
      operativos.push({ wrapper, personaje, puesto, celebracion: puesto === 1 });

      const tarjeta = crearCartela(jugador, puesto, idPropio);
      tarjeta.position.set(POSX[puesto], bloque.altura + 2.92 + (puesto === 1 ? 0.16 : 0), 0.1);
      capaPersonajes.add(tarjeta);
      tarjetas.push(tarjeta);
    });
    grupo.visible = true;
    activo = true;
    return true;
  }

  function ocultar() {
    activo = false;
    grupo.visible = false;
    limpiarPersonajes();
    cantidad = 0;
  }

  function actualizar(dt) {
    if (!activo) return;
    tiempo += dt;
    confeti.material.uniforms.uTiempo.value = tiempo;
    confeti.material.uniforms.uPixel.value = window.innerHeight * 1.05;
    aroSuelo.material.opacity = 0.42 + 0.16 * Math.sin(tiempo * 2.1);
    for (const puesto of [1, 2, 3]) {
      const b = bloques[puesto];
      b.anillo.rotation.z = tiempo * (puesto === 1 ? 0.7 : -0.5) + puesto;
      b.anillo.material.opacity = 0.45 + 0.25 * Math.sin(tiempo * 2.4 + puesto);
    }
    for (const op of operativos) {
      const gesto = op.celebracion ? 'celebrar' : null;
      animarPersonaje(op.personaje, dt, 0, gesto);
    }
    for (let i = 0; i < tarjetas.length; i++) {
      const t = tarjetas[i];
      const baseY = t.userData.baseY ?? (t.userData.baseY = t.position.y);
      t.position.y = baseY + Math.sin(tiempo * 2 + i * 1.7) * 0.035;
    }
    luzIzq.intensity = 48 + Math.sin(tiempo * 1.7) * 10;
    luzDer.intensity = 48 + Math.sin(tiempo * 1.9 + 1.2) * 10;
    luzAtras.intensity = 34 + Math.sin(tiempo * 1.3 + 2.2) * 8;
  }

  // Coloca la cámara en una vista tres cuartos del podio, desplazado a la
  // derecha de la pantalla para dejar libre el panel de resultado.
  function colocarCamara(camara, t = 0) {
    const vaiven = Math.sin(t * 0.24) * 0.22;
    camara.position.set(-3.9 + vaiven * 0.4, 120 + 2.22 + Math.sin(t * 0.36) * 0.05, 7.9 + Math.cos(t * 0.2) * 0.16);
    camara.lookAt(-3.9 + vaiven * 0.3, 120 + 1.58, 0);
  }

  return {
    grupo,
    mostrar,
    ocultar,
    actualizar,
    colocarCamara,
    get visible() {
      return activo;
    },
    get cantidad() {
      return cantidad;
    },
  };
}
