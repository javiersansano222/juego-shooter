# Historial de cambios — IRON VEIL

Todas las versiones relevantes del proyecto. El detalle de sesiones y fases vive en
[README.md](README.md) y [diseno.md](diseno.md); el manual de juego está en
[docs/MANUAL.md](docs/MANUAL.md) y la guía de exposición en [docs/DEFENSA.md](docs/DEFENSA.md).

## [1.6.0] — 2027-01-02 — «Vecindario futurista, ejecuciones y podio con personajes»

El Vecindario da el salto a colonia residencial futurista, se añaden ejecuciones cuerpo a cuerpo al estilo de Titanfall 2 y el podio final muestra a los personajes reales de los tres mejores.

### Vecindario futurista

- **Casas (`tools/blender_vecindario.py`, `vecindario.glb`):** paneles solares inclinados con marcos y tiras de neón, antena con baliza y aro luminoso, radomo, caja de energía en el tejado, unidades y conductos laterales, terminal holográfico de pared, tiras de neón en fachada, esquinas y porche. Plantillas nuevas de pod técnico, barrera de energía, cajas, jardinera, kiosco y coche de suspensión; fuente, gazebo, juegos, árboles, banco, farola y buzón con neón.
- **Obstáculos y cobertura (`src/mundo/vecindario.js`, `src/render/vecindario.js`):** 155 cajas de colisión (antes 113): 10 pods (4 × 3 × 2,8 m), 12 barreras de energía, 8 pilas de cajas, 8 jardineras en las entradas del parque, 4 kioscos holográficos, 4 coches de suspensión, 25 árboles, 16 vallas, 8 setos, 12 farolas y 8 bancos. Todos los elementos nuevos se dibujan con `InstancedMesh`; los hologramas usan material físico cian translúcido.
- **Horizonte y ambiente:** 30 torres lejanas con bandas de neón (cian, ámbar, rosa, verde), luna lejana con halo en el shader del cielo, suelo y setos más fríos, líneas viales luminosas, flores y pétalos cian/violeta. Medido en navegador a 1280×720: ~150–210 llamadas y 75 fps con vsync.

### Ejecuciones estilo Titanfall 2

- **Lógica pura (`src/logic/ejecuciones.js`):** `EJECUCION` (alcance 2,7 m, duración 1,35 s, recarga 2,2 s, umbral de vida 45 %), `esPorDetras`, `victimaEjecutable`, `elegirObjetivoEjecucion` y `faseEjecucion` (acercar, agarrar, golpear, derribar, recuperar). Se puede ejecutar por la espalda o a un enemigo herido y sin protección de reaparición.
- **Campaña (`src/main.js`, `src/render/personaje.js`):** tecla **F**. Al ejecutar se bloquea el control, el avatar del jugador y la víctima se animan por claves (`ejecucion` / `ejecutado`), una cámara cinematográfica en tercera persona sigue la acción, suena un golpe, tiembla la cámara y al terminar el bot muere con el gore y suma la baja. Cartel `EJECUCIÓN · nombre` y sonido propio `audio.ejecucion()`.
- **Multijugador (`src/logic/partidaRed.js`, `src/red/salaLocal.js`, `src/main.js`):** el cliente envía la petición al anfitrión; `ejecutarJugadorRed` valida distancia, espalda/vida baja, protección, bando y recarga, remata al objetivo y emite `baja.ejecucion`. El anfitrión difunde el evento `ejecucion` y el atacante reproduce la cinemática local con el remoto congelado; el gore y la muerte visual se lanzan al acabar la animación.
- **Pruebas:** 2 comprobaciones puras nuevas (reglas/fases y ejecución en red con recarga, bando y baja) y 2 de humo (inicio con F y cartel en campaña; remate del bot y baja).

### Podio 3D con personajes

- **`src/render/podio.js`:** escenario 3D sobre fondo holográfico con tres bloques metálicos (oro, plata, bronce), focos, anillos y confeti; sobre ellos se montan los operativos reales de los tres mejores con su clase y camuflaje. El ganador celebra, los demás posan con el arma en reposo; cada uno lleva cartela con puesto, nombre, bajas, clase, equipo y marca `TÚ`.
- **Resultado (`src/ui/hud.js`, `src/main.js`):** en multijugador el panel se alinea a la izquierda y deja ver el podio 3D a la derecha; la lista de clasificación se conserva. El podio DOM se mantiene en el documento para accesibilidad y pruebas.

### Postura del fusil en tercera persona

- **`src/render/personaje.js`:** dos posturas con transición suave: **reposo** (fusil portado en diagonal baja entre ambas manos, lejos del pecho) y **hombro** (al disparar durante 1,15 s, con retroceso). `POSE_OBJETIVO` y `POSE_REPOSO` sustituyen a la antigua pose única; se conserva la animación de disparo de bots y remotos.

### Pruebas y publicación

