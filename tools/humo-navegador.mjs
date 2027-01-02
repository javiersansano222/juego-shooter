// Prueba de humo en navegador real: título, menú, campaña completa y dos
// pestañas compartiendo una sala local.
//   npm run humo   (con el dev server abierto)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const versionPaquete = JSON.parse(
  fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')
).version;

const CANDIDATOS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/microsoft-edge',
];

const navegador = CANDIDATOS.find((p) => fs.existsSync(p));
if (!navegador) {
  console.error('No se encontró Chrome ni Edge.');
  process.exit(1);
}

let fallos = 0;
function afirmar(cond, msg) {
  if (cond) console.log('  ok  ' + msg);
  else {
    fallos += 1;
    console.log('FALLO ' + msg);
  }
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: navegador,
  headless: true,
  args: ['--hide-scrollbars'],
});

try {
  const pagina = await browser.newPage();
  await pagina.setViewport({ width: 1280, height: 720 });
  const errores = [];
  pagina.on('pageerror', (e) => errores.push(String(e)));
  pagina.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });

  await pagina.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await pagina.waitForFunction('window.__listo === true', { timeout: 15000 });

  const portada = await pagina.evaluate(`({
    existe: !!document.getElementById('portada-iron-veil'),
    marca: document.querySelector('#portada-iron-veil .titulo-metal')?.childNodes[0]?.textContent.trim() ?? null,
  })`);
  afirmar(portada.existe && portada.marca === 'IRON VEIL', 'el juego arranca con la portada de IRON VEIL');
  await pagina.screenshot({ path: 'capturas/sesion-06-portada.png' });
  await pagina.evaluate(`document.querySelector('#portada-iron-veil button').click()`);
  await pagina.waitForFunction("!document.getElementById('portada-iron-veil')", { timeout: 3000, polling: 50 });
  // Deja que el operativo GLB se monte detrás del menú antes de la captura.
  await esperar(1100);

  const titulo = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    visible: !document.querySelector('.menu').classList.contains('oculto'),
    logo: document.querySelector('.menu-logo').textContent,
    boton: document.querySelector('.menu-jugar').textContent,
    version: juego.version,
    pie: document.querySelector('.menu-pie').textContent,
    versionMenu: document.querySelector('.menu-version')?.textContent ?? '',
  })`);
  afirmar(
    (titulo.pantalla === 'menu' || titulo.pantalla === 'titulo') && titulo.visible &&
      titulo.logo === 'IRON VEIL' && titulo.boton === 'Jugar',
    'la portada da paso al menú principal de IRON VEIL con el botón Jugar'
  );
  afirmar(
    titulo.version === versionPaquete && versionPaquete === '1.6.0' &&
      titulo.pie.includes('v1.6.0') && titulo.versionMenu.includes('v1.6.0'),
    `la versión de publicación coincide en paquete, API y menú (v${titulo.version})`
  );
  await pagina.screenshot({ path: 'capturas/sesion-06-titulo.png' });

  await pagina.evaluate(`document.querySelector('.menu-jugar').click()`);
  await esperar(150);
  const menuPrincipal = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    visible: !document.querySelector('.menu').classList.contains('oculto'),
    campana: document.querySelector('.menu-campana').textContent,
    multi: document.querySelector('.menu-multijugador').textContent,
  })`);
  afirmar(
    menuPrincipal.pantalla === 'menu' && menuPrincipal.visible &&
      menuPrincipal.campana === 'CAMPAÑA' && menuPrincipal.multi === 'MULTIJUGADOR',
    'Jugar abre el menú principal con Campaña y Multijugador'
  );
  const perfilMenu = await pagina.evaluate(`({
    perfil: juego.perfil,
    clases: document.querySelectorAll('.menu-clase').length,
    camos: document.querySelectorAll('.menu-camuflaje').length,
    activa: document.querySelector('.menu-clase.activa')?.dataset.clase ?? null,
    camoActiva: document.querySelector('.menu-camuflaje.activa')?.dataset.camuflaje ?? null,
    cenizaBloqueada: document.querySelector('.menu-camuflaje[data-camuflaje="ceniza"]').disabled,
    nivel: document.querySelector('.perfil-nivel').textContent,
  })`);
  afirmar(
    perfilMenu.clases === 3 && perfilMenu.camos === 10 &&
      perfilMenu.activa === 'asalto' && perfilMenu.camoActiva === 'chispa' &&
      perfilMenu.cenizaBloqueada && perfilMenu.nivel === 'NIVEL 1',
    'el menú muestra nivel, tres clases y diez camuflajes con Ceniza bloqueada'
  );
  const botonesVisibles = await pagina.evaluate(`({
    campana: (() => { const r = document.querySelector('.menu-campana').getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= 720; })(),
    multi: (() => { const r = document.querySelector('.menu-multijugador').getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= 720; })(),
  })`);
  afirmar(
    botonesVisibles.campana && botonesVisibles.multi,
    'CAMPAÑA y MULTIJUGADOR siguen visibles a 720 px con el panel de perfil'
  );
  const graficos = await pagina.evaluate(`({
    botones: [...document.querySelectorAll('.menu-grafico')].map((b) => b.dataset.calidad),
    activa: document.querySelector('.menu-grafico.activa')?.dataset.calidad ?? null,
    nota: document.querySelector('.menu-graficos-nota').textContent,
    visible: (() => { const r = document.querySelector('.menu-graficos').getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= 720; })(),
  })`);
  afirmar(
    graficos.botones.join(',') === 'baja,media,alta,auto' && graficos.activa === 'media' &&
      graficos.nota.includes('1K') && graficos.visible,
    'el menú ofrece calidad baja, media, alta y auto; media (texturas 1K) por defecto'
  );
  await pagina.evaluate(`document.querySelector('.menu-grafico[data-calidad="baja"]').click()`);
  await esperar(150);
  const calidadBaja = await pagina.evaluate(`({
    calidad: juego.calidadGrafica,
    activa: document.querySelector('.menu-grafico.activa')?.dataset.calidad ?? null,
    guardado: localStorage.getItem('vatio:graficos:v1'),
    preset: juego.presetGrafico,
  })`);
  afirmar(
    calidadBaja.calidad === 'baja' && calidadBaja.activa === 'baja' &&
      calidadBaja.guardado === 'baja' && calidadBaja.preset.texturas === '1k' &&
      calidadBaja.preset.smaa === false && calidadBaja.preset.bloom === false &&
      calidadBaja.preset.sombra === 1024,
    'calidad baja se aplica y persiste: 1K, sombras 1024, sin SMAA ni bloom'
  );
  await pagina.evaluate(`document.querySelector('.menu-grafico[data-calidad="media"]').click()`);
  await esperar(150);
  const calidadMedia = await pagina.evaluate(`({
    calidad: juego.calidadGrafica,
    guardado: localStorage.getItem('vatio:graficos:v1'),
    preset: juego.presetGrafico,
  })`);
  afirmar(
    calidadMedia.calidad === 'media' && calidadMedia.guardado === 'media' &&
      calidadMedia.preset.texturas === '1k' && calidadMedia.preset.smaa === true,
    'volver a calidad media restaura 1K, SMAA y bloom antes de jugar'
  );
  await pagina.evaluate(`document.querySelector('.menu-grafico[data-calidad="auto"]').click()`);
  await esperar(150);
  const calidadAuto = await pagina.evaluate(`({
    calidad: juego.calidadGrafica,
    activa: document.querySelector('.menu-grafico.activa')?.dataset.calidad ?? null,
    guardado: localStorage.getItem('vatio:graficos:v1'),
    preset: juego.presetGrafico,
  })`);
  afirmar(
    calidadAuto.calidad === 'auto' && calidadAuto.activa === 'auto' &&
      calidadAuto.guardado === 'auto' && calidadAuto.preset.texturas === '1k' &&
      calidadAuto.preset.adaptativo?.activo === true &&
      calidadAuto.preset.adaptativo?.nivel === 0 &&
      calidadAuto.preset.adaptativo?.escalon?.pixelRatio === 1,
    'calidad auto se activa y persiste con el escalón adaptativo inicial (media nativa)'
  );
  await pagina.evaluate(`document.querySelector('.menu-grafico[data-calidad="media"]').click()`);
  await esperar(150);
  await pagina.evaluate(`document.querySelector('.menu-clase[data-clase="pesada"]').click()`);
  await esperar(120);
  const pesada = await pagina.evaluate(`({
    clase: juego.perfil.clase,
    vidaMax: juego.jugador.vidaMax,
    activa: document.querySelector('.menu-clase.activa')?.dataset.clase,
    guardado: JSON.parse(localStorage.getItem('vatio:perfil:v1')).clase,
  })`);
  afirmar(
    pesada.clase === 'pesada' && pesada.vidaMax === 140 &&
      pesada.activa === 'pesada' && pesada.guardado === 'pesada',
    'elegir Pesada persiste la clase y ajusta la vida a 140'
  );
  await pagina.evaluate(`document.querySelector('.menu-clase[data-clase="asalto"]').click()`);
  await esperar(80);
  afirmar(await pagina.evaluate(`juego.perfil.clase === 'asalto'`), 'se puede volver a Asalto antes de la campaña');
  await pagina.screenshot({ path: 'capturas/sesion-06-menu.png' });

  // Sesión 7: ajustes y ayuda desde el menú principal.
  const extrasMenu = await pagina.evaluate(`({
    ajustes: !!document.querySelector('.menu-ajustes'),
    ayuda: !!document.querySelector('.menu-ayuda'),
    ajustesVisible: (() => { const r = document.querySelector('.menu-ajustes').getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= 720; })(),
    ayudaVisible: (() => { const r = document.querySelector('.menu-ayuda').getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= 720; })(),
  })`);
  afirmar(extrasMenu.ajustes && extrasMenu.ayuda && extrasMenu.ajustesVisible && extrasMenu.ayudaVisible,
    'el menú principal ofrece AJUSTES y AYUDA visibles a 720 px');
  await pagina.evaluate(`document.querySelector('.menu-ajustes').click()`);
  await esperar(220);
  const ajustesAbiertos = await pagina.evaluate(`({
    visible: juego.ajustesVisible,
    overlay: !document.getElementById('ajustes').classList.contains('oculto'),
    rangos: [...document.querySelectorAll('.cfg-rango')].map((e) => e.dataset.ajuste),
    checks: [...document.querySelectorAll('.cfg-check')].map((e) => e.dataset.ajuste),
    calidad: document.querySelector('.cfg-calidad.activa')?.dataset.calidad ?? null,
    titulo: document.querySelector('#ajustes h1').textContent,
  })`);
  afirmar(ajustesAbiertos.visible && ajustesAbiertos.overlay && ajustesAbiertos.titulo === 'AJUSTES' &&
    ['volumenMaestro', 'volumenMusica', 'volumenEfectos', 'sensibilidad', 'fov'].every((k) => ajustesAbiertos.rangos.includes(k)) &&
    ['musicaMenu', 'invertirY', 'sacudidaCamara'].every((k) => ajustesAbiertos.checks.includes(k)) &&
    ajustesAbiertos.calidad === 'media',
    'AJUSTES abre con volumen, música, efectos, sensibilidad, FOV, tres interruptores y calidad media');
  await pagina.screenshot({ path: 'capturas/sesion-07-ajustes.png' });
  await pagina.evaluate(`(() => {
    const rango = (clave, valor) => {
      const el = document.querySelector('.cfg-rango[data-ajuste="' + clave + '"]');
      el.value = String(valor);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rango('volumenMaestro', 35);
    rango('sensibilidad', 1.5);
    rango('fov', 90);
    document.querySelector('.cfg-check[data-ajuste="invertirY"]').click();
    document.querySelector('.cfg-calidad[data-calidad="baja"]').click();
  })()`);
  await esperar(180);
  const ajustesAplicados = await pagina.evaluate(`({
    ajustes: juego.ajustes,
    volumen: juego.audio.volumen,
    calidad: juego.calidadGrafica,
    activa: document.querySelector('.cfg-calidad.activa')?.dataset.calidad ?? null,
    valores: [...document.querySelectorAll('.cfg-valor')].map((e) => e.textContent),
    guardado: JSON.parse(localStorage.getItem('vatio:ajustes:v1') ?? 'null'),
  })`);
  afirmar(
    ajustesAplicados.ajustes.volumenMaestro === 35 && ajustesAplicados.ajustes.sensibilidad === 1.5 &&
      ajustesAplicados.ajustes.fov === 90 && ajustesAplicados.ajustes.invertirY === true &&
      Math.abs(ajustesAplicados.volumen.maestro - 0.35) < 0.001 &&
      ajustesAplicados.calidad === 'baja' && ajustesAplicados.activa === 'baja' &&
      ['35%', '1.50×', '90°'].every((v) => ajustesAplicados.valores.includes(v)) &&
      ajustesAplicados.guardado?.volumenMaestro === 35 && ajustesAplicados.guardado?.invertirY === true,
    'los ajustes se aplican en caliente y persisten: volumen 35%, sensibilidad 1.50×, FOV 90 y gráficos bajos'
  );
  await pagina.screenshot({ path: 'capturas/sesion-07-ajustes-cambiados.png' });
  await pagina.evaluate(`document.querySelector('.cfg-restablecer').click()`);
  await esperar(180);
  const ajustesReseteo = await pagina.evaluate(`({
    ajustes: juego.ajustes,
    defecto: juego.ajustesPorDefecto,
    volumen: juego.audio.volumen,
    calidad: juego.calidadGrafica,
    activa: document.querySelector('.cfg-calidad.activa')?.dataset.calidad ?? null,
    menuActiva: document.querySelector('.menu-grafico.activa')?.dataset.calidad ?? null,
    guardado: JSON.parse(localStorage.getItem('vatio:ajustes:v1') ?? 'null'),
  })`);
  afirmar(
    JSON.stringify(ajustesReseteo.ajustes) === JSON.stringify(ajustesReseteo.defecto) &&
      Math.abs(ajustesReseteo.volumen.maestro - 0.7) < 0.001 &&
      ajustesReseteo.calidad === 'media' && ajustesReseteo.activa === 'media' &&
      ajustesReseteo.menuActiva === 'media' && ajustesReseteo.guardado?.fov === 76,
    'RESTABLECER devuelve audio, controles, cámara y calidad a los valores por defecto'
  );
  await pagina.evaluate(`document.querySelector('.cfg-volver').click()`);
  await esperar(120);
  afirmar(await pagina.evaluate(`!juego.ajustesVisible && juego.menuVisible`),
    'VOLVER cierra ajustes y deja el menú principal intacto');
  await pagina.evaluate(`document.querySelector('.menu-ayuda').click()`);
  await esperar(220);
  const ayudaAbierta = await pagina.evaluate(`({
    visible: juego.ayudaVisible,
    overlay: !document.getElementById('ayuda').classList.contains('oculto'),
    titulo: document.querySelector('#ayuda h1').textContent,
    scroll: document.querySelector('.ayuda-panel').scrollTop,
    claves: document.querySelectorAll('.ayuda-teclas li').length,
    clases: document.querySelectorAll('.ayuda-clase').length,
    texto: document.querySelector('.ayuda-panel').textContent,
  })`);
  afirmar(
    ayudaAbierta.visible && ayudaAbierta.overlay && ayudaAbierta.titulo === 'AYUDA' &&
      ayudaAbierta.scroll === 0 && ayudaAbierta.claves >= 10 && ayudaAbierta.clases === 3 &&
      ayudaAbierta.texto.includes('WALL-RUN') && ayudaAbierta.texto.includes('CLASES JUGABLES') &&
      ayudaAbierta.texto.includes('DOBLE SALTO') && ayudaAbierta.texto.includes('MULTIJUGADOR'),
    'AYUDA muestra controles, movimiento, modos y las tres clases jugables'
  );
  await pagina.screenshot({ path: 'capturas/sesion-07-ayuda.png' });
  await pagina.keyboard.press('Escape');
  await esperar(120);
  afirmar(await pagina.evaluate(`!juego.ayudaVisible && juego.menuVisible`),
    'ESC cierra la ayuda y devuelve el foco al menú principal');

  await pagina.evaluate(`document.querySelector('.menu-campana').click()`);
  await esperar(200);
  const prologo = await pagina.evaluate(`({
    enPrologo: juego.enPrologo,
    pantalla: juego.pantalla,
    menuOculto: document.querySelector('.menu').classList.contains('oculto'),
    titulo: document.querySelector('.panel h1').textContent,
    boton: document.querySelector('.panel button').textContent,
  })`);
  afirmar(
    prologo.enPrologo && prologo.pantalla === 'prologo' && prologo.menuOculto &&
      prologo.titulo === 'Señal desconocida' && prologo.boton === 'Entrar en la ciudad',
    'Campaña abre el prólogo antes de la misión 1'
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-prologo.png' });

  await pagina.evaluate(`document.querySelector('.panel button').click()`);
  await esperar(200);
  const briefing1 = await pagina.evaluate(`({
    enPrologo: juego.enPrologo,
    indice: juego.misionActual,
    titulo: document.querySelector('.panel h1').textContent,
    oculto: document.querySelector('.panel').closest('.capa').classList.contains('oculto'),
  })`);
  afirmar(
    !briefing1.enPrologo && briefing1.indice === 0 && briefing1.titulo === 'La llegada' && !briefing1.oculto,
    'entrar en la ciudad abre el briefing de la misión 1'
  );
  const briefingFicha = await pagina.evaluate(`({
    datos: [...document.querySelectorAll('.panel-briefing .briefing-dato')].map((d) => ({
      etiqueta: d.querySelector('span').textContent,
      valor: d.querySelector('b').textContent,
    })),
    dotacion: document.querySelector('.panel-briefing .briefing-dotacion')?.textContent ?? '',
    consejo: document.querySelector('.panel-briefing .briefing-consejo')?.textContent ?? '',
    lineas: document.querySelectorAll('.panel-briefing .linea').length,
    empezar: document.querySelector('.panel-briefing button').textContent,
  })`);
  afirmar(
    briefingFicha.datos.length >= 3 &&
      briefingFicha.datos[0].etiqueta === 'OBJETIVO' &&
      briefingFicha.datos[0].valor === 'Alcanza el punto de acceso' &&
      briefingFicha.datos.some((d) => d.etiqueta === 'LUGAR' && d.valor.includes('CORREDOR DE ACCESO')) &&
      briefingFicha.datos.some((d) => d.etiqueta === 'MODALIDAD' && d.valor.includes('ACCESO')) &&
      briefingFicha.dotacion.includes('ASALTO') && briefingFicha.dotacion.includes('VK-7') &&
      briefingFicha.dotacion.includes('P-9') && briefingFicha.consejo.includes('CONSEJO DE CAMPO') &&
      briefingFicha.lineas === 0 && briefingFicha.empezar === 'Empezar',
    'el briefing de misión es un expediente con objetivo, lugar, modalidad, dotación y consejo de campo'
  );
  await pagina.screenshot({ path: 'capturas/sesion-07-briefing.png' });
  await pagina.evaluate(`document.querySelector('.panel button').click()`);
  await esperar(200);
  const entrada1 = await pagina.evaluate(`({
    activa: juego.entrada.activa,
    duracion: juego.entrada.duracion,
    visible: !document.getElementById('entrada').classList.contains('oculto'),
    titulo: document.querySelector('#entrada .titulo').textContent,
  })`);
  afirmar(
    entrada1.activa && entrada1.visible && entrada1.duracion >= 8 && entrada1.titulo === 'La llegada',
    'la misión 1 abre con la entrada cinematográfica'
  );
  await pagina.waitForFunction(
    "document.querySelector('#entrada .dialogo .texto').textContent.length > 20",
    { timeout: 5000, polling: 50 }
  );
  const subtitulo1 = await pagina.evaluate(`({
    texto: document.querySelector('#entrada .dialogo .texto').textContent,
    quien: document.querySelector('#entrada .dialogo .quien').textContent,
  })`);
  afirmar(
    subtitulo1.quien === 'NEXO' && subtitulo1.texto.length > 20,
    'la entrada presenta a NEXO y la transmisión de la misión'
  );
  await pagina.screenshot({ path: 'capturas/entrada-campana.png' });
  await pagina.evaluate('juego.saltarEntrada()');
  await esperar(120);

  // Ceremonia de despliegue de la misión 1: facción, cámara y control.
  const depInicio = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    tipo: juego.despliegue.tipo,
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    jugando: juego.jugando,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
    faccion: document.querySelector('.despliegue-faccion').textContent,
    tagline: document.querySelector('.despliegue-tagline').textContent,
    voz: juego.audio.vozActiva,
    clip: juego.audio.vozClip,
    duracion: juego.despliegue.duracion,
    datos: juego.despliegue.datos,
    inicio: juego.despliegue.inicio,
    camara: juego.camara,
  })`);
  afirmar(
    depInicio.activo && depInicio.tipo === 'campana' && depInicio.fase === 0 &&
      depInicio.bloqueado && !depInicio.jugando && !depInicio.hudVisible && depInicio.overlay &&
      depInicio.faccion.length > 0 && depInicio.tagline.length > 0 &&
      depInicio.voz && depInicio.clip === depInicio.datos.voiceClip &&
      depInicio.duracion >= 5 && depInicio.duracion <= 7,
    'misión 1: ceremonia con pantalla negra, facción, voz, HUD oculto y control bloqueado'
  );
  const camaraEnInicio = Math.hypot(
    depInicio.camara.x - depInicio.inicio.x,
    depInicio.camara.y - depInicio.inicio.y,
    depInicio.camara.z - depInicio.inicio.z
  );
  afirmar(camaraEnInicio < 0.5, 'la cámara arranca en cameraStartPoint');
  const zAntesDeploy = await pagina.evaluate('juego.estado.z');
  await pagina.keyboard.down('KeyW');
  await esperar(500);
  const zDuranteDeploy = await pagina.evaluate('juego.estado.z');
  await pagina.keyboard.up('KeyW');
  afirmar(Math.abs(zDuranteDeploy - zAntesDeploy) < 0.05, 'el input está bloqueado durante la intro');
  const depCamara = await pagina.evaluate(`new Promise((resolve) => {
    const revisar = () => {
      const d = juego.despliegue;
      const c = juego.camara;
      const i = d.inicio;
      const movida = i ? Math.hypot(c.x - i.x, c.y - i.y, c.z - i.z) : 0;
      if (d.activo && d.fase === 1 && d.tiempo > 2.8 && movida > 0.2) {
        resolve({
          fase: d.fase,
          bloqueado: juego.controlesBloqueados,
          overlayVisible: !document.getElementById('despliegue').classList.contains('oculto'),
          camara: c,
          inicio: i,
        });
        return;
      }
      if (!d.activo || (d.activo && d.fase === 2)) {
        resolve({
          fase: d.fase,
          bloqueado: juego.controlesBloqueados,
          overlayVisible: !document.getElementById('despliegue').classList.contains('oculto'),
          camara: c,
          inicio: i,
        });
        return;
      }
      requestAnimationFrame(revisar);
    };
    revisar();
  })`);
  const movioCamara = Math.hypot(
    depCamara.camara.x - depCamara.inicio.x,
    depCamara.camara.y - depCamara.inicio.y,
    depCamara.camara.z - depCamara.inicio.z
  );
  afirmar(
    depCamara.fase === 1 && depCamara.bloqueado && depCamara.overlayVisible && movioCamara > 0.2,
    'la fase de cámara aclara la pantalla y mueve la cámara hacia la aparición'
  );
  await pagina.waitForFunction('juego.despliegue.activo && juego.despliegue.fase === 2', { timeout: 4000, polling: 100 });
  const depControl = await pagina.evaluate(`({
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    jugando: juego.jugando,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  const enAparicion = await pagina.evaluate(`(() => {
    const e = juego.estado;
    const c = juego.camara;
    return Math.hypot(c.x - e.x, c.z - e.z) < 0.1 && Math.abs(c.y - (e.y + 1.52)) < 0.2;
  })()`);
  afirmar(
    depControl.fase === 2 && !depControl.bloqueado && depControl.jugando &&
      depControl.hudVisible && !depControl.overlay && enAparicion,
    'la fase de control muestra el HUD, libera el input y la cámara ya está en la aparición'
  );
  const zControl = await pagina.evaluate('juego.estado.z');
  await pagina.keyboard.down('KeyW');
  const movioControl = await pagina
    .waitForFunction(`juego.estado.z < ${zControl} - 0.2`, { timeout: 2500, polling: 50 })
    .then(() => true)
    .catch(() => false);
  await pagina.keyboard.up('KeyW');
  afirmar(movioControl, 'el jugador puede moverse en la fase de control');
  await pagina.waitForFunction('!juego.despliegue.activo', { timeout: 4000, polling: 100 });
  const depFin = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  afirmar(
    !depFin.activo && !depFin.bloqueado && depFin.hudVisible && !depFin.overlay,
    'la ceremonia termina sin dejar input bloqueado ni overlay'
  );
  await pagina.evaluate('juego.saltarA(0, 0.02, 18)');
  await esperar(300);

  // Q desliza, los gestos sacan el avatar y el clic derecho apunta.
  await pagina.keyboard.down('KeyW');
  await pagina.waitForFunction('juego.estado.enSuelo && Math.hypot(juego.estado.vx, juego.estado.vz) > 5.5', { timeout: 2500, polling: 50 });
  await pagina.keyboard.down('KeyQ');
  const deslizando = await pagina
    .waitForFunction('juego.estado.deslizando === true', { timeout: 2000, polling: 50 })
    .then(() => true)
    .catch(() => false);
  await pagina.keyboard.up('KeyQ');
  await pagina.keyboard.up('KeyW');
  afirmar(deslizando, 'Q inicia el slide mientras hay velocidad');
  await pagina.evaluate('juego.saltarA(0, 0.5, 18)');
  await esperar(150);

  await pagina.keyboard.press('Digit1');
  await esperar(180);
  const gesto = await pagina.evaluate(`({
    emote: juego.emote,
    avatar: juego.avatarVisible,
    cartel: document.querySelector('#hud-emote').classList.contains('visible'),
  })`);
  afirmar(
    gesto.emote === 'saludar' && gesto.avatar && gesto.cartel,
    'la tecla 1 activa el saludo con avatar y cartel en tercera persona'
  );
  await pagina.screenshot({ path: 'capturas/visual-emote.png' });
  await pagina.keyboard.press('Digit1');
  await esperar(120);
  afirmar(await pagina.evaluate('juego.emote === null && juego.avatarVisible === false'), 'el gesto se cancela');

  await pagina.mouse.click(640, 360);
  await esperar(250);
  if (await pagina.evaluate('document.pointerLockElement !== null')) {
    const fovAntes = await pagina.evaluate('juego.fov');
    await pagina.mouse.down({ button: 'right' });
    await esperar(600);
    const mirando = await pagina.evaluate(`({
      apuntando: juego.apuntando,
      fov: juego.fov,
      clase: document.querySelector('#cruceta').classList.contains('mira'),
    })`);
    await pagina.screenshot({ path: 'capturas/visual-mira.png' });
    await pagina.mouse.up({ button: 'right' });
    afirmar(mirando.apuntando, 'el clic derecho activa la mira');
    afirmar(mirando.fov < fovAntes - 5, 'la mira acerca la cámara');
    afirmar(mirando.clase, 'la retícula cambia al apuntar');
    await pagina.evaluate('document.exitPointerLock()');
    await esperar(160);
  } else {
    console.log('  --  pointer lock no disponible en headless; se omite la prueba de mira');
  }

  // Sesión 7: salir del pointer lock (o el botón de pausa) congela la campaña
  // y abre el estado de pausa con ajustes y ayuda anidados.
  const pausaPorRaton = await pagina.evaluate('juego.enPausa');
  if (!pausaPorRaton) {
    await pagina.evaluate('juego.pausar()');
    await esperar(120);
  }
  const pausaInicio = await pagina.evaluate(`({
    enPausa: juego.enPausa,
    pantalla: juego.pantalla,
    jugando: juego.jugando,
    overlay: juego.pausaVisible,
    visible: !document.getElementById('pausa').classList.contains('oculto'),
    titulo: document.querySelector('.pausa-contexto').textContent,
    bloqueado: juego.controlesBloqueados,
    tiempo: juego.mision.tiempo,
  })`);
  afirmar(
    pausaInicio.enPausa && pausaInicio.pantalla === 'pausa' && !pausaInicio.jugando &&
      pausaInicio.overlay && pausaInicio.visible && pausaInicio.titulo.includes('MISIÓN 1') &&
      pausaInicio.bloqueado && (pausaPorRaton || pausaInicio.enPausa),
    `salir del ratón o pulsar pausa congela la campaña y muestra el menú de pausa${pausaPorRaton ? ' (automático al soltar el pointer lock)' : ''}`
  );
  await esperar(350);
  const tiempoPausado = await pagina.evaluate('juego.mision.tiempo');
  afirmar(Math.abs(tiempoPausado - pausaInicio.tiempo) < 0.002, 'la pausa congela el tiempo de la misión');
  await pagina.screenshot({ path: 'capturas/sesion-07-pausa.png' });
  await pagina.evaluate(`document.querySelector('.pausa-ajustes').click()`);
  await esperar(160);
  afirmar(await pagina.evaluate(`juego.ajustesVisible && juego.enPausa && juego.pausaVisible && juego.pantalla === 'pausa'`),
    'la pausa abre ajustes sin reanudar la partida');
  await pagina.keyboard.press('Escape');
  await esperar(120);
  afirmar(await pagina.evaluate(`!juego.ajustesVisible && juego.enPausa && juego.pausaVisible`),
    'ESC cierra ajustes y vuelve a la pausa');
  await pagina.evaluate(`document.querySelector('.pausa-ayuda').click()`);
  await esperar(160);
  afirmar(await pagina.evaluate(`juego.ayudaVisible && juego.enPausa && !juego.ajustesVisible`),
    'la pausa abre la ayuda sin reanudar la partida');
  await pagina.keyboard.press('Escape');
  await esperar(120);
  afirmar(await pagina.evaluate(`!juego.ayudaVisible && juego.enPausa && juego.pausaVisible`),
    'ESC cierra la ayuda y devuelve a la pausa');
  await pagina.evaluate(`document.querySelector('.pausa-reanudar').click()`);
  await esperar(220);
  const trasReanudar = await pagina.evaluate(`({
    enPausa: juego.enPausa,
    pantalla: juego.pantalla,
    jugando: juego.jugando,
    hudVisible: juego.hudVisible,
    pausaVisible: juego.pausaVisible,
    bloqueado: juego.controlesBloqueados,
  })`);
  afirmar(
    !trasReanudar.enPausa && trasReanudar.pantalla === 'mision' && trasReanudar.jugando &&
      trasReanudar.hudVisible && !trasReanudar.pausaVisible && !trasReanudar.bloqueado,
    'REANUDAR devuelve el control y el HUD a la misión'
  );
  await pagina.evaluate('juego.saltarA(0, 0.5, 18)');
  await pagina.waitForFunction('juego.estado.enSuelo && juego.estado.y < 0.1', { timeout: 2500, polling: 50 });

  const z0 = await pagina.evaluate('juego.estado.z');
  await pagina.keyboard.down('KeyW');
  const avanzando = await pagina
    .waitForFunction(`juego.estado.z < ${z0} - 1`, { timeout: 3000, polling: 50 })
    .then(() => true)
    .catch(() => false);
  await pagina.keyboard.up('KeyW');
  const z1 = await pagina.evaluate('juego.estado.z');
  afirmar(avanzando, `W avanza hacia delante (z ${z0.toFixed(1)} → ${z1.toFixed(1)})`);

  await pagina.waitForFunction('juego.estado.enSuelo', { timeout: 2000, polling: 50 });
  await pagina.keyboard.press('Space');
  const enAire = await pagina
    .waitForFunction('juego.estado.y > 0.3 || juego.estado.vy > 0', { timeout: 2500, polling: 50 })
    .then(() => true)
    .catch(() => false);
  afirmar(enAire, 'Espacio salta');

  await pagina.evaluate('juego.saltarA(0, 12, -37)');
  await esperar(250);
  const completa = await pagina.evaluate('juego.mision.completa');
  afirmar(completa, 'entrar en la zona de recarga completa la misión');
  await pagina.screenshot({ path: 'capturas/sesion-02-completada.png' });

  const resultado1 = await pagina.evaluate(`({
    visible: !document.querySelector('.resultado').classList.contains('oculto'),
    titulo: document.querySelector('.resultado h1').textContent,
    boton: document.querySelector('.resultado button').textContent,
    progreso: document.querySelector('.resultado .desbloqueos').textContent,
    progresoOculto: document.querySelector('.resultado .desbloqueos').classList.contains('oculto'),
    xp: juego.perfil.xp,
    cenizaDesbloqueada: !document.querySelector('.menu-camuflaje[data-camuflaje="ceniza"]').disabled,
  })`);
  afirmar(
    resultado1.visible && resultado1.titulo === 'Misión completada' && resultado1.boton === 'Siguiente misión',
    'la misión 1 muestra el resultado con el botón Siguiente misión'
  );
  afirmar(
    !resultado1.progresoOculto && resultado1.xp >= 100 &&
      resultado1.progreso.includes('PROGRESO') &&
      resultado1.progreso.includes('¡SUBISTE DE NIVEL!') &&
      resultado1.progreso.toLowerCase().includes('ceniza') && resultado1.cenizaDesbloqueada,
    'completar la misión 1 da XP, sube a nivel 2 y desbloquea el camuflaje Ceniza'
  );
  await pagina.evaluate(`document.querySelector('.resultado button').click()`);
  await esperar(200);
  const briefing2 = await pagina.evaluate(`({
    indice: juego.misionActual,
    titulo: document.querySelector('.panel h1').textContent,
    oculto: document.querySelector('.panel').closest('.capa').classList.contains('oculto'),
  })`);
  afirmar(
    briefing2.indice === 1 && briefing2.titulo === 'Prueba de acceso' && !briefing2.oculto,
    'el botón Siguiente misión abre el briefing de la misión 2'
  );

  // Misión 2: entrada cinematográfica, ceremonia y combate.
  await pagina.evaluate(`document.querySelector('.panel button').click()`);
  await esperar(120);
  const entrada2 = await pagina.evaluate(`({
    activa: juego.entrada.activa,
    rival: document.querySelector('#entrada .ficha.rival b').textContent,
  })`);
  afirmar(
    entrada2.activa && entrada2.rival === 'UNIDAD DE PRUEBA',
    'la entrada de la misión 2 presenta a la unidad rival'
  );
  await pagina.evaluate('juego.saltarEntrada()');
  await esperar(100);
  const dep2 = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  afirmar(
    dep2.activo && dep2.fase === 0 && dep2.bloqueado && !dep2.hudVisible && dep2.overlay,
    'la ceremonia se repite en la misión 2 sin restos de la anterior'
  );
  await pagina.evaluate('juego.saltarDespliegue()');
  await esperar(200);
  const dep2Fin = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  afirmar(
    !dep2Fin.activo && !dep2Fin.bloqueado && dep2Fin.hudVisible && !dep2Fin.overlay,
    'saltar la ceremonia deja el HUD y el control listos para la misión 2'
  );
  await pagina.screenshot({ path: 'capturas/sesion-03-combate.png' });

  // Arsenal: cambio de arma, disparo con la secundaria y recarga animada.
  const arsenalInicial = await pagina.evaluate(`(() => ({
    arma: juego.armaActual.id,
    visual: juego.armaVisual,
    ranura: juego.ranuraActiva,
    municion: juego.municion.enCargador,
    capacidad: juego.municion.capacidad,
    nombreHud: document.querySelector('#hud-arma .arma-nombre').textContent,
  }))()`);
  afirmar(
    arsenalInicial.arma === 'vk7' &&
      arsenalInicial.visual === 'vk7' &&
      arsenalInicial.ranura === 'primaria' &&
      arsenalInicial.municion === 30 &&
      arsenalInicial.capacidad === 30 &&
      arsenalInicial.nombreHud === 'FUSIL VK-7',
    `la partida arranca con la primaria de asalto y su munición (${JSON.stringify(arsenalInicial)})`
  );
  await pagina.evaluate('juego.cambiarArma()');
  await esperar(120);
  const arsenalCambio = await pagina.evaluate(`(() => ({
    arma: juego.armaActual.id,
    visual: juego.armaVisual,
    ranura: juego.ranuraActiva,
    municion: juego.municion.enCargador,
    espera: juego.enfriamientoDisparo,
    nombreHud: document.querySelector('#hud-arma .arma-nombre').textContent,
    otraHud: document.querySelector('#hud-arma .arma-otra').textContent,
  }))()`);
  afirmar(
    arsenalCambio.arma === 'k9' &&
      arsenalCambio.visual === 'k9' &&
      arsenalCambio.ranura === 'secundaria' &&
      arsenalCambio.municion === 15 &&
      arsenalCambio.espera > 0 &&
      arsenalCambio.nombreHud === 'P-9 CÓNDOR' &&
      arsenalCambio.otraHud.includes('VK-7'),
    `cambiar arma equipa la secundaria P-9 con su munición y su HUD (${JSON.stringify(arsenalCambio)})`
  );
  await pagina.evaluate(`(() => {
    const e = juego.estado;
    juego.saltarA(e.x, e.y, e.z, 0, 1.1);
  })()`);
  await pagina.waitForFunction('juego.enfriamientoDisparo <= 0', { timeout: 3000, polling: 50 });
  await pagina.evaluate('juego.disparar()');
  await esperar(80);
  const trasDisparo = await pagina.evaluate(`({
    municion: juego.municion.enCargador,
    enfriamiento: juego.enfriamientoDisparo,
    hud: document.querySelector('#hud-arma .arma-cargador').textContent,
  })`);
  afirmar(
    trasDisparo.municion === 14 && trasDisparo.enfriamiento > 0 && trasDisparo.hud === '14',
    `disparar con la P-9 gasta una bala y fija el enfriamiento (${JSON.stringify(trasDisparo)})`
  );
  await pagina.waitForFunction('juego.enfriamientoDisparo <= 0', { timeout: 3000, polling: 50 });
  await pagina.evaluate('juego.recargar()');
  await esperar(350);
  const enRecarga = await pagina.evaluate(`({
    recargando: juego.recargando,
    progreso: juego.progresoRecarga,
    hud: document.getElementById('hud-arma').classList.contains('recargando'),
  })`);
  afirmar(
    enRecarga.recargando && enRecarga.progreso > 0 && enRecarga.progreso < 1 && enRecarga.hud,
    `la recarga avanza con barra en el HUD (${JSON.stringify(enRecarga)})`
  );
  await pagina.waitForFunction(
    `!juego.recargando && !document.getElementById('hud-arma').classList.contains('recargando')`,
    { timeout: 4000, polling: 50 }
  );
  const trasRecarga = await pagina.evaluate(`(() => ({
    municion: juego.municion.enCargador,
    recargando: juego.recargando,
    hud: document.getElementById('hud-arma').classList.contains('recargando'),
    cifra: document.querySelector('#hud-arma .arma-cargador').textContent,
  }))()`);
  afirmar(
    trasRecarga.municion === 15 && !trasRecarga.recargando && !trasRecarga.hud && trasRecarga.cifra === '15',
    `al terminar la recarga el cargador vuelve a estar lleno (${JSON.stringify(trasRecarga)})`
  );
  await pagina.evaluate('juego.cambiarArma()');
  await esperar(120);
  const vueltaArsenal = await pagina.evaluate(`({
    arma: juego.armaActual.id,
    visual: juego.armaVisual,
    ranura: juego.ranuraActiva,
    municion: juego.municion.enCargador,
  })`);
  afirmar(
    vueltaArsenal.arma === 'vk7' &&
      vueltaArsenal.visual === 'vk7' &&
      vueltaArsenal.ranura === 'primaria' &&
      vueltaArsenal.municion === 30,
    `volver a la primaria conserva su cargador lleno (${JSON.stringify(vueltaArsenal)})`
  );

  const solapes = await pagina.evaluate(`(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el || el.hidden || el.classList.contains('oculto') || getComputedStyle(el).display === 'none') return null;
      const b = el.getBoundingClientRect();
      return { x: b.left, y: b.top, r: b.right, b: b.bottom };
    };
    const cruza = (a, b) => !!a && !!b && a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y;
    const arma = rect('#hud-arma');
    const vida = rect('#hud-vida');
    const hab = rect('#habilidad-mov');
    const pistas = rect('#hud-pistas');
    return {
      armaVida: cruza(arma, vida),
      armaHab: cruza(arma, hab),
      armaPistas: cruza(arma, pistas),
      vidaPistas: cruza(vida, pistas),
      habPistas: cruza(hab, pistas),
    };
  })()`);
  afirmar(
    !solapes.armaVida && !solapes.armaHab && !solapes.armaPistas && !solapes.vidaPistas && !solapes.habPistas,
    `el panel de arma no se solapa con vida, habilidad ni pistas (${JSON.stringify(solapes)})`
  );

  // Personajes: al disparar se mueven brazos, manos y fusil, y el fusil está visible.
  const animDisparo = await pagina.evaluate(`(async () => {
    const mod = await import('/src/render/personaje.js');
    const g = mod.crearPersonaje({ arma: true });
    for (let i = 0; i < 100 && !g.userData.glb?.fusil; i++) await new Promise((r) => setTimeout(r, 50));
    const u = g.userData;
    if (!u.glb || !u.glb.fusil) return { glb: false };
    mod.animarPersonaje(g, 0.016, 0, null);
    const snap = () => ({
      brazos: ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'].map((n) =>
        u.glb.huesos[n].quaternion.toArray().map((v) => +v.toFixed(4)).join(',')
      ),
      fusil: {
        pos: u.glb.fusil.position.toArray(),
        quat: u.glb.fusil.quaternion.toArray(),
        visible: u.glb.fusil.visible,
      },
    });
    const reposo = snap();
    mod.dispararPersonaje(g);
    mod.animarPersonaje(g, 0.016, 0, null);
    const disparo = snap();
    // La pose encarada al hombro dura 1,15 s: se espera a que vuelva al reposo.
    for (let i = 0; i < 140; i++) mod.animarPersonaje(g, 0.016, 0, null);
    const final = snap();
    const mag = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    return {
      glb: true,
      visible: disparo.fusil.visible,
      brazos: reposo.brazos.filter((v, i) => v !== disparo.brazos[i]).length,
      fusilPos: mag(reposo.fusil.pos, disparo.fusil.pos),
      fusilQuat: mag(reposo.fusil.quat, disparo.fusil.quat),
      vuelve: mag(reposo.fusil.pos, final.fusil.pos),
    };
  })()`);
  afirmar(
    animDisparo.glb && animDisparo.visible && animDisparo.brazos === 6 && animDisparo.fusilPos > 0.02 &&
      animDisparo.fusilQuat > 0.02 && animDisparo.vuelve < 1e-6,
    `al disparar el personaje mueve brazos y manos, muestra el fusil y retrocede (${JSON.stringify(animDisparo)})`
  );

  // Para probar el disparo, el jugador no muere y el bot casi no acierta.
  await pagina.evaluate(`
    juego.jugador.vida = 100000;
    juego.jugador.vidaMax = 100000;
    juego.bots[0].error = 0.4;
  `);
  for (let i = 0; i < 20; i++) {
    await pagina.evaluate(`(() => {
      const b = juego.bots[0];
      const e = juego.estado;
      const dx = b.estado.x - e.x;
      const dz = b.estado.z - e.z;
      const dist = Math.hypot(dx, dz);
      const tViaje = dist / 58;
      // adelantar la puntería: el bot se mueve mientras la bala viaja
      const px = b.estado.x + (b.estado.vx || 0) * tViaje;
      const pz = b.estado.z + (b.estado.vz || 0) * tViaje;
      const py = b.estado.y + 0.9 + (b.estado.vy || 0) * tViaje * 0.5;
      const yaw = Math.atan2(-(px - e.x), -(pz - e.z));
      const pitch = Math.atan2(py - (e.y + 1.52), Math.max(0.1, dist));
      juego.saltarA(e.x, e.y, e.z, yaw, pitch);
      juego.disparar();
    })()`);
    await esperar(150);
  }
  await esperar(300);
  const info = await pagina.evaluate('({ vida: juego.bots[0].vida, vivo: juego.bots[0].vivo, tiempo: juego.mision.tiempo })');
  const botFuera = await pagina.evaluate('!juego.bots[0].vivo || juego.mision.completa');
  afirmar(botFuera, `disparar al bot de la misión 2 lo elimina (vida ${info.vida}, vivo ${info.vivo})`);
  await pagina.screenshot({ path: 'capturas/sesion-03-completada.png' });

  const resultado2 = await pagina.evaluate(`({
    visible: !document.querySelector('.resultado').classList.contains('oculto'),
    titulo: document.querySelector('.resultado h1').textContent,
    boton: document.querySelector('.resultado button').textContent,
  })`);
  afirmar(
    resultado2.visible && resultado2.titulo === 'Misión completada' && resultado2.boton === 'Siguiente misión',
    'la misión 2 encadena con el botón Siguiente misión'
  );
  await pagina.evaluate(`document.querySelector('.resultado button').click()`);
  await esperar(200);
  const briefing3 = await pagina.evaluate(`({
    indice: juego.misionActual,
    titulo: document.querySelector('.panel h1').textContent,
    oculto: document.querySelector('.panel').closest('.capa').classList.contains('oculto'),
  })`);
  afirmar(
    briefing3.indice === 2 && briefing3.titulo === 'La advertencia' && !briefing3.oculto,
    'el botón Siguiente misión abre el briefing de la misión 3'
  );

  // Misión 3: se saltan entrada y ceremonia, y se acelera el reloj.
  await pagina.evaluate(`document.querySelector('.panel button').click()`);
  await esperar(120);
  await pagina.evaluate('juego.saltarEntrada(); juego.saltarDespliegue()');
  await esperar(200);
  await pagina.evaluate('juego.mision.tiempo = 44.99');
  await esperar(250);
  const resultado3 = await pagina.evaluate(`({
    completa: juego.mision.completa && juego.mision.ganada,
    titulo: document.querySelector('.resultado h1').textContent,
  })`);
  afirmar(
    resultado3.completa && resultado3.titulo === 'Misión completada',
    'la misión 3 se completa al llegar a los 45 s'
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-m3-completada.png' });
  await pagina.evaluate(`document.querySelector('.resultado button').click()`);
  await esperar(200);
  const briefing4 = await pagina.evaluate(`({
    indice: juego.misionActual,
    titulo: document.querySelector('.panel h1').textContent,
    oculto: document.querySelector('.panel').closest('.capa').classList.contains('oculto'),
  })`);
  afirmar(
    briefing4.indice === 3 && briefing4.titulo === 'El archivo' && !briefing4.oculto,
    'el botón Siguiente misión abre el briefing del torneo'
  );

  // --- Torneo: entrada, ceremonia, cuenta atrás, marcador y victoria a 10 ---
  await pagina.evaluate(`document.querySelector('.panel button').click()`);
  await esperar(140);
  const entrada4 = await pagina.evaluate('juego.entrada');
  afirmar(
    entrada4.activa && entrada4.duracion >= 8,
    'la entrada del torneo se reproduce antes de la cuenta atrás'
  );
  await pagina.evaluate('juego.saltarEntrada()');
  await esperar(80);
  const dep4 = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
  })`);
  afirmar(
    dep4.activo && dep4.fase === 0 && dep4.bloqueado && !dep4.hudVisible,
    'la ceremonia también cubre el inicio del torneo'
  );
  await pagina.evaluate('juego.saltarDespliegue()');
  await esperar(120);
  const cuenta = await pagina.evaluate(`({
    texto: document.getElementById('cuenta').textContent,
    visible: !document.getElementById('cuenta').classList.contains('oculto'),
  })`);
  afirmar(
    cuenta.visible && ['2', '1'].includes(cuenta.texto),
    `la cuenta atrás aparece antes del torneo (${cuenta.texto})`
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-cuenta.png' });
  await pagina.evaluate('juego.saltarCuentaAtras()');
  await esperar(200);

  const torneo = await pagina.evaluate(`({
    tipo: juego.mision.tipo,
    rival: juego.mision.puntosRival,
    limite: juego.mision.limite,
    marcador: !document.getElementById('hud-marcador').classList.contains('oculto'),
  })`);
  afirmar(
    torneo.tipo === 'puntos' && torneo.limite === 10 && torneo.rival === 0 && torneo.marcador,
    'misión 4: torneo a 10, rival a 0 y marcador visible'
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-torneo.png' });

  await pagina.evaluate('juego.anotarPuntos(9); juego.anotarRival(4)');
  await esperar(200);
  const enCurso = await pagina.evaluate('!juego.mision.completa && juego.mision.puntosJugador === 9');
  afirmar(enCurso, 'el marcador suma sin terminar antes de tiempo');
  await pagina.evaluate('juego.anotarPuntos(1)');
  await esperar(350);
  const ganoTorneo = await pagina.evaluate('juego.mision.completa && juego.mision.ganada');
  afirmar(ganoTorneo, 'la décima baja gana el torneo');
  await pagina.screenshot({ path: 'capturas/sesion-04-victoria.png' });

  // --- Derrota: el rival llega a 10 y la pantalla ofrece reintentar ---
  await pagina.evaluate('juego.irAMision(3); juego.saltarCuentaAtras(); juego.anotarRival(10)');
  await esperar(500);
  const derrota = await pagina.evaluate(`({
    completa: juego.mision.completa && !juego.mision.ganada,
    titulo: document.querySelector('.resultado h1').textContent,
    boton: document.querySelector('.resultado button').textContent,
  })`);
  afirmar(
    derrota.completa && derrota.titulo === 'Derrota' && derrota.boton === 'Reintentar',
    'si el rival llega a 10 se muestra la derrota con reintento'
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-derrota.png' });

  // --- La final: 0-3, luces bajas y epílogo ---
  await pagina.evaluate('juego.irAMision(4)');
  await esperar(600);
  const final = await pagina.evaluate(`({
    rival: juego.mision.puntosRival,
    limite: juego.mision.limite,
    luces: juego.lucesBajas,
  })`);
  afirmar(
    final.rival === 3 && final.limite === 15 && final.luces,
    'misión 5: el rival empieza con 3, se juega a 15 y con luces bajas'
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-final.png' });

  // Ejecución cuerpo a cuerpo: el bot queda a tiro de F y sentenciado.
  await pagina.evaluate(`(() => {
    const e = juego.estado;
    const b = juego.bots[0];
    b.estado.x = e.x; b.estado.y = e.y; b.estado.z = e.z - 1.3;
    b.estado.yaw = 0; b.estado.vx = 0; b.estado.vz = 0;
    b.vida = Math.min(b.vida, 40); b.vidaMax = 140;
    juego.jugador.vida = 100000; juego.jugador.vidaMax = 100000;
    juego.saltarA(e.x, e.y, e.z, 0, 0);
    juego.ejecutar();
  })()`);
  await esperar(180);
  const ejecInicio = await pagina.evaluate(`({
    activa: juego.ejecucionActiva,
    tipo: juego.ejecucionTipo,
    victima: juego.ejecucionVictima,
    cartel: document.getElementById('hud-ejecucion').classList.contains('visible'),
  })`);
  afirmar(
    ejecInicio.activa && ejecInicio.tipo === 'campana' && ejecInicio.victima === 'bot0' && ejecInicio.cartel,
    `la tecla F inicia una ejecución estilo Titanfall con cartel y cámara (${JSON.stringify(ejecInicio)})`
  );
  await pagina.screenshot({ path: 'capturas/sesion-13-ejecucion.png' });
  await esperar(1750);
  const ejecFin = await pagina.evaluate(`({
    activa: juego.ejecucionActiva,
    vivo: juego.bots[0].vivo,
    vida: juego.bots[0].vida,
    bajas: juego.mision.bajas,
  })`);
  afirmar(
    !ejecFin.activa && ejecFin.vivo === false && ejecFin.vida === 0 && ejecFin.bajas >= 1,
    `la ejecución remata al bot y suma la baja (${JSON.stringify(ejecFin)})`
  );

  await pagina.evaluate('juego.anotarPuntos(15)');
  await esperar(400);
  const epilogo = await pagina.evaluate(`({
    completa: juego.mision.completa && juego.mision.ganada,
    titulo: document.querySelector('.resultado h1').textContent,
    visible: !document.querySelector('.resultado').classList.contains('oculto'),
  })`);
  afirmar(
    epilogo.completa && epilogo.visible && epilogo.titulo === 'Identidad recuperada',
    'ganar la final muestra el epílogo'
  );
  await pagina.screenshot({ path: 'capturas/sesion-04-epilogo.png' });

  await pagina.evaluate(`document.querySelector('.resultado button').click()`);
  await esperar(300);
  const vuelta = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    visible: !document.querySelector('.menu').classList.contains('oculto'),
    boton: document.querySelector('.menu-campana').textContent,
  })`);
  afirmar(
    vuelta.pantalla === 'menu' && vuelta.visible && vuelta.boton === 'CAMPAÑA',
    'el botón Volver al menú regresa al menú principal'
  );

  // --- Multijugador II: vestíbulo, inicio del host, partida y ranking ---
  const paginaB = await browser.newPage();
  await paginaB.setViewport({ width: 1280, height: 720 });
  const erroresB = [];
  paginaB.on('pageerror', (e) => erroresB.push(String(e)));
  paginaB.on('console', (m) => {
    if (m.type() === 'error') erroresB.push(m.text());
  });
  await paginaB.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle0', timeout: 30000 });
  await paginaB.waitForFunction('window.__listo === true', { timeout: 15000 });
  await paginaB.evaluate(`document.querySelector('#portada-iron-veil button')?.click()`);
  await paginaB.waitForFunction("!document.getElementById('portada-iron-veil')", { timeout: 3000, polling: 50 });

  await pagina.evaluate(`document.querySelector('.menu-multijugador').click()`);
  await esperar(150);
  const multi = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    visible: !document.querySelector('.menu').classList.contains('oculto'),
    crear: !!document.querySelector('.menu-crear'),
    unirse: !!document.querySelector('.menu-unirse'),
    ranking: !!document.querySelector('.menu-ranking-lista'),
  })`);
  afirmar(
    multi.pantalla === 'multijugador' && multi.visible && multi.crear && multi.unirse && multi.ranking,
    'Multijugador ofrece crear sala, unirse con código y ranking local'
  );
  await pagina.screenshot({ path: 'capturas/sesion-06-multijugador.png' });

  await pagina.evaluate(`document.querySelector('.menu-crear').click()`);
  await esperar(400);
  const creada = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    enSala: juego.enSala,
    codigo: juego.codigoSala,
    jugadores: document.querySelectorAll('.menu-lista li').length,
    grande: document.querySelector('.menu-codigo-grande').textContent,
  })`);
  afirmar(
    creada.pantalla === 'sala' && creada.enSala && /^[A-Z]{4}$/.test(creada.codigo) &&
      creada.jugadores === 1 && creada.grande === creada.codigo,
    `crear sala genera un código de 4 letras (${creada.codigo}) y muestra el vestíbulo`
  );
  const codigo = creada.codigo;

  await paginaB.evaluate(`document.querySelector('.menu-jugar').click()`);
  await esperar(100);
  await paginaB.evaluate(`document.querySelector('.menu-multijugador').click()`);
  await esperar(100);
  await paginaB.type('.menu-codigo', codigo);
  await paginaB.evaluate(`document.querySelector('.menu-unirse').click()`);
  await esperar(500);
  const unida = await paginaB.evaluate(`({
    pantalla: juego.pantalla,
    enSala: juego.enSala,
    codigo: juego.codigoSala,
    jugadores: juego.jugadoresRed.length,
    lista: document.querySelectorAll('.menu-lista li').length,
    anfitrion: juego.anfitrionRed,
  })`);
  const enA = await pagina.evaluate(`({
    jugadores: juego.jugadoresRed.length,
    lista: document.querySelectorAll('.menu-lista li').length,
  })`);
  afirmar(
    unida.pantalla === 'sala' && unida.enSala && unida.codigo === codigo &&
      unida.jugadores === 1 && unida.lista === 2 && enA.jugadores === 1 && enA.lista === 2,
    'unirse con el código mete a las dos pestañas en el mismo vestíbulo'
  );
  afirmar(typeof unida.anfitrion === 'string' && unida.anfitrion.length > 0, 'el vestíbulo muestra un anfitrión');

  const botonHost = await pagina.evaluate(`({
    visible: getComputedStyle(document.querySelector('.menu-a-arena')).display !== 'none',
    disabled: document.querySelector('.menu-a-arena').disabled,
    texto: document.querySelector('.menu-a-arena').textContent,
  })`);
  const botonInvitado = await paginaB.evaluate(`({
    visible: getComputedStyle(document.querySelector('.menu-a-arena')).display !== 'none',
    espera: getComputedStyle(document.querySelector('.menu-espera')).display !== 'none',
  })`);
  afirmar(
    botonHost.visible && !botonHost.disabled && botonHost.texto === 'EMPEZAR PARTIDA' &&
      !botonInvitado.visible && botonInvitado.espera,
    'solo el anfitrión puede empezar la partida; el invitado espera'
  );
  await pagina.screenshot({ path: 'capturas/sesion-06-vestibulo.png' });

  const lobbyModos = await pagina.evaluate(`({
    botones: [...document.querySelectorAll('.lobby-modo-btn[data-modo]')].map((b) => b.dataset.modo),
    activo: document.querySelector('.lobby-modo-btn[data-modo].activa')?.dataset.modo,
    capacidad: document.querySelector('.lobby-capacidad')?.textContent ?? '',
    max: juego.maxJugadoresRed,
    nota: document.querySelector('.lobby-modo-nota')?.textContent ?? '',
  })`);
  const lobbyModosB = await paginaB.evaluate(`({
    deshabilitados: [...document.querySelectorAll('.lobby-modo-btn[data-modo]')].every((b) => b.disabled),
    activo: document.querySelector('.lobby-modo-btn[data-modo].activa')?.dataset.modo,
  })`);
  afirmar(
    lobbyModos.botones.join(',') === 'todos,equipos' && lobbyModos.activo === 'todos' &&
      lobbyModos.capacidad.includes('2 / 30') && lobbyModos.max === 30 && lobbyModos.nota.length > 20 &&
      lobbyModosB.deshabilitados && lobbyModosB.activo === 'todos',
    'el vestíbulo ofrece los dos modos, el aforo de 30 y solo el anfitrión puede cambiarlos'
  );

  const lobbyMapas = await pagina.evaluate(`({
    botones: [...document.querySelectorAll('.lobby-mapa-btn')].map((b) => b.dataset.mapa),
    activo: document.querySelector('.lobby-mapa-btn.activa')?.dataset.mapa ?? null,
    nota: document.querySelector('.lobby-mapa-nota')?.textContent ?? '',
  })`);
  const lobbyMapasB = await paginaB.evaluate(`({
    deshabilitados: [...document.querySelectorAll('.lobby-mapa-btn')].every((b) => b.disabled),
    activo: document.querySelector('.lobby-mapa-btn.activa')?.dataset.mapa ?? null,
  })`);
  afirmar(
    lobbyMapas.botones.join(',') === 'distrito,vecindario' && lobbyMapas.activo === 'distrito' &&
      lobbyMapas.nota.length > 20 && lobbyMapasB.deshabilitados && lobbyMapasB.activo === 'distrito',
    'el vestíbulo ofrece Distrito 09 y Vecindario y solo el anfitrión elige el mapa'
  );
  await pagina.bringToFront();
  await pagina.evaluate(`document.querySelector('.lobby-mapa-btn[data-mapa="vecindario"]').click()`);
  await esperar(550);
  const mapaHost = await pagina.evaluate(`({
    sala: juego.mapaSala,
    activo: document.querySelector('.lobby-mapa-btn.activa')?.dataset.mapa ?? null,
    entorno: juego.entornoVisible,
  })`);
  const mapaInv = await paginaB.evaluate(`({
    sala: juego.mapaSala,
    activo: document.querySelector('.lobby-mapa-btn.activa')?.dataset.mapa ?? null,
  })`);
  afirmar(
    mapaHost.sala === 'vecindario' && mapaHost.activo === 'vecindario' && mapaHost.entorno === 'vecindario' &&
      mapaInv.sala === 'vecindario' && mapaInv.activo === 'vecindario',
    'elegir Vecindario cambia el escenario en el anfitrión y se sincroniza con el invitado'
  );
  await pagina.screenshot({ path: 'capturas/sesion-13-vestibulo-vecindario.png' });
  await pagina.evaluate(`document.querySelector('.lobby-mapa-btn[data-mapa="distrito"]').click()`);
  await esperar(450);
  const mapaVuelta = await pagina.evaluate(`({
    sala: juego.mapaSala,
    activo: document.querySelector('.lobby-mapa-btn.activa')?.dataset.mapa ?? null,
    entorno: juego.entornoVisible,
  })`);
  const mapaVueltaB = await paginaB.evaluate(`juego.mapaSala`);
  afirmar(
    mapaVuelta.sala === 'distrito' && mapaVuelta.activo === 'distrito' && mapaVuelta.entorno === 'ciudad' &&
      mapaVueltaB === 'distrito',
    'volver a Distrito 09 restaura el escenario de la ciudad en las dos pestañas'
  );

  await pagina.evaluate(`document.querySelector('.lobby-modo-btn[data-modo="equipos"]').click()`);
  await esperar(300);
  const equiposHost = await pagina.evaluate(`({
    modo: juego.modoSala,
    activo: document.querySelector('.lobby-modo-btn[data-modo].activa')?.dataset.modo,
    boton: document.querySelector('.menu-a-arena').textContent,
    equipos: [...document.querySelectorAll('.menu-lista .equipo')].map((e) => e.textContent),
    nota: document.querySelector('.lobby-modo-nota').textContent,
  })`);
  const equiposInv = await paginaB.evaluate(`({
    modo: juego.modoSala,
    activo: document.querySelector('.lobby-modo-btn[data-modo].activa')?.dataset.modo,
    equipos: [...document.querySelectorAll('.menu-lista .equipo')].map((e) => e.textContent),
  })`);
  afirmar(
    equiposHost.modo === 'equipos' && equiposHost.activo === 'equipos' &&
      equiposHost.boton === 'EMPEZAR DUELO' && equiposInv.modo === 'equipos' &&
      equiposInv.activo === 'equipos' &&
      equiposHost.equipos.join(',') === 'CIAN,ÁMBAR' && equiposInv.equipos.join(',') === 'ÁMBAR,CIAN' &&
      equiposHost.nota.toLowerCase().includes('20'),
    'el anfitrión cambia a duelo por equipos y el invitado ve su bando CIAN/ÁMBAR'
  );
  await pagina.screenshot({ path: 'capturas/sesion-09-vestibulo-equipos.png' });

  await pagina.evaluate(`document.querySelector('.lobby-modo-btn[data-modo="todos"]').click()`);
  await esperar(300);
  const vueltaTodos = await pagina.evaluate(`({
    modo: juego.modoSala,
    boton: document.querySelector('.menu-a-arena').textContent,
    equipos: document.querySelectorAll('.menu-lista .equipo').length,
  })`);
  const vueltaTodosB = await paginaB.evaluate(`juego.modoSala`);
  afirmar(
    vueltaTodos.modo === 'todos' && vueltaTodos.boton === 'EMPEZAR PARTIDA' &&
      vueltaTodos.equipos === 0 && vueltaTodosB === 'todos',
    'volver a todos contra todos limpia los bandos del vestíbulo'
  );

  await pagina.evaluate(`document.querySelector('.menu-a-arena').click()`);
  await esperar(700);
  const arenaA = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    modo: juego.modo,
    menuVisible: juego.menuVisible,
    cuenta: juego.cuentaAtrasRed,
  })`);
  const arenaB = await paginaB.evaluate(`({
    pantalla: juego.pantalla,
    modo: juego.modo,
    menuVisible: juego.menuVisible,
    cuenta: juego.cuentaAtrasRed,
  })`);
  afirmar(
    arenaA.pantalla === 'arena' && arenaA.modo === 'red' && !arenaA.menuVisible &&
      arenaB.pantalla === 'arena' && arenaB.modo === 'red' && !arenaB.menuVisible,
    'el host inicia y las dos pestañas entran en la arena'
  );

  await pagina.bringToFront();
  await pagina.waitForFunction(
    "juego.entrada.activa && document.querySelector('#entrada .dialogo .texto').textContent.length > 20",
    { timeout: 12000, polling: 100 }
  );
  const entradaRedA = await pagina.evaluate(`({
    activa: juego.entrada.activa,
    duracion: juego.entrada.duracion,
    titulo: document.querySelector('#entrada .titulo').textContent,
    rival: document.querySelector('#entrada .ficha.rival b').textContent,
    texto: document.querySelector('#entrada .dialogo .texto').textContent,
  })`);
  const entradaRedB = await paginaB.evaluate(`({
    activa: juego.entrada.activa,
    titulo: document.querySelector('#entrada .titulo').textContent,
  })`);
  afirmar(
    entradaRedA.activa && entradaRedA.titulo === 'ELIMINACIÓN' && entradaRedA.rival.length > 0 &&
      entradaRedA.duracion >= 8 && entradaRedB.activa && entradaRedB.titulo === 'ELIMINACIÓN',
    'la partida en red abre con la entrada del Distrito 09 y el rival'
  );
  afirmar(entradaRedA.texto.length > 20, 'VEIL presenta el Sector 09 durante la entrada');
  await pagina.screenshot({ path: 'capturas/entrada-red.png' });

  await pagina.evaluate('juego.saltarEntrada()');
  await paginaB.evaluate('juego.saltarEntrada()');
  await esperar(120);

  const depRedA = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    tipo: juego.despliegue.tipo,
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
    faccion: document.querySelector('.despliegue-faccion').textContent,
    voz: juego.audio.vozActiva,
  })`);
  const depRedB = await paginaB.evaluate(`({
    activo: juego.despliegue.activo,
    tipo: juego.despliegue.tipo,
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  afirmar(
    depRedA.activo && depRedA.tipo === 'red' && depRedA.fase === 0 &&
      depRedA.bloqueado && !depRedA.hudVisible && depRedA.overlay &&
      depRedA.faccion.length > 0 && depRedA.voz &&
      depRedB.activo && depRedB.tipo === 'red' && depRedB.bloqueado &&
      !depRedB.hudVisible && depRedB.overlay,
    'la partida de red arranca con la ceremonia en las dos pestañas'
  );
  const zRedAntes = await pagina.evaluate('juego.estado.z');
  await pagina.keyboard.down('KeyW');
  await esperar(400);
  await pagina.keyboard.up('KeyW');
  const zRedDespues = await pagina.evaluate('juego.estado.z');
  afirmar(Math.abs(zRedDespues - zRedAntes) < 0.05, 'la red bloquea el input durante la ceremonia');
  await pagina.waitForFunction('juego.despliegue.activo && juego.despliegue.fase === 2', { timeout: 6000, polling: 100 });
  await paginaB.bringToFront();
  await paginaB.waitForFunction('juego.despliegue.activo && juego.despliegue.fase === 2', { timeout: 6000, polling: 100 });
  await pagina.bringToFront();
  await pagina.waitForFunction('juego.snapshotRed?.estado === "jugando"', { timeout: 3000, polling: 100 }).catch(() => {});
  const depRedControlA = await pagina.evaluate(`({
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
    partida: juego.partidaRed?.estado,
    jugando: juego.jugando,
  })`);
  const depRedControlB = await paginaB.evaluate(`({
    fase: juego.despliegue.fase,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
    jugando: juego.jugando,
  })`);
  const zRedControl = await pagina.evaluate('juego.estado.z');
  await pagina.keyboard.down('KeyW');
  const movioRed = await pagina
    .waitForFunction(`juego.estado.z < ${zRedControl} - 0.15`, { timeout: 2500, polling: 50 })
    .then(() => true)
    .catch(() => false);
  await pagina.keyboard.up('KeyW');
  afirmar(
    depRedControlA.fase === 2 && !depRedControlA.bloqueado && depRedControlA.hudVisible &&
      !depRedControlA.overlay && depRedControlA.jugando && depRedControlA.partida === 'jugando' &&
      depRedControlB.fase === 2 && !depRedControlB.bloqueado && depRedControlB.hudVisible &&
      !depRedControlB.overlay && depRedControlB.jugando,
    'en red la fase de control muestra el HUD y arranca la partida en ambas pestañas'
  );
  afirmar(movioRed, 'el jugador recupera el control al final de la ceremonia de red');
  await pagina.waitForFunction('!juego.despliegue.activo', { timeout: 4000, polling: 100 });
  await paginaB.waitForFunction('!juego.despliegue.activo', { timeout: 4000, polling: 100 });
  const depRedFin = await pagina.evaluate(`({
    activo: juego.despliegue.activo,
    bloqueado: juego.despliegue.bloqueado,
    hudVisible: juego.hudVisible,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  afirmar(
    !depRedFin.activo && !depRedFin.bloqueado && depRedFin.hudVisible && !depRedFin.overlay,
    'la ceremonia de red termina limpia con HUD y control'
  );

  await pagina.evaluate('juego.saltarCuentaAtrasRed()');
  await paginaB.evaluate('juego.saltarCuentaAtrasRed()');
  await esperar(400);
  const partidaA = await pagina.evaluate(`({
    estado: juego.partidaRed?.estado,
    limite: juego.partidaRed?.limite,
    jugadores: juego.partidaRed?.jugadores?.length,
    host: juego.esAnfitrionRed,
  })`);
  const partidaB = await paginaB.evaluate(`({
    estado: juego.snapshotRed?.estado,
    limite: juego.snapshotRed?.limite,
    jugadores: juego.snapshotRed?.jugadores?.length,
    host: juego.esAnfitrionRed,
    tabla: !document.getElementById('hud-tabla').classList.contains('oculto'),
  })`);
  afirmar(
    partidaA.estado === 'jugando' && partidaA.limite === 10 && partidaA.jugadores === 2 &&
      partidaA.host && partidaB.estado === 'jugando' && partidaB.limite === 10 &&
      partidaB.jugadores === 2 && !partidaB.host && partidaB.tabla,
    'la partida empieza a 10, con dos jugadores y tabla de red'
  );
  // Baja real: B se queda quieto delante de A; A dispara siete veces.
  await paginaB.bringToFront();
  await paginaB.evaluate('juego.saltarA(0, 0.02, 12, 0, 0)');
  await esperar(250);
  await pagina.bringToFront();
  await pagina.evaluate('juego.saltarA(0, 0.02, 20, 0, 0)');
  await esperar(150);
  const posicionB = await pagina.evaluate(`juego.jugadoresRed[0]?.pos?.z`);
  afirmar(
    typeof posicionB === 'number' && Math.abs(posicionB - 12) < 0.6,
    `el host ve la posición de B antes de disparar (z ${posicionB?.toFixed?.(1)})`
  );
  await pagina.bringToFront();
  await esperar(300);
  await pagina.screenshot({ path: 'capturas/sesion-06-arena.png' });

  // El render por software de la ciudad va más lento que el reloj real, así
  // que se dispara hasta confirmar la baja en vez de contar siete tiros fijos.
  const leerBaja = () => pagina.evaluate(`(() => {
    const p = juego.partidaRed;
    const yo = p?.jugadores?.find((j) => j.id === juego.yoRed.id);
    const otro = p?.jugadores?.find((j) => j.id !== juego.yoRed.id);
    return { puntos: yo?.puntos ?? 0, vivoOtro: otro?.vivo, muertesOtro: otro?.muertes ?? 0 };
  })()`);
  let baja = await leerBaja();
  for (let i = 0; i < 25 && baja.muertesOtro === 0; i++) {
    await pagina
      .waitForFunction('juego.enfriamientoDisparo <= 0', { timeout: 3000, polling: 50 })
      .catch(() => {});
    const vidaAntes = baja.vivoOtro ? await pagina.evaluate(`(() => {
      const p = juego.partidaRed;
      const otro = p?.jugadores?.find((j) => j.id !== juego.yoRed.id);
      return otro?.vida ?? 100;
    })()`) : 0;
    await pagina.evaluate('juego.disparar()');
    await pagina
      .waitForFunction(`(() => {
        const p = juego.partidaRed;
        const otro = p?.jugadores?.find((j) => j.id !== juego.yoRed.id);
        return !otro || !otro.vivo || otro.vida < ${vidaAntes};
      })()`, { timeout: 3000, polling: 50 })
      .catch(() => {});
    baja = await leerBaja();
  }
  if (baja.muertesOtro === 0) {
    await pagina.waitForFunction(`(() => {
      const p = juego.partidaRed;
      const otro = p?.jugadores?.find((j) => j.id !== juego.yoRed.id);
      return otro && !otro.vivo;
    })()`, { timeout: 3000, polling: 50 }).catch(() => {});
    baja = await leerBaja();
  }
  afirmar(
    baja.puntos === 1 && baja.vivoOtro === false && baja.muertesOtro === 1,
    `los disparos validados del host suman una baja real (${JSON.stringify(baja)})`
  );

  await pagina.evaluate('juego.anotarPuntosRed(9)');
  await esperar(600);
  const resultadoA = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    titulo: document.querySelector('.resultado h1').textContent,
    boton: document.querySelector('.resultado button').textContent,
    visible: !document.querySelector('.resultado').classList.contains('oculto'),
    ranking: juego.ranking.length,
    filasRanking: document.querySelectorAll('.resultado .ranking .fila').length,
    podioPuestos: document.querySelectorAll('.resultado .podio .podio-puesto').length,
    podioPrimero: document.querySelector('.resultado .podio .podio-puesto[data-puesto="1"] .podio-nombre')?.textContent ?? null,
    ganador: juego.snapshotRed?.ganador?.nombre ?? null,
    podioVisible: juego.podioVisible,
    podioPersonajes: juego.podioPersonajes,
    conPodio: document.querySelector('.capa.resultado')?.classList.contains('con-podio') ?? false,
  })`);
  const resultadoB = await paginaB.evaluate(`({
    pantalla: juego.pantalla,
    titulo: document.querySelector('.resultado h1').textContent,
    boton: document.querySelector('.resultado button').textContent,
    visible: !document.querySelector('.resultado').classList.contains('oculto'),
    filasRanking: document.querySelectorAll('.resultado .ranking .fila').length,
    podioPuestos: document.querySelectorAll('.resultado .podio .podio-puesto').length,
    podioPrimero: document.querySelector('.resultado .podio .podio-puesto[data-puesto="1"] .podio-nombre')?.textContent ?? null,
    ganador: juego.snapshotRed?.ganador?.nombre ?? null,
    podioVisible: juego.podioVisible,
    podioPersonajes: juego.podioPersonajes,
  })`);
  afirmar(
    resultadoA.pantalla === 'resultadoRed' && resultadoA.visible && resultadoA.titulo === 'Victoria' &&
      resultadoA.boton === 'Volver al vestíbulo' && resultadoA.ranking > 0 &&
      resultadoA.filasRanking === 2 &&
      resultadoB.pantalla === 'resultadoRed' && resultadoB.visible && resultadoB.titulo === 'Derrota' &&
      resultadoB.boton === 'Volver al vestíbulo' && resultadoB.filasRanking === 2,
    'la partida termina en las dos pestañas con la clasificación y guarda el ranking'
  );
  afirmar(
    resultadoA.podioPuestos === 2 && resultadoB.podioPuestos === 2 &&
      !!resultadoA.podioPrimero && resultadoA.podioPrimero === resultadoA.ganador &&
      resultadoB.podioPrimero === resultadoB.ganador &&
      resultadoA.podioVisible && resultadoB.podioVisible &&
      resultadoA.podioPersonajes === 2 && resultadoB.podioPersonajes === 2 &&
      resultadoA.conPodio,
    `el podio de la partida muestra a los personajes y corona al ganador en el primer puesto (${resultadoA.podioPrimero})`
  );
  await pagina.screenshot({ path: 'capturas/sesion-06-resultado.png' });

  await pagina.evaluate(`document.querySelector('.resultado button').click()`);
  await paginaB.evaluate(`document.querySelector('.resultado button').click()`);
  await esperar(350);
  const lobbyVuelta = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    visible: !document.querySelector('.menu').classList.contains('oculto'),
    boton: document.querySelector('.menu-a-arena').textContent,
  })`);
  afirmar(
    lobbyVuelta.pantalla === 'sala' && lobbyVuelta.visible && lobbyVuelta.boton === 'EMPEZAR PARTIDA',
    'el botón Volver al vestíbulo devuelve a la sala para la revancha'
  );

  // Revancha: el host inicia otra partida y se va a mitad. El invitado debe
  // heredar no solo la sala, sino la partida que estaba en marcha.
  await pagina.evaluate(`document.querySelector('.menu-a-arena').click()`);
  await esperar(700);
  const revancha = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    partida: juego.partidaRed?.estado,
  })`);
  const revanchaB = await paginaB.evaluate(`({
    pantalla: juego.pantalla,
  })`);
  afirmar(
    revancha.pantalla === 'arena' && revancha.partida === 'espera' && revanchaB.pantalla === 'arena',
    'el host puede lanzar la revancha desde el vestíbulo'
  );
  const entradaRevancha = await pagina.evaluate('juego.entrada');
  afirmar(
    entradaRevancha.activa && entradaRevancha.duracion > 0 && entradaRevancha.duracion < 6,
    'la revancha usa una entrada reducida'
  );
  await pagina.evaluate('juego.saltarEntrada()');
  await paginaB.evaluate('juego.saltarEntrada()');
  await esperar(120);
  const revanchaDespues = await pagina.evaluate(`({
    despliegue: juego.despliegue.activo,
    bloqueado: juego.despliegue.bloqueado,
    overlay: !document.getElementById('despliegue').classList.contains('oculto'),
  })`);
  const revanchaDespuesB = await paginaB.evaluate(`({
    despliegue: juego.despliegue.activo,
    bloqueado: juego.despliegue.bloqueado,
  })`);
  afirmar(
    revanchaDespues.despliegue && revanchaDespues.bloqueado && revanchaDespues.overlay &&
      revanchaDespuesB.despliegue && revanchaDespuesB.bloqueado,
    'la revancha repite la ceremonia desde el principio sin fugas'
  );

  await pagina.evaluate('juego.saltarCuentaAtrasRed()');
  await paginaB.evaluate('juego.saltarCuentaAtrasRed()');
  await esperar(450);
  const revanchaJugando = await paginaB.evaluate(`juego.snapshotRed?.estado`);
  afirmar(revanchaJugando === 'jugando', 'la revancha empieza en las dos pestañas');

  await pagina.evaluate('juego.salirDeSala()');
  await esperar(600);
  const herencia = await paginaB.evaluate(`({
    host: juego.esAnfitrionRed,
    jugadores: juego.jugadoresRed.length,
    pantalla: juego.pantalla,
    partida: juego.partidaRed?.estado,
    limite: juego.partidaRed?.limite,
  })`);
  afirmar(
    herencia.host && herencia.jugadores === 0 && herencia.pantalla === 'arena' &&
      herencia.partida === 'jugando' && herencia.limite === 10,
    `al salir el anfitrión a mitad, el invitado hereda la partida (${JSON.stringify(herencia)})`
  );
  const rankingVisible = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    filas: document.querySelectorAll('.menu-ranking-lista li').length,
    entradas: juego.ranking,
  })`);
  afirmar(
    rankingVisible.pantalla === 'multijugador' && rankingVisible.filas >= 2,
    'el ranking local guarda a los dos jugadores de la partida'
  );
  afirmar(
    rankingVisible.entradas[0]?.puntos === 10,
    `el ganador encabeza el ranking con 10 puntos (${JSON.stringify(rankingVisible.entradas)})`
  );
  await pagina.screenshot({ path: 'capturas/sesion-06-ranking.png' });

  // --- Multijugador III: duelo por equipos (CIAN vs ÁMBAR) ---
  await paginaB.evaluate('juego.salirDeSala()');
  await esperar(350);
  await pagina.evaluate(`document.querySelector('.menu-crear').click()`);
  await esperar(400);
  const codigoEquipos = await pagina.evaluate('juego.codigoSala');
  await pagina.evaluate(`document.querySelector('.lobby-modo-btn[data-modo="equipos"]').click()`);
  await esperar(250);
  await paginaB.bringToFront();
  await paginaB.evaluate(`document.querySelector('.menu-codigo').value = ''`);
  await paginaB.type('.menu-codigo', codigoEquipos);
  await paginaB.evaluate(`document.querySelector('.menu-unirse').click()`);
  await esperar(650);
  const equiposSala = await pagina.evaluate(`({
    modo: juego.modoSala,
    cap: document.querySelector('.lobby-capacidad').textContent,
    boton: document.querySelector('.menu-a-arena').textContent,
  })`);
  const equiposSalaB = await paginaB.evaluate(`({
    modo: juego.modoSala,
    cap: document.querySelector('.lobby-capacidad').textContent,
    lista: [...document.querySelectorAll('.menu-lista li')].map((li) => li.textContent).join('|'),
  })`);
  afirmar(
    equiposSala.modo === 'equipos' && equiposSala.cap.includes('2 / 30') && equiposSala.boton === 'EMPEZAR DUELO' &&
      equiposSalaB.modo === 'equipos' && equiposSalaB.cap.includes('2 / 30') &&
      equiposSalaB.lista.includes('CIAN') && equiposSalaB.lista.includes('ÁMBAR'),
    'la sala de duelo por equipos reúne a dos operativos con bando y aforo de 30'
  );

  await pagina.evaluate(`document.querySelector('.menu-a-arena').click()`);
  await esperar(900);
  const entradaEquipos = await pagina.evaluate(`({
    titulo: document.querySelector('#entrada .titulo').textContent,
    rival: document.querySelector('#entrada .ficha.rival b').textContent,
  })`);
  afirmar(
    entradaEquipos.titulo === 'DUELO POR EQUIPOS' && entradaEquipos.rival === 'EQUIPO ÁMBAR',
    'la entrada del duelo presenta al equipo rival'
  );
  await pagina.screenshot({ path: 'capturas/sesion-09-entrada-equipos.png' });
  await pagina.evaluate('juego.saltarCuentaAtrasRed()');
  await paginaB.evaluate('juego.saltarCuentaAtrasRed()');
  await esperar(1400);
  await pagina.bringToFront();
  await pagina.waitForFunction('juego.jugando === true', { timeout: 6000, polling: 100 }).catch(() => {});
  await paginaB.waitForFunction('juego.jugando === true', { timeout: 6000, polling: 100 }).catch(() => {});
  await pagina.bringToFront();
  await esperar(500);
  const arenaEquiposA = await pagina.evaluate(`({
    modo: juego.modoRed,
    equipo: juego.equipoRed,
    puntos: juego.puntosEquipoRed,
    limite: juego.partidaRed?.limite,
    marcador: document.getElementById('hud-marcador').innerText.replace(/\\s+/g, ' ').trim(),
    marcadorVisible: !document.getElementById('hud-marcador').classList.contains('oculto'),
    tabla: [...document.querySelectorAll('#hud-tabla .fila')].map((f) => f.innerText.replace(/\\s+/g, ' ').trim()),
    tablaVisible: !document.getElementById('hud-tabla').classList.contains('oculto'),
    objetivo: document.getElementById('hud-objetivo').innerText.replace(/\\s+/g, ' ').trim(),
  })`);
  const arenaEquiposB = await paginaB.evaluate(`({
    modo: juego.modoRed,
    equipo: juego.equipoRed,
    marcador: document.getElementById('hud-marcador').innerText.replace(/\\s+/g, ' ').trim(),
  })`);
  afirmar(
    arenaEquiposA.modo === 'equipos' && arenaEquiposA.equipo === 0 && arenaEquiposA.limite === 20 &&
      arenaEquiposA.marcadorVisible && arenaEquiposA.marcador.includes('CIAN') &&
      arenaEquiposA.marcador.includes('ÁMBAR') && arenaEquiposA.marcador.includes('TÚ') &&
      arenaEquiposA.marcador.includes('20') && arenaEquiposA.tablaVisible &&
      arenaEquiposA.tabla.length === 2 && arenaEquiposA.tabla[0].includes('CIAN') &&
      arenaEquiposA.tabla[1].includes('ÁMBAR') && arenaEquiposA.objetivo.includes('DUELO POR EQUIPOS') &&
      arenaEquiposB.modo === 'equipos' && arenaEquiposB.equipo === 1 &&
      arenaEquiposB.marcador.includes('ÁMBAR · TÚ'),
    'el duelo por equipos arranca a 20 con marcador, tabla y bando en el HUD'
  );
  await pagina.screenshot({ path: 'capturas/sesion-09-equipos.png' });

  await pagina.evaluate('juego.anotarPuntosRed(19)');
  await esperar(450);
  const marcador19 = await pagina.evaluate(`({
    puntos: juego.puntosEquipoRed,
    marcador: document.getElementById('hud-marcador').innerText.replace(/\\s+/g, ' ').trim(),
  })`);
  await pagina.evaluate('juego.anotarPuntosRed(1)');
  await esperar(700);
  const resultadoEquiposA = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    titulo: document.querySelector('.resultado h1').textContent,
    datos: document.querySelector('.resultado').innerText.replace(/\\s+/g, ' ').trim(),
    filas: document.querySelectorAll('.resultado .ranking .fila').length,
    equipos: [...document.querySelectorAll('.resultado .ranking .equipo')].map((e) => e.textContent),
    podio: document.querySelectorAll('.resultado .podio .podio-puesto').length,
    podioPersonajes: juego.podioPersonajes,
    podioVisible: juego.podioVisible,
  })`);
  const resultadoEquiposB = await paginaB.evaluate(`({
    pantalla: juego.pantalla,
    titulo: document.querySelector('.resultado h1').textContent,
  })`);
  afirmar(
    marcador19.puntos?.[0] === 19 && marcador19.puntos?.[1] === 0 && marcador19.marcador.includes('19'),
    'las bajas de equipo actualizan el marcador compartido (19-0)'
  );
  afirmar(
    resultadoEquiposA.pantalla === 'resultadoRed' && resultadoEquiposA.titulo === 'Victoria' &&
      resultadoEquiposB.pantalla === 'resultadoRed' && resultadoEquiposB.titulo === 'Derrota' &&
      resultadoEquiposA.datos.includes('CIAN 20') && resultadoEquiposA.datos.includes('EQUIPO CIAN') &&
      resultadoEquiposA.filas === 2 && resultadoEquiposA.equipos.includes('CIAN') &&
      resultadoEquiposA.equipos.includes('ÁMBAR') && resultadoEquiposA.podio === 2 &&
      resultadoEquiposA.podioVisible && resultadoEquiposA.podioPersonajes === 2,
    'la victoria de equipo decide la partida por 20 con clasificación por bandos y podio'
  );
  await pagina.screenshot({ path: 'capturas/sesion-09-resultado-equipos.png' });
  await pagina.evaluate(`document.querySelector('.resultado button').click()`);
  await esperar(400);
  const lobbyEquiposVuelta = await pagina.evaluate(`({
    pantalla: juego.pantalla,
    modo: juego.modoSala,
    boton: document.querySelector('.menu-a-arena').textContent,
    cap: document.querySelector('.lobby-capacidad').textContent,
  })`);
  afirmar(
    lobbyEquiposVuelta.pantalla === 'sala' && lobbyEquiposVuelta.modo === 'equipos' &&
      lobbyEquiposVuelta.boton === 'EMPEZAR DUELO' && lobbyEquiposVuelta.cap.includes('2 / 30'),
    'volver al vestíbulo conserva el modo de equipos para la revancha'
  );

  await paginaB.close();
  afirmar(errores.length === 0, errores.length ? 'errores en consola: ' + errores.join(' | ') : 'sin errores en consola (A)');
  afirmar(erroresB.length === 0, erroresB.length ? 'errores en consola B: ' + erroresB.join(' | ') : 'sin errores en consola (B)');
} finally {
  await browser.close();
}

if (fallos > 0) {
  console.log(`\n${fallos} comprobación(es) fallida(s).`);
  process.exit(1);
}
console.log('\nHumo: todo bien.');
