import * as THREE from 'three';
import { crearManos } from './manos.js';
import { construirModelo } from './armasModelos.js';

// Armas de primera persona de IRON VEIL: escena aparte que se pinta encima del
// mundo para que el cañón no atraviese las paredes. Cada arma del arsenal tiene
// su modelo procedural, su pose y su acento; el cargador y el cerrojo/ariete se
// animan durante la recarga (inclinar el arma, sacar el cargador, insertar otro,
// acerrojar y volver a la pose de tiro). Incluye retroceso, fogonazo, humo y
// casquillos.

function lienzo(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return { c, ctx: c.getContext('2d') };
}

function texturaAcero() {
  const { c, ctx } = lienzo(256, 256);
  ctx.fillStyle = '#4a505a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const l = 20 + Math.random() * 40;
    ctx.fillStyle = `rgba(${l},${l + 4},${l + 9},${0.05 + Math.random() * 0.12})`;
    ctx.fillRect(x, y, 1 + Math.random() * 12, 1);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 8 + Math.random() * 60;
    ctx.strokeStyle = Math.random() < 0.55
      ? `rgba(185,195,210,${0.04 + Math.random() * 0.1})`
      : `rgba(10,12,16,${0.08 + Math.random() * 0.16})`;
    ctx.lineWidth = 0.5 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 2);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  t.anisotropy = 4;
  return t;
}

