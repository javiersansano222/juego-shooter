// Cámara en primera persona con pointer lock. Solo gestiona yaw/pitch;
// la posición la pone main.js desde el estado de la lógica.
export function crearPrimeraPersona(dom, { sensibilidad = 1, invertirY = false } = {}) {
  const control = { yaw: 0, pitch: 0, bloqueado: false };
  let peticionesPermitidas = true;
  let sensibilidadActual = Math.max(0.1, Number(sensibilidad) || 1);
  let invertirYActual = !!invertirY;

  document.addEventListener('pointerlockchange', () => {
    control.bloqueado = document.pointerLockElement === dom;
  });

  function pedirBloqueo() {
    if (!peticionesPermitidas) return;
    try {
      const peticion = dom.requestPointerLock();
      if (peticion && peticion.catch) peticion.catch(() => {});
    } catch {
      // El navegador puede rechazar el bloqueo si no hay gesto de usuario.
    }
  }

  dom.addEventListener('click', () => {
    if (!control.bloqueado) pedirBloqueo();
  });

  window.addEventListener('mousemove', (e) => {
    if (!control.bloqueado) return;
    const paso = 0.0022 * sensibilidadActual;
    control.yaw -= e.movementX * paso;
    control.pitch += (invertirYActual ? 1 : -1) * e.movementY * paso;
    control.pitch = Math.max(-1.45, Math.min(1.45, control.pitch));
  });

  return {
    control,
    pedirBloqueo,
    // La entrada cinemática no debe capturar el ratón hasta que termina.
    permitirBloqueo(activo) {
      peticionesPermitidas = !!activo;
    },
    configurar({ sensibilidad: s, invertirY: inv } = {}) {
      if (s != null) sensibilidadActual = Math.max(0.1, Number(s) || 1);
      if (inv != null) invertirYActual = !!inv;
    },
  };
}
