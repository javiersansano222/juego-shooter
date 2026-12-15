import * as THREE from 'three';

// Texturas dibujadas a mano en canvas. Evitan depender de archivos externos y
// dan a la arena un aspecto ilustrado: paneles, remaches, rayones y neón.
function lienzo(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return { c, ctx: c.getContext('2d') };
}

function ruido(ctx, ancho, alto, cantidad, color, maxima = 1) {
  for (let i = 0; i < cantidad; i++) {
    const x = Math.random() * ancho;
    const y = Math.random() * alto;
    const a = Math.random() * maxima;
    ctx.fillStyle = color.replace('ALFA', a.toFixed(3));
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

function aTextura(canvas, repeticiones = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeticiones, repeticiones);
  t.anisotropy = 4;
  return t;
}

export function texturaPanel({ base, base2, linea, acento, emblema = null }) {
  const { c, ctx } = lienzo(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, base);
  grad.addColorStop(0.52, base2);
  grad.addColorStop(1, base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Juntas grandes: cuatro placas atornilladas.
  ctx.strokeStyle = linea;
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 18);
  ctx.lineTo(256, 494);
  ctx.moveTo(18, 256);
  ctx.lineTo(494, 256);
  ctx.stroke();

  // Remaches.
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  for (const x of [34, 238, 274, 478]) {
    for (const y of [34, 238, 274, 478]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Banda de peligro y una franja de acento.
  ctx.save();
  ctx.beginPath();
  ctx.rect(18, 200, 220, 28);
  ctx.clip();
  for (let x = -40; x < 280; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? acento : 'rgba(20,16,32,0.75)';
    ctx.beginPath();
    ctx.moveTo(x, 200);
    ctx.lineTo(x + 18, 200);
    ctx.lineTo(x + 46, 228);
    ctx.lineTo(x + 28, 228);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = acento;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(18, 244, 476, 5);
  ctx.globalAlpha = 1;

  // Rayones y desgaste.
  ruido(ctx, 512, 512, 340, 'rgba(8,10,22,ALFA)', 0.22);
  ruido(ctx, 512, 512, 120, 'rgba(255,255,255,ALFA)', 0.16);

  if (emblema) {
    ctx.save();
    ctx.translate(256, 370);
    ctx.strokeStyle = emblema;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = emblema;
    ctx.beginPath();
    ctx.moveTo(-16, -30);
    ctx.lineTo(24, 0);
    ctx.lineTo(-16, 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return aTextura(c);
}

export function texturaTapa() {
  const { c, ctx } = lienzo(512, 512);
  ctx.fillStyle = '#e9b96e';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#d99a52';
  for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 512, 12);

  // Baldosas con juntas.
  ctx.strokeStyle = 'rgba(96,55,36,0.42)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Círculo de aparición.
  ctx.strokeStyle = 'rgba(255,246,210,0.75)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 168, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 132, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,246,210,0.6)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(256 + Math.cos(a) * 150 - 3, 256 + Math.sin(a) * 150 - 3, 6, 6);
  }

  ruido(ctx, 512, 512, 260, 'rgba(80,45,30,ALFA)', 0.18);
  return aTextura(c);
}

export function texturaMuro() {
  return texturaPanel({
    base: '#1c5b72',
    base2: '#267c92',
    linea: '#0c2a3a',
    acento: '#ffb347',
    emblema: 'rgba(255,210,120,0.9)',
  });
}

export function texturaPlataformaLado() {
  return texturaPanel({
    base: '#8f4b3e',
    base2: '#c26a4a',
    linea: '#3b1c2a',
    acento: '#67f2d0',
    emblema: 'rgba(120,255,230,0.9)',
  });
}

export function texturaSuelo() {
  const { c, ctx } = lienzo(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1a0d31');
  grad.addColorStop(1, '#090518');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(90,240,255,0.45)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    ctx.globalAlpha = x % 256 === 0 ? 0.65 : 0.28;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.globalAlpha = y % 256 === 0 ? 0.65 : 0.28;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,120,180,0.32)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(256, 256, 40 + i * 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  return aTextura(c, 8);
}

export function texturaPlaneta() {
  const { c, ctx } = lienzo(512, 256);
  const banda = ['#4b1d63', '#8a2f6c', '#ff7a5c', '#ffc46b', '#d95a7a', '#5a2a7a'];
  let y = 0;
  let i = 0;
  while (y < 256) {
    const alto = 14 + Math.random() * 32;
    ctx.fillStyle = banda[i % banda.length];
    ctx.fillRect(0, y, 512, alto);
    ctx.fillStyle = 'rgba(20,8,40,0.16)';
    ctx.fillRect(0, y + alto - 3, 512, 3);
    y += alto;
    i += 1;
  }
  ruido(ctx, 512, 256, 500, 'rgba(255,255,255,ALFA)', 0.12);
  const t = aTextura(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function texturaLetrero(texto, color = '#8ffcff', sub = '') {
  const { c, ctx } = lienzo(1024, 256);
  ctx.clearRect(0, 0, 1024, 256);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = color;
  ctx.font = '900 138px "Arial Black", Impact, sans-serif';
  ctx.fillText(texto, 512, sub ? 104 : 128);
  if (sub) {
    ctx.shadowBlur = 12;
    ctx.font = '700 34px Consolas, monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillText(sub, 512, 204);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function texturaGlow(interior = 'rgba(255,255,255,1)', exterior = 'rgba(255,255,255,0)') {
  const { c, ctx } = lienzo(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, interior);
  g.addColorStop(0.28, interior);
  g.addColorStop(0.6, 'rgba(255,255,255,0.26)');
  g.addColorStop(1, exterior);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function texturaEtiqueta(nombre, color = '#8ffcff') {
  const { c, ctx } = lienzo(512, 128);
  ctx.clearRect(0, 0, 512, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 46px Consolas, monospace';
  const ancho = Math.min(470, ctx.measureText(nombre).width + 54);
  ctx.fillStyle = 'rgba(8,5,20,0.68)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(256 - ancho / 2, 24, ancho, 80, 14);
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.fillText(nombre, 256, 65);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
