# Vatio (título provisional)

FPS 3D con wall-run: campaña en una arena neón de atardecer espacial y multijugador en el Distrito 09, una ciudad de calles, azoteas y pasarelas. Incluye salas por código e historia corta contra bots.
Mundo de Chispa. **8 sesiones, versión 1.0 al final.** Ahora: **0.6.0 — multijugador completo y ranking**.

El diseño completo (qué entra, qué queda fuera y el guion de la historia): **[diseno.md](diseno.md)**.

## Comandos

```bash
npm install
npm start          # arranca el juego en http://127.0.0.1:5173 y lo abre en el navegador
npm run dev        # servidor de desarrollo en http://127.0.0.1:5173 (sin abrir el navegador)
npm run pruebas    # lógica pura en node, sin navegador (65 pruebas)
npm run humo       # navegador real: campaña completa + dos pestañas jugando una partida en red
npm run simular    # 450 partidas por misión: balance de las misiones 3, 4 y 5
npm run captura    # captura sin pantalla → capturas/actual.png
npm run build      # build de producción
```

## Cómo se entra

```
Arranque → pantalla de título (contexto) → menú principal
                                            ├─ Campaña   → prólogo → m1…m5 → epílogo → menú
                                            └─ Multijugador → crear sala / unirse con código
                                                              → vestíbulo → el host inicia
                                                              → eliminación a 10 → resultado
                                                              → volver al vestíbulo (revancha)
```

- **Crear sala** genera un código de 4 letras (sin I ni O, para leerlo en voz alta).
- **Unirse** pide ese código. Si nadie contesta en 2,2 s, avisa de que la sala no existe.
- El vestíbulo muestra el código, la lista de jugadores y quién es el **anfitrión** (el más antiguo).
- Solo el anfitrión puede pulsar **EMPEZAR PARTIDA**; los demás ven «esperando a que el anfitrión empiece».
- La partida es **todos contra todos, primero a 10 bajas**. La vida depende de la clase (85/100/140), respawn a los 2,5 s y cuenta atrás 3-2-1. Clase y camuflaje se comparten al entrar en la sala y en cada snapshot.
- El **host valida los disparos** y simula las balas; los clientes predicen su movimiento y pintan los avatares.
- Si el anfitrión sale a mitad de partida, **el siguiente jugador hereda** el último estado y la partida continúa.
- Al terminar, el resultado muestra la **clasificación de la partida**, el anfitrión guarda los resultados en el ranking local y todos pueden volver al vestíbulo para la revancha.
- Cada partida abre con una **entrada cinematográfica** de 8,6 s (3,6 s si repites misión o revancha): plano del escenario, rótulo, objetivo, rival y una o dos líneas de Centinela. Se salta con **Espacio, Enter, Escape o clic**; después llega la cuenta atrás 3-2-1 de siempre. La entrada no depende del audio para terminar.
- El menú es claro y directo: Campaña y Multijugador como tarjetas grandes, y el panel de perfil con nivel, barra de XP, vista en vivo del operativo, clases y camuflajes. Ajustes y acabado llegan en la sesión 7.

La red sigue siendo **local, entre pestañas del mismo navegador**, con `BroadcastChannel`
(`src/red/salaLocal.js`). La interfaz ya habla el protocolo definitivo (`entrar`, `mover`, `empezar`,
`disparo`, `partida`, `tiro`, `evento`, `salir`), así que sustituir el transporte por Supabase Realtime
no cambia la lógica del juego. Para probarla: abre dos pestañas en `http://127.0.0.1:5173`, crea sala
en una y únete con el código en la otra; el anfitrión inicia cuando estén los dos.

### Supabase (preparado, sin conectar)

El ranking local funciona sin configuración. Para usar Supabase:

1. Ejecuta [`supabase/ranking.sql`](supabase/ranking.sql) en el SQL Editor (tabla + RLS).
2. Activa **Authentication → Providers → Anonymous Sign-Ins**.
3. Configura el proyecto antes de terminar una partida. Puedes hacerlo en la consola:

   ```js
   juego.configurarSupabase({
     url: 'https://TU-PROYECTO.supabase.co',
     anonKey: 'TU_ANON_KEY',
     accessToken: 'TOKEN_DE_LA_SESION_ANONIMA',
     userId: 'UUID_DEL_USUARIO',
   });
   ```

   O deja `window.__VATIO_SUPABASE__` con esa misma forma en `index.html`, antes del módulo del juego.