- `npm run pruebas`: 8 suites, **113 comprobaciones**; `npm run humo`: **118 comprobaciones**; `npm run build` verificado.
- Capturas nuevas `sesion-14-vecindario-futurista.png` y `sesion-13-ejecucion.png`; `sesion-13-vecindario*.png` y `sesion-06-resultado.png` actualizadas.
- Versión **1.6.0** en paquete, lockfile, `src/version.js`, HTML, `Vatio`, API y menú; documentación y `prueba-release` actualizadas; tag `v1.6.0` y release de GitHub con `iron-veil-1.6.0-web.zip`.

## [1.5.0] — 2027-01-02 — «Vecindario, podio y arma al hombro»

Nuevo mapa multijugador modelado con Blender, podio con el top 3 de la partida y corrección del arma en tercera persona.

### Podio de la partida

- **`src/ui/hud.js`:** la pantalla de resultado muestra un podio con los tres mejores jugadores (1.º en el bloque central dorado, 2.º a la izquierda en plata y 3.º a la derecha en bronce), con medalla, nombre, puntos y distintivo de equipo cuando se juega por bandos. Debajo se mantiene la clasificación completa. Con dos jugadores se muestran solo los dos primeros puestos.

### Fusil al hombro

- **`src/render/personaje.js`:** el fusil en tercera persona deja de estar centrado sobre el pecho y pasa a ir encarado al hombro derecho: culata en el hombro, cañón con leve convergencia, mano derecha en la empuñadura y izquierda en el guardamanos. `POSE_ARMA` incluye hombros, brazos, antebrazos y manos; el arma se ancla a escala 0,72 en `(-0,128; 1,416; 0,297)`. Se conserva el retroceso de disparo de la 1.4.1.

### Mapa Vecindario (multijugador)

- **Datos puros (`src/mundo/vecindario.js`):** barrio residencial de 120 × 120 m con 10 casas (4 grandes, 2 laterales y 4 pequeñas), porches, 4 coches, 8 setos con cuatro entradas al parque, 16 vallas blancas, fuente central, gazebo octogonal, torre de juegos con escalera y tobogán, 8 bancos, 12 farolas y 24 árboles. 113 cajas de colisión y 30 apariciones libres (15 por equipo).
- **Modelos con Blender (`tools/blender_vecindario.py`, `npm run vecindario`):** Blender 4.2 exporta `public/modelos/vecindario/vecindario.glb` con las plantillas `PROP_*`: casas con tejado a dos aguas, porche, ventanas, puertas, chimenea y materiales por nombre; fuente hueca, gazebo, juegos, dos árboles, banco, farola, buzón, coche y arbusto.
- **Render (`src/render/vecindario.js`):** `InstancedMesh` para casas (color por instancia de pared y tejado), árboles del mapa y del anillo lejano, bancos, farolas, coches, buzones, arbustos, setos, vallas (~miles de piezas), ~1.700 matas de césped con viento en shader y flores con color por instancia. Materiales PBR procedurales (césped, tabla horizontal, teja, madera, corteza, piedra, metal, cristal físico, agua transparente) y texturas de asfalto y pavimento. Sol propio con sombra ortogonal ±64 m, luces de relleno y entorno PMREM diurno (`src/render/entorno.js`).
- **Nubes volumétricas y partículas:** el cielo de `src/render/escena.js` añade un modo Vecindario con nubes volumétricas raymarched (fbm animado por viento, sombreado hacia el sol y transmisión; 8 pasos en MEDIA, 5 en BAJA y 10 en ALTA). `vecindario.js` añade 150 partículas de agua en la fuente y 320 pétalos/polen animados en el vertex shader. `pixel.js` incorpora etalonaje diurno y bloom moderado para este entorno.
- **Vestíbulo y red:** `MAPAS_RED` y `normalizarMapaRed` (`src/logic/modosRed.js`); el anfitrión elige Distrito 09 o Vecindario en el vestíbulo y `salaLocal` lo sincroniza (latido y evento `mapa`). `partidaRed` guarda el mapa en la partida y en los snapshots (se conserva al heredar el anfitrión) y usa `APARICIONES_VECINDARIO`; `main.js` cambia el escenario, la cámara aérea, colisiones, reapariciones y textos de HUD/entrada/tabla/resultado.
- **Medido en navegador (1280×720, RX 6600):** ~145–152 llamadas de dibujo, ~133 k triángulos y 75 fps con vsync en el Vecindario.

### Pruebas y publicación

- `npm run pruebas`: 8 suites, **111 comprobaciones** (3 nuevas: sincronización del mapa en la sala; estructura, apariciones libres y 120×120 del Vecindario; mapa y apariciones en partida/snapshot).
- `npm run humo`: **116 comprobaciones** (selector de mapa y sincronización host/invitado, cambio de escenario, podio en resultado y en equipos).
- `npm run build` verificado. Capturas nuevas `sesion-13-vecindario.png`, `sesion-13-vecindario-aerea.png` y `sesion-13-vestibulo-vecindario.png`.
- Versión **1.5.0** en paquete, lockfile, `src/version.js`, HTML, `Vatio`, API y menú; documentación y `prueba-release` actualizadas; tag `v1.5.0` y release de GitHub con `iron-veil-1.5.0-web.zip`.

## [1.4.1] — 2027-01-02 — «Animación de disparo en personajes»

