import * as THREE from 'three';

// Fábrica de materiales PBR procedurales: albedo + mapa de normales derivado
// de una altura dibujada a mano + mapa de rugosidad. Todo se genera en canvas
// (sin assets externos) y se cachea por parámetros para no repetir trabajo.

function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  return { c, ctx };
}

function azar(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function textura(canvas, { srgb = true, repeat = [1, 1] } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

// Mapa de normales tangente a partir de un canvas de altura en escala de grises.
function normalDesdeAltura(canvasAltura, fuerza = 2.2) {
  const w = canvasAltura.width;
  const h = canvasAltura.height;
  const ctx = canvasAltura.getContext('2d', { willReadFrequently: true });
  const src = ctx.getImageData(0, 0, w, h).data;
  const { c, ctx: out } = lienzo(w, h);
  const img = out.createImageData(w, h);
  const dst = img.data;
  const H = (x, y) => {
    const px = ((x % w) + w) % w;
    const py = ((y % h) + h) % h;
    return src[(py * w + px) * 4] / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx =
        H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) -
        (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const dy =
        H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) -
        (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      const nx = -dx * fuerza;
      const ny = dy * fuerza;
      const nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  out.putImageData(img, 0, 0);
  const t = textura(c, { srgb: false });
  return t;
}

function ruidoPuntos(ctx, w, h, cantidad, colores, rnd, tamMax = 2) {
  for (let i = 0; i < cantidad; i++) {
    ctx.fillStyle = colores[Math.floor(rnd() * colores.length)];
    const s = 0.6 + rnd() * tamMax;
    ctx.fillRect(rnd() * w, rnd() * h, s, s);
  }
}

function manchas(ctx, w, h, cantidad, colores, rnd, radioMin, radioMax) {
  for (let i = 0; i < cantidad; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = radioMin + rnd() * (radioMax - radioMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = colores[Math.floor(rnd() * colores.length)];
    g.addColorStop(0, col);
    g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function tornillos(ctxAltura, ctxColor, w, h, xs, ys, radio = 3.2) {
  for (const x of xs) {
    for (const y of ys) {
      // Color: sombra + cabeza metálica + brillo.
      ctxColor.fillStyle = 'rgba(0,0,0,0.55)';
      ctxColor.beginPath();
      ctxColor.arc(x + 1.2, y + 1.4, radio + 0.6, 0, Math.PI * 2);
      ctxColor.fill();
      ctxColor.fillStyle = 'rgba(190,198,208,0.8)';
      ctxColor.beginPath();
      ctxColor.arc(x, y, radio, 0, Math.PI * 2);
      ctxColor.fill();
      ctxColor.fillStyle = 'rgba(255,255,255,0.75)';
      ctxColor.beginPath();
      ctxColor.arc(x - radio * 0.3, y - radio * 0.3, radio * 0.34, 0, Math.PI * 2);
      ctxColor.fill();
      ctxColor.strokeStyle = 'rgba(20,22,28,0.7)';
      ctxColor.lineWidth = 1;
      ctxColor.beginPath();
      ctxColor.moveTo(x - radio * 0.5, y);
      ctxColor.lineTo(x + radio * 0.5, y);
      ctxColor.stroke();
      // Altura: cabeza elevada.
      const g = ctxAltura.createRadialGradient(x, y, 0, x, y, radio + 1.5);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.65, '#b8b8b8');
      g.addColorStop(1, '#808080');
      ctxAltura.fillStyle = g;
      ctxAltura.beginPath();
      ctxAltura.arc(x, y, radio + 1.5, 0, Math.PI * 2);
      ctxAltura.fill();
    }
  }
}

function rayones(ctxAltura, ctxColor, ctxRug, w, h, rnd, cantidad, oscuro = true) {
  for (let i = 0; i < cantidad; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 6 + rnd() * (w * 0.22);
    const ang = (rnd() - 0.5) * 0.35;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    ctxColor.strokeStyle = oscuro
      ? `rgba(230,236,244,${0.08 + rnd() * 0.2})`
      : `rgba(10,12,16,${0.08 + rnd() * 0.22})`;
    ctxColor.lineWidth = 0.6 + rnd() * 1.1;
    ctxColor.beginPath();
    ctxColor.moveTo(x, y);
    ctxColor.lineTo(x2, y2);
    ctxColor.stroke();
    if (ctxAltura) {
      ctxAltura.strokeStyle = `rgba(20,20,20,${0.35 + rnd() * 0.4})`;
      ctxAltura.lineWidth = 0.8 + rnd() * 1.2;
      ctxAltura.beginPath();
      ctxAltura.moveTo(x, y);
      ctxAltura.lineTo(x2, y2);
      ctxAltura.stroke();
    }
    if (ctxRug) {
      ctxRug.strokeStyle = `rgba(60,60,60,${0.3 + rnd() * 0.3})`;
      ctxRug.lineWidth = 1;
      ctxRug.beginPath();
      ctxRug.moveTo(x, y);
      ctxRug.lineTo(x2, y2);
      ctxRug.stroke();
    }
  }
}

const cache = new Map();

// --- Metal pintado / acero industrial ---------------------------------------
export function metalPBR({
  key = 'metal',
  base = '#454b56',
  base2 = '#2d323b',
  brillo = '#aeb8c6',
  rugosidad = '#a8a8a8',
  repeticiones = [2, 2],
  remaches = true,
  golpes = 1,
  rayas = 1,
  oxido = 0.25,
  semilla = 7,
  ancho = 512,
  alto = 512,
} = {}) {
  const k = `metal:${key}:${base}:${repeticiones.join(',')}:${remaches}:${golpes}:${rayas}:${oxido}:${semilla}:${ancho}x${alto}`;
  if (cache.has(k)) return cache.get(k);
  const w = ancho;
  const h = alto;
  const rnd = azar(semilla * 977 + 13);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;

  const grad = cc.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, base);
  grad.addColorStop(0.5, base2);
  grad.addColorStop(1, base);
  cc.fillStyle = grad;
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = rugosidad;
  cr.fillRect(0, 0, w, h);

  // Cepillado horizontal fino.
  for (let i = 0; i < 420; i++) {
    const y = rnd() * h;
    const x = rnd() * w;
    const len = 20 + rnd() * w * 0.5;
    cc.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.02 + rnd() * 0.05})` : `rgba(0,0,0,${0.03 + rnd() * 0.07})`;
    cc.lineWidth = 0.5 + rnd();
    cc.beginPath();
    cc.moveTo(x, y);
    cc.lineTo(x + len, y + (rnd() - 0.5) * 1.5);
    cc.stroke();
    ca.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
    ca.lineWidth = 0.7;
    ca.beginPath();
    ca.moveTo(x, y);
    ca.lineTo(x + len, y + (rnd() - 0.5) * 1.5);
    ca.stroke();
  }

  // Decapado / manchas de suciedad y óxido.
  manchas(cc, w, h, Math.floor(18 * golpes + 6), ['rgba(8,9,12,0.22)', 'rgba(140,128,112,0.16)'], rnd, 12, 70);
  if (oxido > 0) {
    manchas(cc, w, h, Math.floor(14 * oxido + 3), ['rgba(122,66,36,0.26)', 'rgba(74,38,22,0.3)'], rnd, 8, 46);
    manchas(cr, w, h, Math.floor(16 * oxido + 4), ['rgba(235,235,235,0.5)'], rnd, 10, 50);
  }
  ruidoPuntos(cc, w, h, 1600, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.12)'], rnd, 1.6);

  // Juntas de chapa (líneas oscuras con brillo al lado).
  for (const x of [0.5, w * 0.5]) {
    cc.fillStyle = 'rgba(4,5,8,0.62)';
    cc.fillRect(x - 2, 0, 4, h);
    cc.fillStyle = 'rgba(255,255,255,0.1)';
    cc.fillRect(x + 2, 0, 1.5, h);
    ca.fillStyle = '#2e2e2e';
    ca.fillRect(x - 2, 0, 4, h);
    cr.fillStyle = 'rgba(70,70,70,0.85)';
    cr.fillRect(x - 2, 0, 4, h);
  }
  for (const y of [h * 0.01, h * 0.99]) {
    cc.fillStyle = 'rgba(4,5,8,0.45)';
    cc.fillRect(0, y - 2, w, 4);
    ca.fillStyle = '#3a3a3a';
    ca.fillRect(0, y - 2, w, 4);
  }

  if (rayas > 0) {
    rayones(ca, cc, cr, w, h, rnd, Math.floor(26 * rayas + 8), true);
    rayones(ca, cc, cr, w, h, rnd, Math.floor(12 * rayas + 4), false);
  }

  if (remaches) {
    tornillos(ca, cc, w, h, [26, w * 0.25, w * 0.75, w - 26], [26, h * 0.25, h * 0.75, h - 26], 3.4);
  }

  // Desgaste claro en bordes.
  cc.strokeStyle = `rgba(210,220,232,0.16)`;
  cc.lineWidth = 2;
  cc.strokeRect(1, 1, w - 2, h - 2);

  const set = {
    map: textura(col.c, { srgb: true, repeat: repeticiones }),
    normalMap: normalDesdeAltura(alt.c, 1.9),
    roughnessMap: textura(rug.c, { srgb: false, repeat: repeticiones }),
  };
  set.normalMap.repeat.set(repeticiones[0], repeticiones[1]);
  cache.set(k, set);
  return set;
}

// --- Hormigón / hormigón armado ---------------------------------------------
export function hormigonPBR({
  key = 'hormigon',
  base = '#8b8880',
  base2 = '#6c6963',
  juntas = true,
  repeticiones = [2, 2],
  semilla = 11,
  ancho = 512,
  alto = 512,
  oscuro = 1,
} = {}) {
  const k = `hormigon:${key}:${base}:${juntas}:${repeticiones.join(',')}:${semilla}:${ancho}:${oscuro}`;
  if (cache.has(k)) return cache.get(k);
  const w = ancho;
  const h = alto;
  const rnd = azar(semilla * 613 + 5);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;

  const grad = cc.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, base);
  grad.addColorStop(1, base2);
  cc.fillStyle = grad;
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = '#d6d6d6';
  cr.fillRect(0, 0, w, h);

  // Nubes de tono y humedad.
  manchas(cc, w, h, 34, ['rgba(40,38,34,0.2)', 'rgba(210,205,192,0.16)', 'rgba(92,86,74,0.22)'], rnd, 20, 115);
  manchas(ca, w, h, 26, ['rgba(170,170,170,0.25)', 'rgba(90,90,90,0.25)'], rnd, 14, 70);
  manchas(cr, w, h, 22, ['rgba(255,255,255,0.22)', 'rgba(120,120,120,0.3)'], rnd, 16, 80);

  // Poros y árido.
  ruidoPuntos(cc, w, h, 5200, ['rgba(20,18,16,0.32)', 'rgba(230,226,214,0.22)', 'rgba(60,56,50,0.3)'], rnd, 2.4);
  ruidoPuntos(ca, w, h, 2600, ['rgba(70,70,70,0.6)', 'rgba(190,190,190,0.5)'], rnd, 2.2);

  // Juntas de encofrado.
  if (juntas) {
    for (const x of [0.5, w * 0.5]) {
      cc.fillStyle = 'rgba(18,16,14,0.55)';
      cc.fillRect(x - 2, 0, 4, h);
      cc.fillStyle = 'rgba(255,255,255,0.1)';
      cc.fillRect(x + 2, 0, 1.5, h);
      ca.fillStyle = '#2c2c2c';
      ca.fillRect(x - 2, 0, 4, h);
    }
    for (const y of [1, h * 0.5]) {
      cc.fillStyle = 'rgba(18,16,14,0.5)';
      cc.fillRect(0, y - 2, w, 5);
      cc.fillStyle = 'rgba(255,255,255,0.09)';
      cc.fillRect(0, y + 3, w, 1.5);
      ca.fillStyle = '#303030';
      ca.fillRect(0, y - 2, w, 5);
    }
    // Agujeros de tensor.
    for (const x of [w * 0.25, w * 0.75]) {
      for (const y of [h * 0.25, h * 0.75]) {
        cc.fillStyle = 'rgba(14,12,10,0.7)';
        cc.beginPath();
        cc.arc(x, y, 4.5, 0, Math.PI * 2);
        cc.fill();
        ca.fillStyle = '#202020';
        ca.beginPath();
        ca.arc(x, y, 5, 0, Math.PI * 2);
        ca.fill();
      }
    }
  }

  // Grietas finas.
  for (let i = 0; i < 7; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    let path = `M ${x} ${y}`;
    for (let j = 0; j < 7; j++) {
      x += (rnd() - 0.5) * 42;
      y += 8 + rnd() * 24;
      path += ` L ${x} ${y}`;
    }
    cc.strokeStyle = `rgba(18,16,14,${0.38 + rnd() * 0.25})`;
    cc.lineWidth = 0.8 + rnd() * 0.9;
    cc.beginPath();
    // Se dibuja con Path2D desde el string.
    const p = new Path2D(path);
    cc.stroke(p);
    ca.strokeStyle = `rgba(20,20,20,0.85)`;
    ca.lineWidth = 1.4;
    ca.stroke(p);
    cr.strokeStyle = 'rgba(255,255,255,0.7)';
    cr.lineWidth = 1.6;
    cr.stroke(p);
  }

  // Escorrentías verticales.
  for (let i = 0; i < 12; i++) {
    const x = rnd() * w;
    const y = rnd() * h * 0.5;
    const len = 40 + rnd() * 150;
    const g = cc.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(24,22,18,${0.24 + rnd() * 0.14})`);
    g.addColorStop(1, 'rgba(24,22,18,0)');
    cc.fillStyle = g;
    cc.fillRect(x, y, 2 + rnd() * 5, len);
  }

  if (oscuro !== 1) {
    cc.fillStyle = `rgba(0,0,0,${Math.max(0, 1 - oscuro) * 0.5})`;
    cc.fillRect(0, 0, w, h);
  }

  const set = {
    map: textura(col.c, { srgb: true, repeat: repeticiones }),
    normalMap: normalDesdeAltura(alt.c, 2.4),
    roughnessMap: textura(rug.c, { srgb: false, repeat: repeticiones }),
  };
  set.normalMap.repeat.set(repeticiones[0], repeticiones[1]);
  cache.set(k, set);
  return set;
}

// --- Asfalto húmedo con charcos ---------------------------------------------
export function asfaltoPBR({ repeticiones = [18, 18], semilla = 21 } = {}) {
  const k = `asfalto:${repeticiones.join(',')}:${semilla}`;
  if (cache.has(k)) return cache.get(k);
  const w = 512;
  const h = 512;
  const rnd = azar(semilla * 313 + 9);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;

  cc.fillStyle = '#24272d';
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = '#c2c2c2';
  cr.fillRect(0, 0, w, h);

  // Árido del asfalto.
  ruidoPuntos(cc, w, h, 9000, ['rgba(150,152,156,0.32)', 'rgba(10,11,14,0.5)', 'rgba(82,86,94,0.4)', 'rgba(190,186,176,0.16)'], rnd, 2.2);
  ruidoPuntos(ca, w, h, 4500, ['rgba(220,220,220,0.55)', 'rgba(40,40,40,0.6)'], rnd, 2.4);

  // Parches de reparación y manchas de aceite.
  for (let i = 0; i < 9; i++) {
    cc.fillStyle = `rgba(${i % 2 ? '12,14,18' : '58,62,70'},${0.28 + rnd() * 0.24})`;
    const x = rnd() * w;
    const y = rnd() * h;
    cc.beginPath();
    cc.roundRect(x, y, 40 + rnd() * 90, 24 + rnd() * 50, 6);
    cc.fill();
  }
  manchas(cc, w, h, 10, ['rgba(6,7,10,0.4)', 'rgba(60,64,74,0.22)'], rnd, 14, 60);

  // Grietas.
  for (let i = 0; i < 16; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    cc.beginPath();
    cc.moveTo(x, y);
    ca.beginPath();
    ca.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += (rnd() - 0.5) * 46;
      y += (rnd() - 0.5) * 46;
      cc.lineTo(x, y);
      ca.lineTo(x, y);
    }
    cc.strokeStyle = 'rgba(4,5,8,0.72)';
    cc.lineWidth = 1.3;
    cc.stroke();
    ca.strokeStyle = 'rgba(20,20,20,0.9)';
    ca.lineWidth = 1.8;
    ca.stroke();
    cr.strokeStyle = 'rgba(255,255,255,0.75)';
    cr.lineWidth = 2;
    cr.stroke();
  }

  // Charcos: bajan la rugosidad (reflejan cielo y neones) y alisan la altura.
  for (let i = 0; i < 7; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const rx = 26 + rnd() * 62;
    const ry = rx * (0.35 + rnd() * 0.4);
    const rot = rnd() * Math.PI;
    const g = cr.createRadialGradient(x, y, rx * 0.1, x, y, rx);
    g.addColorStop(0, 'rgba(18,18,18,0.96)');
    g.addColorStop(0.66, 'rgba(34,34,34,0.9)');
    g.addColorStop(0.86, 'rgba(150,150,150,0.5)');
    g.addColorStop(1, 'rgba(194,194,194,0)');
    cr.save();
    cr.translate(x, y);
    cr.rotate(rot);
    cr.scale(1, ry / rx);
    cr.translate(-x, -y);
    cr.fillStyle = g;
    cr.beginPath();
    cr.arc(x, y, rx, 0, Math.PI * 2);
    cr.fill();
    cr.restore();

    const ga = ca.createRadialGradient(x, y, rx * 0.1, x, y, rx);
    ga.addColorStop(0, 'rgba(128,128,128,0.95)');
    ga.addColorStop(0.8, 'rgba(128,128,128,0.55)');
    ga.addColorStop(1, 'rgba(128,128,128,0)');
    ca.save();
    ca.translate(x, y);
    ca.rotate(rot);
    ca.scale(1, ry / rx);
    ca.translate(-x, -y);
    ca.fillStyle = ga;
    ca.beginPath();
    ca.arc(x, y, rx, 0, Math.PI * 2);
    ca.fill();
    ca.restore();

    const gc = cc.createRadialGradient(x, y, rx * 0.1, x, y, rx);
    gc.addColorStop(0, 'rgba(8,12,20,0.4)');
    gc.addColorStop(1, 'rgba(8,12,20,0)');
    cc.save();
    cc.translate(x, y);
    cc.rotate(rot);
    cc.scale(1, ry / rx);
    cc.translate(-x, -y);
    cc.fillStyle = gc;
    cc.beginPath();
    cc.arc(x, y, rx, 0, Math.PI * 2);
    cc.fill();
    cc.restore();
  }

  const set = {
    map: textura(col.c, { srgb: true, repeat: repeticiones }),
    normalMap: normalDesdeAltura(alt.c, 1.4),
    roughnessMap: textura(rug.c, { srgb: false, repeat: repeticiones }),
  };
  set.normalMap.repeat.set(repeticiones[0], repeticiones[1]);
  cache.set(k, set);
  return set;
}