`src/red/rankingSupabase.js` usa esa configuración; si falta, el juego sigue con `localStorage`.
Las políticas permiten leer a todo el mundo y que cada sesión inserte solo su propio `user_id`.
El adaptador está probado contra la interfaz, pero no se conecta a ningún proyecto por defecto.

Captura con acción previa (para fotografiar una parte concreta):

```powershell
$env:CAPTURA_EVAL='juego.irAMision(4); juego.saltarCuentaAtras()'
node tools/captura.mjs http://127.0.0.1:5173/ capturas/loquesea.png
```

## Presentación visual

La campaña ocurre en una estación de neón en un atardecer espacial: cielo con degradado, estrellas, un planeta
anillado, ciudad lejana, rejilla de energía, haces de luz, carteles y cristales flotantes.

El multijugador se juega en el **Distrito 09**: cuatro manzanas de edificios alrededor de dos avenidas en cruz,
una plaza central con un faro holográfico, callejones para wall-run, escalerillas a las azoteas, una pasarela
elevada, contenedores, coches y farolas. El horizonte lo cierra una silueta de rascacielos con ventanas encendidas.

Cada partida abre con una **entrada cinematográfica** propia: la cámara recorre la arena o el distrito mientras
aparecen el rótulo, el objetivo, el rival y la transmisión de Centinela. El briefing de la misión resume el
objetivo y deja el diálogo para la entrada, así no se cuenta dos veces. Al acabar (o al saltarla) empieza la
cuenta atrás 3-2-1 y se cede el control.

Los avatares son **personas con implantes tecnológicos**: rostro, pelo, ropa táctica y chaleco con placas,
puerto pectoral iluminado, mochila de batería, un brazo y una pierna cibernéticos, óptica en un ojo y puertos en
la nuca, además de anillo en los pies, fusil y placa de nombre. El jugador lleva el fusil de asalto **VK-7** en
primera persona, modelado con receptor superior e inferior, raíl Picatinny, guardamanos con ranuras M-LOK, cañón
con freno de boca, cargador curvo, culata regulable, mira holográfica, linterna táctica, manos enguantadas y un
implante en la muñeca; tiene retroceso, balanceo, fogonazo, humo, casquillos expulsados y pose de mira al apuntar.

Las balas se ven: núcleo blanco, halo, cola y una trazadora de energía. Las propias son cian y las rivales
naranjas. Al impactar en paredes saltan chispas; al impactar en un operativo salen gotas de sangre en la
dirección del disparo, y al caer deja un charco, restos orgánicos, piezas metálicas del implante y chispas del
circuito. El render va a resolución completa con antialias, `ACESFilmicToneMapping` y sombras suaves; el HUD y
los menús siguen en DOM para que el texto se lea nítido, con una viñeta suave que centra la mirada en la arena.

La iluminación está contenida a propósito: exposición baja, luces de relleno suaves y destellos más cortos,
para que el neón dé color sin deslumbrar la pantalla.

### Rediseño «claridad y presencia» (0.6.0)

- **Estilo compartido:** tokens CSS en `src/ui/estilo.js` (cian, ámbar, violeta, superficies, tipografía mono)
  y generador de muestras de camuflaje para que menú, HUD y resultado hablen el mismo idioma visual.
- **Menú:** título con vitrina del operativo; menú principal con tarjetas grandes de Campaña y Multijugador y
  panel de perfil a la derecha con nivel, barra de XP animada, **vista en vivo del personaje** enmarcada en el
  panel (la vitrina 3D se coloca delante de la cámara), comparativa de clases y rejilla de camuflajes con
  muestra de patrón, nivel de desbloqueo y estado equipado. Multijugador, vestíbulo y ranking comparten el
  mismo tratamiento.
- **HUD:** objetivo y cronómetro arriba a la izquierda; vida, clase, camuflaje e iniciales abajo a la izquierda;
  marcador y tabla de red arriba a la derecha; retícula con estado de mira, pulso de disparo y marca de golpe
  (normal o de baja); avisos contextuales que se apagan solos y viñeta de daño/peligro.
- **Resultado:** cabecera con medalla, cifras de la partida, clasificación y tarjeta de progreso con barra de XP
  animada, aviso de subida de nivel y camuflaje desbloqueado con su muestra.