Los operativos en tercera persona (bots y jugadores remotos) dejan de verse estáticos al disparar: el arma
está visible, los brazos y las manos acompañan cada disparo con retroceso y el fogonazo sale de la boca real
del fusil.

### Animación de disparo

- **Retroceso procedural (`src/render/personaje.js`):** `dispararPersonaje(grupo)` marca un disparo durante
  0,26 s y `animarOperativoGLB` aplica una curva de retroceso sobre `POSE_ARMA` (hombros, brazos, antebrazos
  y manos) y sobre el fusil anclado al torso: retrocede 7 cm y cabecea 0,14 rad en el espacio local del hueso,
  volviendo suave a la pose. Funciona parado, andando, corriendo y también con el cuerpo procedural de respaldo.
- **Boca del fusil y fogonazo (`src/render/combate.js`):** `fuegoBot(id, { color, x, y, z })` localiza la
  malla del bot o del remoto, llama a `dispararPersonaje` y coloca el fogonazo y las chispas en la boca real
  del VK-7 en tercera persona (usa la posición lógica si el GLB aún no está montado). `combate.disparo` se
  mantiene para impactos y usos previos.
- **Bots y remotos (`src/main.js`):** los disparos de los bots de campaña y los proyectiles visuales de red
  (`agregarProyectilVisual`) llaman a `combate.fuegoBot`, así que en multijugador los disparos del resto de
  operativos también mueven el arma y las manos. El fusil permanece visible en la pose de tiro (solo se oculta
  en gestos y al morir).
- **Pruebas:** `npm run humo` añade una comprobación que monta un operativo GLB, dispara y verifica que
  cambian los seis huesos de brazos/manos, que el fusil está visible, que retrocede en posición y giro y que
  vuelve a la pose.

### Pruebas y publicación

- `npm run pruebas`: 8 suites, **108 comprobaciones**; `npm run humo`: **112 comprobaciones**; `npm run build`
  verificado.
- Versión **1.4.1** en paquete, lockfile, `src/version.js`, HTML, `Vatio`, API y menú; documentación y
  `prueba-release` actualizadas; tag `v1.4.1` y release de GitHub con `iron-veil-1.4.1-web.zip`.

## [1.4.0] — 2026-12-31 — «IA táctica, habilidades y calidad automática»

Los bots de campaña combaten con coberturas, las tres clases reciben habilidades con contrajuego y la
calidad gráfica gana un preset AUTO con precarga de armas.

### IA táctica con coberturas

- **Perfiles (`src/logic/bots.js`):** `PERFILES_BOT` define `asalto` (equilibrado), `pesada` (más lenta,
  presiona y usa menos flancos) y `explorador` (más rápido, más coberturas y flancos). `crearBot` acepta
  `perfil`, `normalizarPerfilBot` cae en `asalto` y `decision.velocidad` se pasa a `paso`.
- **Coberturas derivadas del mapa:** `puntosDeCobertura(mapa, jugador, bot)` encuentra puntos alrededor de
  obstáculos altos desde los que el bot queda oculto (cabeza y torso) respecto al jugador, con suelo pisable
  y espacio libre; `elegirCobertura` devuelve el mejor. Todo es lógica pura y determinista.
- **Estados tácticos:** `ninguna → cubrir → cubierto → asomar → cubrir/cubierto` o abandonar; `flanquear`
  rodea al jugador por el flanco elegido. Los bots se repliegan al estar heridos, se asoman a disparar, se
  replantean si tardan más de 2,4 s en llegar, no saltan mientras están en táctica y mantienen la regla de
  disparar solo con línea de visión. `reiniciarTacticaBot` limpia el estado al reaparecer.
- **Arena de combate:** dos contenedores de cobertura de 1,9 m en los flancos norte (`contenedor-oeste` y
  `contenedor-este`), con marco ámbar y asas cian en `escena.js`; dejan libres el carril central y la ruta
  de la misión 1. Trueno usa perfil `pesada`; la misión 4 reparte `asalto` + `pesada` + `explorador` y la 5
  usa Trueno `pesada` + `explorador` + `asalto`.
- **Balance (`npm run simular`):** misión 3: 85 % (activo, 43,8 s); misión 4: 100 % (24,6 s, 10,0–5,6);
  misión 5: 82 % (44,2 s, 14,7–13,1). El jugador simulado se mueve por la zona de duelo al sur de los
  contenedores (z 15,8–23).

### Habilidades de clase con contrajuego

- **Asalto · Impulso:** embestida horizontal de 14 m/s durante 0,28 s; recarga 8,5 s. Lineal y sin daño.
- **Pesada · Escudo cinético:** escudo frontal (~109°) de 2,6 s que absorbe hasta 55 de daño; ralentiza un
  35 % mientras está activo; recarga 14 s. Los golpes por la espalda o laterales no se absorben; al agotarse
  se rompe y el daño restante pasa a la vida.
- **Explorador · Paso aéreo + pulso:** impulso de 16 m/s (0,34 s; en el aire mantiene altura) y pulso de
  rastreo que marca objetivos a 20 m durante 4 s; recarga 7,5 s.
