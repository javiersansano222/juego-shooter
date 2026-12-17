// Captura sin pantalla: abre el juego en un navegador sin ventana, espera a que
// la escena esté lista y guarda un PNG. Es lo que convierte "creo que funciona"
// en "mira" (regla del proyecto 3).
//
//   npm run captura                          → capturas/sesion-01.png
//   node tools/captura.mjs <url> <salida>    → personalizado
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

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

const url = process.argv[2] || 'http://127.0.0.1:5173/';
const salida = process.argv[3] || path.join('capturas', 'actual.png');

const navegador = CANDIDATOS.find((p) => fs.existsSync(p));
if (!navegador) {
  console.error('No se encontró Chrome ni Edge. Edita CANDIDATOS en tools/captura.mjs.');
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath: navegador,
  headless: true,
  args: [
    '--hide-scrollbars',
    '--use-angle=swiftshader',        // WebGL por software en headless
    '--enable-unsafe-swiftshader',
  ],
});

try {
  const pagina = await browser.newPage();
  await pagina.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

  const errores = [];
  pagina.on('pageerror', (e) => errores.push(String(e)));
  pagina.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });

  await pagina.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
  await pagina.waitForFunction('window.__listo === true', { timeout: 15000 });

  // Acción opcional antes de la foto (p. ej. CAPTURA_EVAL="juego.cerrarBriefing()")
  if (process.env.CAPTURA_EVAL) {
    await pagina.evaluate(process.env.CAPTURA_EVAL);
  }
  const espera = Number(process.env.CAPTURA_ESPERA ?? 700);
  await new Promise((r) => setTimeout(r, Number.isFinite(espera) ? espera : 700)); // deja que la escena gire unos frames

  fs.mkdirSync(path.dirname(salida), { recursive: true });
  await pagina.screenshot({ path: salida });

  if (errores.length) {
    console.log('Errores en la página:');
    for (const e of errores) console.log('  -', e);
  }
  console.log('Captura guardada en', salida);
} finally {
  await browser.close();
}
