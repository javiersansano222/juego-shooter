import { crearVozOperativa } from './vozOperativa.js';
import { crearTemaMenu } from './temaMenu.js';
// Audio procedural: no hay archivos de sonido, todo se sintetiza con Web Audio.
// El contexto se crea tras el primer gesto del usuario (política de autoplay).
// Si el navegador no tiene Web Audio, todo queda en no-op y el juego sigue.

export function crearAudio() {
  const vozOperativa = crearVozOperativa();
  const temaMenu = crearTemaMenu();
  const botonMusica = document.getElementById('activar-musica');
  function actualizarBotonMusica() {
    if (botonMusica) botonMusica.hidden = !musicaActiva || desbloqueado;
  }
  let ctx = null;
  let master = null;
  let efectos = null;
  let musica = null;
  let bufferRuido = null;

  let musicaActiva = false;
  let musicaNodos = null;
  let desbloqueado = false;
  // Niveles lineales 0..1; main.js los sincroniza con los ajustes (0..100).
  const volumenes = { maestro: 0.7, musica: 0.6, efectos: 0.9 };
  const limitarVolumen = (v, anterior) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return anterior;
    return Math.max(0, Math.min(1, n));
  };

  // Voz de radio del despliegue: Web Speech si existe + locución procedural
  // (portadora modulada con sílabas de ruido) para que siempre haya audio.
  let vozActiva = false;
  let vozClip = null;
  let vozReproducciones = 0;
  let vozTimer = null;
  let ultimaVoz = null;

  function crearContexto() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volumenes.maestro;
      master.connect(ctx.destination);

      efectos = ctx.createGain();
      efectos.gain.value = volumenes.efectos;
      efectos.connect(master);

      musica = ctx.createGain();
      musica.gain.value = volumenes.musica;
      musica.connect(master);

      const muestras = Math.floor(ctx.sampleRate * 0.4);
      bufferRuido = ctx.createBuffer(1, muestras, ctx.sampleRate);
      const datos = bufferRuido.getChannelData(0);
      for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function desbloquear() {
    const c = crearContexto();
    if (!c) return;
    const arrancar = () => {
      desbloqueado = true;
      actualizarBotonMusica();
      if (ctx && ctx.state === 'running' && musicaActiva) iniciarMusica();
    };
    if (c.state === 'suspended') c.resume().then(arrancar).catch(() => {});
    else arrancar();
  }

  window.addEventListener('pointerdown', desbloquear, { passive: true });
  window.addEventListener('keydown', desbloquear);
  botonMusica?.addEventListener('click', desbloquear);

  function ruido(duracion, filtroTipo, frecuenciaInicio, frecuenciaFin, ganancia, volumen = 1) {
    const c = crearContexto();
    if (!c || !bufferRuido || c.state !== 'running' || !desbloqueado) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = bufferRuido;
    const filtro = c.createBiquadFilter();
    filtro.type = filtroTipo;
    filtro.frequency.setValueAtTime(frecuenciaInicio, t);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(40, frecuenciaFin), t + duracion);
    filtro.Q.value = 1.1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, ganancia * volumen), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    src.connect(filtro);
    filtro.connect(g);
    g.connect(efectos);
    src.start(t);
    src.stop(t + duracion + 0.02);
  }

  function tono(frecuencia, duracion, ganancia, tipo = 'sine', destino = efectos) {
    const c = crearContexto();
    if (!c || c.state !== 'running' || !desbloqueado) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(frecuencia, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, ganancia), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    o.connect(g);
    g.connect(destino);
    o.start(t);
    o.stop(t + duracion + 0.02);
  }

  function disparo(volumen = 1) {
    // Cuerpo del disparo: ruido filtrado que cae de frecuencia + golpe grave.
    ruido(0.19, 'bandpass', 1400, 380, 0.32, volumen);
    const c = crearContexto();
    if (!c || c.state !== 'running' || !desbloqueado) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18 * volumen, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g);
    g.connect(efectos);
    o.start(t);
    o.stop(t + 0.16);
    // Chasquido agudo muy corto para dar el "pistón" del rifle.
    tono(1900, 0.05, 0.035 * volumen, 'square');
  }

  function deslizarse() {
    ruido(0.34, 'bandpass', 750, 220, 0.16);
  }

  function pared() {
    ruido(0.28, 'bandpass', 320, 1400, 0.11);
  }

  function recarga(tonoBase = 1) {
    // Clic metálico del cargador al entrar/salir y pequeño golpe mecánico.
    ruido(0.09, 'bandpass', 1900 * tonoBase, 520 * tonoBase, 0.2);
    tono(520 * tonoBase, 0.07, 0.045, 'square');
    tono(180 * tonoBase, 0.12, 0.045, 'triangle');
  }

  function cambioArma() {
    ruido(0.12, 'bandpass', 900, 2400, 0.15);
    tono(310, 0.08, 0.03, 'square');
  }

  // Habilidades de clase: cada una con una firma sonora breve y reconocible.
  function habilidad(clase) {
    if (clase === 'pesada') {
      // Escudo cinético: despliegue grave con zumbido mantenido.
      tono(150, 0.3, 0.06, 'sawtooth');
      tono(225, 0.42, 0.045, 'triangle');
      ruido(0.28, 'lowpass', 650, 180, 0.1);
    } else if (clase === 'explorador') {
      // Paso aéreo + pulso de rastreo: barrido agudo ascendente.
      tono(880, 0.1, 0.04, 'sine');
      tono(1320, 0.16, 0.035, 'sine');
      tono(1760, 0.22, 0.022, 'sine');
      ruido(0.2, 'highpass', 3200, 2800, 0.06);
    } else {
      // Impulso: ráfaga de aire con golpe seco.
      ruido(0.24, 'bandpass', 850, 2600, 0.13);
      tono(420, 0.12, 0.04, 'sawtooth');
    }
  }

  function escudoGolpe(roto = false) {
    ruido(0.17, 'bandpass', 1500, 700, 0.16);
    tono(roto ? 140 : 330, 0.2, 0.055, 'square');
    if (roto) ruido(0.3, 'lowpass', 500, 120, 0.14);
  }

  function sonarVozRadio(duracion = 2) {
    const c = crearContexto();
    if (!c || c.state !== 'running' || !desbloqueado) return false;
    const t = c.currentTime + 0.04;
    const pasos = Math.max(6, Math.round(duracion / 0.17));
    const patron = [0, 2, 1, 3, 0, 1, 2, 0, 3, 1];
    for (let i = 0; i < pasos; i++) {
      const when = t + i * 0.17;
      const base = 155 + patron[i % patron.length] * 31;
      notaEn(c, base, when, 0.12, 0.034, 'sawtooth', efectos, 0.009);
      notaEn(c, base * 2.02, when + 0.02, 0.075, 0.011, 'square', efectos, 0.005);
      ruidoEn(c, when, 0.05, 'bandpass', 1250 + (i % 5) * 140, 0.017, efectos);
    }
    return true;
  }

  function detenerVoz() {
    if (vozTimer) window.clearTimeout(vozTimer);
    vozTimer = null;
    vozActiva = false;
    vozOperativa.detener();
  }

  function vozDespliegue(clip = 'despliegue', opciones = {}) {
    detenerVoz();
    const duracion = 3.8;
    vozActiva = true;
    vozClip = String(clip);
    vozReproducciones += 1;
    const faccion = opciones.faccion ?? '';
    const texto = opciones.texto ?? ('Despliegue autorizado. ' + faccion).trim();
    ultimaVoz = { clip: vozClip, faccion, texto };
    const c = crearContexto();
    if (c?.state === 'running' && desbloqueado) {
      vozOperativa.reproducir(c, efectos, musica, vozClip, texto);
    }
    vozTimer = window.setTimeout(() => {
      vozTimer = null;
      vozActiva = false;
    }, duracion * 1000);
    return { clip: vozClip, duracion, radio: !!c, voz: !!c };
  }
  // Sting de la entrada: un drone corto que sube y un pulso metálico. Si el
  // contexto no está desbloqueado, no hace nada y la entrada sigue igual.
  function entrada() {
    const c = crearContexto();
    if (!c || c.state !== 'running' || !desbloqueado) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(58, t);
    o.frequency.exponentialRampToValueAtTime(116, t + 1.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    o.connect(g);
    g.connect(efectos);
    o.start(t);
    o.stop(t + 2);
    tono(740, 0.18, 0.025, 'triangle');
  }

  // --- Música de menú ----------------------------------------------------
  // Un loop alegre en Do mayor: pad cálido, bajo, arpegio de triángulo,
  // bombo suave y charles. Todo programado con lookahead para que no se
  // desincronice cuando el navegador limita los temporizadores.
  const PASO_MUSICA = 60 / 116 / 2; // corchea a 116 BPM
  const ACORDES = [
    { bajo: 130.81, notas: [261.63, 329.63, 392.0, 523.25] }, // Do
    { bajo: 98.0, notas: [196.0, 246.94, 293.66, 392.0] }, // Sol
    { bajo: 110.0, notas: [220.0, 261.63, 329.63, 440.0] }, // La menor
    { bajo: 87.31, notas: [174.61, 220.0, 261.63, 349.23] }, // Fa
  ];
  const ARPEGIO = [0, 1, 2, 3, 2, 1, 3, 2];

  function notaEn(c, frecuencia, when, duracion, ganancia, tipo, destino, ataque = 0.01) {
    const o = c.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(frecuencia, when);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, ganancia), when + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duracion);
    o.connect(g);
    g.connect(destino);
    o.start(when);
    o.stop(when + duracion + 0.03);
  }

  function ruidoEn(c, when, duracion, tipo, frecuencia, ganancia, destino) {
    if (!bufferRuido) return;
    const src = c.createBufferSource();
    src.buffer = bufferRuido;
    const filtro = c.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.setValueAtTime(frecuencia, when);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, ganancia), when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duracion);
    src.connect(filtro);
    filtro.connect(g);
    g.connect(destino);
    src.start(when);
    src.stop(when + duracion + 0.02);
  }

  function bomboEn(c, when, destino) {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(148, when);
    o.frequency.exponentialRampToValueAtTime(48, when + 0.13);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.08, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.17);
    o.connect(g);
    g.connect(destino);
    o.start(when);
    o.stop(when + 0.18);
  }

  function programarPaso(c, paso, when, destino) {
    const compas = Math.floor(paso / 8) % ACORDES.length;
    const acorde = ACORDES[compas];
    const sub = paso % 8;

    if (sub === 0) {
      for (const frecuencia of acorde.notas) {
        notaEn(c, frecuencia, when, PASO_MUSICA * 7.6, 0.012, 'sine', destino, 0.24);
      }
    }

    if (sub % 2 === 0) {
      notaEn(c, acorde.bajo, when, PASO_MUSICA * 1.7, 0.05, 'sine', destino, 0.01);
    }

    const indice = ARPEGIO[sub];
    const nota = acorde.notas[indice];
    notaEn(c, nota, when, PASO_MUSICA * 1.15, 0.042, 'triangle', destino, 0.008);
    if (sub === 7) {
      notaEn(c, nota * 2, when, PASO_MUSICA * 1.5, 0.02, 'sine', destino, 0.008);
    }

    if (sub === 0 || sub === 4) bomboEn(c, when, destino);
    if (sub === 2 || sub === 6) ruidoEn(c, when, 0.05, 'bandpass', 1900, 0.018, destino);
    if (sub % 2 === 1) ruidoEn(c, when, 0.03, 'highpass', 6800, 0.012, destino);
  }

  function iniciarSintesis() {
    const c = crearContexto();
    if (!c || !musicaActiva || musicaNodos || c.state !== 'running' || !desbloqueado) return;

    const t = c.currentTime;
    const salida = c.createGain();
    salida.gain.setValueAtTime(0.0001, t);
    salida.gain.linearRampToValueAtTime(1, t + 0.7);
    salida.connect(musica);

    let paso = 0;
    let siguiente = t + 0.08;
    const programar = () => {
      if (!musicaNodos || !ctx) return;
      if (siguiente < ctx.currentTime - 0.2) siguiente = ctx.currentTime + 0.05;
      while (siguiente < ctx.currentTime + 0.5) {
        programarPaso(ctx, paso, siguiente, salida);
        siguiente += PASO_MUSICA;
        paso += 1;
      }
    };
    musicaNodos = { salida, intervalo: null };
    programar();
    musicaNodos.intervalo = window.setInterval(programar, 100);
  }

  function detenerSintesis() {
    if (!musicaNodos || !ctx) return;
    const { salida, intervalo } = musicaNodos;
    musicaNodos = null;
    window.clearInterval(intervalo);
    const t = ctx.currentTime;
    salida.gain.cancelScheduledValues(t);
    salida.gain.setValueAtTime(Math.max(0.0001, salida.gain.value), t);
    salida.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    window.setTimeout(() => {
      try {
        salida.disconnect();
      } catch {
        // ya estaba desconectada
      }
    }, 900);
  }

  function iniciarMusica() {
    if (!musicaActiva || !desbloqueado || musicaNodos) return;
    const c = crearContexto();
    if (!c || c.state !== 'running') return;
    temaMenu.iniciar(c, musica, () => { if (musicaActiva) iniciarSintesis(); });
  }
  function detenerMusica() {
    temaMenu.detener();
    detenerSintesis();
  }
  function musicaMenu(activa) {
    const nueva = !!activa;
    if (nueva === musicaActiva) return;
    musicaActiva = nueva;
    actualizarBotonMusica();
    if (nueva) iniciarMusica();
    else detenerMusica();
  }

  function aplicarVolumen({ maestro, musica: volMusica, efectos: volEfectos } = {}) {
    volumenes.maestro = limitarVolumen(maestro, volumenes.maestro);
    volumenes.musica = limitarVolumen(volMusica, volumenes.musica);
    volumenes.efectos = limitarVolumen(volEfectos, volumenes.efectos);
    if (ctx) {
      if (master) master.gain.value = volumenes.maestro;
      if (efectos) efectos.gain.value = volumenes.efectos;
      if (musica) musica.gain.value = volumenes.musica;
    }
    return { ...volumenes };
  }

  return {
    disparo,
    deslizarse,
    pared,
    recarga,
    cambioArma,
    habilidad,
    escudoGolpe,
    ejecucion() {
      ruido(0.34, 'lowpass', 900, 160, 0.35);
      tono(110, 0.32, 0.16, 'sawtooth');
      tono(52, 0.4, 0.22, 'sine');
    },
    entrada,
    musicaMenu,
    desbloquear,
    aplicarVolumen,
    vozDespliegue,
    detenerVoz,
    get volumen() {
      return { ...volumenes };
    },
    get musicaActiva() {
      return musicaActiva;
    },
    get vozActiva() {
      return vozActiva;
    },
    get vozClip() {
      return vozClip;
    },
    get vozReproducciones() {
      return vozReproducciones;
    },
    get ultimaVoz() {
      return ultimaVoz;
    },
    get listo() {
      return !!ctx && ctx.state === 'running' && desbloqueado;
    },
  };
}
