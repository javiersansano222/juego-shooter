# IRON VEIL

FPS 3D con wall-run y apoyo de mano: campaña en una arena neón de atardecer espacial y multijugador en el Distrito 09 ampliado, una ciudad de 280×280 m con calles, azoteas, pasarelas y un anillo exterior para **30 operativos**. Incluye salas por código, **todos contra todos** y **duelo por equipos** (CIAN vs ÁMBAR) e historia corta contra bots.

Mundo de Chispa. **Versión 1.6.0 — Vecindario futurista, ejecuciones y podio con personajes.** El **Vecindario** se transforma en una colonia residencial futurista: las casas estrenan paneles solares con marcos neón, antenas y radomos, terminales de pared, unidades de energía y tiras luminosas; el barrio suma 10 pods técnicos, 12 barreras de energía, 8 pilas de cajas, 8 jardineras con flores de neón, 4 kioscos holográficos, coches de suspensión, farolas LED y un horizonte de torres con bandas luminosas. Se añaden **ejecuciones cuerpo a cuerpo estilo Titanfall** con la tecla **F**: si sorprendes a un enemigo por la espalda o está herido (< 45 % de vida), se activa una cinemática en tercera persona con el avatar del jugador, la víctima, cartel de ejecución y gore al rematar, disponible en campaña y multijugador (validado por el anfitrión). El **podio del resultado** muestra ahora a los **personajes 3D reales de los tres mejores** (con su clase y camuflaje) sobre bloques de oro, plata y bronce, junto al panel de ranking. El fusil en tercera persona mantiene una pose de reposo portada en diagonal baja entre las manos y sube al hombro al disparar con retroceso, evitando que quede clavado en el pecho. Se apoya en la 1.5.0 (Vecindario, podio y arma al hombro), la 1.4.0 (IA táctica, habilidades y calidad AUTO), la 1.3.1 (equipo táctico, gore por lotes y rendimiento), la 1.2.0 (arsenal realista) y la 1.1.0 (Distrito 09 ampliado, duelo por equipos y apoyo de mano en pared). El proyecto nació como *Vatio* (título provisional) y se publica como **IRON VEIL**.

El diseño completo (qué entra, qué queda fuera y el guion de la historia): **[diseno.md](diseno.md)**.

**Publicación:** [release v1.6.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.6.0) · [Manual de juego](docs/MANUAL.md) · [Guía de defensa](docs/DEFENSA.md) · [Historial de cambios](CHANGELOG.md).

**Motor:** Three.js 0.187 sobre WebGL2 (renderer PBR con tone mapping ACES Filmic, sombras PCF suaves y
posprocesado propio), empaquetado con Vite 8. La interfaz y el HUD son DOM/CSS, el audio es Web Audio procedural
y toda la lógica de juego (movimiento, bots, proyectiles, red, ranking) es JavaScript puro sin Three.js.

## Comandos

```bash
npm install
npm start          # arranca el juego en http://127.0.0.1:5173 y lo abre en el navegador
npm run dev        # servidor de desarrollo en http://127.0.0.1:5173 (sin abrir el navegador)
npm run pruebas    # lógica pura en node, sin navegador (8 suites, 113 comprobaciones)
npm run humo       # navegador real: menú, ajustes/ayuda, pausa, campaña, arsenal, red, mapas, podio y ejecución (118 comprobaciones)
npm run simular    # 450 partidas por misión: balance de las misiones 3, 4 y 5
npm run captura    # captura sin pantalla → capturas/actual.png
npm run preview    # sirve el build de producción (dist/) en localhost
npm run armas      # regenera los GLB de las seis armas desde los modelos procedurales
npm run vecindario # regenera vecindario.glb con Blender (requiere blender en el PATH)
npm run build      # build de producción en dist/
python Vatio       # lanzador opcional: sirve dist/ y abre el navegador (requiere Python 3)
```

## Publicación 1.6.0

La versión **1.6.0** está publicada en GitHub Releases con el tag `v1.6.0` y el paquete jugable
[`iron-veil-1.6.0-web.zip`](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.6.0), que
contiene el build de producción (`dist/`), el lanzador `Vatio`, un `LEEME.txt` con instrucciones y los
créditos. Las releases **1.5.0**, **1.4.1**, **1.4.0**, **1.3.1**, **1.3.0**, **1.2.0**, **1.1.0** y **1.0.0** permanecen disponibles como
hitos anteriores. Para jugar sin instalar Node: descomprimir el ZIP y ejecutar `python Vatio` (Python 3), o
servir `dist/` con cualquier servidor estático. Requisitos: navegador de escritorio con WebGL2; el
multijugador local usa dos o más pestañas del mismo navegador (hasta 30 operativos).

- **Manual de juego:** [docs/MANUAL.md](docs/MANUAL.md) — arranque, controles, estados, campaña, clases,
  camuflajes, multijugador (todos contra todos, duelo por equipos y mapas Distrito 09 / Vecindario), ajustes,
  solución de problemas y créditos.
- **Guía de defensa:** [docs/DEFENSA.md](docs/DEFENSA.md) — resumen ejecutivo, guion de demo de 8–10
  minutos, arquitectura, decisiones, evidencia de calidad, preguntas frecuentes y postmortem.
- **Historial:** [CHANGELOG.md](CHANGELOG.md) — 1.6.0, 1.5.0, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.0, 1.1.0, 1.0.0, 0.7.0 y resumen de sesiones 1–6.
- **Verificación de la release:** `npm run pruebas` (8 suites puras, 113 comprobaciones), `npm run humo`
  (118 comprobaciones en navegador real), `npm run build` y comprobación del build en `vite preview`.
  La suite `tools/prueba-release.mjs` valida versión, scripts, documentación, recursos críticos, lanzador
  y limpieza del árbol antes de publicar.

## Cómo se entra

```
Arranque → portada animada IRON VEIL (pantalla de título) → menú principal
                                             ├─ Campaña   → prólogo → m1…m5 → epílogo → menú
                                             └─ Multijugador → crear sala / unirse con código (hasta 30)
                                                               → vestíbulo → el host elige modo e inicia
                                                                  ├─ Todos contra todos (a 10 bajas)
                                                                  └─ Duelo por equipos (CIAN vs ÁMBAR, a 20)
                                                               → resultado → volver al vestíbulo (revancha)
```

- **Portada IRON VEIL:** pantalla de título animada con logotipo metálico, subtítulo «Archivos de la ciudad», luz y marco animados y botón **CONTINUAR**. Se cierra con clic, **Enter**, **Espacio** o **Escape**, o automáticamente a los 5,2 s de que el juego dibuje su primer fotograma (1,8 s con `prefers-reduced-motion`), de modo que un arranque lento nunca se coma la portada. Da paso al menú.
- **Crear sala** genera un código de 4 letras (sin I ni O, para leerlo en voz alta). La sala admite **hasta 30 operativos** (`x / 30 OPERATIVOS`).
- **Unirse** pide ese código. Si nadie contesta en 2,2 s, avisa de que la sala no existe.
- El vestíbulo muestra el código, la lista de jugadores, su bando cuando hay equipos y quién es el **anfitrión** (el más antiguo).
- Solo el anfitrión puede pulsar **EMPEZAR PARTIDA** y cambiar el **MODO DE PARTIDA**; los demás ven «esperando a que el anfitrión empiece» y el modo se sincroniza en su vestíbulo.
- **Dos modos:** **todos contra todos** (FFA, primero a **10 bajas**) y **duelo por equipos** (CIAN vs ÁMBAR, primero a **20 bajas de equipo**, sin fuego amigo: las balas atraviesan a los compañeros; 15 apariciones por bando, respawn conservando el equipo). Los equipos se reparten alternando por índice ordenado de sala (anfitrión incluido). La vida depende de la clase (85/100/140), cada clase lleva su **primaria y secundaria propias** y el respawn es a los 2,5 s con cuenta atrás 3-2-1. Clase y camuflaje se comparten al entrar en la sala y en cada snapshot.
- El **host valida los disparos** y simula las balas; los clientes predicen su movimiento y pintan los avatares. Cada disparo viaja con su `armaId` y el host lo valida contra la dotación de la clase.
- Si el anfitrión sale a mitad de partida, **el siguiente jugador hereda** el último estado y la partida continúa.
- Al terminar, el resultado muestra la **clasificación de la partida**, el anfitrión guarda los resultados en el ranking local y todos pueden volver al vestíbulo para la revancha.
- Cada partida abre con una **entrada cinematográfica** de 8,6 s (3,6 s si repites misión o revancha): plano del escenario, rótulo, objetivo, rival y una o dos líneas de VEIL, NEXO o TRUENO. Se salta con **Espacio, Enter, Escape o clic**; después llega la cuenta atrás 3-2-1 de siempre. La entrada no depende del audio para terminar.
- El menú es claro y directo: Campaña y Multijugador como tarjetas grandes, y el panel de perfil con nivel, barra de XP, vista en vivo del operativo, clases (con sus armas y habilidad), camuflajes y resumen de la dotación equipada. La sesión 7 (0.7.0) añade **AJUSTES**, **AYUDA**, pausa en campaña y briefings de expediente.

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

El multijugador se juega en el **Distrito 09 ampliado (280×280 m, ±140)**: el casco antiguo de cuatro manzanas
alrededor de dos avenidas en cruz y una plaza central con faro holográfico se rodea de un **anillo exterior** con
16 edificios más, una avenida de circunvalación con carriles de neón, dos pasarelas elevadas, dos escalerillas
exteriores a azoteas, contenedores, coches, barreras y tejados. Las avenidas y el anillo llevan 30 balizas de
aparición instanciadas (15 CIAN y 15 ÁMBAR), farolas, árboles, bancos, papeleras, hidrantes y carteles. El
horizonte lo cierra una silueta de rascacielos (48 torres, radio 172–270 m) con ventanas encendidas; el sol y la
cámara de sombras cubren todo el mapa.

El cielo es una bóveda procedural (`ShaderMaterial` en `src/render/escena.js`) que acompaña siempre a la cámara y se
dibuja a doble cara, de modo que mirar hacia arriba o girar la vista nunca descubre un hueco negro. En la estación
es un atardecer espacial con degradado violeta-azul, banda de Vía Láctea, airglow en el cenit y estrellas redondas;
en el Distrito 09 es un cielo diurno azul con nubes suaves limitadas a la bóveda baja. El fragment shader aplica
además un suelo de color azul profundo (`max(c, vec3(0.045, 0.055, 0.13))`) para garantizar que ninguna dirección
del cielo, con o sin luces bajas, llegue nunca al negro. El color de fondo de la escena y la niebla usan los mismos
tonos luminosos como red de seguridad.

Cada partida abre con una **entrada cinematográfica** propia: la cámara recorre la arena o el distrito mientras
aparecen el rótulo, el objetivo, el rival y la transmisión de VEIL, NEXO o TRUENO. El briefing de la misión resume el
objetivo y deja el diálogo para la entrada, así no se cuenta dos veces. Al acabar (o al saltarla) empieza la
cuenta atrás 3-2-1 y se cede el control.

