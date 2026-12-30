import * as THREE from 'three';
import { crearPersonaje, animarPersonaje, animarMuertePersonaje } from './personaje.js';
import { texturaGlow } from './texturas.js';
import { obtenerCamuflaje } from '../logic/progresion.js';

// Efectos de combate: avatares, trazadoras, fogonazos, chispas de impacto,
// sangre en gotas y charcos, despojos con restos del implante y casquillos.

function texturaGota() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 14, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(210,32,26,1)');
  g.addColorStop(0.45, 'rgba(150,12,14,0.95)');
  g.addColorStop(0.8, 'rgba(92,6,10,0.7)');
  g.addColorStop(1, 'rgba(60,2,6,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(16, 16, 9, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaCharcos() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  function mancha(cx, cy, r, alpha) {
    const g = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    g.addColorStop(0, `rgba(128,10,13,${alpha})`);
    g.addColorStop(0.62, `rgba(84,5,9,${alpha * 0.92})`);
    g.addColorStop(0.86, `rgba(48,2,5,${alpha * 0.55})`);
    g.addColorStop(1, 'rgba(30,0,2,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * (0.55 + Math.random() * 0.35), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  mancha(64, 64, 42, 0.92);
  for (let i = 0; i < 14; i++) {
    const ang = Math.random() * Math.PI * 2;
    const d = 22 + Math.random() * 38;
    mancha(64 + Math.cos(ang) * d, 64 + Math.sin(ang) * d * 0.72, 4 + Math.random() * 13, 0.55 + Math.random() * 0.35);
  }
  // Salpicaduras pequeñas alrededor.
  for (let i = 0; i < 26; i++) {
    const ang = Math.random() * Math.PI * 2;
    const d = 34 + Math.random() * 28;
    ctx.fillStyle = `rgba(96,7,11,${0.35 + Math.random() * 0.4})`;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(ang) * d, 64 + Math.sin(ang) * d * 0.8, 1 + Math.random() * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearCombate(escena) {
  const grupoBots = new THREE.Group();
  const grupoBalas = new THREE.Group();
  const grupoChispas = new THREE.Group();
  const grupoSangre = new THREE.Group();
  const grupoCharcos = new THREE.Group();
  const grupoDespojos = new THREE.Group();
  escena.add(grupoBots, grupoBalas, grupoChispas, grupoSangre, grupoCharcos, grupoDespojos);

  const mallasBots = new Map();
  const muertesBots = new Map();
  const balas = [];
  const chispas = [];
  const fogonazos = [];
  const gotas = [];
  const charcos = [];
  const despojos = [];

  const texBala = texturaGlow('rgba(255,255,255,1)', 'rgba(120,240,255,0)');
  const texChispa = texturaGlow('rgba(255,246,200,1)', 'rgba(255,90,20,0)');
  const texGota = texturaGota();
  const texCharco = texturaCharcos();
  const geoBala = new THREE.BoxGeometry(0.12, 0.12, 2.5);
  const geoTraza = new THREE.CylinderGeometry(0.042, 0.042, 4.8, 7, 1, true);
  geoTraza.rotateX(Math.PI / 2);
  const geoDespojo = new THREE.DodecahedronGeometry(0.09, 0);
  const geoImplante = new THREE.BoxGeometry(0.11, 0.055, 0.14);
  const geoCharco = new THREE.PlaneGeometry(1, 1);
  geoCharco.rotateX(-Math.PI / 2);
  const ejeZ = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  const COLOR_PROPIO = new THREE.Color(0x8ffcff);
  const COLOR_RIVAL = new THREE.Color(0xff7a5c);
  const COLOR_NUCLEO = new THREE.Color(0xffffff);
  const COLOR_SANGRE = new THREE.Color(0x8f1116);

  const MAX_GOTAS = 150;
  const MAX_CHARCOS = 28;
  const MAX_DESPOJOS = 36;
  const DURACION_MUERTE = 1.3;
  let cursorCharco = 0;

  function acentoDeBot(bot) {
    if (bot?.acento != null) return bot.acento;
    if (bot?.camuflaje) return obtenerCamuflaje(bot.camuflaje).acento;
    return 0x8ffcff;
  }

  function crearMallaBot(bot) {
    const esRival = bot.nombre === 'Trueno';
    const camo = bot.camuflaje ? obtenerCamuflaje(bot.camuflaje) : null;
    const color = camo?.color ?? bot.color ?? (esRival ? 0xd85a48 : 0x2ec4d6);
    const acento =
    bot.acentoEquipo ?? camo?.acento ?? bot.acento ?? (esRival ? 0xffd166 : 0x8ffcff);
    const malla = crearPersonaje({
      color,
      acento,
      secundario: camo?.secundario ?? null,
      patron: camo?.patron ?? 'liso',
      clase: bot.clase ?? 'asalto',
      nombre: bot.nombre,
      etiqueta: String(bot.id).startsWith('remoto-') || esRival,
      escala: 1,
      arma: true,
    });
    // Yaw primero y después la caída hacia delante de la muerte.
    malla.rotation.order = 'YXZ';
    return malla;
  }

  function obtenerBala(i) {
    while (balas.length <= i) {
      const malla = new THREE.Mesh(
        geoBala,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      function crearGlow(escala, opacidad) {
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: texBala,
            color: 0x9ffcff,
            transparent: true,
            opacity: opacidad,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          })
        );
        glow.scale.set(escala, escala, 1);
        return glow;
      }
      const glow = crearGlow(1.7, 1);
      const halo = crearGlow(3.4, 0.3);
      const cola1 = crearGlow(1.05, 0.75);
      const cola2 = crearGlow(0.6, 0.45);
      const traza = new THREE.Mesh(
        geoTraza,
        new THREE.MeshBasicMaterial({
          color: 0x9ffcff,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      malla.visible = false;
      glow.visible = false;
      halo.visible = false;
      cola1.visible = false;
      cola2.visible = false;
      traza.visible = false;
      grupoBalas.add(malla, glow, halo, cola1, cola2, traza);
      balas.push({ malla, glow, halo, cola1, cola2, traza, color: null });
    }
    return balas[i];
  }

  function obtenerChispa() {
    let c = chispas.find((x) => x.vida <= 0);
    if (c) return c;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texChispa,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.visible = false;
    grupoChispas.add(sprite);
    c = { sprite, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0 };
    chispas.push(c);
    return c;
  }

  function obtenerGota() {
    let g = gotas.find((x) => x.vida <= 0);
    if (g) return g;
    if (gotas.length >= MAX_GOTAS) g = gotas.reduce((a, b) => (a.vida < b.vida ? a : b));
    if (g) return g;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texGota,
        color: 0xffffff,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      })
    );
    sprite.visible = false;
    grupoSangre.add(sprite);
    g = { sprite, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0, escala: 0.1, suelo: 0, pegado: false };
    gotas.push(g);
    return g;
  }

  function dispararGota(x, y, z, vx, vy, vz, escala, suelo) {
    const g = obtenerGota();
    g.vida = 1.1 + Math.random() * 0.8;
    g.vidaMax = g.vida;
    g.vx = vx;
    g.vy = vy;
    g.vz = vz;
    g.escala = escala;
    g.suelo = suelo;
    g.pegado = false;
    g.sprite.position.set(x, y, z);
    g.sprite.material.color.copy(COLOR_SANGRE).offsetHSL(
      (Math.random() - 0.5) * 0.03,
      0,
      (Math.random() - 0.5) * 0.12
    );
    g.sprite.material.opacity = 0.95;
    g.sprite.material.rotation = Math.random() * Math.PI * 2;
    g.sprite.scale.setScalar(escala);
    g.sprite.visible = true;
  }

  function obtenerCharco() {
    if (charcos.length < MAX_CHARCOS) {
      const malla = new THREE.Mesh(
        geoCharco,
        new THREE.MeshBasicMaterial({
          map: texCharco,
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      malla.visible = false;
      malla.renderOrder = 1;
      grupoCharcos.add(malla);
      const c = { malla, vida: 0, vidaMax: 1 };
      charcos.push(c);
      return c;
    }
    // Reutiliza el más antiguo para no llenar la escena de manchas.
    const c = charcos[cursorCharco % charcos.length];
    cursorCharco += 1;
    return c;
  }

  function ponerCharco(x, sueloY, z, tamano = 1) {
    const c = obtenerCharco();
    c.vida = 16 + Math.random() * 6;
    c.vidaMax = c.vida;
    c.malla.position.set(x + (Math.random() - 0.5) * 0.25, sueloY + 0.025, z + (Math.random() - 0.5) * 0.25);
    c.malla.rotation.y = Math.random() * Math.PI * 2;
    const s = tamano * (0.75 + Math.random() * 0.65);
    c.malla.scale.set(s, 1, s);
    c.malla.material.rotation = Math.random() * Math.PI * 2;
    c.malla.material.opacity = 0.82;
    c.malla.visible = true;
  }

  function obtenerDespojo(implante) {
    let d = despojos.find((x) => x.vida <= 0);
    if (!d) {
      if (despojos.length >= MAX_DESPOJOS) {
        d = despojos.reduce((a, b) => (a.vida < b.vida ? a : b));
      } else {
        const malla = new THREE.Mesh(
          geoDespojo,
          implante
            ? new THREE.MeshStandardMaterial({
                color: 0x404752,
                roughness: 0.45,
                metalness: 0.8,
                emissive: 0x16333a,
                emissiveIntensity: 0.35,
              })
            : new THREE.MeshStandardMaterial({
                color: 0x7d1419,
                roughness: 0.82,
                metalness: 0.02,
              })
        );
        malla.visible = false;
        malla.castShadow = true;
        grupoDespojos.add(malla);
        d = { malla, vida: 0, vidaMax: 1, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, suelo: 0, base: 0.09 };
        despojos.push(d);
      }
    }
    return d;
  }

  function lanzarDespojo(x, y, z, sueloY, vx, vy, vz, implante, acento, tamano = 1) {
    const d = obtenerDespojo(implante);
    d.vida = 3.2 + Math.random() * 1.6;
    d.vidaMax = d.vida;
    d.vx = vx;
    d.vy = vy;
    d.vz = vz;
    d.rx = (Math.random() - 0.5) * 16;
    d.ry = (Math.random() - 0.5) * 14;
    d.rz = (Math.random() - 0.5) * 18;
    d.suelo = sueloY;
    d.base = (implante ? 0.7 : 0.65 + Math.random() * 0.75) * tamano;
    d.malla.geometry = implante ? geoImplante : geoDespojo;
    if (implante) {
      d.malla.material.color.set(0x4a515d);
      d.malla.material.metalness = 0.82;
      d.malla.material.roughness = 0.4;
      d.malla.material.emissive.set(acento ?? 0x4de3f2);
      d.malla.material.emissiveIntensity = 0.55;
    } else {
      d.malla.material.color.set(0x7d1419).offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
      d.malla.material.metalness = 0.02;
      d.malla.material.roughness = 0.84;
      d.malla.material.emissive.set(0x000000);
      d.malla.material.emissiveIntensity = 0;
    }
    d.malla.position.set(x, y, z);
    d.malla.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    d.malla.scale.setScalar(d.base);
    d.malla.visible = true;
  }

  function chispasDeImpacto(x, y, z, color, cantidad, fuerza) {
    const base = new THREE.Color(color);
    for (let i = 0; i < cantidad; i++) {
      const c = obtenerChispa();
      c.vida = 0.22 + Math.random() * 0.3;
      c.vidaMax = c.vida;
      c.sprite.position.set(x, y, z);
      c.sprite.material.color.copy(base).offsetHSL((Math.random() - 0.5) * 0.06, 0, Math.random() * 0.18);
      c.sprite.material.opacity = 1;
      c.sprite.scale.setScalar(0.16 + Math.random() * 0.34);
      const vel = fuerza * (0.55 + Math.random() * 0.7);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      c.vx = Math.sin(phi) * Math.cos(theta) * vel;
      c.vy = Math.abs(Math.cos(phi)) * vel * 0.8 + 1.4;
      c.vz = Math.sin(phi) * Math.sin(theta) * vel;
      c.sprite.visible = true;
    }
  }

  function destello(x, y, z, color = 0xfff2c4, escala = 0.7, opacidad = 0.65, vida = 0.11) {
    const c = obtenerChispa();
    c.vida = vida;
    c.vidaMax = c.vida;
    c.vx = c.vy = c.vz = 0;
    c.sprite.position.set(x, y, z);
    c.sprite.material.color.set(color);
    c.sprite.material.opacity = opacidad;
    c.sprite.scale.setScalar(escala);
    c.sprite.visible = true;
  }

  // Salpicadura de sangre. `direccion` es el vector de la bala (opcional) para
  // que las gotas salgan por delante del impacto y no en círculo perfecto.
  function sangre(x, y, z, opciones = {}) {
    const cantidad = opciones.cantidad ?? 10;
    const fuerza = opciones.fuerza ?? 1;
    const sueloY = opciones.sueloY ?? 0.03;
    const vx = opciones.vx ?? 0;
    const vy = opciones.vy ?? 0;
    const vz = opciones.vz ?? 0;
    for (let i = 0; i < cantidad; i++) {
      const dispersion = 0.65 + Math.random() * 1.6;
      const adelante = (Math.random() * 0.65 + 0.35) * fuerza;
      const gx = vx * adelante * 0.24 + (Math.random() - 0.5) * dispersion * 2.4;
      const gy = vy * adelante * 0.12 + 0.7 + Math.random() * fuerza * 1.9;
      const gz = vz * adelante * 0.24 + (Math.random() - 0.5) * dispersion * 2.4;
      dispararGota(
        x + (Math.random() - 0.5) * 0.14,
        y + (Math.random() - 0.5) * 0.22,
        z + (Math.random() - 0.5) * 0.14,
        gx,
        gy,
        gz,
        0.07 + Math.random() * 0.12 * forceEscala(fuerza),
        sueloY
      );
    }
    // Pequeño rocío suspendido en el punto del impacto.
    destello(x, y, z, 0xc21c20, 0.34 + Math.random() * 0.16, 0.75, 0.16);
    if (opciones.charco) {
      ponerCharco(opciones.charcoX ?? x, sueloY, opciones.charcoZ ?? z, opciones.charcoTamano ?? 1);
    }
  }

  function forceEscala(fuerza) {
    return Math.min(1.5, 0.75 + fuerza * 0.35);
  }

  // Impacto en pared o en entidad. En entidades añade sangre y, si se indica,
  // chispas del implante. Mantiene la firma antigua (x, y, z, color).
  function impacto(x, y, z, color = 0xffb347, opciones = {}) {
    const esEntidad = !!opciones.entidad;
    chispasDeImpacto(x, y, z, esEntidad ? 0xff5a3c : color, esEntidad ? 5 : 10, esEntidad ? 5 : 7);
    if (esEntidad) {
      const vx = opciones.vx ?? 0;
      const vy = opciones.vy ?? 0;
      const vz = opciones.vz ?? 0;
      sangre(x, y, z, {
        cantidad: opciones.muerte ? 22 : 9,
        fuerza: opciones.muerte ? 1.35 : 0.9,
        vx,
        vy,
        vz,
        sueloY: opciones.sueloY ?? 0.03,
        charco: !!opciones.muerte,
        charcoX: x,
        charcoZ: z,
        charcoTamano: 1.05,
      });
      // Chispas del implante al recibir un disparo.
      chispasDeImpacto(x, y, z, 0x7cf4ff, 3, 4.5);
    } else {
      destello(x, y, z, 0xfff2c4, 0.7, 0.65, 0.11);
    }
  }

  // --- Muerte por fases ---------------------------------------------------
  // La baja no es una explosión instantánea: el operativo se tambalea, suelta
  // sangre y chispas en varios tiempos y al caer suelta los despojos y el charco.
  function faseMuerteSacudida(m) {
    const y = Math.max(m.y - 0.1, m.sueloY + 0.45);
    sangre(m.x, y, m.z, {
      cantidad: 12,
      fuerza: 1.15,
      vx: m.vx,
      vy: m.vy,
      vz: m.vz,
      sueloY: m.sueloY,
    });
    chispasDeImpacto(m.x, y + 0.1, m.z, m.acento, 5, 5);
  }

  function faseMuerteDerrumbe(m) {
    const y = Math.max(m.y - 0.35, m.sueloY + 0.3);
    sangre(m.x, y, m.z, {
      cantidad: 10,
      fuerza: 0.95,
      vx: m.vx,
      vy: m.vy,
      vz: m.vz,
      sueloY: m.sueloY,
    });
    ponerCharco(
      m.x + (Math.random() - 0.5) * 0.5,
      m.sueloY,
      m.z + (Math.random() - 0.5) * 0.5,
      0.95
    );
  }

  function faseMuerteFinal(m) {
    const y = m.sueloY + 0.35;
    sangre(m.x, y, m.z, {
      cantidad: 26,
      fuerza: 1.55,
      vx: m.vx,
      vy: m.vy,
      vz: m.vz,
      sueloY: m.sueloY,
      charco: true,
      charcoX: m.x,
      charcoZ: m.z,
      charcoTamano: 2.1,
    });
    ponerCharco(
      m.x + (Math.random() - 0.5) * 0.9,
      m.sueloY,
      m.z + (Math.random() - 0.5) * 0.9,
      1.2
    );
    for (let i = 0; i < 7; i++) {
      const implante = i < 3;
      lanzarDespojo(
        m.x + (Math.random() - 0.5) * 0.35,
        m.sueloY + 0.25 + Math.random() * 0.35,
        m.z + (Math.random() - 0.5) * 0.35,
        m.sueloY,
        m.vx * 0.16 + (Math.random() - 0.5) * 4.2,
        2.1 + Math.random() * 3.2,
        m.vz * 0.16 + (Math.random() - 0.5) * 4.2,
        implante,
        m.acento,
        implante ? 1.4 : 1.5
      );
    }
    chispasDeImpacto(m.x, m.sueloY + 0.5, m.z, m.acento, 14, 8);
    destello(m.x, m.sueloY + 0.55, m.z, m.acento, 0.9, 0.6, 0.18);
  }

  const FASES_MUERTE = [
    { t: 0.22, fn: faseMuerteSacudida },
    { t: 0.55, fn: faseMuerteDerrumbe },
    { t: 0.9, fn: faseMuerteFinal },
  ];

  // Muerte de un operativo: registra el estado cronometrado. El primer
  // impacto (sangre y chispas) sale en el acto; el resto lo avanza `actualizar`.
  function muerteBot(bot, opciones = {}) {
    if (!bot) return null;
    const e = bot.estado ?? bot;
    const id = bot.id ?? opciones.id;
    if (id == null) return null;
    const x = Number.isFinite(opciones.x) ? opciones.x : e.x;
    const torsoY = Number.isFinite(opciones.y)
      ? opciones.y
      : Number.isFinite(e.y)
        ? e.y + 1.05
        : 1.05;
    const z = Number.isFinite(opciones.z) ? opciones.z : e.z;
    const sueloY = Number.isFinite(opciones.sueloY)
      ? opciones.sueloY
      : Number.isFinite(e.y)
        ? e.y + 0.03
        : 0.03;
    const raizY = Number.isFinite(e.y) ? e.y : Math.max(0, torsoY - 1.05);
    const acento = acentoDeBot(bot);
    const m = {
      id: String(id),
      x,
      y: raizY,
      z,
      sueloY,
      yaw: Number(opciones.yaw ?? e.yaw ?? 0),
      vx: Number(opciones.vx) || 0,
      vy: Number(opciones.vy) || 0,
      vz: Number(opciones.vz) || 0,
      acento,
      tiempo: 0,
      duracion: DURACION_MUERTE,
      fase: 0,
    };
    // t=0: impacto y primer chorro de sangre; sin charcos ni despojos todavía.
    sangre(x, torsoY + 0.2, z, {
      cantidad: 16,
      fuerza: 1.35,
      vx: m.vx,
      vy: m.vy,
      vz: m.vz,
      sueloY,
    });
    chispasDeImpacto(x, torsoY + 0.25, z, acento, 7, 5.5);
    destello(x, torsoY + 0.25, z, acento, 0.55, 0.45, 0.14);
    muertesBots.set(m.id, m);
    return m;
  }

  function disparo(x, y, z, color = 0xffc46b) {
    let f = fogonazos.find((x) => x.vida <= 0);
    if (!f) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texChispa,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      grupoChispas.add(sprite);
      f = { sprite, vida: 0 };
      fogonazos.push(f);
    }
    f.vida = 0.07;
    f.sprite.position.set(x, y, z);
    f.sprite.material.color.set(color);
    f.sprite.material.opacity = 0.6;
    f.sprite.material.rotation = Math.random() * Math.PI * 2;
    f.sprite.scale.setScalar(0.32 + Math.random() * 0.12);
    f.sprite.visible = true;

    // Chispas cortas que salen del cañón.
    for (let i = 0; i < 4; i++) {
      const c = obtenerChispa();
      c.vida = 0.12 + Math.random() * 0.12;
      c.vidaMax = c.vida;
      c.sprite.position.set(x, y, z);
      c.sprite.material.color.set(color);
      c.sprite.material.opacity = 1;
      c.sprite.scale.setScalar(0.1 + Math.random() * 0.18);
      c.vx = (Math.random() - 0.5) * 3;
      c.vy = (Math.random() - 0.5) * 3;
      c.vz = (Math.random() - 0.5) * 3;
      c.sprite.visible = true;
    }
  }

  function actualizar({ bots, proyectiles, dt, duenoLocal = 'jugador' }) {
    const vistos = new Set();
    for (const b of bots) {
      const botId = String(b.id);
      vistos.add(botId);
      let malla = mallasBots.get(botId);
      if (!malla) {
        malla = crearMallaBot(b);
        mallasBots.set(botId, malla);
        grupoBots.add(malla);
      }
      const clave = botId;
      const muerte = muertesBots.get(clave);
      if (b.vivo !== false) {
        if (muerte) muertesBots.delete(clave);
        malla.visible = true;
        malla.rotation.x = 0;
        malla.rotation.z = 0;
        malla.position.set(b.estado.x, b.estado.y, b.estado.z);
        // El visor mira a +z; la lógica mira a -z con yaw 0.
        malla.rotation.y = b.estado.yaw + Math.PI;
        if (malla.userData.cabeza) malla.userData.cabeza.rotation.z = 0;
        const velocidad = Math.hypot(b.estado.vx ?? 0, b.estado.vz ?? 0);
        animarPersonaje(malla, dt, velocidad, b.gesto ?? null);
      } else if (muerte) {
        muerte.tiempo += dt;
        while (muerte.fase < FASES_MUERTE.length && muerte.tiempo >= FASES_MUERTE[muerte.fase].t) {
          FASES_MUERTE[muerte.fase].fn(muerte);
          muerte.fase += 1;
        }
        if (muerte.tiempo >= muerte.duracion) {
          muertesBots.delete(clave);
          malla.visible = false;
        } else {
          // El cuerpo queda en el punto de la baja mientras cae y sangra.
          malla.visible = true;
          malla.position.set(muerte.x, muerte.y, muerte.z);
          malla.rotation.y = muerte.yaw + Math.PI;
          animarMuertePersonaje(malla, muerte.tiempo, muerte.duracion);
        }
      } else {
        malla.visible = false;
        malla.rotation.x = 0;
        malla.rotation.z = 0;
      }
    }
    for (const [id, malla] of mallasBots) {
      if (!vistos.has(id)) {
        malla.visible = false;
        muertesBots.delete(id);
      }
    }
    for (const id of [...muertesBots.keys()]) {
      if (!vistos.has(id) && !mallasBots.has(id)) muertesBots.delete(id);
    }

    for (let i = 0; i < proyectiles.length; i++) {
      const p = proyectiles[i];
      const visual = obtenerBala(i);
      visual.malla.visible = true;
      visual.glow.visible = true;
      visual.halo.visible = true;
      visual.cola1.visible = true;
      visual.cola2.visible = true;
      visual.traza.visible = true;

      const propio = String(p.dueno) === String(duenoLocal);
      const deseado = propio ? COLOR_PROPIO : COLOR_RIVAL;
      if (!visual.color || visual.color !== deseado) {
        visual.color = deseado;
        visual.malla.material.color.copy(COLOR_NUCLEO);
        visual.glow.material.color.copy(deseado);
        visual.halo.material.color.copy(deseado);
        visual.cola1.material.color.copy(deseado);
        visual.cola2.material.color.copy(deseado);
        visual.traza.material.color.copy(deseado);
      }

      dir.set(p.vx, p.vy, p.vz);
      if (dir.lengthSq() > 1e-6) dir.normalize();
      else dir.set(0, 0, -1);
      quat.setFromUnitVectors(ejeZ, dir);

      visual.malla.position.set(p.x, p.y, p.z);
      visual.glow.position.set(p.x, p.y, p.z);
      visual.halo.position.set(p.x, p.y, p.z);
      visual.cola1.position.set(p.x - dir.x * 1.2, p.y - dir.y * 1.2, p.z - dir.z * 1.2);
      visual.cola2.position.set(p.x - dir.x * 2.4, p.y - dir.y * 2.4, p.z - dir.z * 2.4);
      visual.traza.position.set(p.x - dir.x * 2.4, p.y - dir.y * 2.4, p.z - dir.z * 2.4);
      visual.traza.quaternion.copy(quat);
      visual.malla.quaternion.copy(quat);
      const brillo = 0.86 + Math.random() * 0.06;
      visual.malla.material.opacity = brillo;
      visual.glow.material.opacity = 0.8;
      visual.halo.material.opacity = 0.2;
      visual.cola1.material.opacity = 0.55;
      visual.cola2.material.opacity = 0.3;
      visual.traza.material.opacity = 0.4;
    }
    for (let i = proyectiles.length; i < balas.length; i++) {
      balas[i].malla.visible = false;
      balas[i].glow.visible = false;
      balas[i].halo.visible = false;
      balas[i].cola1.visible = false;
      balas[i].cola2.visible = false;
      balas[i].traza.visible = false;
    }

    for (const c of chispas) {
      if (c.vida <= 0) {
        c.sprite.visible = false;
        continue;
      }
      c.vida -= dt;
      c.vy -= 16 * dt;
      c.sprite.position.x += c.vx * dt;
      c.sprite.position.y += c.vy * dt;
      c.sprite.position.z += c.vz * dt;
      const k = Math.max(0, c.vida / c.vidaMax);
      c.sprite.material.opacity = k;
      c.sprite.scale.setScalar(Math.max(0.03, c.sprite.scale.x * (0.96 - dt)));
    }
    for (const f of fogonazos) {
      if (f.vida <= 0) {
        f.sprite.visible = false;
        continue;
      }
      f.vida -= dt;
      f.sprite.material.opacity = Math.max(0, f.vida / 0.07);
      f.sprite.scale.multiplyScalar(1 + dt * 5);
    }
    for (const g of gotas) {
      if (g.vida <= 0) {
        g.sprite.visible = false;
        continue;
      }
      g.vida -= dt;
      if (g.pegado) {
        const k = Math.min(1, g.vida / 0.7);
        g.sprite.material.opacity = k * 0.85;
        if (g.vida <= 0) g.sprite.visible = false;
        continue;
      }
      g.vy -= 13 * dt;
      g.sprite.position.x += g.vx * dt;
      g.sprite.position.y += g.vy * dt;
      g.sprite.position.z += g.vz * dt;
      // Estirar la gota en la dirección en la que vuela.
      const estirado = 1 + Math.min(1.2, Math.hypot(g.vx, g.vy, g.vz) * 0.11);
      g.sprite.scale.set(g.escala * 0.82, g.escala * estirado, 1);
      if (g.sprite.position.y <= g.suelo + 0.01) {
        g.sprite.position.y = g.suelo + 0.015;
        g.sprite.scale.set(g.escala * 1.25, g.escala * 0.45, 1);
        g.pegado = true;
        g.vida = Math.min(g.vida, 0.55);
      }
      if (g.vida <= 0) g.sprite.visible = false;
    }
    for (const c of charcos) {
      if (c.vida <= 0) {
        c.malla.visible = false;
        continue;
      }
      c.vida -= dt;
      const k = Math.max(0, c.vida / c.vidaMax);
      c.malla.material.opacity = Math.min(0.82, k * 1.6);
      if (c.vida <= 0) c.malla.visible = false;
    }
    for (const d of despojos) {
      if (d.vida <= 0) {
        d.malla.visible = false;
        continue;
      }
      d.vida -= dt;
      if (d.malla.position.y > d.suelo + d.base * 0.35) {
        d.vy -= 11 * dt;
      } else {
        d.vy = 0;
      }
      d.malla.position.x += d.vx * dt;
      d.malla.position.y += d.vy * dt;
      d.malla.position.z += d.vz * dt;
      if (d.malla.position.y < d.suelo + d.base * 0.3) {
        d.malla.position.y = d.suelo + d.base * 0.3;
        d.vx *= 0.86;
        d.vz *= 0.86;
        d.rx *= 0.82;
        d.ry *= 0.82;
        d.rz *= 0.82;
      }
      d.malla.rotation.x += d.rx * dt;
      d.malla.rotation.y += d.ry * dt;
      d.malla.rotation.z += d.rz * dt;
      const k = Math.max(0, d.vida / d.vidaMax);
      const encoge = k < 0.22 ? k / 0.22 : 1;
      d.malla.scale.setScalar(d.base * encoge);
      if (d.vida <= 0) d.malla.visible = false;
    }
  }

  return { actualizar, impacto, disparo, sangre, muerteBot };
}
