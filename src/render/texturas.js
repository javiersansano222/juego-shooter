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
  t.anisotropy = 8;
  return t;
}

function esquinas(ctx, x, y, ancho, alto, largo, color, grosor = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.lineCap = 'square';
  for (const [sx, sy] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const px = x + sx * ancho;
    const py = y + sy * alto;
    ctx.beginPath();
    ctx.moveTo(px + (sx ? -largo : largo), py);
    ctx.lineTo(px, py);
    ctx.lineTo(px, py + (sy ? -largo : largo));
    ctx.stroke();
  }
}

export function texturaPanel({ base, base2, linea, acento, emblema = null }) {
  const { c, ctx } = lienzo(512, 512);
  // Degradado diagonal con luz superior: el panel deja de verse plano.
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, base2);
  grad.addColorStop(0.35, base);
  grad.addColorStop(0.62, base2);
  grad.addColorStop(1, base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Brillo metálico cepillado y grano.
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512;
    const largo = 40 + Math.random() * 300;
    const x = Math.random() * 512 - largo / 2;
    ctx.strokeStyle = Math.random() < 0.5
      ? `rgba(255,255,255,${0.02 + Math.random() * 0.04})`
      : `rgba(0,0,0,${0.02 + Math.random() * 0.05})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + largo, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }

  // Juntas grandes: cuatro placas atornilladas con bisel.
  ctx.fillStyle = 'rgba(4, 8, 18, 0.42)';
  ctx.fillRect(18, 18, 476, 6);
  ctx.fillRect(18, 18, 6, 476);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(18, 490, 476, 4);
  ctx.fillRect(490, 18, 4, 476);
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
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(260, 18);
  ctx.lineTo(260, 494);
  ctx.moveTo(18, 260);
  ctx.lineTo(494, 260);
  ctx.stroke();

  // Remaches con luz y sombra.
  for (const x of [34, 238, 274, 478]) {
    for (const y of [34, 238, 274, 478]) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(x + 1.5, y + 1.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(232, 248, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(x, y, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(x - 0.8, y - 0.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Banda de peligro y una franja de acento.
  ctx.save();
  ctx.beginPath();
  ctx.rect(18, 196, 220, 30);
  ctx.clip();
  for (let x = -40; x < 280; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? acento : 'rgba(16,12,28,0.82)';
    ctx.beginPath();
    ctx.moveTo(x, 196);
    ctx.lineTo(x + 18, 196);
    ctx.lineTo(x + 46, 226);
    ctx.lineTo(x + 28, 226);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = acento;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(18, 242, 476, 5);
  ctx.fillRect(18, 252, 476, 2);
  ctx.globalAlpha = 1;

  // Marco luminoso interior.
  esquinas(ctx, 28, 28, 456, 456, 26, acento, 3);
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = acento;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, 424, 424);
  ctx.globalAlpha = 1;

  // Rayones y desgaste.
  ruido(ctx, 512, 512, 420, 'rgba(8,10,22,ALFA)', 0.24);
  ruido(ctx, 512, 512, 180, 'rgba(255,255,255,ALFA)', 0.18);

  if (emblema) {
    ctx.save();
    ctx.translate(256, 376);
    ctx.shadowColor = emblema;
    ctx.shadowBlur = 18;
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
  // Suelo cálido de la estación: arena iluminada por el atardecer.
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  // Base neutra de composite/hormigón técnico: el tono cálido lo aporta la luz
  // del atardecer, no una textura pintada de naranja.
  grad.addColorStop(0, '#b9b1a6');
  grad.addColorStop(0.45, '#a49b90');
  grad.addColorStop(1, '#878076');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Franjas de placas.
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = 'rgba(255, 250, 240, 0.12)';
    ctx.fillRect(0, y, 512, 6);
    ctx.fillStyle = 'rgba(40, 34, 28, 0.22)';
    ctx.fillRect(0, y + 6, 512, 3);
  }

  // Baldosas con juntas.
  ctx.strokeStyle = 'rgba(96,55,36,0.46)';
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

  // Círculo de aparición con marcas técnicas.
  ctx.strokeStyle = 'rgba(255,248,222,0.82)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 168, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(41, 230, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 140, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 134, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,246,210,0.72)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(256 + Math.cos(a) * 154, 256 + Math.sin(a) * 154);
    ctx.rotate(a);
    ctx.fillRect(-8, -2.5, 16, 5);
    ctx.restore();
  }
  // Guías cardinales hacia las plataformas.
  ctx.fillStyle = 'rgba(41, 230, 255, 0.34)';
  for (const [x, y, w, h] of [[244, 14, 24, 44], [244, 454, 24, 44], [14, 244, 44, 24], [454, 244, 44, 24]]) {
    ctx.fillRect(x, y, w, h);
  }

  ruido(ctx, 512, 512, 320, 'rgba(80,45,30,ALFA)', 0.2);
  ruido(ctx, 512, 512, 120, 'rgba(255,244,214,ALFA)', 0.16);
  return aTextura(c);
}

export function texturaMuro() {
  return texturaPanel({
    base: '#1d6a86',
    base2: '#2f93ad',
    linea: '#0a2636',
    acento: '#ffc46b',
    emblema: 'rgba(255,214,130,0.95)',
  });
}

export function texturaPlataformaLado() {
  return texturaPanel({
    base: '#9a4c38',
    base2: '#d47a4e',
    linea: '#3a1826',
    acento: '#79ffe0',
    emblema: 'rgba(135,255,235,0.95)',
  });
}

export function texturaSuelo() {
  const { c, ctx } = lienzo(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#241040');
  grad.addColorStop(0.55, '#120a2a');
  grad.addColorStop(1, '#070414');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(110,242,255,0.5)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    ctx.globalAlpha = x % 256 === 0 ? 0.75 : 0.3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.globalAlpha = y % 256 === 0 ? 0.75 : 0.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Anillos de energía y estela cálida.
  ctx.strokeStyle = 'rgba(255,120,180,0.34)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(256, 256, 40 + i * 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  const halo = ctx.createRadialGradient(256, 256, 10, 256, 256, 250);
  halo.addColorStop(0, 'rgba(255,170,110,0.26)');
  halo.addColorStop(0.5, 'rgba(255,110,180,0.08)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 512, 512);
  return aTextura(c, 8);
}

export function texturaPlaneta() {
  const { c, ctx } = lienzo(512, 256);
  const banda = ['#5a2478', '#a03a7c', '#ff7f5e', '#ffd27a', '#e86a86', '#7a3c9c', '#43236e'];
  let y = 0;
  let i = 0;
  while (y < 256) {
    const alto = 12 + Math.random() * 30;
    const g = ctx.createLinearGradient(0, y, 0, y + alto);
    g.addColorStop(0, banda[i % banda.length]);
    g.addColorStop(0.55, banda[(i + 2) % banda.length]);
    g.addColorStop(1, banda[i % banda.length]);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, alto);
    ctx.fillStyle = 'rgba(20,8,40,0.16)';
    ctx.fillRect(0, y + alto - 3, 512, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 512, 1.5);
    y += alto;
    i += 1;
  }
  // Gran tormenta y brillo polar.
  const tormenta = ctx.createRadialGradient(330, 120, 2, 330, 120, 34);
  tormenta.addColorStop(0, 'rgba(255,236,200,0.75)');
  tormenta.addColorStop(0.5, 'rgba(255,150,120,0.4)');
  tormenta.addColorStop(1, 'rgba(255,120,120,0)');
  ctx.fillStyle = tormenta;
  ctx.beginPath();
  ctx.ellipse(330, 120, 40, 20, 0.2, 0, Math.PI * 2);
  ctx.fill();
  const luz = ctx.createLinearGradient(0, 0, 512, 0);
  luz.addColorStop(0, 'rgba(0,0,0,0.42)');
  luz.addColorStop(0.35, 'rgba(255,255,255,0.06)');
  luz.addColorStop(0.6, 'rgba(255,240,210,0.16)');
  luz.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, 512, 256);
  ruido(ctx, 512, 256, 600, 'rgba(255,255,255,ALFA)', 0.12);
  const t = aTextura(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function texturaLetrero(texto, color = '#8ffcff', sub = '') {
  const { c, ctx } = lienzo(1024, 256);
  ctx.clearRect(0, 0, 1024, 256);

  // Placa oscura con marco de neón: el texto se lee sobre cualquier fondo.
  ctx.save();
  const anchoPlaca = Math.min(960, Math.max(460, texto.length * 96 + 150));
  const x0 = 512 - anchoPlaca / 2;
  ctx.fillStyle = 'rgba(7, 8, 24, 0.66)';
  ctx.beginPath();
  ctx.roundRect(x0, 18, anchoPlaca, 220, 18);
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.roundRect(x0, 18, anchoPlaca, 220, 18);
  ctx.stroke();
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x0 + 12, 30, anchoPlaca - 24, 196, 12);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 118px "Arial Black", Impact, sans-serif';
  ctx.fillText(texto, 512, sub ? 104 : 128);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.fillText(texto, 512, sub ? 104 : 128);
  ctx.restore();

  if (sub) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    const textoSub = sub.split('').join('\u2009');
    let cuerpo = 32;
    ctx.font = `700 ${cuerpo}px Consolas, monospace`;
    while (cuerpo > 18 && ctx.measureText(textoSub).width > 880) {
      cuerpo -= 1;
      ctx.font = `700 ${cuerpo}px Consolas, monospace`;
    }
    ctx.fillStyle = 'rgba(238, 248, 255, 0.92)';
    ctx.fillText(textoSub, 512, 200);
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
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

// --- Ciudad -------------------------------------------------------------

export function texturaAsfalto() {
  const { c, ctx } = lienzo(512, 512);
  ctx.fillStyle = '#2b3140';
  ctx.fillRect(0, 0, 512, 512);

  // Manchas de aceite, parches de hormigón y reflejos húmedos.
  for (let i = 0; i < 30; i++) {
    ctx.globalAlpha = 0.08 + Math.random() * 0.14;
    ctx.fillStyle = i % 3 === 0 ? '#0d1018' : i % 3 === 1 ? '#4b5568' : '#3a4258';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      Math.random() * 512,
      8 + Math.random() * 52,
      6 + Math.random() * 34,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 8; i++) {
    ctx.globalAlpha = 0.07 + Math.random() * 0.08;
    ctx.fillStyle = i % 2 ? '#7defff' : '#ffb347';
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 60, 5 + Math.random() * 10, Math.random() * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Grietas.
  ctx.strokeStyle = 'rgba(8,10,16,0.6)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 5; j++) {
      x += (Math.random() - 0.5) * 44;
      y += (Math.random() - 0.5) * 44;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Juntas de losa.
  ctx.strokeStyle = 'rgba(8,10,16,0.35)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  ruido(ctx, 512, 512, 900, 'rgba(255,255,255,ALFA)', 0.06);
  ruido(ctx, 512, 512, 900, 'rgba(0,0,0,ALFA)', 0.2);
  return aTextura(c, 18);
}

export function texturaEdificio({
  base = '#3c4356',
  base2 = '#282d3e',
  ventana = '#ffd592',
  acento = '#7fdcff',
} = {}) {
  const { c, ctx } = lienzo(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, base);
  grad.addColorStop(0.55, base2);
  grad.addColorStop(1, base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Luz de atardecer en la parte alta de la fachada.
  const cielo = ctx.createLinearGradient(0, 0, 0, 140);
  cielo.addColorStop(0, 'rgba(255, 150, 110, 0.22)');
  cielo.addColorStop(1, 'rgba(255, 150, 110, 0)');
  ctx.fillStyle = cielo;
  ctx.fillRect(0, 0, 256, 140);

  // Forjados y juntas verticales.
  ctx.fillStyle = 'rgba(8,10,16,0.5)';
  for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 256, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  for (let y = 6; y < 512; y += 64) ctx.fillRect(0, y, 256, 2);
  ctx.strokeStyle = 'rgba(10,12,18,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(126, 0);
  ctx.lineTo(126, 512);
  ctx.stroke();

  // Franja de neón en el remate.
  ctx.fillStyle = acento;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, 4, 256, 5);
  ctx.globalAlpha = 0.22;
  ctx.fillRect(0, 9, 256, 14);
  ctx.globalAlpha = 1;

  // Ventanas: unas encendidas, otras apagadas, con persianas y reflejos.
  for (let fila = 0; fila < 7; fila++) {
    for (let col = 0; col < 4; col++) {
      const x = 18 + col * 58;
      const y = 24 + fila * 70;
      const r = Math.random();
      const encendida = r < 0.56;
      if (encendida) {
        const tono = r < 0.16 ? acento : r < 0.26 ? '#ffb4d8' : ventana;
        const g = ctx.createLinearGradient(x, y, x, y + 38);
        g.addColorStop(0, tono);
        g.addColorStop(1, 'rgba(255,255,255,0.35)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.94;
        ctx.fillRect(x, y, 42, 38);
        ctx.fillStyle = 'rgba(20, 14, 30, 0.42)';
        ctx.globalAlpha = 0.7;
        // Silueta de persiana o interior.
        if (Math.random() < 0.5) ctx.fillRect(x, y, 42, 10 + Math.random() * 10);
        else ctx.fillRect(x + 6 + Math.random() * 12, y + 12, 5, 26);
      } else {
        // Ventana apagada con reflejo azulado del cielo.
        const g = ctx.createLinearGradient(x, y, x + 42, y + 38);
        g.addColorStop(0, '#111a2c');
        g.addColorStop(0.5, '#263652');
        g.addColorStop(1, '#0c1322');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.95;
        ctx.fillRect(x, y, 42, 38);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(6,8,14,0.95)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 42, 38);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(x + 3, y + 3, 12, 32);
      // Alfeizar iluminado.
      ctx.fillStyle = 'rgba(210,222,240,0.32)';
      ctx.fillRect(x - 4, y + 41, 50, 3);
    }
  }

  // Placa de acento, conductos y desconchones.
  ctx.fillStyle = acento;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, 490, 256, 10);
  ctx.fillRect(0, 498, 256, 3);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(10,12,20,0.5)';
  ctx.fillRect(236, 0, 10, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(238, 0, 2, 512);
  ruido(ctx, 256, 512, 480, 'rgba(0,0,0,ALFA)', 0.24);
  ruido(ctx, 256, 512, 160, 'rgba(255,255,255,ALFA)', 0.1);

  const t = aTextura(c);
  t.repeat.set(1, 1);
  return t;
}

export function texturaEtiqueta(nombre, color = '#8ffcff') {
  const { c, ctx } = lienzo(512, 128);
  ctx.clearRect(0, 0, 512, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 42px Consolas, monospace';
  const texto = String(nombre ?? '').slice(0, 16);
  const ancho = Math.min(480, Math.max(150, ctx.measureText(texto).width + 64));
  const x = 256 - ancho / 2;
  // Placa de cristal con pico inferior.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = 'rgba(7, 8, 22, 0.86)';
  ctx.beginPath();
  ctx.roundRect(x, 18, ancho, 70, 12);
  ctx.moveTo(244, 88);
  ctx.lineTo(256, 104);
  ctx.lineTo(268, 88);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, 18, ancho, 70, 12);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.fillRect(x + 14, 18, ancho - 28, 4);
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillText(texto, 256, 56);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