- **Lógica y movimiento (`src/logic/habilidadesMovimiento.js`, `src/logic/movimiento.js`):**
  `factorVelocidadHabilidad`, `esGolpeFrontal` y `absorberDanoHabilidad`; el estado suma `escudo`,
  `pulsoTiempo`, `pulsoRadio` y `pulsoVersion`; `paso` aplica la lentitud del escudo.
- **Red (`src/logic/partidaRed.js`, `src/red/salaLocal.js`, `src/main.js`):** el escudo restante se sincroniza
  en `sala.mover` y el host aplica la absorción frontal en `pasoPartidaRed`, devolviendo `absorbido` y
  `escudo` en el evento de golpe; el cliente actualiza su escudo y HUD. El pulso marca también remotos y
  filtra compañeros en duelo por equipos.
- **Aspecto, HUD y sonido:** media caña de energía delante de la cámara con destello al absorber y doble onda
  expansiva del pulso (`src/render/efectosHabilidad.js`); marcadores con distancia (`src/ui/pulso.js`);
  indicador con texto dinámico y barra de progreso (`src/ui/indicadorHabilidad.js`); firmas sonoras
  `habilidad(clase)` y `escudoGolpe(roto)` (`src/audio/audio.js`); textos nuevos en menú y ayuda.

### Rendimiento y calidad automática

- **Preset AUTO (`src/render/calidad.js`, `src/render/pixel.js`, `src/main.js`):** cuarto preset que parte
  de la base MEDIA y usa `pasoControlAdaptativo` con histéresis: si los fps bajan de 55 durante 2 s baja de
  escalón (1,0x con SMAA+bloom → 0,85x → 0,70x sin SMAA ni bloom) y lo recupera tras 6 s por encima de
  58 fps; `pixel.aplicarAdaptativo` cambia resolución interna, SMAA y bloom sin tocar texturas ni sombras.
  Los ajustes (`baja/media/alta/auto`) se muestran en una fila de cuatro botones en menú y ajustes.
- **Precarga de armas (`src/render/arma.js`):** `arma.precargar()` carga en tiempo muerto los GLB de las
  seis armas de una en una; `armasPrecargadas` (API de depuración) lo verifica. En pruebas locales las seis
  están listas antes de 2,5 s.
- **Medido en navegador:** AUTO bajó de nivel 0 → 1 a los ~2,7 s y → 2 a los ~5,1 s simulando 25 fps, y
  volvió a nivel 1 tras 6 s a 75 fps.

### Pruebas y publicación

- `npm run pruebas`: 8 suites, **108 comprobaciones** (27 combate, 23 red, 3 nuevas de calidad en ajustes);
  `npm run humo`: **111 comprobaciones** (añade el botón AUTO); `npm run build` verificado.
- Nueva hoja de contacto `capturas/sesion-12-ia-habilidades.png`.
- Versión **1.4.0** en paquete, lockfile, `src/version.js`, HTML, `Vatio`, API y menú; documentación y
  `prueba-release` actualizadas; tag `v1.4.0` y release de GitHub con `iron-veil-1.4.0-web.zip`.

## [1.3.1] — 2026-12-31 — «Brazos, rifle y rendimiento»

Corrección de la pose de los operativos y del rifle en tercera persona, y optimización del renderizado
para eliminar los tirones de la 1.3.0.

### Correcciones

- **Pose de brazos:** se restaura la pose de arma original (`POSE_ARMA`), que coloca ambas manos sobre el
  fusil; la variante introducida en la 1.3.0 levantaba un brazo y dejaba el arma mal sujeta en el menú y en
  partida.
- **Rifle en tercera persona:** se corrige la geometría del VK-7 de los operativos. El guardamanos, su raíl
  y las ranuras estaban detrás del receptor (solapados con la culata) y el cañón quedaba despegado; ahora el
  guardamanos va delante del receptor, el raíl superior y las ranuras lo recorren, el cañón conecta con él y
  la linterna va montada en el guardamanos. Se ajustan escala y posición del arma al pecho.

### Rendimiento

- **Equipo por lotes:** los materiales del equipo se agrupan en lotes compartidos entre todos los
  operativos (tela/polímero y metal con color por vértice, lente, acento emisivo y parche cacheado). Cada
  operativo pasa de ~130 mallas de equipo a ~30-35; las piezas pequeñas usan cajas simples y cilindros,
  esferas y arcos con menos segmentos; el equipo ya no se redibuja en el mapa de sombras (el cuerpo GLB
  sigue proyectándola).
- **Gore por lotes:** gotas, niebla y chispas/fogonazos se dibujan con tres lotes instanciados
  (`InstancedBufferGeometry` + shader de billboard, con atlas 2×2 para las gotas) en lugar de cientos de
  sprites con su propio material; los charcos y salpicaduras usan seis `InstancedMesh` (3 patrones × 2) con
  materiales compartidos en vez de una malla y un material clonado por mancha; los despojos ya no proyectan
  sombra. Las texturas de gore se crean una vez y los lotes se compilan en el primer fotograma.
