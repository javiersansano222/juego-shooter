// Revelado de la portada y transición al menú.
export function iniciarPantallaTitulo(alTerminar) {
  const portada = document.getElementById('portada-iron-veil');
  if (!portada) { alTerminar(); return; }
  let cerrando = false;
  let espera = null;
  let sondeo = null;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // El cierre automático cuenta desde que el juego ya dibujó su primer
  // fotograma: en arranques lentos (shaders en frío) la portada no debe
  // desvanecerse antes de que el menú esté listo.
  function autoCerrar() {
    if (cerrando) return;
    espera = setTimeout(cerrar, reducido ? 1800 : 5200);
  }
  if (window.__listo) autoCerrar();
  else {
    sondeo = setInterval(() => {
      if (cerrando) {
        clearInterval(sondeo);
        sondeo = null;
      } else if (window.__listo) {
        clearInterval(sondeo);
        sondeo = null;
        autoCerrar();
      }
    }, 40);
  }
  function cerrar() {
    if (cerrando) return;
    cerrando = true;
    if (espera) clearTimeout(espera);
    if (sondeo) clearInterval(sondeo);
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
