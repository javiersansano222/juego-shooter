// Revelado de la portada y transición al menú.
export function iniciarPantallaTitulo(alTerminar) {
  const portada = document.getElementById('portada-iron-veil');
  if (!portada) { alTerminar(); return; }
  let cerrando = false;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = setTimeout(cerrar, reducido ? 1800 : 5200);
  function cerrar() {
    if (cerrando) return;
    cerrando = true;
    clearTimeout(espera);
    window.removeEventListener('keydown', tecla, true);
    portada.removeEventListener('click', cerrar);
    alTerminar();
    portada.classList.add('portada-salida');
    setTimeout(() => portada.remove(), reducido ? 0 : 850);
  }
  function tecla(e) {
    if (['Enter','Space','Escape'].includes(e.code)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      cerrar();
    }
  }
  portada.addEventListener('click', cerrar);
  window.addEventListener('keydown', tecla, true);
}