Los avatares son **operativos blindados con esqueleto real**: un soldado sci-fi GLB (CC0 de Grab3D, ~43 k
triángulos, 24 huesos y texturas PBR 1K WebP) con clips de caminar y correr, y poses procedurales superpuestas
para reposo, apuntado, gestos y muerte. En la 1.3.0 el blindaje se tiñe con una mezcla más apagada del
camuflaje equipado y el mapa base se procesa con desgaste (barro, polvo, rozaduras y arañazos), mientras un
**equipo táctico procedural detallado** se construye en coordenadas del modelo, se fusiona por material y se
ata a los huesos: casco con carriles, visor nocturno plegable, auriculares, boom mic y batería; portaplacas con
paneles MOLLE, cargadores, panel administrativo, radio con antena, torniquete, vaina, mochila con esterilla y
tubo de hidratación; hombreras, codos, brazales (con ordenador de muñeca y refuerzo mecánico), cinturón con
bolsillos, cantimplora, granadas y funda de cuchillo; pistolera con pistola y cargadores en el muslo, rodilleras,
espinilleras y botas blindadas con puntera y talón; parches de clase pintados sobre tela. Cada clase tiene su
variante: **Pesada** añade placa pectoral gruesa, visor balístico, mandíbula y filtros, collarín, hombreras y
rodilleras reforzadas, canana de cartuchos, falda inguinal y mochila de energía con baterías y cables; **Explorador** lleva monocular, capucha/pañoleta, visor-range finder, pañoleta colgante, mochila ligera y cuerda enrollada; **Asalto** usa el equipo estándar con braga táctica. El fusil en tercera persona también se reconstruye con culata, receptor, guardamanos, cargador curvo, óptica y linterna. Se conservan anillo en los pies, luz pectoral, placa de nombre y animaciones. Si el GLB no carga, queda como respaldo el
operativo procedural con implantes descrito en las fases anteriores. El jugador lleva en primera persona el
arma de su clase: las primarias **Fusil VK-7**, **Titán-12** y **Avispa-9**, y las secundarias **P-9 Cóndor**,
**Colmillo .50** y **Halcón-2**, reconstruidas en la 1.2.0 con geometría de alta fidelidad
(`src/render/armasModelos.js`) y exportadas a GLB por material con `npm run armas` (19–35 k triángulos y 13–17
llamadas por arma). Cada una tiene boca, eyección, cargador extraíble, cerrojo/palanca o tambor móviles y su
propia pose de cadera y de apuntado: VK-7 (carabina AR con óptica holográfica, linterna táctica, guardamanos
M-LOK y culata esqueletada), P-9 Cóndor (pistola de servicio con punto rojo compacto y luz bajo el raíl),
Titán-12 (ametralladora con asa de transporte, escudo perforado, bípode, caja de munición y cinta de latón),
Avispa-9 (subfusil con empuñadura vertical, punto rojo tubular y culata de varillas), Colmillo .50 (revólver con
tambor acanalado y recámaras cargadas, banda ventilada y freno de boca) y Halcón-2 (rifle de precisión FDE con
mira telescópica de tubo abierto, torretas, anillas, bípode y freno de tres puertos). Los materiales combinan
mapas PBR (acero cepillado de ambientCG y normal de polímero) con rugosidad, grano y desgaste procedurales, y
rótulos grabados por arma; las manos enguantadas y el implante de muñeca se modelan en `src/render/manos.js`.
Todas tienen retroceso, balanceo, fogonazo, humo, casquillos expulsados, pose de mira al apuntar y animación de
recarga.

Las balas se ven: núcleo blanco, halo, cola y una trazadora de energía. Las propias son cian y las rivales
naranjas. Al impactar en paredes saltan chispas; al impactar en un operativo salen gotas de sangre en la
dirección del disparo, y al caer deja un charco, restos orgánicos, piezas metálicas del implante y chispas del
circuito. El render pasa por una cadena ligera de posprocesado (`src/render/pixel.js`): RenderPass de mundo + arma,
UnrealBloomPass HDR, OutputPass con `ACESFilmicToneMapping` y etalonaje propio (contraste, viñeta, grano fino y
aberración cromática sutil en bordes); si el compositor no está disponible, vuelve al render directo. El HUD y
los menús siguen en DOM para que el texto se lea nítido, con una viñeta suave que centra la mirada en la arena.

La iluminación está contenida a propósito: exposición baja, luces de relleno suaves y destellos más cortos,
para que el neón dé color sin deslumbrar la pantalla. Se completa con **HDRI 2K de Poly Haven** (atardecer para la
estación y tarde para el Distrito 09) convertidos a PMREM en `src/render/entorno.js`; si los HDRI no están
disponibles, se usan los entornos HDR procedurales como respaldo.

### Fase 1 realista: HDRI 2K, texturas 1K/2K y presets de calidad

- **HDRI 2K con carga asíncrona:** `public/hdri/estacion_atardecer_2k.hdr` y `distrito_tarde_2k.hdr` (Poly Haven,
  CC0) se cargan con `RGBELoader` + `PMREMGenerator` sin bloquear el arranque; al terminar sustituyen a los
  entornos procedurales en mundo y arma. Si falla la carga, se mantiene el respaldo procedural.
- **Texturas 1K por defecto y 2K en calidad alta:** los sets de asfalto, acera de hormigón y hormigón granular
  están en `public/materiales/` (1K) y `public/materiales/2k/` (2K). El Distrito 09 arranca siempre con 1K y, en
  alta, cambia a 2K en cuanto cada mapa carga (con vuelta segura a 1K si se baja de calidad a mitad de carga).
- **Presets de gráficos** (`src/render/calidad.js`), elegibles en el **menú principal → GRÁFICOS** y persistidos
  en `localStorage` (`vatio:graficos:v1`):

  | Preset | Texturas | Resolución interna | Sombras | Postproceso / vegetación |
  |---|---|---|---|---|
  | **BAJA** | 1K | 0,75x (1440×810 a 1080p) | 1024 | Sin SMAA ni bloom; sin flores/hierba y follaje sin sombra |
  | **MEDIA** (defecto) | 1K | 1,0x (1080p nativo) | 2048 | SMAA + bloom + vegetación completa |
  | **ALTA** | 2K | hasta 1,5x DPR | 2048 | SMAA + bloom + vegetación completa + anisotropía 16 |
  | **AUTO** (1.4.0) | 1K | 1,0x → 0,85x → 0,70x | 2048 | Base MEDIA; si los fps bajan de 55 durante 2 s baja de escalón (resolución, luego SMAA y bloom) y lo recupera tras 6 s por encima de 58 fps |

- **Rendimiento medido a 1920×1080 (GPU real RX 6600):** 75 fps estables con vsync en los tres presets en arena y
  Distrito 09; sin límite de fotogramas, entre 174 y 221 fps (~4,5–5,8 ms). En ambos casos ~1.300–1.500 llamadas
  de dibujo y ~430 k triángulos. El modo bajo reduce a 0,75x la resolución interna y elimina los pases caros.
- **Calidad AUTO (1.4.0):** `pasoControlAdaptativo` (`src/render/calidad.js`) acumula segundos por debajo de 55 fps
  y por encima de 58 fps con histéresis y zona muerta; `pixel.aplicarAdaptativo` cambia resolución interna, SMAA y
  bloom sin tocar texturas, sombras ni vegetación. Verificado en navegador simulando 25 fps: nivel 0 → 1 (0,85x)
  a los ~2 s → 2 (0,70x sin SMAA/bloom) a los ~4 s, y vuelta a 1 tras ~6 s a 75 fps.
- **Precarga de armas (1.4.0):** tras 1,5 s del arranque, `arma.precargar()` carga en tiempo muerto los GLB de las
  seis armas que falten (los 6 están listos antes de los 2,5 s en pruebas locales), de modo que el primer cambio de
  arma no provoca el tirón de carga/compilación.
- **API y pruebas:** `juego.calidadGrafica`, `juego.presetGrafico` (incluye `adaptativo: { activo, nivel, escalon, fps }`)
  y `juego.cambiarCalidad('baja'|'media'|'alta'|'auto')`; el humo comprueba los cuatro botones, la persistencia de
  baja/media/auto y que AUTO arranca en el escalón de media nativa.

### Fase 2 realista: fachadas PBR con UVs por mundo y props GLB

- **Fachadas PBR reales:** tres plantillas de fachada de ambientCG (CC0) — `Facade024A` (paneles
  metálicos oscuros), `Facade018A` (ladrillo con ventanales) y `Facade021A` (lamas color arena y vidrio) — con
  mapas de color, normal, rugosidad, oclusión y metalizado. Resolución 1K por defecto y 2K en calidad alta,
  intercambiables en caliente con el mismo sistema de texturas de la fase 1.
- **UVs a escala real:** `escalarUVEdificio()` en `src/render/ciudad.js` reescribe las UV de cada caja por
  posición local y cara, de modo que cada plantilla cubre una superficie fija en metros (entre ~20×22 m y
  ~22×40 m según fachada) y las ventanas y plantas tienen tamaño coherente en edificios de 6 a 20 m. Las
  cubiertas usan hormigón granular con la misma escala por mundo (`TILE_TECHO = 4,2 m`).
- **Detalle arquitectónico y rendimiento:** zócalos de hormigón, bajantes metálicas con abrazaderas, repisas de
  forjado y barandillas de las escaleras de incendios (pasamanos, barrote y postes) se agrupan en los lotes
  instanciados existentes; las repisas dejan de ser mallas individuales, lo que reduce llamadas de dibujo.
- **Props GLB reales:** `src/render/propsGLB.js` carga y cachea modelos CC0 de Poly Haven: banco de madera
  (`public/modelos/banco`), papelera metálica (`public/modelos/papelera`) y unidad exterior de aire
  acondicionado (`public/modelos/aire`, montada en fachadas y oculta en calidad baja). Los modelos sustituyen a
  los procedurales al cargar; si faltan, se conserva el fallback actual. Se descartan las variantes oxidadas
  duplicadas del GLTF y se ajustan sombras, anisotropía y entorno.
- **Acabado:** charcos más suaves y menos contrastados sobre el asfalto para integrarse con la luz del día.
- **Rendimiento y pruebas:** con las fachadas y props nuevos, a 1920×1080 en RX 6600 se mantienen los 75 fps con
  vsync; sin límite de fotogramas, ~140–170 fps en arena y ~125–140 fps en el Distrito 09, con ~1.300–1.430
  llamadas y ~430–600 k triángulos. `npm run pruebas`, `npm run build` y las 85 comprobaciones de humo pasan.

### Fase 4 realista: armas GLB optimizadas y PBR real

- **GLB optimizados para las seis armas** (`public/modelos/armas/`: `vk7`, `k9`, `titan12`, `avispa9`,
  `colmillo50` y `halcon2`), generados por `tools/exportar-armas.mjs` con `npm run armas`. El exportador toma
  los constructores procedurales, fusiona toda la geometría estática por material (una malla por material) y
  separa `cargador` y `cerrojo` como nodos propios para la animación de recarga y acerrojado. Cada arma queda en
  13–17 mallas y 13–33 k triángulos, con boca, eyección, mira, pose y anclajes de manos guardados en `extras`.
- **Carga en caliente con respaldo:** `src/render/arma.js` precarga los seis GLB con `GLTFLoader`. El primer
  equipamiento usa el modelo procedural como respaldo y cambia al GLB cuando termina de cargar; los siguientes
  cambios son instantáneos. Las geometrías del GLB se comparten entre clones (sin liberarlas al cambiar de arma)
  y las mallas usan `frustumCulled = false` para no desaparecer cerca de la cámara.
- **Materiales PBR reales 1K/2K:** acero cepillado (`Metal009` de ambientCG) para `acero`, `aceroClaro` y
  `aceroOscuro`, y polímero (`Plastic006`) para `polimero` y `polimeroTan`, con color, normal, rugosidad y
  metalizado. `arma.aplicarCalidad()` intercambia 1K↔2K junto con el preset de gráficos (1K por defecto, 2K en
  alta), con el mismo control de carreras que las texturas de ciudad. Los materiales emisivos (acento, retícula,
  lente, luz fría) siguen siendo propios del juego.
- **Rendimiento:** al fusionar el arma en 13–17 llamadas en lugar de cientos de piezas, las llamadas totales bajan
  a ~1.020–1.330. A 1920×1080 en RX 6600: 75 fps con vsync en los tres presets; sin límite, **~200–270 fps en
  arena** y **~187–200 fps en el Distrito 09**, ~375–511 k triángulos. `npm run pruebas`, `npm run build` y las
  85 comprobaciones de humo en verde; recarga y cambio de las seis armas verificados con los GLB activos.

### Fase 5 realista: operativos riggeados GLB, animaciones y clases