- **Escena y ciudad:** atardecer más cálido y luminoso, arquitectura violeta con remates de neón, niebla por
  capas, rutas de pared marcadas hacia la plaza, balizas de objetivo y de aparición, y suelo con rejilla de
  energía. El Distrito 09 añade guías de luz en aceras, flechas hacia la plaza, toldos, antenas y pulsos de neón.
- **Arma y personajes:** VK-7 reencuadrado con líneas de energía cian que adoptan el acento del camuflaje
  equipado, luces propias y retroceso/fogonazo expuestos; operativos con materiales de ropa y placas más
  contrastados, sombra de contacto y anillo de energía. La placa de nombre se dibuja sobre fondo de cristal
  oscuro para leerse sobre cualquier escena.
- **Sensación de juego:** la cámara acompaña cada disparo con un retroceso breve, se inclina al deslizarse o
  correr por la pared y amplía un poco el FOV; recibir daño añade sacudida y viñeta roja; los impactos y las
  bajas cambian la marca de la retícula y los avisos. Todo es respuesta visual: la lógica de bots y de red no
  cambia y sigue siendo determinista.

## Sonido

Todo el audio es procedural con Web Audio, sin archivos externos: no hay que descargar nada.

- **Música de menú:** un loop alegre a 116 BPM en Do mayor (bajo, arpegio, bombo y charles) que solo suena en el título, el menú, el multijugador y el vestíbulo.
- **Disparo:** ruido filtrado con caída de tono y un golpe grave; el de los bots baja de volumen con la distancia.
- **Slide:** siseo corto al empezar a deslizarse.
- **Pared:** roce al engancharse a una pared para el wall-run.

Los navegadores bloquean el audio hasta el primer gesto del usuario. La música arranca en cuanto haces
el primer clic o pulsas una tecla; si recargas la página, volverá a esperar ese gesto.

## Controles

- **WASD** mover · **ratón** mirar (clic para capturar el ratón)
- **Clic** disparar · **clic derecho** apuntar con la mira (más precisión, menos dispersión)
- **Espacio** saltar (dos veces en el aire; en una pared, salto de pared)
- **Q / Shift / C** deslizarse (slide)
- **1-4** gestos y bailes: saludar, bailar, celebrar y provocar (vista en tercera persona;
  dispara, salta o muévete para salir)
- **F3** (o Fn+F3) panel de datos: fps, llamadas de dibujo, velocidad, estado, vida, red
- **R** repite la misión recién completada (vuelve a su briefing)
- **MENÚ** (abajo a la derecha) deja la partida y vuelve al menú principal

## La historia (0.6.0)

Prólogo → 5 misiones → epílogo, todo contra operativos con implantes (los bots de la lógica):

| # | Misión | Regla |
|---|---|---|
| 1 | Despierta | Alcanza la zona de recarga |
| 2 | Primer contacto | Elimina al operativo de prueba |
| 3 | El rival | Sobrevive 45 s a Trueno |
| 4 | El torneo | Primero a 10 bajas contra 3 operativos |
| 5 | La final | Primero a 15 contra Trueno + 2 operativos; empiezas 0–3 y con las luces bajas |

Los operativos llevan placas subdérmicas que reducen el daño recibido (`blindaje` en `src/logic/bots.js`).
En combate no se quedan quietos: orbitan, alternan el strafe, hacen ráfagas de esquiva laterales, saltan y,
al recibir un impacto, rompen la línea de fuego con una esquiva reactiva.

## Progresión, clases y camuflajes (0.6.0)

El perfil del jugador se guarda en `localStorage` (`vatio:perfil:v1`, `src/red/perfilLocal.js`) con XP,
clase equipada y camuflaje equipado. La lógica pura vive en `src/logic/progresion.js`:

- **Nivel y XP:** del nivel 1 al 25; el nivel `n` pide `100 + (n-1)·50` XP para el siguiente. Cada misión
  superada de campaña y cada partida en red terminada dan XP; la pantalla de resultado muestra el progreso,
  la subida de nivel y los camuflajes desbloqueados.