function texturaPolimero() {
  const { c, ctx } = lienzo(128, 128);
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const l = 24 + Math.random() * 22;
    ctx.fillStyle = `rgba(${l},${l + 2},${l + 5},${0.16 + Math.random() * 0.18})`;
    ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillStyle = `rgba(150,160,175,${0.04 + Math.random() * 0.08})`;
    ctx.fillRect(x, y, 1 + Math.random() * 9, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 4;
  return t;
}

function texturaFogon() {
  const { c, ctx } = lienzo(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.16, 'rgba(255,236,160,0.98)');
  g.addColorStop(0.4, 'rgba(255,150,50,0.72)');
  g.addColorStop(1, 'rgba(255,80,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,214,130,0.85)';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate((i * Math.PI) / 2 + 0.2);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(56, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaHumo() {
  const { c, ctx } = lienzo(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(210,215,225,0.55)');
  g.addColorStop(0.5, 'rgba(150,155,165,0.22)');
  g.addColorStop(1, 'rgba(120,125,135,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function limitar(x, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x));
}

function suave(x) {
  const k = limitar(x);
  return k * k * (3 - 2 * k);
}

export function crearArma({ renderer, entorno = null, armaId = 'vk7', acento = 0x29e6ff } = {}) {
  const escena = new THREE.Scene();
  if (entorno) {
    escena.environment = entorno;
    escena.environmentIntensity = 1.1;
  }
  const camara = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.01, 12);
  camara.position.set(0, 0, 0);
  void renderer;

  // Tres luces con intención: clave cálida, contraluz cian y rebote magenta.
  escena.add(new THREE.AmbientLight(0x9fb8d4, 1.45));
  const clave = new THREE.DirectionalLight(0xffe2bc, 4.4);
  clave.position.set(-1.6, 2.2, 1.4);
  escena.add(clave);
  const rim = new THREE.DirectionalLight(0x58e8ff, 2.9);
  rim.position.set(2, 0.6, -1.3);
  escena.add(rim);
  const magenta = new THREE.DirectionalLight(0xff5fa2, 1.35);
  magenta.position.set(0.4, -1.4, -1);
  escena.add(magenta);
  const relleno = new THREE.PointLight(0xffb070, 2.1, 3.5);
  relleno.position.set(-0.4, 0.2, 0.3);
  escena.add(relleno);
  const rimFrio = new THREE.PointLight(0x6fe8ff, 1.5, 3.2);
  rimFrio.position.set(0.55, 0.35, -0.95);
  escena.add(rimFrio);

  const raiz = new THREE.Group();
  escena.add(raiz);

  const texAcero = texturaAcero();
  const texPolimero = texturaPolimero();

  const matAcero = new THREE.MeshStandardMaterial({ color: 0x9aa4b4, map: texAcero, roughness: 0.36, metalness: 0.86 });
  const matAceroClaro = new THREE.MeshStandardMaterial({ color: 0xc4ccd8, map: texAcero, roughness: 0.28, metalness: 0.92 });
  const matAceroOscuro = new THREE.MeshStandardMaterial({ color: 0x3d434d, map: texAcero, roughness: 0.44, metalness: 0.8 });
  const matPolimero = new THREE.MeshStandardMaterial({ color: 0x2b2e35, map: texPolimero, roughness: 0.82, metalness: 0.08 });
  const matPolimeroTan = new THREE.MeshStandardMaterial({ color: 0x5d5142, map: texPolimero, roughness: 0.86, metalness: 0.06 });
  const matGoma = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.96, metalness: 0.02 });
  const matNaranja = new THREE.MeshStandardMaterial({ color: 0xf07a3a, emissive: 0x8a320a, emissiveIntensity: 0.6, roughness: 0.42, metalness: 0.24 });
  const matCian = new THREE.MeshStandardMaterial({ color: 0x8ffcff, emissive: 0x29e6ff, emissiveIntensity: 2.4, roughness: 0.2, metalness: 0.2 });
  const matAcento = new THREE.MeshStandardMaterial({ color: acento, emissive: acento, emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.4 });
  const matRet = new THREE.MeshBasicMaterial({ color: acento, toneMapped: false });
  const matLuzFria = new THREE.MeshBasicMaterial({ color: 0xfff3cf, toneMapped: false });
  const matLente = new THREE.MeshStandardMaterial({
    color: 0x69dff5,
    transparent: true,
    opacity: 0.2,
    roughness: 0.05,
    metalness: 0.9,
    emissive: 0x1a7a90,
    emissiveIntensity: 0.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const matLatón = new THREE.MeshStandardMaterial({ color: 0xc49a30, roughness: 0.3, metalness: 0.9 });
  const mats = {
    acero: matAcero,
    aceroClaro: matAceroClaro,
    aceroOscuro: matAceroOscuro,
    polimero: matPolimero,
    polimeroTan: matPolimeroTan,
    goma: matGoma,
    naranja: matNaranja,
    cian: matCian,
    acento: matAcento,
    ret: matRet,
    lente: matLente,
    luzFria: matLuzFria,
  };

  // --- Modelo activo y cambio de arma -------------------------------------
  let modelo = null;
  let grupoModelo = null;
  let manos = null;
  let magBase = { y: 0, x: 0, z: 0, rx: 0 };
  let boltBaseZ = 0;
  let armaActual = null;
  const base = new THREE.Vector3();
  const baseRot = new THREE.Euler();
  const poseMira = new THREE.Vector3();
  let escalaBase = 0.52;
  let escalaMira = 0.48;

  function equipar(id, opciones = {}) {
    const datos = construirModelo(id ?? 'vk7', mats);
    if (grupoModelo) {
      raiz.remove(grupoModelo);
      grupoModelo.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    grupoModelo = datos.grupo;
    raiz.add(grupoModelo);
    modelo = datos;
    armaActual = ['vk7', 'titan12', 'avispa9', 'k9', 'colmillo50', 'halcon2'].includes(id) ? id : 'vk7';
    manos = crearManos(grupoModelo);
    const pos = datos.manos ?? {};
    for (const nombre of ['derecha', 'izquierda']) {
      const g = manos[nombre];
      const d = pos[nombre];
      if (!g || !d) continue;
      g.position.set(d[0], d[1], d[2]);
      g.rotation.set(d[3] ?? 0, d[4] ?? 0, d[5] ?? 0);
    }
    base.fromArray(datos.pose.pos);
    baseRot.set(datos.pose.rot[0], datos.pose.rot[1], datos.pose.rot[2]);
    escalaBase = datos.pose.escala;
    escalaMira = escalaBase * 0.92;
    poseMira.set(0, -escalaMira * datos.mira.y, -1.02);
    magBase = {
      x: datos.cargador.position.x,
      y: datos.cargador.position.y,
      z: datos.cargador.position.z,
      rx: datos.cargador.rotation.x,
    };
    boltBaseZ = datos.cerrojo.position.z;
    if (opciones.acento != null) {
      const c = new THREE.Color(opciones.acento);
      matAcento.color.copy(c);
      matAcento.emissive.copy(c);
    }
    // Fija de inmediato pose y piezas para que el primer fotograma sea correcto.
    raiz.position.copy(base);
    raiz.rotation.copy(baseRot);
    raiz.scale.setScalar(escalaBase);
    datos.cargador.position.set(magBase.x, magBase.y, magBase.z);
    datos.cargador.rotation.x = magBase.rx;
    datos.cargador.visible = true;
    datos.cerrojo.position.z = boltBaseZ;
    return armaActual;
  }

  // --- Fogonazo, humo y casquillos ----------------------------------------
  const texFogon = texturaFogon();
  const fogon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texFogon,
      color: 0xffd28a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
  fogon.scale.set(0.45, 0.45, 1);
  fogon.visible = false;
  raiz.add(fogon);
  const fogonNucleo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texFogon,
      color: 0xfff5d6,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
  fogonNucleo.scale.set(0.22, 0.22, 1);
  fogonNucleo.visible = false;
  raiz.add(fogonNucleo);

  const luzFogon = new THREE.PointLight(0xffb347, 0, 4.5);
  raiz.add(luzFogon);

  const texHumo = texturaHumo();
  const humos = [];
  for (let i = 0; i < 12; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texHumo,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sprite.visible = false;
    escena.add(sprite);
    humos.push({ sprite, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0 });
  }
  function humo(x, y, z) {
    const h = humos.find((u) => u.vida <= 0) ?? humos[0];
    h.vida = 0.38 + Math.random() * 0.22;
    h.vidaMax = h.vida;
    h.vx = (Math.random() - 0.5) * 0.18;
    h.vy = 0.25 + Math.random() * 0.25;
    h.vz = 0.22 + Math.random() * 0.2;
    h.sprite.position.set(x, y, z);
    h.sprite.material.opacity = 0.42;
    h.sprite.material.rotation = Math.random() * Math.PI * 2;
    h.sprite.scale.setScalar(0.22 + Math.random() * 0.12);
    h.sprite.visible = true;
  }

  const geoCasquillo = new THREE.CylinderGeometry(0.011, 0.011, 0.034, 8);
  const casquillos = [];
  function obtenerCasquillo() {
    let c = casquillos.find((u) => u.vida <= 0);
    if (c) return c;
    const mallaCasquillo = new THREE.Mesh(geoCasquillo, matLatón);
    mallaCasquillo.visible = false;
    escena.add(mallaCasquillo);
    c = { malla: mallaCasquillo, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0 };
    casquillos.push(c);
    return c;
  }

  const _tmp = new THREE.Vector3();
  let t = 0;
  let retroceso = 0;
  let retrocesoYaw = 0;
  let fogonTiempo = 0;
  let visible = false;
  let mira = 0;
  let recargaActual = { activa: false, progreso: 0 };

  equipar(armaId, { acento });

  function disparar() {
    retroceso = Math.min(1.3, retroceso + 0.62);
    retrocesoYaw = (Math.random() - 0.5) * 0.02;
    fogonTiempo = 0.055;
    const giro = Math.random() * Math.PI * 2;
    fogon.material.rotation = giro;
    fogonNucleo.material.rotation = giro + 0.5;
    const escala = 0.42 + Math.random() * 0.2;
    fogon.scale.set(escala * 1.15, escala, 1);
    fogonNucleo.scale.setScalar(escala * 0.55);

    // Humo y casquillo salen de la boca del cañón y de la ventana de expulsión.
    raiz.updateMatrixWorld(true);
    const [bx, by, bz] = modelo.boca;
    _tmp.set(bx, by + 0.03, bz + 0.05);
    raiz.localToWorld(_tmp);
    humo(_tmp.x, _tmp.y, _tmp.z);
    _tmp.fromArray(modelo.eyeccion);
    raiz.localToWorld(_tmp);
    const c = obtenerCasquillo();
    c.vida = 0.85;
    c.vidaMax = c.vida;
    c.malla.position.copy(_tmp);
    c.vx = 0.65 + Math.random() * 0.55;
    c.vy = 0.55 + Math.random() * 0.4;
    c.vz = 0.12 + Math.random() * 0.22;
    c.rx = (Math.random() - 0.5) * 18;
    c.ry = (Math.random() - 0.5) * 14;
    c.rz = (Math.random() - 0.5) * 20;
    c.malla.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    c.malla.visible = true;
  }

  function actualizar(dt, { velocidad = 0, enSuelo = true, apuntando = false, recarga = null } = {}) {
    if (!visible) return;
    t += dt;
    retroceso = Math.max(0, retroceso - dt * 7.2);
    retrocesoYaw += (0 - retrocesoYaw) * Math.min(1, dt * 14);
    fogonTiempo = Math.max(0, fogonTiempo - dt);

    const rec = recarga && recarga.activa ? limitar(Number(recarga.progreso) || 0) : null;
    recargaActual = { activa: rec != null, progreso: rec ?? 0 };
    mira += ((apuntando && rec == null ? 1 : 0) - mira) * Math.min(1, dt * 13);

    const rapido = Math.min(1, velocidad / 7) * (1 - mira * 0.86);
    const bobX = Math.sin(t * 10.5) * 0.013 * rapido;
    const bobY = Math.abs(Math.cos(t * 10.5)) * (enSuelo ? 0.015 : 0.004) * rapido;
    const respiraX = Math.sin(t * 1.25) * 0.0035 * (1 - mira * 0.8);
    const respiraY = Math.sin(t * 1.7) * 0.0038 * (1 - mira * 0.8);
    const empuje = retroceso * (1 - mira * 0.58);

    // --- Animación de recarga: fases sobre el progreso 0..1 -----------------
    // 0.00-0.16 inclina el arma · 0.14-0.32 saca el cargador ·
    // 0.38-0.60 inserta el nuevo · 0.54-0.66 lo asienta · 0.68-0.85 acerroja ·
    // 0.84-1.00 vuelve a la pose de tiro.
    const p = rec ?? 0;
    const inclinar = rec == null
      ? 0
      : Math.min(suave(p / 0.16), 1 - suave((p - 0.84) / 0.16));
    const sacar = rec == null ? 0 : suave((p - 0.14) / 0.18);
    const meter = rec == null ? 0 : suave((p - 0.38) / 0.22);
    const magFuera = rec == null ? 0 : Math.max(0, 1 - meter) * sacar;
    const asentar = rec == null ? 0 : Math.sin(Math.PI * limitar((p - 0.54) / 0.12));
    const bolt = rec == null ? 0 : Math.sin(Math.PI * limitar((p - 0.68) / 0.17));

    if (modelo) {
      const mag = modelo.cargador;
      mag.visible = magFuera < 0.88;
      mag.position.set(magBase.x, magBase.y - 0.72 * magFuera, magBase.z - 0.06 * magFuera);
      mag.rotation.x = magBase.rx + 0.42 * magFuera;
      mag.rotation.z = 0.12 * magFuera;
      modelo.cerrojo.position.z = boltBaseZ + 0.085 * bolt;
      const [bx, by, bz] = modelo.boca;
      fogon.position.set(bx, by, bz);
      fogonNucleo.position.set(bx, by, bz + 0.015);
      luzFogon.position.set(bx, by + 0.035, bz + 0.09);
    }

    raiz.position.set(
      base.x + (poseMira.x - base.x) * mira + bobX + respiraX,
      base.y + (poseMira.y - base.y) * mira + bobY + respiraY - empuje * 0.012,
      base.z + (poseMira.z - base.z) * mira + empuje * 0.085
    );
    raiz.rotation.set(
      baseRot.x * (1 - mira) + empuje * 0.12,
      baseRot.y * (1 - mira) - bobX * 0.55 + retrocesoYaw * (1 - mira * 0.4),
      baseRot.z * (1 - mira) + bobX * 0.9 + empuje * 0.018
    );
    raiz.position.x += -0.15 * inclinar - 0.018 * asentar;
    raiz.position.y += -0.13 * inclinar - 0.022 * asentar;
    raiz.position.z += 0.035 * inclinar + 0.02 * asentar;
    raiz.rotation.x += 0.3 * inclinar + 0.045 * asentar;
    raiz.rotation.y += -0.2 * inclinar;
    raiz.rotation.z += 0.58 * inclinar + 0.055 * asentar;
    raiz.scale.setScalar(escalaBase + (escalaMira - escalaBase) * mira);

    fogon.visible = fogonTiempo > 0;
    fogonNucleo.visible = fogonTiempo > 0;
    if (fogon.visible) {
      const k = fogonTiempo / 0.055;
      fogon.material.opacity = Math.min(1, k * 1.5);
      fogonNucleo.material.opacity = Math.min(1, k * 1.8);
      fogon.scale.multiplyScalar(1 + dt * 8);
      fogonNucleo.scale.multiplyScalar(1 + dt * 5);
    }
    luzFogon.intensity = fogonTiempo > 0 ? 5.5 * (fogonTiempo / 0.055) : 0;

    for (const h of humos) {
      if (h.vida <= 0) {
        h.sprite.visible = false;
        continue;
      }
      h.vida -= dt;
      h.sprite.position.x += h.vx * dt;
      h.sprite.position.y += h.vy * dt;
      h.sprite.position.z += h.vz * dt;
      const k = Math.max(0, h.vida / h.vidaMax);
      h.sprite.material.opacity = k * 0.4;
      h.sprite.scale.setScalar(h.sprite.scale.x + dt * 0.65);
      if (h.vida <= 0) h.sprite.visible = false;
    }
    for (const c of casquillos) {
      if (c.vida <= 0) {
        c.malla.visible = false;
        continue;
      }
      c.vida -= dt;
      c.vy -= 3.2 * dt;
      c.malla.position.x += c.vx * dt;
      c.malla.position.y += c.vy * dt;
      c.malla.position.z += c.vz * dt;
      c.malla.rotation.x += c.rx * dt;
      c.malla.rotation.y += c.ry * dt;
      c.malla.rotation.z += c.rz * dt;
      if (c.vida <= 0) c.malla.visible = false;
    }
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
    escena,
    camara,
    actualizar,
    disparar,
    render,
    redimensionar,
    equipar,
    mostrar(valor) { visible = !!valor; },
    get visible() { return visible; },
    get retroceso() { return retroceso; },
    get fogonazo() { return fogonTiempo > 0 ? fogonTiempo / 0.055 : 0; },
    get armaId() { return armaActual; },
    get recargando() { return recargaActual.activa; },
    get progresoRecarga() { return recargaActual.progreso; },
    ponerAcento(color) {
      if (color == null) return;
      matCian.color.setHex(color);
      matCian.emissive.setHex(color);
      matRet.color.setHex(color);
    },
  };
}