- **Manos y cambio de arma:** los materiales de guantes y mangas se generan una sola vez (texturas
  compartidas) y las manos se reutilizan entre armas al equipar, reaparecer o cambiar de arma. Desaparecen
  los tirones de ~50-70 ms que provocaban las reconstrucciones de manos al morir o cambiar de arma.
- **Medido en navegador real (1280×720, misión con 3 bots):** de ~700-755 llamadas de dibujo y
  ~700-750 k triángulos a ~310-360 llamadas y ~375 k triángulos; 75 fps estables y ningún pico >25 ms en
  ventanas de 10 s (antes: 64-74 fps con picos de 290-370 ms y tirones de 67 ms cada ~3 s al reaparecer).

### Pruebas y publicación

- `npm run pruebas` (8 suites, 93 comprobaciones), `npm run humo` (110 comprobaciones) y `npm run build` en
  verde; hojas `capturas/sesion-11-personajes.png` y `capturas/sesion-11-gore.png` regeneradas con la pose y
  el rifle corregidos.
- Versión **1.3.1** en paquete, lockfile, `src/version.js`, HTML, `Vatio`, API y menú; documentación y
  `prueba-release` actualizadas; tag `v1.3.1` y release de GitHub con `iron-veil-1.3.1-web.zip`.

## [1.3.0] — 2026-12-30 — «Operativos y gore realista»

Los personajes ganan equipo táctico detallado y el sistema de gore se reescribe para resultar mucho más
orgánico, húmedo y variado según la zona del impacto.

### Personajes y equipo

- **Equipo táctico procedural (`src/render/personaje.js`):** `crearEquipoDetallado(clase, mat, opciones)`
  construye en coordenadas del modelo decenas de piezas por operativo —casco con carriles, NVG plegable,
  auriculares, boom mic y batería; portaplacas con MOLLE, cargadores, panel administrativo, radio con antena,
  torniquete, vaina, mochila con esterilla y tubo de hidratación; hombreras, codos, brazales, ordenador de
  muñeca, refuerzo mecánico, cinturón con bolsillos, cantimplora, granadas y funda; pistolera con pistola y
  cargadores en el muslo; rodilleras, espinilleras y botas blindadas; parches de clase— y las ata a los huesos
  del GLB (`Head`, `Spine01`, `Hips`, brazos, antebrazos, piernas y pies).
- **Variantes por clase:** **Pesada** añade placa pectoral gruesa, visor balístico, mandíbula con filtros,
  collarín, hombreras y rodilleras reforzadas, canana de cartuchos, falda inguinal y mochila de energía con
  baterías y cables; **Explorador** lleva monocular, capucha/pañoleta, visor rangefinder, pañoleta colgante,
  mochila ligera y cuerda enrollada; **Asalto** usa el equipo estándar con braga táctica.
- **Fusión y rendimiento:** las piezas se agrupan con `fusionarPorMaterial` para mantener pocas llamadas de
  dibujo por operativo, conservando el GLB base de una malla.
- **Materiales y desgaste:** `procesarMapaOperativo` añade barro, polvo, rozaduras y arañazos al mapa base;
  el tinte de camuflaje se mezcla con una base táctica más apagada; nuevos materiales tácticos (`telaTactica`,
  `lenteOptico`, `laton`, `naranja`), normal map reforzado y parches pintados por canvas.
- **Arma en tercera persona:** el fusil de los operativos se reconstruye con culata, receptor, guardamanos,
  cargador curvo, óptica con lentes, linterna y freno de boca.

### Gore realista

- **Sangre:** texturas procedurales de gotas (gruesa, estela y fina), niebla, tres charcos y tres salpicaduras
  radiales; pool de hasta 340 gotas con gravedad, estelas y micro-salpicaduras al impactar; 110 puffs de niebla
  que derivan y se disipan; 26 charcos húmedos con `clearcoat` y reflejos que crecen con retardo; 96
  salpicaduras persistentes con patrones de cast-off.
- **Muerte por fases y zonas:** impacto inicial con chorro direccional, chorros arteriales programados
  (0,07 s, 0,21 s, 0,38 s), sacudida y derrumbe con salpicaduras y primeros despojos, y golpe final con
  charcos grandes, salpicaduras radiales y lluvia de restos. `muerteBot` recibe `golpeX/Y/Z` y distingue
  **cabeza** (cráneo, sesos, huesos, carne e implante), **torso** (órganos, intestinos, costillas, carne, grasa
  e implantes) y **pierna** (carne, huesos, grasa e implante).
- **Despojos orgánicos e implante:** geometrías irregulares generadas por desplazamiento de vértices (músculo,
  órganos, sesos, grasa), intestinos en arco, huesos con estrangulamiento, costillas curvas, fragmentos de
  cráneo y placas/módulos del implante; física con gravedad, rebote, rozamiento y rotación, sangrado en vuelo,
  chispas del implante y mancha/salpicadura al caer.
- **Contratos intactos:** se mantienen las firmas de `actualizar`, `impacto`, `disparo`, `sangre` y
  `muerteBot` en `src/render/combate.js`; `src/main.js` solo añade las coordenadas del impacto.

### Pruebas y publicación