- **Clases jugables (3):**

  | Clase | Vida | Velocidad | Cadencia | Daño | Dispersión | Blindaje |
  |---|---:|---:|---:|---:|---:|---:|
  | Asalto | 100 | 100 % | 100 % | 100 % | 100 % | 0 % |
  | Pesada | 140 | 90 % | 88 % | 105 % | 115 % (más abierta) | 20 % menos daño recibido |
  | Explorador | 85 | 112 % | 110 % | 92 % | 80 % (más precisa) | 4 % menos daño recibido |

  La clase cambia la vida máxima, el daño recibido, el arma y la velocidad de movimiento (también en red:
  el host valida la cadencia con el arma de la clase y aplica su blindaje). Los operativos tienen piezas
  distintas por clase (placas de muslo y peto extra en Pesada; capucha, bandana y visor en Explorador).
- **Camuflajes (10):** se desbloquean al alcanzar los niveles 1, 2, 3, 4, 5, 7, 9, 12, 15 y 20. Cada uno
  define color, acento y patrón procedural (`liso`, `digital`, `camuflaje`, `rayas`, `hexagonal`) aplicado
  a la ropa del personaje; se puede cambiar en el menú principal y viaja por la red. Un camuflaje bloqueado
  se normaliza a `chispa`.

### Secuencia de muerte

Al caer un operativo (bot o remoto) no estallan los despojos de golpe: durante 1,3 s el personaje se
tambalea y cae de bruces mientras salen oleadas temporizadas de sangre y chispas del implante (impacto
inicial, sacudida a 0,22 s, derrumbe a 0,55 s) y en el tramo final (0,9 s) brotan el charco grande, dos
charcos secundarios, siete despojos —tres con piezas del implante iluminadas— y un fogonazo. La animación
está en `animarMuertePersonaje` (`src/render/personaje.js`) y el estado cronometrado en `src/render/combate.js`.

Reglas de las partidas por puntos:

- Cada baja del jugador suma 1; cada muerte o caída del jugador suma 1 al rival.
- Los bots reaparecen a los 2,5 s. Al morir no se reinicia la partida: reapareces con 1,2 s de protección.
- La cuenta atrás 3-2-1-¡YA! solo se usa en las misiones por puntos; el cronómetro arranca al terminar.
- Las estadísticas de campaña (tiempo, bajas, derribos, caídas) solo suman misiones ganadas.
- Perder muestra **Derrota** con reintento; ganar la final muestra el epílogo con el total de la campaña.

## Multijugador en red (0.6.0)

| Pieza | Valor |
|---|---|
| Mapa | Distrito 09 (ciudad, calles en cruz, azoteas y pasarela) |
| Modo | Todos contra todos |
| Victoria | Primero a 10 bajas |
| Vida | Según clase: 85 (Explorador) / 100 (Asalto) / 140 (Pesada) |
| Daño del rifle | 20 base × multiplicador de clase; el blindaje de la víctima reduce lo recibido |
| Respawn | 2,5 s, con 1 s de protección |
| Cuenta atrás | 3,35 s (3-2-1-¡YA!) |
| Posiciones | 15 Hz por `BroadcastChannel` |
| Estado del host | 5 Hz (snapshots) |
| Balas | Simuladas por el host; el cliente pinta su trazadora y predice su movimiento |
| Herencia | El siguiente más antiguo adopta el último snapshot y sigue |
| Ranking | `localStorage` (`vatio:ranking:v1`, lo escribe el host con todos los jugadores); adaptador Supabase + SQL con RLS preparados |

El host comprueba que el disparo venga de un jugador vivo, con cadencia válida y desde cerca de su
última posición conocida. Así una pestaña no puede disparar desde el otro extremo de la arena ni
saltarse el enfriamiento. La lógica está en `src/logic/partidaRed.js` y se prueba sin navegador.

## Balance medido

`npm run simular` corre 150 partidas por modo (450 por misión). El jugador simulado tiene puntería perfecta y se limita a moverse de lado, así que los números son una cota, no una promesa:

| Misión | Modo | Gana | Tiempo medio | Marcador medio |
|---|---|---:|---:|---:|
| 3 · sobrevivir 45 s | Quieto | 0 % | 21,6 s | — |
| 3 · sobrevivir 45 s | Moviéndose | 3 % | 28,3 s | — |
| 3 · sobrevivir 45 s | Moviéndose y disparando | 85 % | 44,1 s | — |
| 4 · primero a 10 | Quieto | 0 % | 27,3 s | 0–10,0 |
| 4 · primero a 10 | Moviéndose | 0 % | 24,8 s | 0–10,0 |
| 4 · primero a 10 | Moviéndose y disparando | 99 % | 23,9 s | 10,0–6,2 |
| 5 · primero a 15 | Quieto | 0 % | 35,3 s | 0–15,0 |
| 5 · primero a 15 | Moviéndose | 0 % | 31,0 s | 0–15,0 |
| 5 · primero a 15 | Moviéndose y disparando | 73 % | 41,8 s | 14,5–13,5 |

