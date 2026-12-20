// Reproduce el tema estéreo del menú y desvanece sus entradas y salidas.
export function crearTemaMenu() {
  let buffer = null, fuente = null, salida = null;
  let turno = 0, carga = null;

  function iniciar(ctx, destino, siFalla) {
    if (fuente) return;
    const actual = ++turno;
    if (!buffer && !carga) {
      carga = fetch(import.meta.env.BASE_URL + 'audio/iron-veil-menu.wav')
        .then(r => {
          if (!r.ok) throw new Error('No se pudo cargar el tema del menú');
          return r.arrayBuffer();
        })
        .then(datos => ctx.decodeAudioData(datos));
    }
    const listo = buffer ? Promise.resolve(buffer) : carga;
    listo.then(datos => {
      buffer = datos;
      carga = null;
      if (actual !== turno || ctx.state === 'closed') return;
      const pista = ctx.createBufferSource();
      const volumen = ctx.createGain();
      pista.buffer = buffer;
      pista.loop = true;
      const ahora = ctx.currentTime;
      volumen.gain.setValueAtTime(0.0001, ahora);
      volumen.gain.exponentialRampToValueAtTime(0.86, ahora + 0.9);
      pista.connect(volumen);
      volumen.connect(destino);
      pista.onended = () => {
        pista.disconnect();
        volumen.disconnect();
        if (fuente === pista) { fuente = null; salida = null; }
      };
      fuente = pista;
      salida = volumen;
      pista.start(ahora + 0.025);
    }).catch(error => {
      carga = null;
      if (actual !== turno) return;
      console.warn('Tema de menú no disponible, usando música sintetizada.', error);
      siFalla();
    });
  }

  function detener() {
    turno++;
    // Una carga pendiente puede terminar sin iniciar la reproducción.
    if (!fuente || !salida) return;
    const pista = fuente, volumen = salida, ctx = pista.context;
    fuente = null;
    salida = null;
    const ahora = ctx.currentTime;
    if (volumen.gain.cancelAndHoldAtTime) volumen.gain.cancelAndHoldAtTime(ahora);
    else {
      const nivel = Math.max(0.0001, volumen.gain.value);
      volumen.gain.cancelScheduledValues(ahora);
      volumen.gain.setValueAtTime(nivel, ahora);
    }
    volumen.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.65);
    pista.stop(ahora + 0.7);
  }
  return { iniciar, detener };
}