- `npm run pruebas` (8 suites, 93 comprobaciones) y `npm run humo` (110 comprobaciones) en verde; capturas
  nuevas `capturas/sesion-11-personajes.png` y `capturas/sesion-11-gore.png`.
- Versión **1.3.0** en paquete, lockfile, `src/version.js`, HTML, `Vatio`, API y menú; documentación y
  `prueba-release` actualizadas; tag `v1.3.0` y release de GitHub con `iron-veil-1.3.0-web.zip`.

## [1.2.0] — 2026-12-30 — «Arsenal realista»

Reconstrucción visual de las seis armas para abandonar el aspecto de bloque/juguete y acercarlas a
armamento real en primera persona.

### Modelos y ópticas

- **Geometría de alta fidelidad** en `src/render/armasModelos.js`: perfiles laterales extruidos y biselados,
  secciones extruidas, piezas torneadas (cañones, bocachas, visores, empuñaduras), raíles Picatinny con
  dientes, tornillería y pasadores, calados oscuros y rótulos grabados.
- **VK-7:** carabina AR con receptor superior/inferior perfilados, guardamanos M-LOK con ranuras, raíl
  continuo, linterna táctica con lente y abrazadera, óptica holográfica de ventana con retícula, palanca de
  carga en T, cargador de polímero curvo con costillas y culata regulable esqueletada con carrillera.
- **P-9 Cóndor:** pistola de servicio con corredera de acero y estrías, ventana de expulsión con cañón en
  cámara, punto rojo compacto, miras de respaldo, raíl inferior con luz táctica, armazón polimérico, aguja
  percutora y cargador dentro de la empuñadura.
- **Titán-12:** ametralladora con receptor estampado y remaches, tapa de alimentación, asa de transporte
  calada, escudo térmico perforado, cañón pesado con bloque de gas, bípode plegado, alza de apertura y punto
  protegido, caja de munición con refuerzos y cinta de cartuchos de latón visible.
- **Avispa-9:** subfusil con receptor perfilado, guardamanos M-LOK, empuñadura vertical, cañón con apagallamas
  ranurado, punto rojo tubular con torretas, cargador metálico con costillas y testigos, y culata retráctil
  de varillas.
- **Colmillo .50:** revólver con armazón de ventana, tambor de seis recámaras con acanaladuras y cartuchos
  visibles, cañón pesado con contrapeso, banda ventilada con postes, varilla de expulsor, freno de boca de
  tres puertos, alza ajustable, punto con inserto naranja, martillo con espolón y empuñadura de goma.
- **Halcón-2:** rifle de precisión de dos tonos (grafito + FDE) con guardamanos libre, cañón flotante con
  freno de tres puertos, bípode, cargador metálico, culata ajustable con carrillera y **mira telescópica de
  tubo abierto** con lentes, anillas, torretas, anillo de aumentos y retícula mil-dot iluminada.
- **Apuntado realista:** `mira.ojo` en cada arma acerca la cámara al plano de la óptica o alza para mirar a
  través de la ventana, el punto rojo, el alza de apertura o el tubo del visor (VK-7, P-9, Avispa-9, Titán-12,
  Colmillo .50 y Halcón-2).

### Materiales, luz y acabado

- **Materiales PBR (`src/render/arma.js`):** aluminio anodizado, acero pavonado, acero mecanizado, polímero
  negro, FDE, goma texturizada, latón, cristal de óptica oscuro y huecos mate; mapas de color/normal de
  ambientCG y rugosidad, grano, manchas y micro-rayas procedurales (`mapaDetalleArma`).
- **Rótulos grabados:** texturas alfa por arma (`texturaMarca`) con modelo, calibre y número de serie sobre
  el receptor, la corredera o el contrapeso.
- **Iluminación de estudio:** hemisférica neutra, clave cálida, relleno frío, contraluz y rebote suave en
  lugar de las luces cian/magenta; el entorno HDR del escenario mantiene los reflejos.
- **Manos tácticas:** guantes y mangas en tonos oscuros para contrastar con el arma.
- **GLB regenerados** con `npm run armas` (15–17 mallas y 19–35 k triángulos por arma).

### Pruebas y publicación

- `npm run pruebas` (8 suites, 93 comprobaciones) y `npm run humo` (110 comprobaciones) siguen en verde;
  el humo regenera las capturas de gameplay con las armas nuevas.
- Nuevas hojas de contacto `capturas/sesion-10-armas-cadera.png` y `capturas/sesion-10-armas-mira.png`.
- Versión **1.2.0** en paquete, lockfile, `src/version.js`, HTML, API y menú; documentación y `prueba-release`
  actualizadas; tag `v1.2.0` y release de GitHub con `iron-veil-1.2.0-web.zip`.

## [1.1.0] — 2026-12-30 — «Duelo en el Distrito 09»

Ampliación multijugador y de movimiento: mapa para **30 operativos**, **duelo por equipos** y **apoyo de mano**
en el wall-run.

### Multijugador y mapa

- **Distrito 09 ampliado a 280×280 m** (`LIMITES_CIUDAD`): se conserva el casco antiguo y se añade un anillo
  exterior con 16 edificios, avenida de circunvalación con carriles de neón, dos pasarelas, dos escalerillas
  a azoteas, contenedores, coches, barreras y tejados.