La lección: correr no gana nada; hay que disparar. En la final, la ventaja inicial de Trueno (0–3) obliga a remontar: con juego activo el marcador medio acaba 14,5–13,5. El simulador aplica el mismo blindaje y la misma reacción al impacto que el juego (`danoEfectivoBot` y `reaccionarGolpeBot`).

Si hace falta más o menos presión, los números están en `CAMPANA` (`src/mundo/campana.js`) y en los valores por defecto de `crearBot` (`src/logic/bots.js`).

## Estado

- [x] **Sesión 1** — diseño en una página con el guion, escena base, panel F3, captura sin pantalla
- [x] **Sesión 2** — movimiento (doble salto, wall-run, slide) en lógica pura + misión 1 jugable con briefing
- [x] **Sesión 3** — armas con proyectiles, bots de steering, vida y misiones 2 (eliminar) y 3 (sobrevivir) con briefing
- [x] **Sesión 4** — hito 1: prólogo, misiones 4-5, cuenta atrás, marcador, derrota/epílogo y balance con partidas simuladas
- [x] **Sesión 5** — título con contexto, menú, crear/unirse a sala por código, vestíbulo y avatares que se mueven entre pestañas
- [x] **Sesión 6** — multijugador II: partidas a 10 en red, host autoritativo, disparos validados, respawn, herencia de anfitrión, ranking local y adaptador Supabase + SQL con RLS. Incluye el **rediseño visual**: arena neón para la campaña, Distrito 09 para el multijugador, operativos humanos con implantes y blindaje subdérmico, arma VK-7 detallada en primera persona, sangre y despojos, balas visibles, música procedural, mira y gestos/bailes. **Ampliación:** perfil con XP/niveles, tres clases jugables, diez camuflajes desbloqueables y muerte animada por fases
- [ ] Sesión 7 — juego completo: estados, ajustes, ayuda y acabado
- [ ] Sesión 8 — release y defensa (1.0)

## Evidencia visual

- `capturas/visual-titulo.png` — título con la vitrina del operativo con implantes y el letrero CHISPA
- `capturas/visual-menu.png` — menú principal sobre la arena
- `capturas/visual-ciudad.png` — Distrito 09 visto desde el menú de multijugador
- `capturas/entrada-campana.png` — entrada cinematográfica de una misión con Centinela y el objetivo
- `capturas/entrada-red.png` — entrada de una partida en el Distrito 09 con el rival y el objetivo
- `capturas/visual-vestibulo.png` — vestíbulo con el código y la lista de jugadores
- `capturas/visual-arena.png` — partida de campaña con HUD, arma y trazadoras
- `capturas/visual-bala.png` — detalle de una bala de energía y su estela
- `capturas/visual-bot.png` — operativo con implantes del Distrito 09 de cerca, con el ojo cibernético y el fusil
- `capturas/visual-emote.png` — gesto de saludo con el avatar en tercera persona
- `capturas/visual-mira.png` — vista de mira con el arma centrada y el FOV reducido
- `capturas/sesion-06-titulo.png` — pantalla de título con el contexto
- `capturas/sesion-06-menu.png` — menú principal
- `capturas/sesion-06-multijugador.png` — crear sala, unirse con código y ranking local
- `capturas/sesion-06-vestibulo.png` — código, lista de jugadores y botón de inicio del anfitrión
- `capturas/sesion-06-arena.png` — partida en red con tabla de jugadores
- `capturas/sesion-06-resultado.png` — resultado, clasificación de la partida y opción de revancha
- `capturas/sesion-06-ranking.png` — ranking local tras la partida
- `capturas/sesion-05-*.png` — título, menú, multijugador, vestíbulo y arena de la sesión 5
- `capturas/sesion-04-*.png` — campaña completa: prólogo, cuenta atrás, torneo, derrota, final y epílogo

Las capturas `sesion-06-*` y las de `visual-emote.png` / `visual-mira.png` se regeneran al ejecutar
`npm run humo`; el resto de `visual-*` se hicieron con `tools/captura.mjs` (algunas con `CAPTURA_EVAL`
para colocar la cámara o congelar un fotograma).
