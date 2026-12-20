// Genera una composición original para el menú de IRON VEIL.
// Ejecutar con node src/audio/generarTemaMenu.mjs.
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SR = 44100, BPM = 96, negra = 60 / BPM, compases = 16;
const duracion = compases * 4 * negra;
const N = Math.round(duracion * SR);
const izq = new Float32Array(N), der = new Float32Array(N);
const TAU = Math.PI * 2, TAM = 4096, mascara = TAM - 1;
const seno = Float32Array.from({ length: TAM }, (_, i) => Math.sin(TAU*i/TAM));
const leer = (tabla, fase) => tabla[(Math.floor(fase*TAM) & mascara)];
const hz = (midi) => 440 * Math.pow(2, (midi-69)/12);
let semilla = 184627;
function azar() {
  semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0;
  return semilla / 4294967296;
}
function tabla(parciales) {
  const a = new Float32Array(TAM);
  let pico = 0;
  for (let i=0; i<TAM; i++) {
    let v = 0;
    for (let h=0; h<parciales.length; h++) v += parciales[h]*Math.sin(TAU*(h+1)*i/TAM);
    a[i] = v; pico = Math.max(pico, Math.abs(v));
  }
  for (let i=0; i<TAM; i++) a[i] /= pico;
  return a;
}
const timbres = {
  cuerda: [tabla([1,.30,.15,.07,.04,.02]), tabla([1,.65,.43,.27,.15,.09,.06,.03])],
  metal: [tabla([1,.34,.19,.09,.04]), tabla([1,.78,.62,.44,.28,.16,.09,.05])],
  pulso: [tabla([1,.22,.07]), tabla([1,.42,.18,.07])],
  bajo: [tabla([1,.12,.04]), tabla([1,.34,.14,.05])],
};
const suavizar = (x) => { x = Math.max(0, Math.min(1,x)); return x*x*(3-2*x); };
function poner(i, l, r) {
  i %= N;
  if (i < 0) i += N;
  izq[i] += l; der[i] += r;
}

// Instrumentos con variación de timbre, vibrato y afinación de conjunto.
function nota(tipo, midi, inicio, largo, volumen, paneo, opciones = {}) {
  const [oscura, brillante] = timbres[tipo];
  const ataque = opciones.ataque ?? .06, cola = opciones.cola ?? .20;
  const voces = opciones.voces ?? 1, vibrato = opciones.vibrato ?? 0;
  const comienzo = Math.round(inicio*SR), muestras = Math.round((largo+cola)*SR);
  for (let voz=0; voz<voces; voz++) {
    const centro = voces === 1 ? 0 : (voz/(voces-1)*2-1);
    const frecuencia = hz(midi)*Math.pow(2, centro*(opciones.desafinacion ?? 5)/1200);
    const pan = Math.max(-1, Math.min(1, paneo + centro*.15));
    const l = Math.sqrt((1-pan)/2), r = Math.sqrt((1+pan)/2);
    let fase = azar(), faseV = azar();
    const paso = frecuencia/SR, pasoV = (4.6 + azar()*.8)/SR;
    for (let i=0; i<muestras; i++) {
      const t = i/SR;
      const envol = suavizar(t/ataque) * (t < largo ? 1 : 1-suavizar((t-largo)/cola));
      const brillo = Math.min(1, .30 + .55*suavizar(t/(ataque*2.7)) + .10*leer(seno, t*.42));
      const v = (leer(oscura,fase)*(1-brillo) + leer(brillante,fase)*brillo)
        * envol * volumen / voces * (1 + .035*leer(seno,t*.73));
      poner(comienzo+i, v*l, v*r);
      fase += paso * (1 + vibrato*leer(seno,faseV)*suavizar((t-.12)/.35));
      faseV += pasoV;
    }
  }
}

// Tambores graves afinados y golpes metálicos con colas naturales.
function tambor(inicio, fuerza = 1, pan = 0, base = 54) {
  const l = Math.sqrt((1-pan)/2), r = Math.sqrt((1+pan)/2);
  const comienzo = Math.round(inicio*SR);
  let fase = 0, filtro = 0;
  const muestras = Math.round(.82*SR);
  for (let i=0; i<muestras; i++) {
    const t = i/SR, ruido = azar()*2-1;
    filtro += .12*(ruido-filtro);
    const e = Math.exp(-t*7.8), golpe = Math.exp(-t*37);
    fase += (base + 105*Math.exp(-t*26))/SR;
    const v = fuerza*(.64*leer(seno,fase)*e + .20*leer(seno,fase*1.48)*e*e
      + .26*filtro*golpe) * Math.min(1,t/.002);
    poner(comienzo+i,v*l,v*r);
  }
}
function metal(inicio, fuerza = 1, pan = 0, largo = .45) {
  const comienzo = Math.round(inicio*SR), muestras = Math.round(largo*SR);
  const l = Math.sqrt((1-pan)/2), r = Math.sqrt((1+pan)/2);
  let lp = 0, fase = 0;
  for (let i=0; i<muestras; i++) {
    const t = i/SR, n = azar()*2-1;
    lp += .30*(n-lp);
    fase += 1730/SR;
    const v = fuerza*((n-lp)*.20 + leer(seno,fase)*.085 + leer(seno,fase*1.47)*.06)
      * Math.exp(-t*7/largo*.45) * Math.min(1,t/.003);
    poner(comienzo+i,v*l,v*r);
  }
}