- **30 apariciones únicas y libres** (`APARICIONES_RED`): 15 del equipo CIAN (sur/este) y 15 del equipo ÁMBAR
  (norte/oeste), alternadas por índice y mirando al centro.
- **Lógica pura de modos** (`src/logic/modosRed.js`): `MAX_JUGADORES_RED = 30`, `LIMITE_RED = 10`,
  `LIMITE_EQUIPOS_RED = 20`, `MODOS_RED`, `normalizarModoRed`, `equipoDeIndice`, `siguienteAparicion` y
  `nombreEquipo`.
- **Duelo por equipos (CIAN vs ÁMBAR):** equipos alternos por índice ordenado de sala, tope de 30 jugadores,
  sin fuego amigo (`puedeDaniar` en `avanzarProyectiles`), victoria por 20 bajas de equipo, respawn que
  conserva el bando y avanza `+2` módulo 30, eventos y snapshots con `modo`, `equipo` y `puntosEquipo`.
- **Vestíbulo:** selector de modo (solo el anfitrión), aforo `x / 30 OPERATIVOS`, distintivos CIAN/ÁMBAR,
  botón «EMPEZAR DUELO» y sincronización del modo por latido y evento `modo` en `salaLocal`.
- **HUD y resultado:** marcador CIAN/ÁMBAR con `· TÚ`, «PRIMERO A 20», tabla desplazable de hasta 30 filas
  ordenada por bandos, resultado con ganador de equipo, marcador, clasificación con distintivos y avisos de
  baja propios/rivales. `window.juego` expone `modoSala`, `modoRed`, `equipoRed`, `puntosEquipoRed` y
  `maxJugadoresRed`.
- **Render del mapa ampliado:** suelo, aceras, guías, líneas, pasos de cebra, charcos y horizonte escalados
  al mapa de 280 m; farolas, árboles, mobiliario y carteles repartidos por el anillo; sombra direccional y
  skyline ampliados. Instanciado de las 30 balizas de aparición (anillos animados por instancia, discos y
  haces por equipo), carriles de wall-run, cuñas, líneas, farolas y recorte de sombras de piezas pequeñas de
  coches y contenedores. Los avatares remotos llevan el acento de neón de su equipo.

### Movimiento y primera persona

- **Apoyo de mano en pared:** nuevos campos de estado `apoyando`, `apoyoPared`, `ladoPared` y `tiempoApoyo`;
  ventana inicial de agarre de 0,36 s con más pegamento, gravedad reducida y tangente extra. El lado se
  calcula respecto a la vista y el salto de pared recarga un 45 % del tiempo de pared para encadenar.
- **Corrección de pared nula:** el wall-run usa `paredCercaAhora` en lugar de acceder a `e.pared` después de
  limpiarlo.
- **Primera persona:** `crearManoApoyo()` en `src/render/manos.js` (mano abierta enguantada con antebrazo),
  plantada en el lado de la pared en `src/render/arma.js`; el arma se aparta e inclina según el apoyo y
  `src/main.js` pasa `pared: { activo, lado, intensidad }` a `arma.actualizar`.

### Pruebas, rendimiento y publicación

- **Pruebas puras:** 93 comprobaciones (8 suites): +2 en movimiento (apoyo/lado/limpieza y freno de caída +
  encadenado) y +5 en red (30 apariciones libres y 15/15, tope de 30 y rechazo del 31, sin fuego amigo con
  puntuación/victoria/respawn +2, snapshots de equipos y propagación de modo en la sala local).
- **Humo:** 110 comprobaciones en navegador real, con selector de modo, aforo 30, cambio sincronizado de
  bando, entrada «DUELO POR EQUIPOS», HUD/marcador/tabla por equipos, marcador 19-0, victoria/derrota por
  equipos y vuelta al vestíbulo conservando el modo. Nuevas capturas `sesion-09-*`.
- **Rendimiento medido (1920×1080, Chrome con GPU):** 75 fps estables con vsync (13,3 ms) en el mapa
  ampliado; sin límite, 90–137 fps en calidad media según la vista (101 fps en alta y 128 fps en baja),
  ~960–1.800 llamadas y ~0,75–1,10 M triángulos.
- **Publicación:** versión **1.1.0** en `package.json`, `package-lock.json`, `src/version.js`, `index.html`,
  API y menú; documentación actualizada (`README.md`, `docs/MANUAL.md`, `docs/DEFENSA.md`, este historial);
  `prueba-release` actualizada; tag `v1.1.0` y release de GitHub con `iron-veil-1.1.0-web.zip`.

## [1.0.0] — 2026-12-29 — «Archivos de la ciudad»

Primera publicación final de **IRON VEIL**: juego completo, documentado, verificado y empaquetado.

### Publicación y documentación

- Versión **1.0.0** en `package.json`, `package-lock.json`, `src/version.js`, `index.html`, API
  `juego.version` y pantallas de título y menú.
- Documentación de release: [README.md](README.md), [docs/MANUAL.md](docs/MANUAL.md),
  [docs/DEFENSA.md](docs/DEFENSA.md) y este historial.
