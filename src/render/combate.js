import * as THREE from 'three';
import { crearRobot, animarRobot } from './robot.js';
import { texturaGlow } from './texturas.js';

// Efectos de combate: avatares, trazadoras, fogonazos y chispas de impacto.
export function crearCombate(escena) {
  const grupoBots = new THREE.Group();
  const grupoBalas = new THREE.Group();
  const grupoChispas = new THREE.Group();
  escena.add(grupoBots, grupoBalas, grupoChispas);

  const mallasBots = new Map();
  const balas = [];
  const chispas = [];
  const fogonazos = [];

  const texBala = texturaGlow('rgba(255,255,255,1)', 'rgba(120,240,255,0)');
  const texChispa = texturaGlow('rgba(255,246,200,1)', 'rgba(255,90,20,0)');
  const geoBala = new THREE.BoxGeometry(0.12, 0.12, 2.5);
  const geoTraza = new THREE.CylinderGeometry(0.042, 0.042, 4.8, 7, 1, true);
  geoTraza.rotateX(Math.PI / 2);
  const ejeZ = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  const COLOR_PROPIO = new THREE.Color(0x8ffcff);
  const COLOR_RIVAL = new THREE.Color(0xff7a5c);
  const COLOR_NUCLEO = new THREE.Color(0xffffff);

  function crearMallaBot(bot) {
    const esRival = bot.nombre === 'Trueno';
    const color = bot.color ?? (esRival ? 0xd85a48 : 0x2ec4d6);
    const acento = bot.acento ?? (esRival ? 0xffd166 : 0x8ffcff);
    const malla = crearRobot({
      color,
      acento,
      nombre: bot.nombre,
      etiqueta: String(bot.id).startsWith('remoto-') || esRival,
      escala: 1,
      arma: true,
    });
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

  function impacto(x, y, z, color = 0xffb347) {
    const base = new THREE.Color(color);
    for (let i = 0; i < 10; i++) {
      const c = obtenerChispa();
      c.vida = 0.24 + Math.random() * 0.3;
      c.vidaMax = c.vida;
      c.sprite.position.set(x, y, z);
      c.sprite.material.color.copy(base).offsetHSL((Math.random() - 0.5) * 0.06, 0, Math.random() * 0.18);
      c.sprite.material.opacity = 1;
      c.sprite.scale.setScalar(0.2 + Math.random() * 0.36);
      const vel = 3 + Math.random() * 7;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      c.vx = Math.sin(phi) * Math.cos(theta) * vel;
      c.vy = Math.abs(Math.cos(phi)) * vel * 0.8 + 1.5;
      c.vz = Math.sin(phi) * Math.sin(theta) * vel;
      c.sprite.visible = true;
    }
    // Destello central.
    const c = obtenerChispa();
    c.vida = 0.11;
    c.vidaMax = c.vida;
    c.vx = c.vy = c.vz = 0;
    c.sprite.position.set(x, y, z);
    c.sprite.material.color.set(0xfff2c4);
    c.sprite.material.opacity = 0.65;
    c.sprite.scale.setScalar(0.7);
    c.sprite.visible = true;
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
      vistos.add(b.id);
      let malla = mallasBots.get(b.id);
      if (!malla) {
        malla = crearMallaBot(b);
        mallasBots.set(b.id, malla);
        grupoBots.add(malla);
      }
      malla.visible = b.vivo !== false;
      malla.position.set(b.estado.x, b.estado.y, b.estado.z);
      // El visor mira a +z; la lógica mira a -z con yaw 0.
      malla.rotation.y = b.estado.yaw + Math.PI;
      const velocidad = Math.hypot(b.estado.vx ?? 0, b.estado.vz ?? 0);
      animarRobot(malla, dt, velocidad, b.gesto ?? null);
    }
    for (const [id, malla] of mallasBots) {
      if (!vistos.has(id)) malla.visible = false;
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
  }

  return { actualizar, impacto, disparo };
}
