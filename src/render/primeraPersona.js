// Cámara en primera persona con pointer lock. Solo gestiona yaw/pitch;
// la posición la pone main.js desde el estado de la lógica.
export function crearPrimeraPersona(dom) {
  const control = { yaw: 0, pitch: 0, bloqueado: false };
  let peticionesPermitidas = true;

  document.addEventListener('pointerlockchange', () => {
    control.bloqueado = document.pointerLockElement === dom;
  });

  function pedirBloqueo() {
    if (!peticionesPermitidas) return;
    const peticion = dom.requestPointerLock();
    if (peticion && peticion.catch) peticion.catch(() => {});
  }

  dom.addEventListener('click', () => {
    if (!control.bloqueado) pedirBloqueo();
  });

  window.addEventListener('mousemove', (e) => {
    if (!control.bloqueado) return;
    control.yaw -= e.movementX * 0.0022;
    control.pitch -= e.movementY * 0.0022;
    control.pitch = Math.max(-1.45, Math.min(1.45, control.pitch));
  });

  return {
    control,
    pedirBloqueo,
    // La entrada cinemática no debe capturar el ratón hasta que termina.
    permitirBloqueo(activo) {
      peticionesPermitidas = !!activo;
    },
  };
}