const acordes = [
  { bajo:38, voces:[50,57,62,65], arpa:[62,65,69,74] }, // re menor
  { bajo:34, voces:[46,53,58,62], arpa:[58,62,65,70] }, // si bemol
  { bajo:41, voces:[53,60,65,69], arpa:[60,65,69,72] }, // fa
  { bajo:36, voces:[48,55,60,64], arpa:[60,64,67,72] }, // do
  { bajo:31, voces:[43,50,58,62], arpa:[58,62,67,70] }, // sol menor
  { bajo:33, voces:[45,52,57,61], arpa:[57,61,64,69] }, // la mayor
];
const progresion = [0,1,2,3, 0,1,3,5, 4,1,2,3, 4,1,5,0];
// Frases originales, expresadas en notas MIDI y tiempos de negra.
const frases = [
  [[0,62,1.5],[1.75,65,.75],[2.5,69,1.2]],
  [[0,70,1.6],[2,69,.65],[2.75,65,.9]],
  [[0,67,1.4],[1.75,65,.65],[2.5,60,1.2]],
  [[0,64,1.5],[1.75,67,.7],[2.5,62,1.15]],
  [[0,62,1.2],[1.5,65,.6],[2.25,69,.7],[3,74,.8]],
  [[0,70,1.5],[1.75,69,.65],[2.5,65,1.2]],
  [[0,67,1.3],[1.5,64,.75],[2.5,62,1.1]],
  [[0,61,1.1],[1.5,64,.65],[2.25,69,1.5]],
];
for (let bar=0; bar<compases; bar++) {
  const a = acordes[progresion[bar]], inicio = bar*4*negra;
  const intenso = bar >= 4 && bar < 8 || bar >= 12;
  // Cuerdas sostenidas en registro medio, abiertas en estéreo.
  a.voces.forEach((m, j) => nota('cuerda',m,inicio,3.8*negra,
    intenso ? .095 : .075, [-.72,-.25,.25,.72][j],
    { ataque:.26, cola:.32, voces:3, desafinacion:7, vibrato:.0028 }));
  nota('bajo',a.bajo-12,inicio,3.7*negra,.19,0,{ataque:.09,cola:.2});
  // Ostinato de cuerda y pulsos electrónicos.
  const patron = [0,1,2,1,0,2,1,3];
  for (let s=0; s<8; s++) {
    const t = inicio+s*negra/2;
    const m = a.arpa[patron[(s+(bar%2)*2)%8]];
    nota('cuerda',m-12,t,.19*negra,intenso?.083:.065,s%2 ? -.43 : .38,
      {ataque:.018,cola:.11,voces:2,desafinacion:4});
    if (s%2===0 || intenso && s===7)
      nota('pulso',a.bajo,t,.30*negra,.105,0,{ataque:.012,cola:.10});
    if (intenso && s%2===1)
      metal(t,.028,s%4===1 ? -.65 : .65,.09);
  }
  tambor(inicio,intenso? .85:.55,0,50);
  if (bar%4!==3) tambor(inicio+2*negra,intenso?.62:.35,-.18,62);
  if (bar%4===3) {
    for (let j=0; j<3; j++) tambor(inicio+(2.5+j*.5)*negra,.34+j*.12,j*.35-.35,68+j*5);
    metal(inicio,.16,.5,.75);
  }
  {
    for (const [pos,m,largo] of frases[bar%8]) {
      const t = inicio+pos*negra;
      nota('metal',m,t,largo*negra,intenso ? .145 : .115,-.12,
        {ataque:.075,cola:.20,voces:2,desafinacion:3,vibrato:.0018});
      if (intenso && pos===0)
        nota('cuerda',m+12,t,largo*negra,.038,.48,{ataque:.12,cola:.25,voces:2});
    }
  }
}

// Reflexiones estéreo circulares para que la repetición conserve sus colas.
const secoL = izq.slice(), secoR = der.slice();
const ecos = [[.029,.13,0],[.047,.10,1],[.071,.09,0],[.103,.075,1],
  [.149,.06,0],[.193,.05,1],[.267,.038,0],[.349,.03,1],[.463,.022,0],[.617,.014,1]];
for (const [retardo, nivel, cruzado] of ecos) {
  const d = Math.round(retardo*SR);
  for (let i=0; i<N; i++) {
    const j = (i+d)%N;
    izq[j] += (cruzado ? secoR[i] : secoL[i])*nivel;
    der[j] += (cruzado ? secoL[i] : secoR[i])*nivel;
  }
}
let pico = 0;
for (let i=0; i<N; i++) pico = Math.max(pico,Math.abs(izq[i]),Math.abs(der[i]));
const ganancia = .88/pico;
const wav = Buffer.alloc(44+N*4);
wav.write('RIFF',0); wav.writeUInt32LE(36+N*4,4); wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(2,22);
wav.writeUInt32LE(SR,24); wav.writeUInt32LE(SR*4,28);
wav.writeUInt16LE(4,32); wav.writeUInt16LE(16,34);
wav.write('data',36); wav.writeUInt32LE(N*4,40);
let energia = 0;
for (let i=0; i<N; i++) {
  const l = Math.tanh(izq[i]*ganancia), r = Math.tanh(der[i]*ganancia);
  energia += (l*l+r*r)/2;
  wav.writeInt16LE(Math.round(l*32767),44+i*4);
  wav.writeInt16LE(Math.round(r*32767),46+i*4);
}
const destino = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/audio');
await mkdir(destino,{recursive:true});
await writeFile(path.join(destino,'iron-veil-menu.wav'),wav);
console.log('Tema generado', duracion+' s', 'RMS', Math.sqrt(energia/N).toFixed(3));