- Suite de publicación `tools/prueba-release.mjs` integrada en `npm run pruebas`: comprueba versión,
  scripts, documentación, créditos, recursos críticos, lanzador y limpieza del árbol.
- Build de producción (`npm run build`) verificado en servidor estático (`vite preview`), sin errores de
  consola ni peticiones fallidas.
- Tag `v1.0.0` y release de GitHub con el paquete jugable `iron-veil-1.0.0-web.zip`:
  https://github.com/javiersansano222/juego-shooter/releases/tag/v1.0.0

### Incluido en 1.0.0

- **Campaña completa:** prólogo, cinco misiones con briefing de expediente, entrada cinematográfica,
  ceremonia de despliegue, cuenta atrás, torneo a 10, final a 15 con luces bajas, derrota, epílogo,
  XP por misión, niveles 1–25 y desbloqueo de camuflajes.
- **Multijugador local:** salas por código de 4 letras con `BroadcastChannel`, vestíbulo, host
  autoritativo, validación de disparos y cadencia, respawn, herencia de anfitrión, ranking local y
  adaptador Supabase + SQL con RLS preparado.
- **Clases, camuflajes y arsenal:** tres clases con vida, velocidad, blindaje, habilidad y armas propias;
  diez camuflajes desbloqueables por nivel; seis armas (tres primarias y tres secundarias) con modelo GLB,
  PBR real 1K/2K, recarga animada, cambio en caliente y respaldo procedural.
- **Estados y ajustes:** pausa en campaña (reanudar, reiniciar, ajustes, ayuda, salir), ajustes de audio,
  música de menús, sensibilidad, eje Y, FOV, sacudida de cámara y calidad gráfica persistidos en caliente.
- **Ayuda y acabado:** manual de campo, briefings de expediente con dotación y consejo, pantalla de
  resultado con progreso, portada animada y tienda visual coherente.
- **Realismo por fases:** HDRI 2K y texturas 1K/2K con presets de calidad; fachadas PBR y props GLB;
  vegetación con tarjetas alfa y sombras recortadas; armas GLB optimizadas; operativos riggeados GLB con
  animaciones, camuflajes y equipo de clase.
- **Calidad:** `npm run pruebas` (8 suites, 86 comprobaciones), `npm run humo` (101 comprobaciones en
  navegador real), `npm run build`, `npm run simular` (450 partidas por misión) y rendimiento medido muy
  por encima de 60 fps a 1080p.

## [0.7.0] — 2026-12-25 / 2026-12-29

### Sesión 7 — juego completo

- Pausa en campaña con `ESC`, botón **MENÚ** o pérdida del pointer lock; congela lógica, tiempo, bots y
  partículas, y ofrece reanudar, reiniciar misión, ajustes, ayuda y salir al menú.
- Ajustes persistentes (`vatio:ajustes:v1`): volumen general/música/efectos, música de menús,
  sensibilidad, invertir Y, FOV, sacudida de cámara y calidad gráfica sincronizada.
- Manual de ayuda con controles, movimiento, modos, consejos y clases.
- Briefings de expediente con objetivo, lugar, modalidad, rival, dotación y consejo de campo.
- Suite pura `tools/prueba-ajustes.mjs` y humo ampliado a 100 comprobaciones (101 en 1.0.0).

### Fases realistas 1–5

- **Fase 1:** HDRI 2K de Poly Haven, texturas 1K/2K, presets baja/media/alta y selector en menú.
- **Fase 2:** fachadas PBR de ambientCG con UVs en metros y props GLB CC0 de Poly Haven.
- **Fase 3:** árboles por tarjetas alfa con atlas procedural, viento y sombras recortadas.
- **Fase 4:** seis armas GLB optimizadas con PBR real `Metal009` / `Plastic006` 1K/2K.
- **Fase 5:** operativo GLB CC0 riggeado (Grab3D Sci-Fi Soldier, ~43 k triángulos, 24 huesos, clips
  `walk`/`run`), poses procedurales sobre huesos, fusil anclado al torso, camuflajes en sRGB y equipo por
  clase, con respaldo procedural y montaje diferido tras la portada.

## [0.6.0] — sesiones 1 a 6

- **Sesión 1:** diseño en una página, guion, escena base, panel F3 y captura sin pantalla.
- **Sesión 2:** movimiento puro (doble salto, wall-run, slide) y misión 1 jugable.
- **Sesión 3:** proyectiles, bots con steering, misiones 2 y 3.
- **Sesión 4:** prólogo, misiones 4 y 5, cuenta atrás, marcador, derrota, epílogo y simulador de balance.
- **Sesión 5:** salas por código, vestíbulo y avatares sincronizados entre pestañas.
- **Sesión 6:** multijugador completo con host autoritativo, validación de disparos, herencia de
  anfitrión, ranking local, adaptador Supabase + SQL con RLS, rediseño visual, audio procedural con voz,
  perfil con XP/niveles, tres clases, diez camuflajes, mira, gestos/bailes y muerte animada.

[1.2.0]: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.2.0
[1.1.0]: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.1.0
[1.0.0]: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.0.0