// --- Fachada de edificio (baldosa de 2 plantas x 2 crujías) -----------------
export function fachadaPBR({
  key = 'fachada',
  base = '#4a4f5a',
  base2 = '#2b2f39',
  marco = '#1b1e25',
  ventana = '#ffcf8a',
  acento = '#7fdcff',
  iluminada = 0.5,
  semilla = 31,
} = {}) {
  const k = `fachada:${key}:${base}:${ventana}:${acento}:${iluminada}:${semilla}`;
  if (cache.has(k)) return cache.get(k);
  const w = 512;
  const h = 512;
  const rnd = azar(semilla * 811 + 3);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const emi = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;
  const ce = emi.ctx;

  // Muro base.
  const grad = cc.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, base);
  grad.addColorStop(1, base2);
  cc.fillStyle = grad;
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = '#d2d2d2';
  cr.fillRect(0, 0, w, h);
  ce.fillStyle = '#000000';
  ce.fillRect(0, 0, w, h);

  // Paneles de hormigón prefabricado con junta y textura.
  manchas(cc, w, h, 24, ['rgba(0,0,0,0.22)', 'rgba(255,255,255,0.08)', 'rgba(80,66,54,0.2)'], rnd, 18, 90);
  ruidoPuntos(cc, w, h, 4200, ['rgba(0,0,0,0.16)', 'rgba(255,255,255,0.08)'], rnd, 2.2);
  ruidoPuntos(ca, w, h, 2200, ['rgba(40,40,40,0.5)', 'rgba(200,200,200,0.4)'], rnd, 2);
  for (let x = 0; x <= w; x += 256) {
    cc.fillStyle = 'rgba(4,5,8,0.6)';
    cc.fillRect(x - 3, 0, 6, h);
    cc.fillStyle = 'rgba(255,255,255,0.09)';
    cc.fillRect(x + 3, 0, 2, h);
    ca.fillStyle = '#262626';
    ca.fillRect(x - 3, 0, 6, h);
  }

  // Forjados por planta.
  for (let piso = 0; piso < 2; piso++) {
    const yPiso = piso * 256;
    // Losa / cornisa.
    cc.fillStyle = 'rgba(10,11,15,0.8)';
    cc.fillRect(0, yPiso, w, 14);
    cc.fillStyle = 'rgba(188,196,208,0.3)';
    cc.fillRect(0, yPiso + 14, w, 5);
    cc.fillStyle = 'rgba(0,0,0,0.35)';
    cc.fillRect(0, yPiso + 19, w, 8);
    ca.fillStyle = '#f0f0f0';
    ca.fillRect(0, yPiso, w, 14);
    ca.fillStyle = '#3a3a3a';
    ca.fillRect(0, yPiso + 14, w, 8);
    cr.fillStyle = 'rgba(90,90,90,0.9)';
    cr.fillRect(0, yPiso, w, 14);

    for (let crujia = 0; crujia < 2; crujia++) {
      const xV = crujia * 256 + 48;
      const yV = yPiso + 66;
      const anV = 160;
      const alV = 132;

      // Vanos: marco metálico rehundido y parteluz.
      cc.fillStyle = marco;
      cc.fillRect(xV - 12, yV - 12, anV + 24, alV + 24);
      ca.fillStyle = '#3c3c3c';
      ca.fillRect(xV - 12, yV - 12, anV + 24, alV + 24);
      cr.fillStyle = '#8e8e8e';
      cr.fillRect(xV - 12, yV - 12, anV + 24, alV + 24);

      const encendida = rnd() < iluminada;
      const tonoVentana = rnd() < 0.16 ? acento : ventana;
      // Vidrio.
      const gg = cc.createLinearGradient(xV, yV, xV + anV, yV + alV);
      if (encendida) {
        gg.addColorStop(0, tonoVentana);
        gg.addColorStop(0.55, '#ffe0ad');
        gg.addColorStop(1, '#c98a54');
      } else {
        gg.addColorStop(0, '#10192c');
        gg.addColorStop(0.45, '#263a56');
        gg.addColorStop(0.55, '#3b5876');
        gg.addColorStop(1, '#0c1322');
      }
      cc.fillStyle = gg;
      cc.fillRect(xV, yV, anV, alV);
      // Reflejo diagonal en el cristal.
      cc.save();
      cc.beginPath();
      cc.rect(xV, yV, anV, alV);
      cc.clip();
      cc.globalAlpha = encendida ? 0.16 : 0.24;
      cc.fillStyle = '#dff2ff';
      cc.beginPath();
      cc.moveTo(xV - 20, yV + alV);
      cc.lineTo(xV + anV * 0.45, yV - 10);
      cc.lineTo(xV + anV * 0.72, yV - 10);
      cc.lineTo(xV + anV * 0.08, yV + alV);
      cc.closePath();
      cc.fill();
      cc.restore();

      // Interior: persianas, estanterías, siluetas.
      if (encendida) {
        ce.fillStyle = '#000000';
        ce.fillRect(xV, yV, anV, alV);
        const ge = ce.createLinearGradient(xV, yV, xV, yV + alV);
        ge.addColorStop(0, tonoVentana);
        ge.addColorStop(0.6, '#ffcf8a');
        ge.addColorStop(1, '#8a5a34');
        ce.fillStyle = ge;
        ce.fillRect(xV, yV, anV, alV);
        // Persianas.
        const persiana = alV * (0.18 + rnd() * 0.3);
        ce.fillStyle = 'rgba(0,0,0,0.5)';
        ce.fillRect(xV, yV, anV, persiana);
        cc.fillStyle = 'rgba(20,14,24,0.4)';
        cc.fillRect(xV, yV, anV, persiana);
        // Siluetas interiores.
        ce.fillStyle = 'rgba(0,0,0,0.42)';
        for (let s = 0; s < 3; s++) {
          const sx = xV + rnd() * anV;
          const sh = 24 + rnd() * 58;
          ce.fillRect(sx, yV + alV - sh, 10 + rnd() * 16, sh);
        }
        // Lámpara colgante.
        ce.fillStyle = 'rgba(255,255,255,0.8)';
        ce.fillRect(xV + anV * (0.2 + rnd() * 0.6), yV + 12, 14, 4);
      }
      // Parteluz vertical y travesaño.
      cc.fillStyle = marco;
      cc.fillRect(xV + anV * 0.5 - 4, yV, 8, alV);
      cc.fillRect(xV, yV + alV * 0.34, anV, 6);
      ca.fillStyle = '#d8d8d8';
      ca.fillRect(xV + anV * 0.5 - 4, yV, 8, alV);
      ca.fillRect(xV, yV + alV * 0.34, anV, 6);
      cr.fillStyle = '#8a8a8a';
      cr.fillRect(xV + anV * 0.5 - 4, yV, 8, alV);
      cr.fillStyle = '#1c1c1c';
      cr.fillRect(xV, yV, anV, alV);
      cr.fillStyle = '#8a8a8a';
      cr.fillRect(xV + anV * 0.5 - 4, yV, 8, alV);
      cr.fillRect(xV, yV + alV * 0.34, anV, 6);

      // Alféizar iluminado y sombra inferior.
      cc.fillStyle = 'rgba(206,214,226,0.5)';
      cc.fillRect(xV - 16, yV + alV + 12, anV + 32, 5);
      cc.fillStyle = 'rgba(0,0,0,0.4)';
      cc.fillRect(xV - 12, yV + alV + 17, anV + 24, 8);
      ca.fillStyle = '#f4f4f4';
      ca.fillRect(xV - 16, yV + alV + 12, anV + 32, 6);
      cr.fillStyle = '#a0a0a0';
      cr.fillRect(xV - 16, yV + alV + 12, anV + 32, 6);

      // Unidad de aire acondicionado bajo algunas ventanas.
      if (rnd() < 0.45) {
        const yA = yV + alV + 26;
        const xA = xV + 8 + rnd() * 60;
        cc.fillStyle = '#20242c';
        cc.fillRect(xA, yA, 70, 34);
        cc.fillStyle = 'rgba(150,160,175,0.5)';
        cc.fillRect(xA + 4, yA + 3, 62, 3);
        for (let r = 0; r < 4; r++) {
          cc.fillStyle = 'rgba(8,10,14,0.8)';
          cc.fillRect(xA + 8, yA + 10 + r * 5, 54, 2);
        }
        ca.fillStyle = '#b0b0b0';
        ca.fillRect(xA, yA, 70, 34);
        ca.fillStyle = '#4c4c4c';
        ca.fillRect(xA + 8, yA + 10, 54, 20);
      }

      // Escorrentías de suciedad bajo la ventana.
      for (let s = 0; s < 3; s++) {
        const sx = xV + rnd() * anV;
        const sy = yV + alV + 18;
        const sl = 26 + rnd() * 70;
        const gs = cc.createLinearGradient(0, sy, 0, sy + sl);
        gs.addColorStop(0, `rgba(14,12,10,${0.25 + rnd() * 0.16})`);
        gs.addColorStop(1, 'rgba(14,12,10,0)');
        cc.fillStyle = gs;
        cc.fillRect(sx, sy, 3 + rnd() * 6, sl);
      }
    }
  }

  // Banda de acento horizontal sutil en el forjado superior.
  cc.fillStyle = acento;
  cc.globalAlpha = 0.32;
  cc.fillRect(0, 12, w, 3);
  cc.globalAlpha = 1;

  ruidoPuntos(cc, w, h, 1400, ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.06)'], rnd, 2);

  const set = {
    map: textura(col.c, { srgb: true }),
    normalMap: normalDesdeAltura(alt.c, 2.6),
    roughnessMap: textura(rug.c, { srgb: false }),
    emissiveMap: textura(emi.c, { srgb: true }),
  };
  cache.set(k, set);
  return set;
}

