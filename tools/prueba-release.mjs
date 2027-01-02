// Comprobaciones de publicación 1.6.0: coherencia de versión, scripts,
// documentación, recursos críticos y limpieza del árbol de trabajo.
// Se ejecuta dentro de `npm run pruebas`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (relativa) => fs.readFileSync(path.join(raiz, relativa), 'utf8');
const existe = (relativa) => fs.existsSync(path.join(raiz, relativa));
const tamano = (relativa) => fs.statSync(path.join(raiz, relativa)).size;

let fallos = 0;
function afirmar(cond, msg) {
  if (!cond) throw new Error(msg);
}
function prueba(nombre, fn) {
  try {
    fn();
    console.log(`  ok  ${nombre}`);
  } catch (err) {
    fallos += 1;
    console.log(`FALLO ${nombre} — ${err.message}`);
  }
}

const pkg = JSON.parse(leer('package.json'));
const lock = JSON.parse(leer('package-lock.json'));
const versionSrc = leer('src/version.js');
const versionModulo = /export const VERSION = '([^']+)'/.exec(versionSrc)?.[1];

prueba('la versión 1.6.0 coincide en paquete, lockfile, módulo y HTML', () => {
  afirmar(pkg.version === '1.6.0', 'package.json no está en 1.6.0');
  afirmar(lock.version === '1.6.0' && lock.packages?.['']?.version === '1.6.0', 'package-lock.json no está en 1.6.0');
  afirmar(versionModulo === '1.6.0', 'src/version.js no declara VERSION 1.6.0');
  afirmar(leer('index.html').includes('<meta name="version" content="1.6.0" />'), 'index.html no declara la versión 1.6.0');
});

prueba('los scripts y dependencias de desarrollo y producción están completos', () => {
  for (const script of ['dev', 'start', 'build', 'preview', 'pruebas', 'humo', 'simular', 'captura', 'armas', 'vecindario']) {
    afirmar(typeof pkg.scripts?.[script] === 'string' && pkg.scripts[script].length > 0, `falta el script ${script}`);
  }
  afirmar(pkg.scripts.pruebas.includes('prueba-release.mjs'), 'npm run pruebas no incluye prueba-release');
  afirmar(pkg.scripts.pruebas.includes('prueba-ajustes.mjs'), 'npm run pruebas no incluye prueba-ajustes');
  for (const dep of ['three', 'vite', 'puppeteer-core']) {
    afirmar(typeof pkg.dependencies?.[dep] === 'string', `falta la dependencia ${dep}`);
  }
});

prueba('la documentación de publicación, manual y defensa existe y está completa', () => {
  const docs = [
    ['README.md', 20000],
    ['diseno.md', 8000],
    ['CHANGELOG.md', 1200],
    ['docs/MANUAL.md', 3000],
    ['docs/DEFENSA.md', 4000],
  ];
  for (const [archivo, minimo] of docs) {
    afirmar(existe(archivo), `falta ${archivo}`);
    afirmar(tamano(archivo) >= minimo, `${archivo} parece incompleto (${tamano(archivo)} bytes)`);
  }
  const readme = leer('README.md');
  afirmar(readme.includes('1.6.0'), 'README no menciona la versión 1.6.0');
  afirmar(readme.includes('releases/tag/v1.6.0'), 'README no enlaza la release v1.6.0');
  afirmar(readme.includes('docs/MANUAL.md') && readme.includes('docs/DEFENSA.md'), 'README no enlaza manual y defensa');
  const manual = leer('docs/MANUAL.md').toLowerCase();
  afirmar(manual.includes('wall-run') && manual.includes('multijugador'), 'el manual no cubre movimiento y multijugador');
  const defensa = leer('docs/DEFENSA.md');
  afirmar(defensa.includes('Guion de demo') && defensa.includes('Arquitectura'), 'la defensa no incluye guion y arquitectura');
  afirmar(leer('public/materiales/CREDITOS.txt').includes('Grab3D') && leer('public/audio/CREDITOS.txt').includes('CC BY 3.0'),
    'faltan créditos de terceros');
});

prueba('los recursos críticos de la release están presentes', () => {
  const recursos = [
    'public/modelos/vecindario/vecindario.glb',
    'tools/blender_vecindario.py',
    'public/modelos/personaje/operativo.glb',
    'public/modelos/armas/vk7.glb',
    'public/modelos/armas/k9.glb',
    'public/modelos/armas/titan12.glb',
    'public/modelos/armas/avispa9.glb',
    'public/modelos/armas/colmillo50.glb',
    'public/modelos/armas/halcon2.glb',
    'public/hdri/estacion_atardecer_2k.hdr',
    'public/hdri/distrito_tarde_2k.hdr',
    'public/materiales/asphalt_02-color.jpg',
    'public/materiales/2k/asphalt_02-color.jpg',
    'public/modelos/banco/painted_wooden_bench_1k.gltf',
    'public/modelos/aire/exterior_aircon_unit_1k.gltf',
    'public/audio/iron-veil-menu.wav',
    'supabase/ranking.sql',
  ];
  for (const recurso of recursos) {
    afirmar(existe(recurso), `falta el recurso ${recurso}`);
    afirmar(tamano(recurso) > 0, `el recurso ${recurso} está vacío`);
  }
});

prueba('el lanzador y el árbol del proyecto están listos para publicar', () => {
  afirmar(existe('Vatio'), 'falta el lanzador Vatio');
  const lanzador = leer('Vatio');
  afirmar(lanzador.includes('IRON VEIL 1.6.0') && lanzador.includes('"dist"'), 'el lanzador no apunta a dist/ ni muestra IRON VEIL 1.6.0');
  for (const temporal of ['rig-test.html', 'ver.html', 'muerte-test.html', 'tools/_tmp_s7.mjs']) {
    afirmar(!existe(temporal), `queda un archivo temporal de pruebas: ${temporal}`);
  }
  afirmar(!existe('public/modelos/personaje/test_sf.glb'), 'queda un GLB de prueba en public/modelos/personaje');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de publicación pasan.');