- **Modelo:** `public/modelos/personaje/operativo.glb` (3,0 MB), derivado del *Sci-Fi Soldier* riggeado de
  Grab3D (CC0, https://grab3d.com/models/characters/sci-fi-soldier) y optimizado con glTF-Transform: 42.992
  triángulos, 24 huesos Mixamo y un material PBR con mapas de color, normal y metalizado/rugosidad de 1K en WebP
  embebido. Se descartaron las alternativas de Quaternius (hombre base y robot demasiado low-poly) por no encajar
  con el tono realista.
- **Carga, clonado y respaldo:** `src/render/personaje.js` cachea el prototipo con `GLTFLoader`, clona cada
  personaje con `SkeletonUtils.clone` y clona su material para teñirlo. El operativo procedural con implantes
  actúa de respaldo inmediato hasta que el GLB termina de cargar (o si falla). Al reconstruir por cambio de
  clase/camuflaje, `liberarPersonaje` libera solo los materiales clonados y respeta las geometrías y mapas
  compartidos con el prototipo.
- **Animaciones y arma:** `walk` y `run` se reproducen con `AnimationMixer`, con `timeScale` proporcional a la
  velocidad. El reposo con fusil, el apuntado, los gestos (saludar, celebrar, provocar, bailar) y la muerte se
  resuelven con poses sobre huesos en ejes del modelo (X derecha, Y arriba, Z frente), independientes de los ejes
  locales Mixamo. El fusil se ancla al hueso del torso con `attach` para seguir el balanceo de la marcha, y se
  oculta al gesticular o caer.
- **Camuflajes y clases:** el camuflaje tiñe el blindaje con mezcla en sRGB (los tonos oscuros como Sombra se
  mantienen oscuros) y las tres clases añaden equipo rígido sobre huesos: Pesada (pauldrones, placa pectoral y
  mochila), Explorador (mochila con antena y brazalete) y Asalto (cargador pectoral y cinta). Se conservan el
  anillo, la luz de acento, la sombra de contacto y la placa de nombre; los cambios de aspecto del menú y de la
  red reconstruyen el personaje en caliente.
- **Rendimiento:** ~43 k triángulos y un material por operativo. Medido a 1920×1080 con los tres bots de la
  misión 4 y el avatar de vitrina: ~297 fps sin límite de fotogramas en media/alta y ~340 fps en baja en el
  equipo de pruebas, muy por encima del objetivo de 60 fps, sin errores de consola. Los operativos usan texturas
  1K (WebP embebido) en los tres presets; el 2K sigue reservado a escenarios y armas.
- **Pruebas:** `npm run pruebas`, `npm run build`, `npm run humo` (85 comprobaciones) y revisión visual de
  vitrina, clases, camuflajes, gestos en tercera persona y muerte. El montaje del GLB se aplaza hasta que la
  portada se cierra (`src/ui/pantallaTitulo.js` espera a `window.__listo` para su cierre automático), así el
  operativo procedural cubre el arranque y la primera compilación de shaders no compite con la carga del modelo.

### Fase 3 realista: árboles con hojas alfa y sombras recortadas

- **Descarte de árboles GLB masivos:** los modelos de árbol de Poly Haven (CC0) consultados pesan entre 44 y
  204 MB y tienen de 1,7 a 4,6 millones de triángulos cada uno; clonarlos 19 veces haría inviable el objetivo de
  60 fps en equipos modestos. Se optó por la alternativa de tarjetas con atlas de hojas alfa, mucho más ligera.
- **Atlas de hojas alfa:** `src/render/vegetacion.js` dibuja un atlas procedural de 1024×1024 con cuatro
  variantes de ramilla (hojas ovadas con degradado, sombreado, nervios, pecas y borde recortado), con sangrado de
  color en los píxeles transparentes y mapa de normales derivado de la luminancia. Material
  `MeshPhysicalMaterial` con `alphaTest: 0.38`, `transparent: false`, `side: DoubleSide`, sheen y viento en el
  shader de vértices ponderado por altura.
- **Copa y troncos:** cada árbol tiene tronco en dos tramos con corteza PBR, cuatro ramas principales con
  ramillas secundarias y 11–14 racimos de tres tarjetas cruzadas más remates superior e inferior; los arbustos de
  la maceta también son tarjetas de hoja. Se conservan macetas de hormigón, tierra, hierba ornamental y flores.
- **Sombras con forma de hoja:** las tarjetas usan un `MeshDepthMaterial` propio con `RGBADepthPacking`, el mapa
  del atlas y el mismo `alphaTest`, de modo que las sombras proyectadas recortan las hojas en vez de ser
  rectángulos. En calidad baja se desactiva la sombra de las copas y se ocultan hierba y flores.
- **Rendimiento:** las hojas se reparten en cuatro lotes instanciados (uno por variante del atlas) y sustituyen a
  los antiguos bloques icosaédricos; en el Distrito 09 los triángulos bajan de ~600 k a ~511 k en media/alta
  (~375 k en baja). A 1920×1080 en RX 6600 se mantienen los 75 fps con vsync; sin límite, ~117–174 fps en arena y
  ~116–149 fps en el Distrito 09, con ~1.300–1.430 llamadas.

### Actualización realista: luz, materiales, vegetación y cámara

- **Iluminación y sombras:** sol clave cálido y rasante (atardecer en la estación, tarde en el Distrito 09),
  relleno frío y contraluz de neón; hemisférica con rebote de suelo; mapas de sombra 2048 con frustum ajustado
  al escenario, bias/normalBias afinados y menos emisivo en la ropa de los operativos para que los volúmenes
  los modele la luz.
- **Materiales PBR y texturas:** assets reales de Poly Haven (asfalto, acera de hormigón y hormigón granular con
  color/normal/roughness, 1K y 2K) en el Distrito 09; se suman asfalto más rugoso y mojado, acero
  pintado con remaches y óxido para contenedores, pintura de coche con clearcoat, vidrio de coche reflectante,
  líneas de calzada que reciben luz/sombra, charcos más especulares y una cubierta de arena neutra que toma el
  color del atardecer. Nueva corteza procedural (`cortezaPBR`) y texturas de hormigón para macetas.
- **Modelos 3D:** más segmentos por defecto en cilindros, esferas, cápsulas y toros (`geometria.js`); coches
  reconstruidos con carrocería redondeada, cabina, parabrisas/luneta inclinados, ventanillas, retrovisores,
  ruedas con llanta, parachoques, faros y pilotos; el follaje de esferas deformadas de esta iteración se
  sustituye en la fase 3 por tarjetas de hojas con atlas alfa.
- **Reflejos y oclusión:** entornos PMREM alineados con el sol y el cielo (atardecer y tarde), intensidad de
  entorno ajustada por escenario, clearcoat/roughness en metal, coche y agua, y oclusión de contacto instanciada
  (`src/render/ao.js`) bajo fachadas, coches, contenedores, props, bancos y macetas; los operativos ya tenían su
  mancha de contacto.
- **Vegetación y escenario:** 19 árboles de calle en macetas de hormigón con arbustos, hierba y flores, lotes
  instanciados y viento suave por shader; bolardos con banda reflectante, papeleras, hidrantes y bancos de madera
  repartidos por las aceras del Distrito 09. Todo es decorativo y no altera colisiones ni rutas.
- **Color, exposición y cámara:** etalonaje filmic con split-tone (violeta cálido en la estación, azul frío en la
  ciudad), grano fino, viñeta y aberración cromática contenidas, bloom más selectivo, destello solar recortado,
  cabeceo al caminar y absorción al aterrizar (solo cámara), y desenfoque radial + aberración extra en los
  bordes al correr/deslizarse. El HUD, el menú y las capturas siguen intactos.
- **Rendimiento:** la vegetación y la oclusión son `InstancedMesh` (6-7 llamadas extra); en pruebas con GPU real
  (RX 6600) el juego mantiene los 75 fps del monitor en arena y ciudad, con ~1.300-1.500 llamadas y ~440 k
  triángulos por fotograma. La lógica determinista no cambia y todas las pruebas de lógica y las 85
  comprobaciones de humo pasan.

**Recursos recomendados para el siguiente salto realista:** los operativos ya cuentan con GLB riggeado, skin
weights y PBR 1K (fase 5), y las armas con GLB y PBR 1K/2K (fase 4); siguientes pasos posibles: 2K opcional para
operativos, atlas de hojas con alfa (Poly Haven trees / ambientCG) para árboles más densos, fachadas y props
urbanos PBR (ambientCG/Poly Haven); HDRI 4K opcional y texturas en KTX2/WebP si se sube aún más la resolución.

### Cielo siempre luminoso (corrección definitiva)

- **Sin negro al mirar arriba:** la bóveda del cielo (`src/render/escena.js`) se dibuja a doble cara, sigue a la
  cámara y aplica un suelo de color azul profundo en el shader; el fondo de escena y la niebla usan tonos claros
  equivalentes como red de seguridad.
- **Estación (campaña):** paleta de atardecer más luminosa (`#33448f` / `#6d4aa6` / `#ff9e6c`, y su variante de
  luces bajas `#2c3679` / `#5a3a8e` / `#c2607e`), Vía Láctea y airglow reforzados, y un velo de vapor estelar que
  mantiene el cenit con color en cualquier dirección.
- **Distrito 09 (multijugador):** cielo diurno más claro (`#6289ae` / `#a6c0d4` / `#e8ccb0`), con las nubes
  procedurales limitadas a la bóveda baja para dejar el cenit limpio.
- **Estrellas y motas:** puntos redondos suaves en dos capas con shader propio, sin píxeles cuadrados.
- **Comprobado** con un barrido de cámara (yaw y pitch de 0 a 1,45 rad) en campaña, final con luces bajas y
  Distrito 09, tanto con GPU real como con render por software: ninguna vista baja de luminancia media 115/255.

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

### Rebrand IRON VEIL, gráficos PBR y rendimiento (0.6.0)

- **Nueva identidad:** el juego pasa a llamarse **IRON VEIL** en portada, menú, HUD, título de la pestaña y
  textos de despliegue. La portada animada se añade en `index.html` + `src/ui/pantallaTitulo.js`; la historia se
  reescribe en `src/historia/guion.js` con **VEIL**, **NEXO** y **TRUENO** como voces del Sector 09.
- **Posprocesado ligero:** `src/render/pixel.js` compone el mundo y el arma con `RenderPass`, añade
  `UnrealBloomPass` HDR, `OutputPass` con ACES Filmic y un etalonaje propio (contraste, viñeta, aberración
  cromática sutil y grano). Si el compositor falla, se vuelve al render directo sin romper nada.
- **Entornos HDR:** `src/render/entorno.js` genera dos entornos procedurales con `PMREMGenerator` (atardecer de la
  estación y noche del Distrito 09) y se aplican como `environment` en la escena y en el arma.
- **Materiales PBR:** biblioteca procedural `src/render/pbr.js` (albedo + normales derivadas de altura +
  rugosidad, con caché) y assets reales 1K de **Poly Haven** (CC0) en `public/materiales/`: asfalto, acera de
  hormigón y hormigón granular con color, normales y rugosidad, aplicados al Distrito 09; normales también en
  fachadas y cubiertas. Créditos en `public/materiales/CREDITOS.txt`.
- **Ciudad y rendimiento:** detalles arquitectónicos agrupados con instanciación, nueva iluminación y niebla de
  ciudad, y nubes procedurales en el cielo.
- **Manos y arma:** `src/render/manos.js` extrae manos y mangas en primera persona con geometría fusionada y
  materiales propios; el arma usa material PBR con mapa de entorno.

## Sesión 9: Distrito 09 ampliado, duelo por equipos y apoyo de mano (1.1.0)

- **Mapa para 30 jugadores:** `src/mundo/ciudad.js` amplía el Distrito 09 de 140×140 a **280×280 m** (`LIMITES_CIUDAD`, muros en ±134) conservando el casco antiguo y añadiendo el anillo exterior con 16 edificios, dos pasarelas, dos escalerillas, cobertura, coches, barreras y tejados. `APARICIONES_RED` tiene **30 puntos únicos y libres** (15 CIAN al sur/este y 15 ÁMBAR al norte/oeste, alternados por índice y mirando al centro).
- **Lógica de modos pura:** `src/logic/modosRed.js` define `MAX_JUGADORES_RED = 30`, `LIMITE_RED = 10`, `LIMITE_EQUIPOS_RED = 20`, `MODOS_RED`, `normalizarModoRed`, `equipoDeIndice`, `siguienteAparicion`, `nombreEquipo` y el tope de aforo. `src/logic/partidaRed.js` admite modo, equipos alternos, tope de 30, `puntosEquipo`, victoria por equipo, respawn que avanza `+2` módulo 30 conservando el bando y snapshots con `modo`/`equipo`/`puntosEquipo`. En equipos, `avanzarProyectiles` recibe `puedeDaniar(dueno, objetivo)` para que las balas **atraviesen a los compañeros sin dañarlos**; en FFA se conserva el comportamiento anterior.
- **Duelo por equipos en la sala local:** `src/red/salaLocal.js` sincroniza el modo por latido y evento `modo`; solo el anfitrión lo cambia (`cambiarModo`). El vestíbulo (`.lobby-modo`, botones `data-modo="todos"|"equipos"`, aforo `x / 30`, distintivos CIAN/ÁMBAR) se renderiza en `src/ui/menu.js`. Al empezar, el evento `empezar` viaja con modo y límite; cada jugador recibe su bando y su aparición.
- **HUD y resultado:** `src/ui/hud.js` y `src/main.js` muestran el marcador de equipos (CIAN izquierda, ÁMBAR derecha, con `· TÚ` en el bando propio y «PRIMERO A 20»), la tabla desplazable de hasta 30 filas ordenada por bando y el resultado con ganador de equipo, marcador, clasificación con distintivos y XP. Los avisos de baja indican si la baja es del equipo propio o rival. `window.juego` expone `modoSala`, `modoRed`, `equipoRed`, `puntosEquipoRed` y `maxJugadoresRed = 30`.
- **Apoyo de mano en pared:** `src/logic/movimiento.js` añade al estado `apoyando`, `apoyoPared`, `ladoPared` y `tiempoApoyo`. En los primeros 0,36 s de wall-run (`WALL_APOYO_TIEMPO`) la mano agarra con más pegamento (`WALL_APOYO_PEGAMENTO`), gravedad reducida (`WALL_APOYO_GRAVEDAD`) y tangente extra (`WALL_APOYO_TANGENTE`); el lado se calcula respecto a la vista y el salto de pared recarga un 45 % del tiempo de pared (`WALL_RECARGA_SALTO`) para encadenar paredes en el aire. Corregido el acceso a `e.pared` nulo con `paredCercaAhora`.
- **Primera persona:** `crearManoApoyo()` en `src/render/manos.js` construye una mano abierta enguantada con antebrazo; `src/render/arma.js` la planta en el lado de la pared (`estado.ladoPared`), inclina/oculta parcialmente el arma y adapta la pose según `estado.apoyoPared`. `src/main.js` pasa `pared: { activo, lado, intensidad }` a `arma.actualizar`.
- **Render del mapa ampliado con instanciado:** `src/render/ciudad.js` escala suelo, base, aceras, guías de neón, líneas, pasos de cebra, charcos y tapas al mapa de 280 m; reparte farolas, árboles, mobiliario y carteles por el anillo; amplía la cámara de sombras y el skyline. Para contener las llamadas de dibujo se instancian las 30 balizas de aparición (anillos animados, discos y haces por equipo), los carriles de wall-run, las cuñas, las líneas de calzada, las farolas (postes, brazos, bulbos y charcos) y se recortan las sombras de piezas pequeñas de coches y contenedores. Los avatares remotos llevan el acento de neón de su equipo en equipos.
- **Pruebas:** `tools/prueba-red.mjs` suma 5 pruebas (30 apariciones libres y 15 por equipo, tope de 30 y rechazo del 31, fuego amigo desactivado/puntuación/victoria/respawn +2, snapshots de equipos y sincronización de modo en la sala local) y `tools/prueba-movimiento.mjs` suma 2 (apoyo/lado/limpieza y apoyo que frena la caída + encadenado). `npm run pruebas`: **8 suites, 93 comprobaciones**. `npm run humo`: **110 comprobaciones** (añade selector de modo, aforo 30, cambio sincronizado de bando, entrada «DUELO POR EQUIPOS», HUD/marcador/tabla por equipos, marcador 19-0, victoria de equipo, derrota rival y vuelta al vestíbulo conservando el modo).
- **Rendimiento medido (1920×1080, Chrome con GPU):** 75 fps estables con vsync (13,3 ms) en el Distrito 09 ampliado; sin límite de fotogramas, **90–137 fps** en calidad media según la vista (101 fps en alta y 128 fps en baja en la esquina del anillo), con **~960–1.800 llamadas** de dibujo y **~0,75–1,10 M triángulos**. La instanciación de balizas, carriles, cuñas, líneas y farolas evita que 30 puntos de aparición y el anillo exterior multipliquen las llamadas.

## Sesión 10: arsenal realista (1.2.0)

- **Geometría de alta fidelidad (`src/render/armasModelos.js`):** las seis armas se reconstruyen desde cero con perfiles laterales extruidos y biselados (`perfil`, `perfilConHueco`, `extruirZ`), piezas torneadas (`torneado` con perfiles de cañón, bocachas, visores, empuñaduras), raíles Picatinny con dientes transversales (`railPicatinny`), tornillería y pasadores (`tornillo`, `tornilloPasante`), calados oscuros (`ranura`) y detalles funcionales: ventanas de expulsión con cerrojo visible, palancas de carga, seguros, retenes, cargadores con costillas, culatas con hueco y carrillera, bípodes, cintas de munición, alzas y puntos de mira de hierro, ópticas huecas con cristales tintados y retícula.
- **Ópticas funcionales al apuntar:** la cámara de primera persona se coloca detrás de la ventana o del ocular (`mira.ojo`) para mirar a través de la óptica holográfica del VK-7, el punto rojo del P-9 y del Avispa-9, el alza de apertura del Titán-12, el alza y el punto del Colmillo .50 y el tubo abierto de la mira telescópica del Halcón-2 (con retícula mil-dot y punto iluminado).
- **Materiales PBR realistas (`src/render/arma.js`):** aluminio anodizado grafito, acero pavonado, acero mecanizado, polímero negro técnico, FDE, goma texturizada y latón; rugosidad y grano procedurales (`mapaDetalleArma`), texturas de ambientCG para acero y normal de polímero, lentes oscuros con recubrimiento y rótulos grabados (`texturaMarca`) con modelo, calibre y número de serie. Se eliminan las líneas emisivas de neón y los acentos brillantes; el acento del camuflaje queda en la retícula y en detalles mínimos.
- **Iluminación de estudio:** se sustituyen las luces cian/magenta por hemisférica neutra, clave cálida, relleno frío, contraluz y rebote suave; el entorno HDR del escenario sigue aportando los reflejos. Las manos y mangas pasan a guantes tácticos y tela oscura para dar contraste al arma.
- **Rendimiento y archivos:** GLB regenerados con `npm run armas` (VK-7 30 k triángulos, P-9 19 k, Titán-12 32 k, Avispa-9 25 k, Colmillo .50 19 k, Halcón-2 35 k; 15–17 mallas por arma), sin aumento apreciable de llamadas en primera persona. `npm run pruebas` (8 suites, 93 comprobaciones) y `npm run humo` (110 comprobaciones) siguen en verde; capturas nuevas en `capturas/sesion-10-*` y actualización de las capturas de gameplay.

## Sesión 11: personajes detallados y gore realista (1.3.0)

- **Equipo táctico de alta fidelidad (`src/render/personaje.js`):** `crearEquipoDetallado(clase, mat, opciones)` construye en coordenadas del modelo todo el equipo descrito arriba (decenas de piezas por operativo: casco/NVG/auriculares, portaplacas, MOLLE, cargadores, radio, torniquete, mochila, esterilla, hombreras, brazales, ordenador de muñeca, cinturón, cantimplora, granadas, pistolera, rodilleras, espinilleras, botas y parches), lo fusiona por material con `fusionarPorMaterial` para mantener pocas llamadas de dibujo y lo ata a los huesos (`Head`, `Spine01`, `Hips`, brazos, antebrazos, piernas, espinillas y pies). Cada clase tiene piezas propias (Pesada: placas, visor, mandíbula, canana, mochila de energía; Explorador: monocular, capucha, rangefinder, cuerda; Asalto: braga y equipo estándar).
- **Materiales y desgaste:** mapa base del GLB procesado una vez con barro, polvo, rozaduras y arañazos (`procesarMapaOperativo`), tinte de camuflaje más apagado, normal map reforzado, superficies tácticas oscuras (tela, placas, metal, goma, lente óptico, latón, naranja de seguridad) y parches de clase generados por canvas.
- **Arma en tercera persona:** el fusil que llevan los operativos se sustituye por un VK-7 simplificado pero detallado (culata, receptor, raíl con dientes, guardamanos, cargador curvo, óptica con lentes, linterna, freno de boca) fusionado por material.
- **Gore realista (`src/render/combate.js`):**
  - **Sangre:** texturas procedurales de gotas (gruesa, estela y fina), niebla de sangre, tres charcos y tres salpicaduras radiales; pool de hasta 340 gotas con gravedad, estelas y micro-salpicaduras al impactar en el suelo; 110 puffs de niebla que derivan, se expanden y se disipan; 26 charcos húmedos con `clearcoat` y reflejos que crecen con retardo y duran casi un minuto; 96 salpicaduras persistentes con patrones de cast-off.
  - **Muerte por fases y zonas:** el impacto inicial lanza un chorro direccional, se programan chorros arteriales (0,07 s, 0,21 s, 0,38 s), la sacudida y el derrumbe añaden salpicaduras y primeros despojos, y el golpe final genera charcos grandes, salpicaduras radiales y una lluvia de restos. `muerteBot` recibe `golpeX/Y/Z` y distingue cabeza, torso o pierna: cabeza estalla en cráneo, sesos, huesos, carne e implante; torso lanza órganos, intestinos, costillas, carne, grasa e implantes; pierna lanza carne, huesos, grasa e implante.
  - **Despojos orgánicos e implante:** geometrías irregulares generadas por desplazamiento de vértices (músculo, órganos, sesos, grasa), intestinos en arco, huesos con estrangulamiento y extremos irregulares, costillas curvas, fragmentos de cráneo, placas/módulos del implante; física con gravedad, rebote, rozamiento y rotación, sangrado en vuelo, chispas del implante y mancha/salpicadura al caer.
  - **Audio/UI:** sin cambios en contratos de `combate` (`actualizar`, `impacto`, `disparo`, `sangre`, `muerteBot`) ni en el HUD.
- **Rendimiento (actualizado en 1.3.1):** ver la sección siguiente; el equipo se agrupa en lotes de material compartidos, el gore se dibuja con lotes instanciados y las manos se reutilizan entre armas. `npm run pruebas` (8 suites, 93 comprobaciones) y `npm run humo` (110 comprobaciones) siguen en verde; capturas nuevas `capturas/sesion-11-personajes.png` y `capturas/sesion-11-gore.png` y capturas de gameplay regeneradas por el humo.

## Sesión 11.1: correcciones y rendimiento (1.3.1)

- **Pose de brazos y rifle en tercera persona:** se restaura `POSE_ARMA` (ambas manos sobre el fusil, como en la 1.2.0) tras la variante defectuosa de la 1.3.0 que levantaba un brazo; se corrige el VK-7 de los operativos, cuyo guardamanos, raíl y ranuras estaban detrás del receptor (solapados con la culata) y dejaban el cañón despegado. Ahora el guardamanos va delante del receptor, el raíl superior y las ranuras lo recorren, el cañón conecta con él y la linterna va montada en el guardamanos; se ajustan escala y posición del arma al pecho (`src/render/personaje.js`).
- **Equipo táctico por lotes (`fusionarPorMaterial` con color por vértice):** los materiales del equipo se agrupan en lotes compartidos entre todos los operativos —tela/polímero/goma y metales con color por vértice, lente, acento emisivo y parche cacheado—; cada operativo pasa de ~130 mallas de equipo a ~30-35. Las piezas pequeñas usan cajas simples y cilindros/esferas/arcos con menos segmentos, y el equipo ya no se dibuja en el mapa de sombras (el cuerpo GLB sigue proyectándola). Los materiales compartidos no se destruyen al liberar un personaje (`liberarPersonaje`).
- **Gore instanciado (`src/render/combate.js`):** gotas (atlas 2×2), niebla y chispas/fogonazos/destellos se dibujan con tres lotes de billboards instanciados (`InstancedBufferGeometry` + shader propio con tonemapping/colorspace) en vez de cientos de sprites con material propio; charcos y salpicaduras usan 6 `InstancedMesh` (3 patrones × 2) con materiales compartidos en vez de una malla y un material clonado por mancha; los despojos ya no proyectan sombra. Las texturas se crean una vez y los lotes se compilan en el primer fotograma.
- **Manos y cambio de arma (`src/render/manos.js`, `src/render/arma.js`):** los materiales de guantes/mangas (con sus `DataTexture`) se generan una sola vez y las manos se reutilizan entre armas. Equipar, reaparecer o cambiar de arma ya no reconstruye las manos ni regenera texturas, eliminando los tirones de ~50-70 ms.
- **Resultado medido en navegador real (1280×720, misión con 3 bots):** de ~700-755 llamadas de dibujo y ~700-750 k triángulos a ~310-360 llamadas y ~375 k triángulos; 75 fps estables y ningún pico >25 ms en ventanas de 10 s (antes 64-74 fps con picos de 290-370 ms y tirones de 67 ms cada ~3 s al reaparecer). El cambio de arma solo muestra un pico puntual la primera vez que carga el GLB de cada arma.
- **Evidencia:** `capturas/sesion-11-personajes.png` (Asalto, Pesada y Explorador de frente y espalda) y `capturas/sesion-11-gore.png` (antes, estallido con gotas y salpicaduras, despojos, estallido craneal y restos en el suelo) regeneradas con la pose y el rifle corregidos.

## Sesión 12: IA táctica, habilidades y calidad automática (1.4.0)

- **IA táctica con coberturas (`src/logic/bots.js`):** lógica pura y determinista con perfiles `PERFILES_BOT` (`asalto`, `pesada` y `explorador`: velocidad, distancia preferida, probabilidad de cubrirse y de flanquear, tiempos de asomo). `puntosDeCobertura(mapa, jugador, bot)` deriva de las cajas del mapa puntos alrededor de obstáculos altos desde los que el bot queda oculto (cabeza y torso) respecto al jugador, con suelo pisable y espacio libre; `elegirCobertura` devuelve el mejor. La máquina de estados táctica alterna `ninguna → cubrir → cubierto → asomar → cubrir/cubierto` o `flanquear`; los bots se repliegan al estar heridos, se asoman a disparar (solo disparan con línea de visión, como antes), vuelven a cubrirse, rodean al jugador por un flanco y abandonan la cobertura si tardan o si el jugador los ha rodeado. `reiniciarTacticaBot` limpia el estado al reaparecer y el salto automático por atasco se desactiva mientras están en táctica.
- **Arena de combate (`src/mundo/arena1.js`, `src/render/escena.js`):** dos contenedores de cobertura de 1,9 m en los flancos norte (marco ámbar, asas cian y sombra), fuera del carril central y de la ruta de la misión 1. Trueno usa perfil `pesada`; la misión 4 reparte `asalto` + `pesada` + `explorador` y la 5 usa Trueno `pesada` + `explorador` + `asalto`.
- **Habilidades de clase con contrajuego (1.4.0):** ver la tabla de clases más arriba (Impulso 8,5 s; Escudo cinético frontal de 55 puntos y 14 s con 35 % de lentitud; Paso aéreo + pulso de rastreo de 20 m / 4 s y 7,5 s). Escudo y pulso funcionan también en red (el escudo se sincroniza y lo aplica el host; el pulso marca remotos y filtra compañeros en equipos).
- **Rendimiento y calidad AUTO:** preset `auto` con `pasoControlAdaptativo` (histéresis 55/58 fps, ventanas de 2 s / 6 s, tres escalones: 1,0x con SMAA+bloom → 0,85x → 0,70x sin SMAA ni bloom) aplicado en caliente por `pixel.aplicarAdaptativo`; precarga en tiempo muerto de los GLB de las seis armas (`arma.precargar`, todas listas antes de 2,5 s en local). Las balas/trazadoras se dejaron como estaban porque la medición no lo justificó (~310–360 llamadas y 75 fps estables con 3 bots y gore).
- **Balance (`npm run simular`):** con la IA táctica activa y el jugador simulado en la zona de duelo, la campaña queda en 85 % / 100 % / 82 % de victorias con juego activo en las misiones 3, 4 y 5 (antes 85 % / 99 % / 73 %), con marcadores medios 10,0–5,6 y 14,7–13,1.
- **Pruebas y evidencia:** `npm run pruebas` suma 15 comprobaciones (6 de IA táctica, 5 de habilidades, 1 de red y 3 de calidad adaptativa; total 108); `npm run humo` suma la comprobación del botón AUTO (111). Hoja de contacto `capturas/sesion-12-ia-habilidades.png` (bots con coberturas, escudo cinético y pulso de rastreo).

## Corrección 1.4.1: animación de disparo de los personajes (02/01/2027)

- **Retroceso de brazos, manos y fusil (`src/render/personaje.js`):** `dispararPersonaje(grupo)` marca un disparo durante 0,26 s; `animarOperativoGLB` aplica una curva de retroceso sobre `POSE_ARMA` (hombros, brazos, antebrazos y manos) y sobre el fusil anclado al torso, que retrocede 7 cm y cabecea 0,14 rad en el espacio local del hueso antes de volver suave a la pose. Se aplica igualmente al cuerpo procedural de respaldo y el fusil permanece visible en la pose de tiro (solo se oculta en gestos y al morir).
- **Fogonazo en la boca del arma (`src/render/combate.js`):** `fuegoBot(id, { color, x, y, z })` localiza la malla del bot o del remoto, activa el retroceso del personaje y coloca el fogonazo y las chispas en la boca real del VK-7 en tercera persona; si el GLB aún no está montado usa la posición lógica del disparo.
- **Bots y multijugador (`src/main.js`):** los bots de campaña y los disparos de red (`agregarProyectilVisual`) usan `combate.fuegoBot`, de modo que los personajes dejan de verse estáticos al disparar y el arma aparece y se mueve también en los operativos remotos.
- **Verificación:** `npm run humo` añade una comprobación que monta un operativo GLB, dispara y comprueba que los seis huesos de brazos y manos cambian, que el fusil está visible, que retrocede en posición y giro y que vuelve a la pose; total 112 comprobaciones de humo y 108 puras. Release `v1.4.1`.

## Sesión 13: Vecindario, podio y arma al hombro (1.5.0)

- **Podio de la partida (`src/ui/hud.js`):** la pantalla de resultado muestra un podio con el **top 3** de mejores jugadores (1.º en el bloque dorado central, 2.º en el plateado izquierdo y 3.º en el bronce derecho), con medalla, nombre, puntos y distintivo de equipo si es duelo por equipos. Debajo se conserva la clasificación completa; con dos jugadores el podio muestra solo los dos primeros puestos. Funciona igual en todos contra todos y en duelo por equipos.
- **Fusil al hombro (`src/render/personaje.js`):** el rifle en tercera persona pasa a estar encarado al hombro derecho: la culata descansa en el hombro (x negativa = lado derecho del modelo en ejes Mixamo), el cañón tiene una leve convergencia hacia la línea de visión y las manos lo sujetan por la empuñadura y el guardamanos. `POSE_ARMA` incluye ahora hombros, brazos, antebrazos y manos (hombro derecho -0,252/-0,025/-0,084; brazo izquierdo -0,417/-0,689/-0,222; antebrazo derecho -0,792/1,565/-0,273…) y el fusil se ancla a escala 0,72 en `(-0,128; 1,416; 0,297)`. Se mantiene el retroceso de disparo y la animación de bots y remotos de la 1.4.1.
- **Mapa Vecindario — lógica (`src/mundo/vecindario.js`):** dato puro de 120 × 120 m con 113 cajas de colisión: 10 casas (4 grandes en las esquinas, 2 laterales giradas 90° y 4 pequeñas al norte y al sur), porches de 0,36 m, 4 coches aparcados, 8 tramos de seto alrededor del parque con cuatro entradas, 16 vallas blancas, fuente central, gazebo octogonal con escalón, torre de juegos con 6 peldaños de subida y 5 de tobogán, 8 bancos, 12 farolas y 24 árboles con colisión solo en el tronco. Apariciones: 30 puntos intercalados (15 por equipo) libres de obstáculos; `CALLES_VECINDARIO` describe calles en anillo, accesos, caminos y aceras.
- **Mapa Vecindario — render (`src/render/vecindario.js`):** modelos exportados desde **Blender 4.2** con `tools/blender_vecindario.py` (`npm run vecindario`) a `public/modelos/vecindario/vecindario.glb`: dos plantillas de casa (grande 20 × 16 × 5,6 m y pequeña 14 × 12 × 3,8 m) con tejado a dos aguas, porche, ventanas con marco, puertas y chimenea; fuente octogonal hueca, gazebo, juegos, dos árboles (redondo y conífero), banco, farola, buzón, coche y arbusto. El render los instancia con `InstancedMesh`: casas con color por instancia (7 paredes y 3 tejados), 24 árboles del mapa + anillo de árboles lejanos, 8 bancos, 12 farolas, 4 coches, buzones, arbustos, ~1.700 matas de césped con viento en shader, flores con color por instancia, tablillas y largueros de valla y setos. Materiales PBR procedurales (césped, tabla horizontal, teja, madera, corteza, piedra, metal, cristal físico, agua transparente) y texturas de asfalto/pavimento del proyecto.
- **Cielo, sombras y partículas:** el shader del cielo añade un modo diurno con **nubes volumétricas** (marcha por una capa de 0,22–0,64 con fbm animado por viento, sombreado hacia el sol y acumulación con transmisión; 8 pasos en MEDIA, 5 en BAJA y 10 en ALTA). El vecindario tiene su propio sol direccional con sombra ortogonal de ±64 m y mapa 1024/2048 según calidad, luz hemisférica y de relleno; 150 partículas de agua en la fuente y 320 pétalos/polen flotando, animadas en el vertex shader; el entorno PMREM diurno se añade a `entorno.js` y el etalonaje de `pixel.js` tiene un modo vecindario más limpio y con menos bloom. Medido en navegador a 1280×720: ~145–152 llamadas de dibujo, ~133 k triángulos y 75 fps con vsync.
- **Multijugador y vestíbulo:** `MAPAS_RED` y `normalizarMapaRed` en `modosRed.js`; el anfitrión elige mapa en el vestíbulo (botones Distrito 09 / Vecindario, el invitado los ve deshabilitados), `salaLocal` sincroniza el mapa por latido y evento `mapa`, y `partidaRed` lo guarda en la partida y en los snapshots (se conserva al heredar el anfitrión) y elige las apariciones del mapa. `main.js` cambia de entorno y de cámara aérea, usa el mapa correcto para colisiones, disparos y reapariciones y muestra el nombre del mapa en HUD, entrada, tabla y resultado. El fondo de los menús de multijugador muestra el mapa elegido.
- **Pruebas y evidencia:** `npm run pruebas` suma 3 comprobaciones (sincronización del mapa en la sala, estructura y apariciones libres del Vecindario y mapa en partida/snapshot; total 111). `npm run humo` suma 4 comprobaciones (selector de mapa y sincronización, cambio de escenario al elegir y volver, podio con el ganador en el primer puesto; total 116). Capturas nuevas `sesion-13-vecindario.png`, `sesion-13-vecindario-aerea.png` y `sesion-13-vestibulo-vecindario.png`; `sesion-06-resultado.png` regenerada con el podio.

## Sesión 14: Vecindario futurista, ejecuciones y podio con personajes (1.6.0)

- **Vecindario futurista (`src/mundo/vecindario.js`, `tools/blender_vecindario.py`, `src/render/vecindario.js`):**
  - **Casas:** paneles solares inclinados con marcos y bordes de neón, antena con baliza y aro luminoso, radomo, caja de energía en el tejado, unidades técnicas y conductos laterales, terminal doméstico holográfico junto a la puerta, tiras de neón en fachada, esquinas y porche. Las casa grande y pequeña se exportan de nuevo desde Blender (`vecindario.glb`, ~849 KB).
  - **Estructuras y obstáculos nuevos (42 cajas de colisión más, total 155):** 10 pods técnicos (garaje con puerta, ventana holográfica, panel solar y antena), 12 barreras de energía (cobertura baja con panel holográfico y postes de neón), 8 pilas de cajas técnicas, 8 jardineras con flores de neón flanqueando las entradas del parque, 4 kioscos holográficos y coches de suspensión con propulsores (sin ruedas), bancos y buzones con tiras LED, farolas LED con aros, fuente, gazebo y juegos con neón, árboles con aro luminoso en la base.
  - **Horizonte y atmósfera:** 30 torres lejanas con bandas de neón cian/ámbar/rosa/verde, luna lejana con halo en el cielo, césped y setos de tono más frío, asfalto azulado con líneas luminosas, hologramas cian translúcidos y pétalos/polen cian/violeta. Se mantiene el render por instancing (~150–210 llamadas), sombras, partículas, nubes volumétricas y PBR; 75 fps medidos a 1280×720.
- **Ejecuciones cuerpo a cuerpo estilo Titanfall (`src/logic/ejecuciones.js`, `src/main.js`, `src/render/personaje.js`, `src/logic/partidaRed.js`, `src/red/salaLocal.js`):** tecla **F**. Si el objetivo está a ≤ 2,7 m y se le sorprende por la espalda o está herido (≤ 45 % de vida y sin protección de reaparición), comienza una ejecución de 1,35 s con cámara cinematográfica en tercera persona, avatar del jugador y víctima animados por claves (`ejecucion` y `ejecutado`), cartel «EJECUCIÓN · nombre», golpe de cámara/sonido y gore al rematar; el atacante queda invulnerable y sin control durante la animación. En red la pide el cliente y la valida el anfitrión (`ejecutarJugadorRed`, 2,2 s de recarga, sin compañeros en equipos), se sincroniza con el evento `ejecucion` + `baja.ejecucion` y en la página del atacante se pospone la muerte visual hasta acabar la animación. Pruebas puras nuevas para alcance/espalda/vida baja, fases, recarga, bando y snapshots.
- **Podio 3D con personajes (`src/render/podio.js`, `src/ui/hud.js`, `src/main.js`):** en el resultado de multijugador se muestra un escenario 3D con los tres mejores operativos reales (clase y camuflaje de cada jugador), el ganador celebrando en el bloque dorado, 2.º en plata y 3.º en bronce, cartelas con nombre/puntos/clase/equipo, focos, anillos y confeti; el panel de resultado se desplaza a la izquierda y conserva la clasificación completa. En pantallas estrechas el panel vuelve a centrarse.
- **Postura del fusil (`src/render/personaje.js`):** el arma tiene ahora dos poses: **reposo** (portada en diagonal baja entre ambas manos) y **hombro** (al disparar, durante 1,15 s) con transición suave y retroceso; se acabó el arma clavada en el pecho en la pose de espera. La animación de disparo/movimiento de brazos y manos se conserva.
- **Pruebas y publicación:** `npm run pruebas` suma 2 comprobaciones puras (113 en total); `npm run humo` suma el podio 3D con personajes y una ejecución completa en campaña (118 en total); capturas `sesion-14-vecindario-futurista.png` y `sesion-13-ejecucion.png`; release `v1.6.0`.

## Sonido

El audio combina Web Audio procedural con clips generados para el proyecto en `public/audio/`, sin servicios externos.

- **Música de menú:** tema estéreo original en bucle de 40 s a 96 BPM (`public/audio/iron-veil-menu.wav`), con cuerdas, bajo, arpegios, pulsos electrónicos, metales, percusión y reflexiones estéreo. Se genera con `src/audio/generarTemaMenu.mjs` y se reproduce con fundidos mediante `src/audio/temaMenu.js`; si el archivo no carga, cae a la música sintetizada. Solo suena en el título, el menú, el multijugador y el vestíbulo.
- **Voz operativa:** locuciones de VEIL para las ceremonias de despliegue (`public/audio/veil.wav` y `public/audio/sector09.wav`), con voz sintética Sharvard (Piper, CC BY 3.0) procesada con filtro de radio. `src/audio/vozOperativa.js` las reproduce con Web Audio y recurre a `speechSynthesis` si fallan. Créditos en `public/audio/CREDITOS.txt`.
- **Disparo:** ruido filtrado con caída de tono y un golpe grave; el de los bots baja de volumen con la distancia.
- **Recarga y cambio de arma:** clic metálico del cargador al entrar y salir más un golpe mecánico al completar la recarga (`recarga(tonoBase)`), y sonido breve de saque al cambiar de ranura (`cambioArma()`).
- **Slide:** siseo corto al empezar a deslizarse.
- **Pared:** roce al engancharse a una pared para el wall-run.

Los navegadores bloquean el audio hasta el primer gesto del usuario. La música arranca en cuanto haces
el primer clic o pulsas una tecla; si recargas la página, volverá a esperar ese gesto. En **AJUSTES** se
regulan el volumen general, la música, los efectos y el ambiente de los menús (por defecto 70/60/90), y los
cambios se aplican en caliente sin recrear el contexto de audio.

## Controles

- **WASD** mover · **ratón** mirar (clic para capturar el ratón)
- **Clic** disparar · **clic derecho** apuntar con la mira (más precisión, menos dispersión; se bloquea durante la recarga)
- **Espacio** saltar (dos veces en el aire; en una pared, salto de pared)
- **Q / Shift / C** deslizarse (slide)
- **E** habilidad de la clase (Impulso, Escudo cinético o Paso aéreo + pulso)
- **R** recargar el arma; si la misión recién completada ya está terminada, la repite desde su briefing
- **X** cambiar entre arma primaria y secundaria
- **1-4** gestos y bailes: saludar, bailar, celebrar y provocar (vista en tercera persona;
  dispara, salta o muévete para salir)
- **F3** (o Fn+F3) panel de datos: fps, llamadas de dibujo, velocidad, estado, vida, red
- **ESC** pausa la campaña (congela la partida); desde la pausa se reanuda, reinicia la misión, abre ajustes o ayuda, o sale al menú
- **MENÚ** (abajo a la derecha) pausa la campaña; en multijugador sale de la partida y vuelve al menú principal

## Sesión 7: juego completo (0.7.0)

- **Estados y pausa:** `pantalla` añade el estado `pausa`. **ESC** o el botón **MENÚ** pausan la campaña: se congela
  la simulación (lógica, reloj de misión, bots, animaciones, sangre y partículas), se oculta el HUD, se suelta el
  pointer lock y se muestra un panel con **REANUDAR**, **REINICIAR MISIÓN**, **AJUSTES**, **AYUDA** y
  **SALIR AL MENÚ**. Perder el pointer lock (Escape del navegador, cambiar de ventana) pausa automáticamente,
  mientras que las salidas de ratón pedidas por el propio juego no; **ESC** reanuda y devuelve HUD y control.
  El multijugador en red no se pausa porque la partida es en tiempo real.
- **Ajustes:** `src/ui/ajustes.js` (overlay), `src/logic/ajustes.js` (lógica pura) y `src/red/ajustesLocal.js`
  (`vatio:ajustes:v1`). Incluye volumen general, música y efectos (aplicados en `audio.js` antes y después de
  crear el AudioContext), música de los menús, sensibilidad del ratón (0,4–2,4×), invertir eje Y, FOV (64–100°),
  sacudida de cámara/cabeceo al correr y los presets de calidad baja/media/alta/auto sincronizados con
  `vatio:graficos:v1`. Todo se aplica en caliente; **RESTABLECER** vuelve a 70/60/90, 1,00×, 76° y calidad media.
  Se abre desde el menú principal y desde la pausa, y se cierra con **VOLVER** o **ESC**.
- **Ayuda:** `src/ui/ayuda.js` es un manual de campo con 12 atajos, movimiento (doble salto, wall-run y slide),
  modos y consejos, y las tres clases con vida, habilidad (con su recarga) y armas. Se abre desde el menú y la
  pausa, se cierra con **VOLVER** o **ESC** y no altera la partida.
- **Briefings de expediente:** `src/ui/hud.js` pinta una ficha con **OBJETIVO**, **LUGAR**, **MODALIDAD** y
  **RIVAL** (cuando existe), la dotación equipada (clase, vida, primaria, secundaria y habilidad) y un
  **CONSEJO DE CAMPO** por misión definido en `src/historia/guion.js`. El prólogo conserva sus líneas de
  VEIL/NEXO con ficha de registro; el diálogo de misión sigue reservado a la entrada cinematográfica.
- **Pruebas:** nueva suite pura `tools/prueba-ajustes.mjs` (normalización, límites, conversiones, almacén local
  y tolerancia a fallos) añadida a `npm run pruebas`; `npm run humo` cubre ahora 100 comprobaciones con menú →
  ajustes/ayuda → briefing → pausa con ajustes/ayuda anidados → reanudar → campaña completa y red.
- **Capturas nuevas:** `capturas/sesion-07-ajustes.png`, `sesion-07-ajustes-cambiados.png`, `sesion-07-ayuda.png`,
  `sesion-07-briefing.png` y `sesion-07-pausa.png`.

## La historia (0.6.0)

Prólogo «Señal desconocida» → 5 misiones → epílogo «Identidad recuperada», todo contra operativos con
implantes (los bots de la lógica). La megaciudad está administrada por **VEIL**; **NEXO** te guía para recuperar
tu registro y **TRUENO** advierte de que los archivos ocultan el origen de los operativos:

| # | Misión | Regla |
|---|---|---|
| 1 | La llegada | Alcanza el punto de acceso |
| 2 | Prueba de acceso | Elimina a la unidad de prueba |
| 3 | La advertencia | Resiste 45 s a Trueno |
| 4 | El archivo | Alcanza 10 puntos contra 3 operativos |
| 5 | Detrás del velo | Primero a 15 contra Trueno + 2 operativos; empiezas 0–3 y con las luces bajas |

El prólogo y el epílogo usan los rótulos «IRON VEIL · ARCHIVO DE LA CIUDAD» e «IRON VEIL · ARCHIVO
RECUPERADO»; los textos viven en `src/historia/guion.js`. El briefing de cada misión es un expediente con objetivo, lugar, modalidad, rival, dotación y consejo de campo;
las líneas de VEIL, NEXO y TRUENO se reservan para la entrada cinematográfica.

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

  La clase cambia la vida máxima, el daño recibido, la dotación de armas (primaria + secundaria; ver más
  abajo) y la velocidad de movimiento. Los multiplicadores de cadencia, daño y dispersión se aplican a las
  estadísticas base de ambas armas con `armaConClase` (`src/logic/progresion.js`); también en red, donde el
  host valida la cadencia con el fusil de la clase y aplica su blindaje. Los operativos tienen piezas distintas
  por clase (placas de muslo y peto extra en Pesada; capucha, bandana y visor en Explorador).
- **Habilidades de clase (E) con contrajuego (1.4.0):** se integran con la física y las colisiones normales desde
  `src/logic/habilidadesMovimiento.js`; el indicador `#habilidad-mov` (`src/ui/indicadorHabilidad.js`) muestra
  la tecla, el nombre, el estado de recarga o de habilidad activa (porcentaje de escudo, segundos de pulso) y una
  barra de progreso encima del panel del arma.

  | Clase | Habilidad (E) | Recarga | Duración | Efecto y contrajuego |
  |---|---|---:|---:|---|
  | Asalto | Impulso | 8,5 s | 0,28 s | embestida horizontal de 14 m/s en la dirección de movimiento (o de la vista si no te mueves); lineal y sin daño, se castiga con la recarga |
  | Pesada | Escudo cinético | 14 s | 2,6 s | escudo frontal (~109° de arco) que absorbe hasta 55 de daño; ralentiza un 35 % mientras está activo. Los golpes por la espalda o el lateral lo ignoran; si se agota, se rompe y el daño restante pasa a la vida |
  | Explorador | Paso aéreo + pulso | 7,5 s | 0,34 s | impulso de 16 m/s en la dirección de movimiento o de la vista (en el aire sostiene la altura) y pulso de rastreo que marca objetivos a 20 m durante 4 s con marcadores en pantalla y distancia |

  - **Escudo en red:** el escudo restante viaja en `sala.mover` (`escudo`) y el host aplica la absorción frontal en
    `partidaRed.pasoPartidaRed` con `absorberDanoHabilidad`, devolviendo `absorbido` y `escudo` en el evento de golpe.
  - **Aspecto y sonido:** media caña de energía delante de la cámara y destello al absorber (`src/render/efectosHabilidad.js`),
    doble onda expansiva en el suelo y marcadores `#pulso-marcas` (`src/ui/pulso.js`), firmas sonoras `habilidad(clase)`
    y `escudoGolpe(roto)` (`src/audio/audio.js`).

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

## Arsenal, munición y recarga (0.6.0)

Cada clase tiene una dotación única de primaria y secundaria (seis armas distintas). El catálogo y toda la
lógica de munición y recarga viven en `src/logic/arsenal.js` (módulo puro, sin three ni DOM): `ARSENAL`,
`DOTACION`, `armasDeClase`, `armaDeRanura`, `resolverArmaRed`, `municionInicial`, `puedeDispararMunicion`,
`dispararMunicion`, `iniciarRecargaMunicion`, `pasoRecargaMunicion`, `cancelarRecargaMunicion` y
`progresoRecarga`.

| Clase | Primaria | Cargador | Recarga | Secundaria | Cargador | Recarga |
|---|---|---:|---:|---|---:|---:|
| Asalto | Fusil VK-7 (fusil de asalto) | 30 | 1,8 s | P-9 Cóndor (pistola) | 15 | 1,35 s |
| Pesada | Titán-12 (ametralladora ligera) | 60 | 2,8 s | Colmillo .50 (revólver pesado) | 6 | 2,2 s |
| Explorador | Avispa-9 (subfusil) | 36 | 1,5 s | Halcón-2 (carabina de precisión) | 8 | 1,9 s |

Estadísticas base de las seis armas (antes de aplicar los multiplicadores de la clase):

| Arma | Tipo | Ranura | Cadencia (disparos/s) | Daño base | Velocidad (m/s) | Dispersión | Cargador | Recarga |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Fusil VK-7 | Fusil de asalto | Primaria | 8,5 | 20 | 58 | 0,009 | 30 | 1,8 s |
| Titán-12 | Ametralladora ligera | Primaria | 8,5 | 27 | 60 | 0,012 | 60 | 2,8 s |
| Avispa-9 | Subfusil | Primaria | 8,5 | 15 | 54 | 0,011 | 36 | 1,5 s |
| P-9 Cóndor | Pistola | Secundaria | 5,5 | 24 | 64 | 0,006 | 15 | 1,35 s |
| Colmillo .50 | Revólver pesado | Secundaria | 2,4 | 58 | 72 | 0,0032 | 6 | 2,2 s |
| Halcón-2 | Carabina de precisión | Secundaria | 3,4 | 44 | 78 | 0,003 | 8 | 1,9 s |

`armaConClase` aplica los multiplicadores de la tabla de clases a cualquier arma. Por ejemplo, el VK-7 queda en
la Pesada con 7,48 disparos/s, 21 de daño y 0,0104 de dispersión, y en el Explorador con 9,35, 18,4 y 0,0072.
El VK-7 extiende las estadísticas originales de `ARMAS.rifle` (`src/logic/proyectiles.js`); cada arma define
además su color de bala y su acento de camuflaje.

- **Munición y cambio de arma:** `src/main.js` guarda munición independiente para primaria y secundaria
  (`municiones`). Cada disparo gasta una bala del cargador; sin balas no se dispara y, al vaciar el cargador, la
  recarga arranca sola. **X** cambia de ranura (con 0,32 s de enfriamiento de saque), cancela una recarga en
  curso, conserva la munición de cada arma y equipa su modelo y acento. La munición se reinicia al reaparecer,
  al cambiar de misión y en cada ronda de red. Apuntar con clic derecho queda bloqueado mientras se recarga.
- **Recarga (R):** inicia la recarga si el cargador no está lleno y la llena al terminar; si la misión ya está
  completada, **R** mantiene su función anterior de repetir la misión desde el briefing.
- **Animación en primera persona:** `src/render/arma.js` equipa el modelo con `equipar(id, { acento })` y anima
  la recarga según `progreso` de 0 a 1: inclinar (0–0,16), sacar el cargador (0,14–0,32), insertar el nuevo
  (0,38–0,60), asentar (0,54–0,66), acerrojar (0,68–0,85) y volver a la pose (0,84–1). Conserva materiales PBR,
  fogonazo, humo, casquillos, retroceso y `ponerAcento(color)`, y adapta boca, eyección y pose de mira a cada
  arma.
- **Modelos:** `src/render/armasModelos.js` construye los seis modelos procedurales con `construirModelo`, con
  cargador, cerrojo, boca, eyección, mira y manos como piezas propias para que la recarga mueva geometría real.
- **HUD y menú:** `#hud-arma` (`src/ui/hud.js`) muestra ranura, nombre, tipo, munición en cargador, barra y aviso
  de recarga, y el arma alternativa con `X`; añade la clase `recargando`, `.arma-relleno` y `.arma-recarga`.
  `#hud-pistas` incluye `R RECARGAR` y `X CAMBIAR ARMA`, y tanto las pistas como `#habilidad-mov` se recolocan
  para no solaparse con el panel del arma. El menú muestra las armas de cada clase en `.clase-armas`, tooltip y
  resumen de perfil. El guion y el briefing actualizan los controles.
- **Red:** el cliente envía `armaId` en cada disparo. El host llama a `resolverArmaRed(clase, armaId)`: si el
  arma pertenece a la dotación de la clase usa sus estadísticas de clase; si falta o no pertenece, cae a la
  primaria. La bala guarda `bala.armaId` y la validación de cadencia sigue usando el fusil de la clase (las
  primarias comparten cadencia y las secundarias son más lentas, así que no se rechazan).
- **API de depuración:** `window.juego` expone `ranuraActiva`, `municion` (con `progresoRecarga`), `armaActual`,
  `armaVisual`, `recargando`, `progresoRecarga`, `recargar()` y `cambiarArma(ranura)`.
- **Pruebas:** `tools/prueba-arsenal.mjs` (incluida en `npm run pruebas`) cubre dotación única, multiplicadores,
  munición y recarga de las seis armas; `tools/prueba-red.mjs` valida las armas por `armaId` y clase; y
  `tools/humo-navegador.mjs` comprueba en navegador el cambio de arma, el disparo con secundaria, la recarga con
  barra y estado en el HUD, el cargador lleno al terminar y que el HUD no se solape.

## Multijugador en red (0.6.0)

| Pieza | Valor |
|---|---|
| Mapa | Distrito 09 ampliado: 280×280 m, casco antiguo, anillo exterior, pasarelas, dos escalerillas y 30 apariciones |
| Aforo | Hasta 30 operativos por sala (tope duro en lógica y vestíbulo) |
| Modos | Todos contra todos (`todos`) y duelo por equipos (`equipos`); solo el anfitrión cambia el modo en el vestíbulo |
| Equipos | CIAN (15 apariciones al sur/este) vs ÁMBAR (15 al norte/oeste), alternos por índice ordenado; respawn conservando bando (+2 en el anillo) |
| Victoria | Todos contra todos: primero a 10 bajas. Equipos: primero a 20 bajas de equipo; el fuego amigo se desactiva (la bala atraviesa compañeros) |
| Vida | Según clase: 85 (Explorador) / 100 (Asalto) / 140 (Pesada) |
| Armas | Primaria + secundaria propias de cada clase (6 armas); el host resuelve `armaId` contra la dotación |
| Daño | Estadística base del arma activa (15–58) × multiplicador de clase; el blindaje de la víctima reduce lo recibido |
| Respawn | 2,5 s, con 1 s de protección; conserva el equipo en duelo por equipos |
| Cuenta atrás | 3,35 s (3-2-1-¡YA!) |
| Posiciones | 15 Hz por `BroadcastChannel` |
| Estado del host | 5 Hz (snapshots) con `modo`, `equipo`, `puntosEquipo` y `aparicion` |
| Balas | Simuladas por el host con el arma resuelta (`bala.armaId`) y `puedeDaniar` en equipos; el cliente pinta su trazadora y predice su movimiento |
| Herencia | El siguiente más antiguo adopta el último snapshot (con modo, puntos de equipo y bandos) y sigue |
| Ranking | `localStorage` (`vatio:ranking:v1`, lo escribe el host con todos los jugadores); adaptador Supabase + SQL con RLS preparados |

El host comprueba que el disparo venga de un jugador vivo, con cadencia válida y desde cerca de su
última posición conocida, y resuelve el arma con `disparo.armaId` validado contra la dotación de la clase del
jugador (si falta o no le pertenece, usa la primaria). Así una pestaña no puede disparar desde el otro extremo
de la arena, saltarse el enfriamiento ni usar un arma de otra clase. La lógica está en `src/logic/partidaRed.js`
y se prueba sin navegador.

## Balance medido

`npm run simular` corre 150 partidas por modo (450 por misión). El jugador simulado tiene puntería perfecta y se limita a moverse de lado, así que los números son una cota, no una promesa:

| Misión | Modo | Gana | Tiempo medio | Marcador medio |
|---|---|---:|---:|---:|
| 3 · sobrevivir 45 s | Quieto | 1 % | 24,5 s | — |
| 3 · sobrevivir 45 s | Moviéndose | 13 % | 32,2 s | — |
| 3 · sobrevivir 45 s | Moviéndose y disparando | 85 % | 43,8 s | — |
| 4 · primero a 10 | Quieto | 0 % | 26,7 s | 0–10,0 |
| 4 · primero a 10 | Moviéndose | 0 % | 26,2 s | 0–10,0 |
| 4 · primero a 10 | Moviéndose y disparando | 100 % | 24,6 s | 10,0–5,6 |
| 5 · primero a 15 | Quieto | 0 % | 35,0 s | 0–15,0 |
| 5 · primero a 15 | Moviéndose | 0 % | 33,9 s | 0–15,0 |
| 5 · primero a 15 | Moviéndose y disparando | 82 % | 44,2 s | 14,7–13,1 |

La lección: correr no gana nada; hay que disparar. En la final, la ventaja inicial de Trueno (0–3) obliga a remontar: con juego activo el marcador medio acaba 14,7–13,1. El simulador aplica el mismo blindaje y la misma reacción al impacto que el juego (`danoEfectivoBot` y `reaccionarGolpeBot`) y los bots usan la misma táctica de coberturas y flancos (`pasoBot` por perfil); el jugador simulado no usa habilidades, así que las cifras son una cota inferior. El jugador simulado se mueve por la zona de duelo al sur de los contenedores (z 15,8–23) para no chocar con ellos.

Si hace falta más o menos presión, los números están en `CAMPANA` (`src/mundo/campana.js`) y en los valores por defecto de `crearBot` (`src/logic/bots.js`).

## Estado

- [x] **Sesión 1** — diseño en una página con el guion, escena base, panel F3, captura sin pantalla
- [x] **Sesión 2** — movimiento (doble salto, wall-run, slide) en lógica pura + misión 1 jugable con briefing
- [x] **Sesión 3** — armas con proyectiles, bots de steering, vida y misiones 2 (eliminar) y 3 (sobrevivir) con briefing
- [x] **Sesión 4** — hito 1: prólogo, misiones 4-5, cuenta atrás, marcador, derrota/epílogo y balance con partidas simuladas
- [x] **Sesión 5** — título con contexto, menú, crear/unirse a sala por código, vestíbulo y avatares que se mueven entre pestañas
- [x] **Sesión 6** — multijugador II: partidas a 10 en red, host autoritativo, disparos validados, respawn, herencia de anfitrión, ranking local y adaptador Supabase + SQL con RLS. Incluye el **rediseño visual**: arena neón para la campaña, Distrito 09 para el multijugador, operativos humanos con implantes y blindaje subdérmico, arma VK-7 detallada en primera persona, sangre y despojos, balas visibles, música procedural, mira y gestos/bailes. **Ampliación:** perfil con XP/niveles, tres clases jugables, diez camuflajes desbloqueables y muerte animada por fases. **Ampliación 0.6.0:** rebrand **IRON VEIL** con portada animada y nueva historia; habilidades de clase con **E**; arsenal único por clase (seis armas con modelos procedurales), munición, recarga animada con **R** y cambio con **X**; posprocesado, entornos HDR, materiales PBR de Poly Haven, manos en primera persona y audio propio con voz
- [x] **Sesión 7** — juego completo: pausa en campaña con reanudar/reiniciar/salir, ajustes de audio, controles, cámara, FOV y gráficos persistidos en caliente, ayuda con controles/movimiento/clases/modos, y briefings de expediente con dotación y consejo de campo. **Versión 0.7.0**
- [x] **Sesión 8** — release y defensa: versión **1.0.0** en paquete, API y menú; documentación de publicación ([manual](docs/MANUAL.md), [defensa](docs/DEFENSA.md), [changelog](CHANGELOG.md)); suite `prueba-release`; build de producción verificado en `vite preview`; tag `v1.0.0` y release de GitHub con el paquete jugable
- [x] **Sesión 9** — ampliación **1.1.0**: Distrito 09 de **280×280 m** para **30 operativos** con anillo exterior; **duelo por equipos** CIAN vs ÁMBAR a 20 bajas sin fuego amigo; **apoyo de mano** en pared con agarre inicial y encadenado; vestíbulo con selector de modo y aforo, HUD/tabla/resultado por equipos; render instanciado del mapa ampliado; 93 comprobaciones puras y 110 de humo; tag `v1.1.0` y release de GitHub con `iron-veil-1.1.0-web.zip`
- [x] **Sesión 10** — **1.2.0**: reconstrucción realista de las seis armas (geometría biselada/torneada, ópticas huecas con retícula, cerrojos, cargadores, culatas, bípodes, cintas, rótulos grabados), materiales PBR de acabado real (anodizado, pavonado, polímero, FDE, latón, lentes oscuros), iluminación de estudio y manos oscuras; GLB regenerados; documentación, capturas `sesion-10-*` y release `v1.2.0`
- [x] **Sesión 11** — **1.3.0**: operativos con equipo táctico detallado por clase sobre el esqueleto GLB (casco con NVG y comunicaciones, portaplacas, MOLLE, cargadores, radio, mochila, hombreras, brazales, pistolera, rodilleras, espinilleras, botas, parches y arma en tercera persona), texturas desgastadas y materiales tácticos oscuros; gore realista con chorros arteriales, niebla, salpicaduras y charcos húmedos persistentes, despojos orgánicos (músculo, órganos, intestinos, hueso, cráneo, grasa) y restos del implante según zona de impacto; documentación, capturas `sesion-11-*` y release `v1.3.0`
- [x] **Sesión 11.1** — **1.3.1**: corrección de la pose de brazos y del rifle en tercera persona; equipo táctico en lotes compartidos con color por vértice y geometría ligera; gore instanciado (gotas/niebla/chispas en tres lotes y charcos/salpicaduras en seis `InstancedMesh`); manos y texturas compartidas entre armas; 75 fps estables sin tirones; capturas `sesion-11-*` regeneradas y release `v1.3.1`
- [x] **Sesión 12** — **1.4.0**: IA táctica con perfiles, coberturas derivadas del mapa, asomos, repliegue y flancos; dos contenedores de cobertura en la arena; habilidades con contrajuego (Impulso, Escudo cinético frontal que absorbe 55 y ralentiza, Paso aéreo + pulso de rastreo); escudo sincronizado en red; preset gráfico AUTO con escalado adaptativo e histéresis; precarga de las seis armas; 108 comprobaciones puras y 111 de humo; captura `sesion-12-ia-habilidades.png` y release `v1.4.0`
- [x] **Sesión 12.1** — **1.4.1**: animación de disparo en personajes (retroceso de brazos, manos y fusil, fusil visible en la pose de tiro y fogonazo en la boca real del arma) para bots y remotos; comprobación de humo de la animación (112 de humo y 108 puras); release `v1.4.1`
- [x] **Sesión 13** — **1.5.0**: podio con el top 3 en la pantalla de resultado; fusil en tercera persona encarado al hombro derecho con ambas manos; mapa **Vecindario** de 120 × 120 m modelado con Blender (`vecindario.glb`), instancing, sombras, partículas, nubes volumétricas y PBR, seleccionable en el vestíbulo y sincronizado en red; 111 comprobaciones puras y 116 de humo; capturas `sesion-13-*` y release `v1.5.0`
- [x] **Sesión 14** — **1.6.0**: Vecindario futurista (casas con paneles solares, antenas y neón; 10 pods, 12 barreras, 8 cajas, 8 jardineras, 4 kioscos, coches de suspensión, horizonte de torres con neón; 155 cajas de colisión); ejecuciones cuerpo a cuerpo estilo Titanfall con F en campaña y red; podio 3D con los personajes de los tres mejores; pose de fusil en reposo y al hombro; 113 comprobaciones puras y 118 de humo; capturas `sesion-14-*` y `sesion-13-ejecucion.png`; release `v1.6.0`

## Evidencia visual

- `capturas/visual-titulo.png` — título con la vitrina del operativo con implantes y el letrero CHISPA
- `capturas/visual-menu.png` — menú principal sobre la arena
- `capturas/visual-ciudad.png` — Distrito 09 visto desde el menú de multijugador
- `capturas/entrada-campana.png` — entrada cinematográfica de una misión con las voces de la historia y el objetivo
- `capturas/entrada-red.png` — entrada de una partida en el Distrito 09 con el rival y el objetivo
- `capturas/visual-vestibulo.png` — vestíbulo con el código y la lista de jugadores
- `capturas/visual-arena.png` — partida de campaña con HUD, arma y trazadoras
- `capturas/visual-bala.png` — detalle de una bala de energía y su estela
- `capturas/visual-bot.png` — operativo con implantes del Distrito 09 de cerca, con el ojo cibernético y el fusil
- `capturas/visual-emote.png` — gesto de saludo con el avatar en tercera persona
- `capturas/visual-mira.png` — vista de mira con el arma centrada y el FOV reducido
- `capturas/sesion-06-portada.png` — portada animada de IRON VEIL con el botón CONTINUAR
- `capturas/sesion-06-titulo.png` — pantalla de título con el contexto
- `capturas/sesion-06-menu.png` — menú principal
- `capturas/sesion-06-multijugador.png` — crear sala, unirse con código y ranking local
- `capturas/sesion-06-vestibulo.png` — código, lista de jugadores y botón de inicio del anfitrión
- `capturas/sesion-06-arena.png` — partida en red con tabla de jugadores
- `capturas/sesion-06-resultado.png` — resultado, clasificación de la partida y opción de revancha
- `capturas/sesion-06-ranking.png` — ranking local tras la partida
- `capturas/sesion-07-ajustes.png` / `sesion-07-ajustes-cambiados.png` — ajustes de audio, controles, cámara y gráficos antes y después de aplicarlos
- `capturas/sesion-07-ayuda.png` — manual de campo con controles, movimiento, modos y clases
- `capturas/sesion-07-briefing.png` — briefing de expediente con objetivo, lugar, modalidad, dotación y consejo
- `capturas/sesion-07-pausa.png` — estado de pausa en campaña con reanudar, reiniciar, ajustes, ayuda y salir
- `capturas/sesion-09-vestibulo-equipos.png` / `sesion-09-vestibulo-equipos-2.png` — vestíbulo con selector de modo, aforo `x / 30` y distintivos CIAN/ÁMBAR
- `capturas/sesion-09-entrada-equipos.png` — entrada del duelo por equipos con el rival y «PRIMERO A 20 BAJAS DE EQUIPO»
- `capturas/sesion-09-equipos.png` — partida por equipos con marcador CIAN/ÁMBAR, tabla por bandos y balizas del mapa ampliado
- `capturas/sesion-09-resultado-equipos.png` — resultado de equipo con marcador 20-0, ganador y clasificación con distintivos
- `capturas/sesion-09-avenida-sur.png`, `sesion-09-anillo-sur.png`, `sesion-09-anillo-este.png`, `sesion-09-centro.png` — Distrito 09 ampliado: avenidas exteriores, anillo de circunvalación y skyline
- `capturas/sesion-09-wallrun-mano-izq.png` / `sesion-09-wallrun-mano-der.png` — apoyo de mano en pared (lado izquierdo y derecho) con el arma apartada
- `capturas/sesion-10-armas-cadera.png` — hoja de contacto de las seis armas realistas en pose de cadera: VK-7, P-9 Cóndor, Titán-12, Colmillo .50, Avispa-9 y Halcón-2
- `capturas/sesion-10-armas-mira.png` — hoja de contacto de las seis armas apuntando: holográfica del VK-7, punto rojo del P-9 y del Avispa-9, alza del Titán-12, alza del Colmillo .50 y mira telescópica del Halcón-2
- `capturas/sesion-11-personajes.png` — hoja de contacto de los operativos de Asalto, Pesada y Explorador (equipo táctico y rifle en tercera persona de frente y de espaldas)
- `capturas/sesion-11-gore.png` - hoja de contacto del gore: antes del impacto, estallido con gotas, niebla y salpicaduras, despojos volando, estallido craneal y charcos con restos en el suelo
- `capturas/sesion-12-ia-habilidades.png` - hoja de contacto de la 1.4.0: bots combatiendo entre los contenedores de cobertura, escudo cinético de la Pesada absorbiendo un impacto y pulso de rastreo del Explorador con marcador de distancia
- `capturas/sesion-13-vecindario.png` - partida en el nuevo mapa Vecindario: calle con casas, vallas, árboles, césped, farolas y nubes volumétricas
- `capturas/sesion-13-vecindario-aerea.png` - vista aérea del Vecindario completo con el parque central, la fuente, el gazebo, los juegos, las diez casas y el anillo de árboles
- `capturas/sesion-13-vestibulo-vecindario.png` - vestíbulo con el selector de mapa y Vecindario elegido
- `capturas/sesion-14-vecindario-futurista.png` - parque central del Vecindario futurista con barreras de energía, jardineras, kioscos, horizonte de torres con neón y nubes volumétricas
- `capturas/sesion-13-ejecucion.png` - ejecución cuerpo a cuerpo en campaña con cámara cinematográfica, avatar y víctima
- `capturas/sesion-05-*.png` — título, menú, multijugador, vestíbulo y arena de la sesión 5
- `capturas/sesion-04-*.png` — campaña completa: prólogo, cuenta atrás, torneo, derrota, final y epílogo

Las capturas `sesion-06-*`, `sesion-07-*`, `sesion-09-entrada-equipos.png`, `sesion-09-equipos.png`,
`sesion-09-resultado-equipos.png` y `sesion-09-vestibulo-equipos.png`, y las de `visual-emote.png` /
`visual-mira.png` se regeneran al ejecutar `npm run humo`; el resto de `visual-*` y las vistas del mapa
ampliado y del apoyo de mano se hicieron con scripts de captura (equivalentes a `tools/captura.mjs` con
`CAPTURA_EVAL` para colocar la cámara o congelar un fotograma).