// --- Tejido técnico ---------------------------------------------------------
export function tejidoPBR(color = '#31373d', { repeticiones = [3, 3], semilla = 5 } = {}) {
  const k = `tejido:${color}:${repeticiones.join(',')}:${semilla}`;
  if (cache.has(k)) return cache.get(k);
  const w = 128;
  const h = 128;
  const rnd = azar(semilla * 131 + 7);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  cc.fillStyle = color;
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  // Trama: hilos horizontales y verticales alternos.
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      const arriba = ((x + y) / 4) % 2 === 0;
      const l = 0.86 + rnd() * 0.28;
      cc.fillStyle = arriba ? `rgba(255,255,255,${0.08 + rnd() * 0.08})` : `rgba(0,0,0,${0.14 + rnd() * 0.12})`;
      cc.fillRect(x, y, 4, 3);
      ca.fillStyle = arriba ? '#d8d8d8' : '#4a4a4a';
      ca.fillRect(x, y, 4, 4);
      cc.fillStyle = `rgba(0,0,0,${0.06 * (1 - l)})`;
    }
  }
  ruidoPuntos(cc, w, h, 600, ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.12)'], rnd, 1.5);
  const set = {
    map: textura(col.c, { srgb: true, repeat: repeticiones }),
    normalMap: normalDesdeAltura(alt.c, 2.2),
  };
  set.normalMap.repeat.set(repeticiones[0], repeticiones[1]);
  cache.set(k, set);
  return set;
}

