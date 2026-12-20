// Locuciones de VEIL con efecto robótico.
export function crearVozOperativa() {
  const rutas = {
    'veil-despliegue': 'veil.wav',
    'sector09-despliegue': 'sector09.wav',
  };
  const archivos = new Map(Object.entries(rutas).map(([id, archivo]) => [
    id, fetch(import.meta.env.BASE_URL + 'audio/' + archivo + '?v=ironveil')
      .then(r => r.ok ? r.arrayBuffer() : null).catch(() => null),
  ]));
  const buffers = new Map();
  let fuente = null, turno = 0;
  function detener() {
    turno++;
    if (fuente) {
      try { fuente.stop(); } catch {}
      fuente.disconnect();
      fuente = null;
    }
    window.speechSynthesis?.cancel();
  }
  function reproducir(contexto, destino, _musica, clip, texto) {
    const actual = ++turno;
    function alternativa() {
      if (turno !== actual || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
      const voz = new SpeechSynthesisUtterance(texto);
      voz.lang = 'es-ES'; voz.pitch = .65; voz.rate = .9;
      speechSynthesis.speak(voz);
    }
    if (!archivos.has(clip)) { alternativa(); return; }
    if (!buffers.has(clip)) {
      buffers.set(clip, archivos.get(clip).then(b =>
        b ? contexto.decodeAudioData(b.slice(0)) : null).catch(() => null));
    }
    buffers.get(clip).then(buffer => {
      if (turno !== actual) return;
      if (!buffer) { alternativa(); return; }
      const src = contexto.createBufferSource();
      src.buffer = buffer;
      src.connect(destino);
      fuente = src;
      src.onended = () => { src.disconnect(); if (fuente === src) fuente = null; };
      src.start(contexto.currentTime + .04);
    });
  }
  return { reproducir, detener };
}
