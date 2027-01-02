// Pruebas de salas: códigos, lista de jugadores y protocolo local entre
// dos clientes (BroadcastChannel), sin navegador: `npm run pruebas`.
import {
  LETRAS_SALA,
  generarCodigo,
  normalizarCodigo,
  validarCodigo,
  nombreDeUnidad,
  crearListaJugadores,
  ordenarJugadores,
} from '../src/logic/salas.js';
import { crearSalaLocal } from '../src/red/salaLocal.js';

let fallos = 0;
function afirmar(cond, msg) {
  if (!cond) throw new Error(msg);
}
function prueba(nombre, fn) {
  const resultado = fn();
  if (resultado && typeof resultado.then === 'function') {
    return resultado.then(
      () => console.log(`  ok  ${nombre}`),
      (err) => {
        fallos += 1;
        console.log(`FALLO ${nombre} — ${err.message}`);
      }
    );
  }
  console.log(`  ok  ${nombre}`);
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('Códigos de sala');

await prueba('el código tiene 4 letras sin I ni O', () => {
  for (let i = 0; i < 50; i++) {
    const codigo = generarCodigo();
    afirmar(/^[A-Z]{4}$/.test(codigo), `código raro: ${codigo}`);
    afirmar(!/[IO]/.test(codigo), `no debería llevar I/O: ${codigo}`);
  }
  afirmar(generarCodigo(() => 0) === 'AAAA', 'con aleatorio 0 debería salir AAAA');
  afirmar(generarCodigo(() => 0.999) === 'ZZZZ', 'con aleatorio ~1 debería salir ZZZZ');
});

await prueba('normalizar acepta minúsculas y separadores', () => {
  afirmar(normalizarCodigo(' ab-cd ') === 'ABCD', 'debería quedar ABCD');
  afirmar(normalizarCodigo('a1b2c3') === 'ABC', 'debería tirar los números');
  afirmar(normalizarCodigo('') === '', 'vacío debería quedar vacío');
});

await prueba('validar exige exactamente 4 letras', () => {
  afirmar(validarCodigo('ABCD'), 'ABCD es válido');
  afirmar(validarCodigo('abcd'), 'en minúsculas también');
  afirmar(!validarCodigo('ABC'), 'ABC no');
  afirmar(!validarCodigo('ABCDE'), 'ABCDE no');
  afirmar(!validarCodigo('AB1D'), 'con número no');
});

await prueba('el nombre de unidad es estable en formato', () => {
  afirmar(/^UNIDAD-[A-Z]{3}$/.test(nombreDeUnidad()), 'debería ser UNIDAD-XXX');
  afirmar(nombreDeUnidad(() => 0) === 'UNIDAD-AAA', 'con aleatorio 0 debería ser UNIDAD-AAA');
});

console.log('Lista de jugadores');

await prueba('ordena por antigüedad y quita a los caducados', () => {
  const lista = crearListaJugadores({ caducidad: 1000 });
  lista.tocar({ id: 'b', nombre: 'B', desde: 200, pos: {} }, 200);
  lista.tocar({ id: 'a', nombre: 'A', desde: 100, pos: {} }, 200);
  const orden = lista.listar(300);
  afirmar(orden[0].id === 'a' && orden[1].id === 'b', 'el más antiguo debería ir primero');
  afirmar(lista.purgar(1400) === 2, 'los dos deberían caducar');
  afirmar(lista.tamano === 0, 'la lista queda vacía');
});

await prueba('el anfitrión es el más antiguo y todos coinciden', () => {
  const yo = { id: 'z', desde: 300 };
  const otros = [
    { id: 'b', desde: 100 },
    { id: 'a', desde: 200 },
  ];
  const orden = ordenarJugadores(yo, otros);
  afirmar(orden[0].id === 'b', 'debería ser b, el más antiguo');
  afirmar(orden.length === 3, 'deberían estar los tres');
});

console.log('Protocolo local entre dos pestañas');

await prueba('dos clientes se ven, se mueven y el anfitrión coincide', async () => {
  const cambios = { a: 0, b: 0 };
  const salaA = crearSalaLocal({
    codigo: 'QRTZ',
    nombre: 'UNIDAD-AAA',
    alCambiar: () => { cambios.a += 1; },
  });
  const salaB = crearSalaLocal({
    codigo: 'QRTZ',
    nombre: 'UNIDAD-BBB',
    alCambiar: () => { cambios.b += 1; },
  });

  try {
    salaA.entrar();
    salaB.entrar();
    await esperar(200);
    afirmar(salaA.jugadores.length === 1, `A debería ver 1 jugador, ve ${salaA.jugadores.length}`);
    afirmar(salaB.jugadores.length === 1, `B debería ver 1 jugador, ve ${salaB.jugadores.length}`);
    afirmar(salaA.jugadores[0].nombre === 'UNIDAD-BBB', 'A debería ver a B');
    afirmar(salaB.jugadores[0].nombre === 'UNIDAD-AAA', 'B debería ver a A');
    afirmar(salaA.anfitrion.id === salaB.anfitrion.id, 'los dos deberían calcular el mismo anfitrión');
    afirmar(cambios.a > 0 && cambios.b > 0, 'los dos avisaron a la interfaz');

    salaA.mover({ x: 5, y: 0, z: 18, yaw: 1.2 });
    await esperar(150);
    const visto = salaB.jugadores[0];
    afirmar(Math.abs(visto.pos.x - 5) < 1e-6, `B debería ver x=5, ve ${visto.pos.x}`);
    afirmar(Math.abs(visto.pos.yaw - 1.2) < 1e-6, 'B debería ver el giro');

    salaA.irALaArena();
    await esperar(100);
    afirmar(salaB.jugadores[0].enArena === true, 'B debería ver a A en la arena');

    salaB.salir();
    await esperar(150);
    afirmar(salaA.jugadores.length === 0, 'al salir B, A se queda solo');
  } finally {
    salaA.salir();
    salaB.salir();
  }
});

await prueba('la sala sincroniza el mapa y solo el anfitrión lo cambia', async () => {
  const eventosB = [];
  const a = crearSalaLocal({ codigo: 'MAPX', nombre: 'UNIDAD-AAA' });
  await esperar(5);
  const b = crearSalaLocal({
    codigo: 'MAPX',
    nombre: 'UNIDAD-BBB',
    alEvento: (e) => eventosB.push(e),
  });
  try {
    a.entrar();
    b.entrar();
    await esperar(250);
    afirmar(a.mapa === 'distrito' && b.mapa === 'distrito', 'la sala debería empezar en el Distrito 09');
    afirmar(b.cambiarMapa('vecindario') === false, 'un invitado no debería poder cambiar el mapa');
    await esperar(80);
    afirmar(a.mapa === 'distrito' && b.mapa === 'distrito', 'el intento del invitado no cambia el mapa');

    afirmar(a.cambiarMapa('vecindario') === true, 'el anfitrión debería poder elegir el Vecindario');
    await esperar(220);
    afirmar(a.mapa === 'vecindario' && b.mapa === 'vecindario', 'B debería recibir el mapa Vecindario');

    a.iniciarPartida({ limite: 10, inicio: 4000, modo: 'todos', mapa: 'vecindario' });
    await esperar(120);
    const inicio = eventosB.find((e) => e.tipo === 'empezar');
    afirmar(
      !!inicio && inicio.mapa === 'vecindario' && inicio.modo === 'todos' && inicio.limite === 10,
      'el evento de inicio debería llevar el mapa elegido'
    );
    a.salir();
    await esperar(250);
    afirmar(
      b.esAnfitrion && b.mapa === 'vecindario' && b.cambiarMapa('distrito') === true && b.mapa === 'distrito',
      'el nuevo anfitrión conserva el mapa y puede cambiarlo'
    );
  } finally {
    a.salir();
    b.salir();
  }
});

await prueba('la sala rechaza un código inválido', () => {
  let fallo = false;
  try {
    crearSalaLocal({ codigo: 'ABC', nombre: 'X' });
  } catch {
    fallo = true;
  }
  afirmar(fallo, 'crearSalaLocal debería lanzar con un código de 3 letras');
});

if (fallos > 0) {
  console.log(`\n${fallos} prueba(s) fallida(s).`);
  process.exit(1);
}
console.log('\nTodas las pruebas de salas pasan.');