// --- Polímero de arma -------------------------------------------------------
export function polimeroPBR(color = '#1e2126', { semilla = 17 } = {}) {
  const k = `polimero:${color}:${semilla}`;
  if (cache.has(k)) return cache.get(k);
  const w = 256;
  const h = 256;
  const rnd = azar(semilla * 419 + 11);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;
  cc.fillStyle = color;
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#7c7c7c';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = '#bebebe';
  cr.fillRect(0, 0, w, h);
  // Punteado antideslizante del polímero.
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      const v = rnd();
      cc.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.03 + rnd() * 0.05})` : `rgba(0,0,0,${0.1 + rnd() * 0.12})`;
      cc.fillRect(x, y, 3, 3);
      ca.fillStyle = v > 0.5 ? '#a8a8a8' : '#585858';
      ca.fillRect(x, y, 3, 3);
      cr.fillStyle = v > 0.5 ? '#d4d4d4' : '#9a9a9a';
      cr.fillRect(x, y, 3, 3);
    }
  }
  rayones(ca, cc, cr, w, h, rnd, 10, true);
  const set = {
    map: textura(col.c, { srgb: true, repeat: [2, 2] }),
    normalMap: normalDesdeAltura(alt.c, 1.6),
    roughnessMap: textura(rug.c, { srgb: false, repeat: [2, 2] }),
  };
  set.normalMap.repeat.set(2, 2);
  cache.set(k, set);
  return set;
}

// --- Acero pavonado de arma -------------------------------------------------
export function aceroArmaPBR({ key = 'acero', base = '#3b414b', claro = '#606a78', semilla = 23 } = {}) {
  const k = `aceroArma:${key}:${base}:${claro}:${semilla}`;
  if (cache.has(k)) return cache.get(k);
  const w = 256;
  const h = 256;
  const rnd = azar(semilla * 733 + 19);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;
  cc.fillStyle = base;
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = '#8a8a8a';
  cr.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const y = rnd() * h;
    const x = rnd() * w;
    const len = 10 + rnd() * 110;
    cc.strokeStyle = rnd() < 0.45 ? `rgba(200,212,226,${0.03 + rnd() * 0.07})` : `rgba(0,0,0,${0.05 + rnd() * 0.1})`;
    cc.lineWidth = 0.5 + rnd() * 0.7;
    cc.beginPath();
    cc.moveTo(x, y);
    cc.lineTo(x + len, y + (rnd() - 0.5) * 1.2);
    cc.stroke();
    ca.strokeStyle = rnd() < 0.5 ? 'rgba(200,200,200,0.14)' : 'rgba(40,40,40,0.14)';
    ca.lineWidth = 0.7;
    ca.beginPath();
    ca.moveTo(x, y);
    ca.lineTo(x + len, y);
    ca.stroke();
  }
  // Desgaste en aristas: zonas más claras y pulidas.
  manchas(cc, w, h, 9, [`${claro}66`, 'rgba(15,17,22,0.35)'], rnd, 8, 34);
  manchas(cr, w, h, 8, ['rgba(70,70,70,0.5)'], rnd, 8, 30);
  rayones(ca, cc, cr, w, h, rnd, 16, true);
  ruidoPuntos(cc, w, h, 700, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.14)'], rnd, 1.8);
  const set = {
    map: textura(col.c, { srgb: true, repeat: [1.4, 1.4] }),
    normalMap: normalDesdeAltura(alt.c, 1.1),
    roughnessMap: textura(rug.c, { srgb: false, repeat: [1.4, 1.4] }),
  };
  set.normalMap.repeat.set(1.4, 1.4);
  cache.set(k, set);
  return set;
}

// --- Corteza de árbol -------------------------------------------------------
export function cortezaPBR({ semilla = 41 } = {}) {
  const k = `corteza:${semilla}`;
  if (cache.has(k)) return cache.get(k);
  const w = 256;
  const h = 512;
  const rnd = azar(semilla * 577 + 29);
  const col = lienzo(w, h);
  const alt = lienzo(w, h);
  const rug = lienzo(w, h);
  const cc = col.ctx;
  const ca = alt.ctx;
  const cr = rug.ctx;
  cc.fillStyle = '#4a3d32';
  cc.fillRect(0, 0, w, h);
  ca.fillStyle = '#808080';
  ca.fillRect(0, 0, w, h);
  cr.fillStyle = '#c8c8c8';
  cr.fillRect(0, 0, w, h);

  // Surcos verticales largos con desviaciones orgánicas.
  for (let i = 0; i < 90; i++) {
    let x = rnd() * w;
    let y = rnd() * h - 120;
    const largo = 90 + rnd() * 340;
    const grosor = 1 + rnd() * 4.2;
    const claro = rnd() < 0.35;
    for (let j = 0; j < 14 && y < h; j++) {
      const nx = x + (rnd() - 0.5) * 12;
      const ny = Math.min(h, y + largo / 14);
      cc.strokeStyle = claro
        ? `rgba(120,100,82,${0.14 + rnd() * 0.16})`
        : `rgba(22,16,12,${0.24 + rnd() * 0.28})`;
      cc.lineWidth = grosor * (0.6 + rnd() * 0.7);
      cc.beginPath();
      cc.moveTo(x, y);
      cc.lineTo(nx, ny);
      cc.stroke();
      ca.strokeStyle = claro ? 'rgba(170,170,170,0.35)' : 'rgba(26,26,26,0.6)';
      ca.lineWidth = grosor;
      ca.beginPath();
      ca.moveTo(x, y);
      ca.lineTo(nx, ny);
      ca.stroke();
      x = nx;
      y = ny;
    }
  }
  // Nudos y grietas horizontales.
  for (let i = 0; i < 7; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const rx = 7 + rnd() * 13;
    const ry = rx * (0.5 + rnd() * 0.5);
    const g = cc.createRadialGradient(x, y, 1, x, y, rx);
    g.addColorStop(0, 'rgba(18,12,8,0.85)');
    g.addColorStop(0.55, 'rgba(64,48,34,0.7)');
    g.addColorStop(1, 'rgba(74,61,50,0)');
    cc.fillStyle = g;
    cc.save();
    cc.translate(x, y);
    cc.scale(1, ry / rx);
    cc.beginPath();
    cc.arc(0, 0, rx, 0, Math.PI * 2);
    cc.fill();
    cc.restore();
    ca.fillStyle = 'rgba(32,32,32,0.75)';
    ca.beginPath();
    ca.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ca.fill();
  }
  ruidoPuntos(cc, w, h, 2600, ['rgba(18,14,10,0.35)', 'rgba(130,112,92,0.22)', 'rgba(70,88,52,0.16)'], rnd, 2.4);
  ruidoPuntos(ca, w, h, 1800, ['rgba(30,30,30,0.5)', 'rgba(200,200,200,0.35)'], rnd, 2);

  const set = {
    map: textura(col.c, { srgb: true }),
    normalMap: normalDesdeAltura(alt.c, 2.2),
    roughnessMap: textura(rug.c, { srgb: false }),
  };
  cache.set(k, set);
  return set;
}

// Clona un set PBR cambiando las repeticiones (las imágenes se comparten).
export function pbrConRepeticion(set, rx, ry) {
  const out = {};
  for (const [nombre, tex] of Object.entries(set)) {
    const t = tex.clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    out[nombre] = t;
  }
  return out;
}

// Aplica un set PBR a los parámetros de un MeshStandardMaterial.
export function aplicarPBR(material, set) {
  if (set.map) material.map = set.map;
  if (set.normalMap) {
    material.normalMap = set.normalMap;
    material.normalScale = material.normalScale || new THREE.Vector2(1, 1);
  }
  if (set.roughnessMap) material.roughnessMap = set.roughnessMap;
  if (set.emissiveMap) material.emissiveMap = set.emissiveMap;
  material.needsUpdate = true;
  return material;
}

// Textura de anillo planetario con bandas y transparencias.
export function texturaAnillo() {
  const w = 512;
  const h = 16;
  const { c, ctx } = lienzo(w, h);
  const rnd = azar(77);
  ctx.clearRect(0, 0, w, h);
  for (let x = 0; x < w; x++) {
    const t = x / w;
    const banda = 0.5 + 0.5 * Math.sin(t * 46) * Math.sin(t * 13 + 1.2);
    const alpha = Math.max(0, Math.min(0.85, banda * 0.55 + 0.12 + (rnd() - 0.5) * 0.1));
    // Hueco de Cassini.
    const hueco = Math.exp(-Math.pow((t - 0.62) / 0.035, 2)) * 0.85;
    const a = Math.max(0, alpha - hueco);
    const r = Math.round(210 + 40 * Math.sin(t * 21));
    const g = Math.round(170 + 40 * Math.sin(t * 17 + 1));
    const b = Math.round(130 + 50 * Math.sin(t * 29 + 2));
    ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, h);
  }
  const t = textura(c, { srgb: true });
  return t;
}
