// Pantallas de entrada: título, menú principal, multijugador y vestíbulo.
// DOM a resolución completa; el mundo sigue detrás en 3D.
import { nombreDeUnidad, normalizarCodigo, validarCodigo } from '../logic/salas.js';
import {
  CAMUFLAJES,
  CLASES,
  calcularNivel,
  camuflajeDesbloqueado,
  normalizarClase,
  obtenerCamuflaje,
  obtenerClase,
} from '../logic/progresion.js';

function hex(color) {
  return `#${(Number(color) || 0).toString(16).padStart(6, '0')}`;
}

export function crearMenu(acciones = {}) {
  const estilos = document.createElement('style');
  estilos.textContent = `
    .menu { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center;
            justify-content: center; color: #e7f1ff;
            font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
            background:
              radial-gradient(ellipse at 50% 44%, rgba(8, 5, 20, 0.24) 0%, rgba(8, 5, 20, 0.56) 58%, rgba(8, 5, 20, 0.9) 100%),
              linear-gradient(180deg, rgba(8, 5, 20, 0.14), rgba(8, 5, 20, 0.5)); }
    .menu.oculto { display: none; }
    .menu[data-pantalla="titulo"] {
      background:
        linear-gradient(90deg, rgba(6, 4, 16, 0.92) 0%, rgba(6, 4, 16, 0.64) 38%, rgba(6, 4, 16, 0.1) 72%, rgba(6, 4, 16, 0.26) 100%),
        linear-gradient(180deg, rgba(6, 4, 16, 0.18), rgba(6, 4, 16, 0.55)); }
    .menu-capa { display: none; flex-direction: column; align-items: center; width: min(760px, 92vw);
                 text-align: center; filter: drop-shadow(0 3px 20px rgba(0, 0, 0, 0.92)); }
    .menu-capa.activa { display: flex; }
    .menu-capa[data-pantalla="titulo"] { align-items: flex-start; text-align: left; width: min(700px, 54vw);
                                        margin-right: auto; margin-left: 6.5vw; }
    .menu-capa[data-pantalla="titulo"] .menu-logo { font-size: clamp(58px, 9vw, 108px); }
    .menu-capa[data-pantalla="titulo"] .menu-botones { margin-left: 0; }
    .menu-capa[data-pantalla="titulo"] .menu-premisa { margin-left: 0; }
    .menu-perfil { width: min(560px, 90vw); box-sizing: border-box; margin-top: 14px; padding: 9px 12px 10px;
                   border: 1px solid rgba(143, 252, 255, 0.18); text-align: left;
                   background: linear-gradient(160deg, rgba(15, 10, 34, 0.82), rgba(8, 6, 20, 0.58)); }
    .perfil-cabecera { display: flex; justify-content: space-between; color: #74e9ff; font-size: 10px;
                       letter-spacing: 0.16em; }
    .perfil-cabecera .perfil-xp { color: #ffd166; }
    .perfil-barra { height: 4px; margin-top: 4px; background: rgba(8, 6, 20, 0.8);
                    border: 1px solid rgba(143, 252, 255, 0.16); }
    .perfil-relleno { height: 100%; width: 0; background: linear-gradient(90deg, #29e6ff, #b6ff6a, #ffd166);
                      box-shadow: 0 0 10px rgba(41, 230, 255, 0.4); transition: width 0.2s; }
    .perfil-fila { display: flex; gap: 5px; margin-top: 7px; flex-wrap: wrap; align-items: center; }
    .perfil-etiqueta { width: 100%; color: #7d90b8; font-size: 9px; letter-spacing: 0.16em; }
    .menu-clase, .menu-camuflaje { font: inherit; cursor: pointer; color: #cfe2ff;
                                   background: rgba(10, 7, 24, 0.8); border: 1px solid rgba(143, 252, 255, 0.18); }
    .menu-clase { padding: 4px 9px; font-size: 9px; letter-spacing: 0.12em; }
    .menu-clase:hover, .menu-camuflaje:hover:not(:disabled) { border-color: #29e6ff; color: #b6f7ff; }
    .menu-clase.activa, .menu-camuflaje.activa { border-color: #ffd166; color: #fff3c4;
                                                 box-shadow: 0 0 12px rgba(255, 209, 102, 0.18); }
    .menu-camuflaje { display: flex; align-items: center; gap: 5px; padding: 3px 6px; font-size: 9px; }
    .menu-camuflaje:disabled { opacity: 0.42; cursor: default; }
    .menu-camuflaje .muestra { width: 12px; height: 12px; flex: 0 0 auto;
                               border: 1px solid rgba(255, 255, 255, 0.25); }
    .menu-camuflaje .requisito { color: #ffd166; font-size: 8px; }
    .perfil-info { margin-top: 6px; color: #9db4d8; font-size: 9px; line-height: 1.45; }
    .menu-kicker { color: #74e9ff; font-size: 11px; letter-spacing: 0.28em; text-shadow: 0 2px 10px #000; }
    .menu-logo { margin: 14px 0 6px; font-size: clamp(64px, 13vw, 132px); line-height: 0.9;
                 letter-spacing: 0.14em; color: #9fe8ff; text-shadow: 0 0 40px rgba(41, 230, 255, 0.45);
                 font-weight: 700; }
    .menu-lema { color: #ffd166; font-size: 13px; letter-spacing: 0.32em; }
    .menu-premisa { max-width: 610px; margin: 26px 0 8px; color: #cfe2ff; line-height: 1.7;
                    font-size: 14px; text-shadow: 0 1px 8px #000, 0 2px 18px #000; }
    .menu-mundo { margin-top: 10px; color: #5f7396; font-size: 11px; letter-spacing: 0.14em; }
    .menu-botones { display: flex; flex-direction: column; gap: 12px; margin-top: 26px;
                    width: min(340px, 80vw); }
    .menu-fila { display: flex; gap: 10px; width: min(420px, 88vw); margin-top: 12px; }
    .menu-capa[data-pantalla="multijugador"] .menu-botones,
    .menu-capa[data-pantalla="vestibulo"] .menu-botones { width: min(420px, 88vw); }
    .menu-boton { display: block; width: 100%; padding: 14px 22px;
                  background: linear-gradient(180deg, rgba(24, 16, 48, 0.9), rgba(9, 7, 24, 0.94));
                  border: 1px solid rgba(143, 252, 255, 0.28); color: #dff6ff; font: inherit; font-size: 15px;
                  letter-spacing: 0.12em; cursor: pointer; text-align: center;
                  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
                  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s; }
    .menu-boton:hover:not(:disabled) { border-color: #29e6ff; color: #b6f7ff; transform: translateY(-1px);
                                       box-shadow: 0 0 26px rgba(41, 230, 255, 0.22); }
    .menu-boton:disabled { opacity: 0.62; cursor: default; }
    .menu-boton.principal { background: linear-gradient(180deg, #8ffcff, #29d7f0);
                            border-color: #b6faff; color: #04121a; font-weight: 700;
                            box-shadow: 0 0 30px rgba(41, 230, 255, 0.25); }
    .menu-boton.principal:hover { background: linear-gradient(180deg, #b6faff, #5cecff); color: #04121a; }
    .menu-volver { margin-top: 22px; padding: 8px 14px; background: rgba(6, 4, 16, 0.42); border: 0;
                   color: #9db4d8; font: inherit; font-size: 12px; letter-spacing: 0.12em;
                   cursor: pointer; text-shadow: 0 2px 10px #000; }
    .menu-volver:hover { color: #9fe8ff; }
    .menu-titulo { margin: 6px 0 4px; font-size: clamp(40px, 7vw, 64px); letter-spacing: 0.16em;
                   color: #b6f7ff; text-shadow: 0 0 28px rgba(41, 230, 255, 0.32); }
    .menu-sub { color: #9db4d8; font-size: 11px; letter-spacing: 0.2em; text-shadow: 0 2px 10px #000; }
    .menu-campo { display: flex; flex-direction: column; gap: 6px; align-items: flex-start;
                  width: min(420px, 88vw); margin-top: 18px; color: #74e9ff; font-size: 11px;
                  letter-spacing: 0.14em; }
    .menu-campo input { width: 100%; box-sizing: border-box; padding: 11px 13px;
                        background: rgba(7, 10, 24, 0.86); border: 1px solid rgba(143, 252, 255, 0.22);
                        color: #e7f1ff; font: inherit; font-size: 15px;
                        letter-spacing: 0.18em; text-transform: uppercase; }
    .menu-campo input:focus { outline: none; border-color: #29e6ff; box-shadow: 0 0 18px rgba(41, 230, 255, 0.18); }
    .menu-campo.nombre input { text-transform: none; letter-spacing: 0.06em; }
    .menu-fila input { flex: 1; min-width: 0; padding: 13px 14px; background: rgba(7, 10, 24, 0.86);
                       border: 1px solid rgba(143, 252, 255, 0.22); color: #b6f7ff; font: inherit; font-size: 20px;
                       letter-spacing: 0.4em; text-align: center; text-transform: uppercase; }
    .menu-fila input:focus { outline: none; border-color: #29e6ff; box-shadow: 0 0 18px rgba(41, 230, 255, 0.18); }
    .menu-fila .menu-boton { width: auto; flex: 0 0 auto; }
    .menu-error { min-height: 18px; margin-top: 12px; color: #ff8f7a; font-size: 12px;
                  letter-spacing: 0.06em; }
    .menu-ayuda { color: #7086ad; font-size: 11px; line-height: 1.6; margin-top: 4px;
                  max-width: 460px; }
    .menu-codigo-grande { margin: 12px 0 2px; font-size: clamp(46px, 8vw, 72px);
                          letter-spacing: 0.26em; color: #b6f7ff;
                          text-shadow: 0 0 34px rgba(41, 230, 255, 0.42); }
    .menu-lista { list-style: none; width: min(460px, 88vw); margin: 20px 0 4px; padding: 0;
                  border: 1px solid rgba(143, 252, 255, 0.2);
                  background: linear-gradient(160deg, rgba(15, 10, 34, 0.84), rgba(8, 6, 20, 0.6)); }
    .menu-lista li { display: flex; align-items: center; gap: 10px; padding: 10px 14px;
                     border-bottom: 1px solid rgba(143, 252, 255, 0.1); font-size: 13px; text-align: left; }
    .menu-lista li:last-child { border-bottom: 0; }
    .menu-lista .quien { flex: 1; }
    .menu-lista .rol { font-size: 9px; letter-spacing: 0.12em; color: #ffd166; }
    .menu-lista .estado { font-size: 9px; letter-spacing: 0.12em; color: #7d90b8; }
    .menu-lista .estado.arena { color: #3df0a8; }
    .menu-lista .yo { color: #8ffcff; font-size: 9px; letter-spacing: 0.12em; }
    .menu-espera { margin-top: 14px; color: #7d90b8; font-size: 11px; letter-spacing: 0.14em; }
    .menu-ranking { width: min(460px, 88vw); margin-top: 20px; border-top: 1px solid rgba(143, 252, 255, 0.14);
                    padding-top: 12px; text-align: left; }
    .menu-ranking-titulo { color: #74e9ff; font-size: 10px; letter-spacing: 0.18em;
                           margin-bottom: 7px; }
    .menu-ranking-lista { list-style: none; margin: 0; padding: 0; }
    .menu-ranking-lista li { display: flex; gap: 8px; padding: 4px 0; color: #a9bfdd;
                             font-size: 11px; border-bottom: 1px solid rgba(143, 252, 255, 0.07); }
    .menu-ranking-lista li:last-child { border-bottom: 0; }
    .menu-ranking-lista .puesto { color: #6d7fa4; width: 18px; }
    .menu-ranking-lista .quien { flex: 1; overflow: hidden; text-overflow: ellipsis;
                                 white-space: nowrap; }
    .menu-ranking-lista .puntos { color: #ffd166; }
    .menu-ranking-vacio { color: #4f6080; font-size: 11px; }
    .menu-pie { margin-top: 30px; color: #4f6080; font-size: 10px; letter-spacing: 0.16em; }
    @media (max-width: 860px) {
      .menu-capa[data-pantalla="titulo"] { align-items: center; text-align: center; width: min(760px, 92vw);
                                         margin: 0; }
      .menu-capa[data-pantalla="titulo"] .menu-botones { margin-left: auto; }
      .menu-capa[data-pantalla="titulo"] .menu-logo { font-size: clamp(64px, 13vw, 132px); }
    }
    body:has(.menu:not(.oculto)) #pista { opacity: 0; }
    #pista { transition: opacity 0.2s; }
  `;
  document.head.appendChild(estilos);

  const raiz = document.createElement('div');
  raiz.className = 'menu';
  raiz.innerHTML = `
    <section class="menu-capa" data-pantalla="titulo">
      <div class="menu-kicker">CHISPA · ESTACIÓN RELÁMPAGO</div>
      <h1 class="menu-logo">VATIO</h1>
      <div class="menu-lema">DUELOS DE CORRIENTE</div>
      <p class="menu-premisa">
        Llevas 400 ciclos sin recarga y tus implantes aguantan poco más. La estación
        ofrece cinco duelos: ganas energía o te apagas. En la arena, otros operativos
        con implantes ya están calentando.
      </p>
      <div class="menu-mundo">UN FPS ARENA CON WALL-RUN, DOBLE SALTO Y SLIDE</div>
      <div class="menu-botones">
        <button type="button" class="menu-boton principal menu-jugar">Jugar</button>
      </div>
      <div class="menu-pie">v0.6.0 · sesión 6 de 8</div>
    </section>

    <section class="menu-capa" data-pantalla="principal">
      <div class="menu-kicker">ESTACIÓN RELÁMPAGO</div>
      <h2 class="menu-titulo">MENÚ</h2>
      <div class="menu-sub">ELIGE CÓMO ENTRAR</div>
      <div class="menu-botones">
        <button type="button" class="menu-boton menu-campana">CAMPAÑA</button>
        <button type="button" class="menu-boton menu-multijugador">MULTIJUGADOR</button>
      </div>
      <div class="menu-perfil">
        <div class="perfil-cabecera">
          <span class="perfil-nivel">NIVEL 1</span>
          <span class="perfil-xp">0 / 100 XP</span>
        </div>
        <div class="perfil-barra"><div class="perfil-relleno"></div></div>
        <div class="perfil-fila">
          <span class="perfil-etiqueta">CLASE</span>
          ${CLASES.map(
            (c) =>
              `<button type="button" class="menu-clase" data-clase="${c.id}" title="${c.descripcion}">${c.nombre.toUpperCase()}</button>`
          ).join('')}
        </div>
        <div class="perfil-fila">
          <span class="perfil-etiqueta">CAMUFLAJE</span>
          ${CAMUFLAJES.map(
            (c) =>
              `<button type="button" class="menu-camuflaje" data-camuflaje="${c.id}" title="${c.descripcion}">` +
              `<span class="muestra" style="background:linear-gradient(135deg, ${hex(c.color)} 0 55%, ${hex(c.acento)} 55% 75%, ${hex(c.secundario)} 75% 100%)"></span>` +
              `<span class="nombre">${c.nombre}</span>` +
              `<span class="requisito">NV ${c.nivel}</span>` +
              `</button>`
          ).join('')}
        </div>
        <div class="perfil-info"></div>
      </div>
      <button type="button" class="menu-volver menu-a-titulo">Volver al título</button>
    </section>

    <section class="menu-capa" data-pantalla="multijugador">
      <div class="menu-kicker">MULTIJUGADOR</div>
      <h2 class="menu-titulo">SALA</h2>
      <div class="menu-sub">CREA UNA SALA O ENTRA CON UN CÓDIGO</div>
      <label class="menu-campo nombre">
        <span>TU UNIDAD</span>
        <input class="menu-nombre" maxlength="14" autocomplete="off" spellcheck="false" />
      </label>
      <div class="menu-botones">
        <button type="button" class="menu-boton principal menu-crear">CREAR SALA</button>
      </div>
      <div class="menu-fila">
        <input class="menu-codigo" maxlength="4" placeholder="CÓDIGO" autocomplete="off" spellcheck="false" />
        <button type="button" class="menu-boton menu-unirse">UNIRSE</button>
      </div>
      <div class="menu-error" role="alert"></div>
      <div class="menu-ayuda">Abre otra pestaña del juego para probar la sala en el mismo navegador.</div>
      <div class="menu-ranking">
        <div class="menu-ranking-titulo">RANKING LOCAL · MEJORES PARTIDAS</div>
        <ol class="menu-ranking-lista"></ol>
      </div>
      <button type="button" class="menu-volver menu-a-principal">Volver</button>
    </section>

    <section class="menu-capa" data-pantalla="vestibulo">
      <div class="menu-kicker">SALA DE ESPERA</div>
      <div class="menu-codigo-grande"></div>
      <div class="menu-sub">COMPARTE ESTE CÓDIGO</div>
      <ul class="menu-lista"></ul>
      <div class="menu-botones">
        <button type="button" class="menu-boton principal menu-a-arena">EMPEZAR PARTIDA</button>
      </div>
      <div class="menu-espera">ESPERANDO A QUE EL ANFITRIÓN EMPIECE</div>
      <div class="menu-error" role="alert"></div>
      <button type="button" class="menu-volver menu-salir">Salir de la sala</button>
    </section>`;
  document.body.appendChild(raiz);

  const capas = new Map();
  for (const capa of raiz.querySelectorAll('.menu-capa')) {
    capas.set(capa.dataset.pantalla, capa);
  }

  const entradaNombre = raiz.querySelector('.menu-nombre');
  const entradaCodigo = raiz.querySelector('.menu-codigo');
  const codigoGrande = raiz.querySelector('.menu-codigo-grande');
  const listaJugadores = raiz.querySelector('.menu-lista');
  const listaRanking = raiz.querySelector('.menu-ranking-lista');
  const botonArena = raiz.querySelector('.menu-a-arena');
  const esperaAnfitrion = raiz.querySelector('.menu-espera');
  const errorMulti = raiz.querySelector('[data-pantalla="multijugador"] .menu-error');
  const errorSala = raiz.querySelector('[data-pantalla="vestibulo"] .menu-error');
  const perfilNivel = raiz.querySelector('.perfil-nivel');
  const perfilXp = raiz.querySelector('.perfil-xp');
  const perfilRelleno = raiz.querySelector('.perfil-relleno');
  const perfilInfo = raiz.querySelector('.perfil-info');
  const botonesClase = [...raiz.querySelectorAll('.menu-clase')];
  const botonesCamo = [...raiz.querySelectorAll('.menu-camuflaje')];

  raiz.querySelector('.menu-perfil').addEventListener('click', (e) => {
    const bClase = e.target.closest('.menu-clase');
    if (bClase && !bClase.disabled) {
      if (acciones.alElegirClase) acciones.alElegirClase(bClase.dataset.clase);
      return;
    }
    const bCamo = e.target.closest('.menu-camuflaje');
    if (bCamo && !bCamo.disabled) {
      if (acciones.alElegirCamuflaje) acciones.alElegirCamuflaje(bCamo.dataset.camuflaje);
    }
  });

  let pantalla = 'titulo';
  let codigoActual = '';
  entradaNombre.value = nombreDeUnidad();

  function mostrar(nombre) {
    pantalla = nombre;
    raiz.classList.remove('oculto');
    raiz.dataset.pantalla = nombre;
    for (const [clave, capa] of capas) capa.classList.toggle('activa', clave === nombre);
    if (nombre === 'multijugador') {
      limpiarError();
      setTimeout(() => entradaCodigo.focus(), 0);
    }
    if (nombre === 'vestibulo') limpiarError();
  }

  function limpiarError() {
    errorMulti.textContent = '';
    errorSala.textContent = '';
  }

  function nombreValido() {
    const nombre = entradaNombre.value.trim().slice(0, 14);
    return nombre || 'UNIDAD';
  }

  raiz.querySelector('.menu-jugar').addEventListener('click', () => {
    if (acciones.alJugar) acciones.alJugar();
  });
  raiz.querySelector('.menu-campana').addEventListener('click', () => {
    if (acciones.alCampana) acciones.alCampana();
  });
  raiz.querySelector('.menu-multijugador').addEventListener('click', () => {
    if (acciones.alMultijugador) acciones.alMultijugador();
  });
  raiz.querySelector('.menu-a-titulo').addEventListener('click', () => mostrar('titulo'));
  raiz.querySelector('.menu-a-principal').addEventListener('click', () => mostrar('principal'));

  raiz.querySelector('.menu-crear').addEventListener('click', () => {
    limpiarError();
    if (acciones.alCrear) acciones.alCrear(nombreValido());
  });

  function unirse() {
    limpiarError();
    const codigo = normalizarCodigo(entradaCodigo.value);
    if (!validarCodigo(codigo)) {
      errorMulti.textContent = 'El código son 4 letras.';
      entradaCodigo.focus();
      return;
    }
    entradaCodigo.value = codigo;
    if (acciones.alUnirse) acciones.alUnirse(nombreValido(), codigo);
  }

  raiz.querySelector('.menu-unirse').addEventListener('click', unirse);
  entradaCodigo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') unirse();
  });
  entradaCodigo.addEventListener('input', () => {
    entradaCodigo.value = normalizarCodigo(entradaCodigo.value);
  });

  raiz.querySelector('.menu-a-arena').addEventListener('click', () => {
    if (acciones.alEntrarArena) acciones.alEntrarArena();
  });
  raiz.querySelector('.menu-salir').addEventListener('click', () => {
    if (acciones.alSalirSala) acciones.alSalirSala();
  });

  return {
    get pantalla() {
      return pantalla;
    },
    get nombre() {
      return nombreValido();
    },
    mostrarTitulo() {
      mostrar('titulo');
    },
    mostrarPrincipal() {
      mostrar('principal');
    },
    mostrarPerfil(perfil = {}) {
      const info = calcularNivel(perfil.xp);
      const claseId = normalizarClase(perfil.clase);
      const clase = obtenerClase(claseId);
      const camo = obtenerCamuflaje(perfil.camuflaje);
      perfilNivel.textContent = `NIVEL ${info.nivel}`;
      perfilXp.textContent = info.maximo
        ? `NIVEL MÁX · ${info.xp} XP`
        : `${info.xpEnNivel} / ${info.xpNecesario} XP`;
      perfilRelleno.style.width = `${Math.round(info.progreso * 100)}%`;
      for (const boton of botonesClase) {
        const id = boton.dataset.clase;
        const datos = obtenerClase(id);
        boton.classList.toggle('activa', id === claseId);
        boton.title = `${datos.descripcion} (${datos.resumen})`;
      }
      for (const boton of botonesCamo) {
        const id = boton.dataset.camuflaje;
        const datos = obtenerCamuflaje(id);
        const desbloqueado = camuflajeDesbloqueado(id, info.nivel);
        boton.disabled = !desbloqueado;
        boton.classList.toggle('activa', id === camo.id);
        boton.classList.toggle('bloqueado', !desbloqueado);
        boton.title = desbloqueado
          ? datos.descripcion
          : `${datos.descripcion} — se desbloquea en el nivel ${datos.nivel}`;
        const requisito = boton.querySelector('.requisito');
        if (requisito) {
          requisito.textContent = desbloqueado ? '' : `NV ${datos.nivel}`;
          requisito.style.display = desbloqueado ? 'none' : '';
        }
      }
      perfilInfo.textContent =
        `${clase.nombre.toUpperCase()} · ${clase.resumen} — ${clase.descripcion}` +
        ` · Camuflaje: ${camo.nombre} (${camo.descripcion})`;
    },
    mostrarMultijugador() {
      mostrar('multijugador');
    },
    mostrarRanking(entradas = []) {
      listaRanking.innerHTML = '';
      if (!entradas.length) {
        const li = document.createElement('li');
        li.className = 'menu-ranking-vacio';
        li.textContent = 'Aún no hay partidas terminadas.';
        listaRanking.appendChild(li);
        return;
      }
      entradas.slice(0, 8).forEach((entrada, i) => {
        const li = document.createElement('li');
        const puesto = document.createElement('span');
        puesto.className = 'puesto';
        puesto.textContent = `${i + 1}.`;
        const quien = document.createElement('span');
        quien.className = 'quien';
        quien.textContent = entrada.nombre;
        const puntos = document.createElement('span');
        puntos.className = 'puntos';
        puntos.textContent = `${entrada.puntos} pts`;
        li.append(puesto, quien, puntos);
        listaRanking.appendChild(li);
      });
    },
    mostrarVestibulo({ codigo, yo, jugadores, anfitrion, esAnfitrion = false }) {
      codigoActual = codigo;
      mostrar('vestibulo');
      codigoGrande.textContent = codigo;
      listaJugadores.innerHTML = '';
      const todos = [yo, ...jugadores];
      for (const jugador of todos) {
        const li = document.createElement('li');
        const quien = document.createElement('span');
        quien.className = 'quien';
        quien.textContent = jugador.nombre;
        li.appendChild(quien);

        if (jugador.id === yo.id) {
          const marca = document.createElement('span');
          marca.className = 'yo';
          marca.textContent = 'TÚ';
          li.appendChild(marca);
        }
        if (anfitrion && jugador.id === anfitrion.id) {
          const rol = document.createElement('span');
          rol.className = 'rol';
          rol.textContent = 'ANFITRIÓN';
          li.appendChild(rol);
        }
        const estado = document.createElement('span');
        estado.className = `estado${jugador.enArena ? ' arena' : ''}`;
        estado.textContent = jugador.enArena ? 'EN EL DISTRITO' : 'EN EL VESTÍBULO';
        li.appendChild(estado);
        listaJugadores.appendChild(li);
      }

      const total = 1 + jugadores.length;
      botonArena.style.display = esAnfitrion ? '' : 'none';
      esperaAnfitrion.style.display = esAnfitrion ? 'none' : '';
      botonArena.disabled = total < 2;
      botonArena.textContent = total < 2 ? 'FALTA OTRO JUGADOR' : 'EMPEZAR PARTIDA';
    },
    actualizarCodigo(codigo) {
      codigoActual = codigo;
      codigoGrande.textContent = codigo;
    },
    get codigo() {
      return codigoActual;
    },
    error(texto, donde = 'multijugador') {
      const destino = donde === 'vestibulo' ? errorSala : errorMulti;
      destino.textContent = texto;
    },
    limpiarError,
    ocultar() {
      raiz.classList.add('oculto');
    },
    mostrarDeNuevo() {
      raiz.classList.remove('oculto');
    },
    ponerCodigo(codigo) {
      entradaCodigo.value = normalizarCodigo(codigo);
    },
    enfocarCodigo() {
      entradaCodigo.focus();
    },
  };
}
