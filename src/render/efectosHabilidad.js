import * as THREE from 'three';

// Efectos en primera persona de las habilidades de clase:
// - Pesada: media caña de energía translúcida delante de la cámara mientras el
//   escudo cinético está activo, con destello al absorber un impacto.
// - Explorador: doble onda expansiva en el suelo al activar el pulso de rastreo.
function texturaEscudo() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  // Retícula técnica con celdas y nodos brillantes.
  ctx.strokeStyle = 'rgba(150, 236, 255, 0.62)';
  ctx.lineWidth = 1.6;
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();
  }
  for (let x = 0; x <= 256; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, 256);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(110, 210, 240, 0.28)';
  ctx.lineWidth = 1;
  for (let y = 0; y <= 256; y += 64) {
    for (let x = 0; x <= 256; x += 42) {
      ctx.strokeRect(x + 1, y + 1, 40, 30);
    }
  }
  // Filo superior e inferior más luminosos.
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(170, 245, 255, 0.5)');
  g.addColorStop(0.12, 'rgba(90, 210, 235, 0.08)');
  g.addColorStop(0.88, 'rgba(90, 210, 235, 0.08)');
  g.addColorStop(1, 'rgba(170, 245, 255, 0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  t.needsUpdate = true;
  return t;
}

export function crearEfectosHabilidad(escena) {
  const texEscudo = texturaEscudo();
  const geoEscudo = new THREE.CylinderGeometry(0.92, 0.98, 1.42, 28, 1, true, Math.PI - 0.95, 1.9);
  const matEscudo = new THREE.MeshBasicMaterial({
    map: texEscudo,
    color: 0x9fe9ff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const escudo = new THREE.Mesh(geoEscudo, matEscudo);
  escudo.visible = false;
  escudo.renderOrder = 20;
  escudo.frustumCulled = false;
  escena.add(escudo);

  const ondas = [0, 1].map((i) => {
    const geo = new THREE.RingGeometry(0.94, 1, 64);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x7ff2ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const malla = new THREE.Mesh(geo, mat);
    malla.visible = false;
    malla.renderOrder = 8;
    malla.frustumCulled = false;
    escena.add(malla);
    return { malla, t: 0, activa: false, retardo: i * 0.14, radio: 20 };
  });

  let flashEscudo = 0;
  let ultimaVersionPulso = 0;

  return {
    impactoEscudo() {
      flashEscudo = 1;
    },
    actualizar(estado, camara, dt) {
      // Escudo cinético de la Pesada delante de la cámara.
      const activoEscudo =
        !!estado &&
        estado.habilidadTipo === 'pesada' &&
        (estado.habilidadTiempo || 0) > 0 &&
        (estado.escudo || 0) > 0;
      flashEscudo = Math.max(0, flashEscudo - dt * 3.2);
      escudo.visible = activoEscudo;
      if (activoEscudo) {
        escudo.position.copy(camara.position);
        escudo.quaternion.copy(camara.quaternion);
        escudo.translateZ(-0.72);
        escudo.translateY(-0.16);
        const latido = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
        matEscudo.opacity = Math.min(0.85, 0.32 + 0.12 * latido + flashEscudo * 0.45);
        matEscudo.color.setHex(flashEscudo > 0.35 ? 0xffffff : 0x9fe9ff);
        texEscudo.offset.y = (texEscudo.offset.y + dt * 0.1) % 1;
      }

      // Pulso de rastreo: nueva activación detectada por su contador de versión.
      const version = (estado && estado.pulsoVersion) || 0;
      if (version !== ultimaVersionPulso) {
        if (version > ultimaVersionPulso && estado && (estado.pulsoTiempo || 0) > 0) {
          for (const o of ondas) {
            o.t = -o.retardo;
            o.activa = true;
            o.radio = estado.pulsoRadio || 20;
            o.malla.position.set(estado.x, estado.y + 0.06, estado.z);
            o.malla.visible = false;
          }
        }
        ultimaVersionPulso = version;
      }
      for (const o of ondas) {
        if (!o.activa) {
          if (o.malla.visible) o.malla.visible = false;
          continue;
        }
        o.t += dt;
        if (o.t < 0) continue;
        const duracion = 0.95 + (o.retardo ? 0.35 : 0);
        const p = o.t / duracion;
        if (p >= 1) {
          o.activa = false;
          o.malla.visible = false;
          continue;
        }
        const suave = 1 - (1 - p) * (1 - p);
        const escala = Math.max(0.1, o.radio * suave);
        o.malla.scale.set(escala, 1, escala);
        o.malla.material.opacity = 0.72 * (1 - p) * (0.35 + 0.65 * Math.min(1, p * 6));
        o.malla.visible = true;
      }
    },
  };
}
