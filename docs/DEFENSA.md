# IRON VEIL 1.6.0 - guía de publicación y defensa

Documento de apoyo para presentar, evaluar y defender el proyecto. Resume qué se entrega, cómo se
demuestra en vivo, cómo está construido, qué evidencia lo respalda y qué límites mantiene la versión 1.6.0.

- **Juego:** IRON VEIL (antes *Vatio*)
- **Versión:** 1.6.0 · 2 de enero de 2027
- **Release:** https://github.com/javiersansano222/juego-shooter/releases/tag/v1.6.0
- **Paquete publicado:** `iron-veil-1.6.0-web.zip` (build `dist/` + lanzador `Vatio` + `LEEME.txt` + créditos)
- **Código:** https://github.com/javiersansano222/juego-shooter
- **Manual de juego:** [MANUAL.md](MANUAL.md) · **Historial:** [../CHANGELOG.md](../CHANGELOG.md)

---

## 1. Resumen en 30 segundos

IRON VEIL es un FPS 3D de arena con **wall-run con apoyo de mano, doble salto y slide** hecho con
Three.js/WebGL2 y Vite, con lógica de juego en JavaScript puro. Incluye una **campaña de cinco misiones**
con historia, prólogo y epílogo; **multijugador local** entre pestañas con sala por código, host
autoritativo y ranking, **Distrito 09 ampliado a 280×280 m para 30 operativos** y el **Vecindario
futurista** (colonia de 120 × 120 m con casas con paneles solares y neón, pods, barreras de energía, kioscos
holográficos, horizonte de torres, nubes volumétricas e instancing modelado con Blender), dos modos:
**todos contra todos** (a 10 bajas) y **duelo por equipos** CIAN vs ÁMBAR (a 20 bajas de equipo, sin fuego
amigo) con **podio 3D con los personajes de los tres mejores** al terminar y **ejecuciones cuerpo a cuerpo
estilo Titanfall con F**; **tres
clases** con habilidades y contrajuego (Impulso, Escudo cinético frontal y Paso aéreo + pulso de rastreo),
**diez camuflajes**, **seis armas** con modelos de alta fidelidad (geometría biselada y torneada, ópticas
funcionales con retícula, materiales PBR y rótulos grabados) y **bots tácticos** que usan coberturas, se asoman
a disparar, se repliegan y flanquean; el acabado visual suma equipo táctico detallado, gore realista con lotes
instanciados y un preset gráfico AUTO con escalado adaptativo. Todo se valida con pruebas puras, simulación de
balance, 118 comprobaciones de humo en navegador y rendimiento medido muy por encima de 60 fps a 1080p.

## 2. Cómo preparar la demo

**Requisitos del entorno**

- Node 20+ y npm para desarrollo; Chrome o Edge actualizado con WebGL2 y GPU activa.
- Resolución recomendada 1920×1080 o 1280×720. Altavoces o auriculares (el audio arranca al primer clic).
- Red local no necesaria: el multijugador usa `BroadcastChannel` entre pestañas del mismo navegador.

**Preparación recomendada (5 minutos antes)**

```bash
npm ci
npm run pruebas      # 8 suites puras, 113 comprobaciones
npm run build        # build de producción en dist/
npm run preview      # sirve dist/ en http://localhost:4173
```

- Alternativa empaquetada: descomprimir `iron-veil-1.6.0-web.zip` y ejecutar `python Vatio`.
- Abrir Chrome/Edge en la URL indicada, ventana maximizada y zoom 100 %.
- Opcional: en la consola del navegador, borrar claves (`localStorage.clear()`) para enseñar la portada y
  el perfil desde nivel 1; si se quiere enseñar una clase o camuflaje bloqueado, se puede jugar la misión 1
  (sube a nivel 2 y desbloquea Ceniza) o preparar el perfil antes de la demo.
- No dejar servidores de pruebas antiguos ocupando el puerto: `npm run preview` usa 4173 y `npm run dev`
  usa 5173.

## 3. Guion de demo (8–10 minutos)

| Minuto | Qué hacer | Qué señalar |
|---|---|---|
| 0:00–0:45 | Abrir la URL. Dejar pasar la **portada** y pulsar **Jugar** (o esperar su cierre; lo hace 5,2 s después del primer fotograma). | Portada animada, versión 1.6.0 en el pie y en el menú, vitrina 3D con el operativo GLB equipado, perfil con nivel/XP y calidad AUTO disponible. |
| 0:45–1:30 | En el menú, cambiar a **Pesada** y a **Bosque**; volver a **Asalto/Chispa**; probar **Explorador**. | El operativo cambia en vivo: tinte sRGB del camuflaje apagado hacia base táctica, equipo detallado por clase atado a huesos (casco con NVG, portaplacas, radio, mochila, pistolera, rodilleras; Pesada con placas y mochila de energía; Explorador con monocular, capucha y cuerda), arma reconstruida y anillo. El perfil persiste en `localStorage` (`vatio:perfil:v1`). |
| 1:30–2:30 | Abrir **AJUSTES**: mover volumen, sensibilidad y FOV; activar *Invertir eje Y*; cambiar a **Baja**, **Media** y **Auto**; pulsar **Restablecer**. Volver y abrir **AYUDA**. | Ajustes en caliente y persistidos (`vatio:ajustes:v1`), calidad sincronizada con `vatio:graficos:v1` (AUTO con escalado adaptativo), manual de campo con controles, movimiento, modos y clases (habilidades con contrajuego). |
| 2:30–3:15 | **CAMPAÑA**: leer el **briefing del prólogo** y entrar en la ciudad; ver el **briefing de misión 1** (expediente). Pulsar **Empezar**, ver la entrada y el despliegue. | Estados claros: briefing → entrada cinematográfica → ceremonia de despliegue → cuenta atrás/control. Ficha con objetivo, lugar, modalidad, dotación y consejo. |
| 3:15–4:30 | Moverse con `WASD`, hacer doble salto, wall-run contra una pared (apoyo de mano y salto encadenado) y slide con `Q`; recorrer la zona de recarga. Disparar/apuntar si se quiere enseñar el arma. | Movimiento como lógica pura con `apoyando/apoyoPared/ladoPared`, mano enguantada que agarra la pared y aparta el arma, cámara con FOV/bob/desenfoque, HUD, arma GLB en primera persona, PBR 1K/2K. |
| 4:30–5:15 | En mitad de una misión, pulsar `ESC`: se abre **PAUSA**. Señalar que el tiempo y los bots quedan congelados; abrir **Ajustes** y volver con `ESC`; reanudar con **REANUDAR**. | Estado de pausa completo, bloqueo de controles, regreso a la partida con HUD y control. |
| 5:15–6:15 | Completar la misión 1 (o pulsar `juego.irAMision(3)` en consola para ir al torneo) y enseñar el **resultado** con barra de XP y desbloqueo de **Ceniza**. | Progresión, niveles, recompensas y pantalla final. |
| 6:15–7:15 | En la misión 2, cambiar a la secundaria con `X`, apuntar con clic derecho para mirar por el punto rojo, disparar, recargar con `R` y eliminar al bot; o ir al torneo y anotar bajas. Probar las habilidades con `E`: Asalto (**Impulso**), Pesada (**Escudo cinético**, absorber un disparo frontal y notar la lentitud) y Explorador (**Paso aéreo + pulso**, ver ondas y marcadores). | Seis armas realistas con ópticas funcionales; habilidades con contrajuego (escudo frontal limitado, espalda descubierta, pulso de rastreo de 20 m/4 s); bots tácticos que se cubren tras los contenedores, se asoman y flanquean. |
| 7:15–8:45 | **MULTIJUGADOR**: crear sala en la pestaña A (aforo `x / 30`), copiar el código, abrir la pestaña B en la misma URL, unirse con el código, cambiar a **DUELO POR EQUIPOS** (CIAN vs ÁMBAR, primero a 20, sin fuego amigo), iniciar desde el anfitrión, intercambiar disparos y terminar la partida. Si sobra tiempo, volver a **TODOS CONTRA TODOS** (a 10) o cerrar la pestaña del anfitrión para ver la herencia. | Distrito 09 ampliado (280×280 m, anillo exterior), salas por código, vestíbulo con selector de modo, equipos alternos, marcador/tabla por bandos, host autoritativo, validación de disparos, ranking local, clasificación y revancha. |
| 8:45–9:30 | Cierre: pulsar `F3` durante una partida para enseñar fps, llamadas y triángulos en el mapa ampliado; mencionar `npm run pruebas`, `npm run humo` y `npm run build`. | Evidencia reproducible: 8 suites puras (113 checks), 118 comprobaciones de humo y rendimiento medido (75 fps con vsync; 90–137 fps sin límite a 1080p; ~310–360 llamadas con 3 bots y gore). |

**Atajos útiles para la demo (consola, API `window.juego`)**

- `juego.irAMision(3)` / `juego.irAMision(4)`: salta directo al torneo o a la final.
- `juego.saltarCuentaAtras()` y `juego.saltarEntrada()`: aceleran la demo.
- `juego.anotarPuntos(10)` / `juego.anotarRival(10)`: fuerzan un final de torneo.
- `juego.anotarPuntosRed(n)`: en el host suma bajas (en equipos suma al marcador del bando propio).
- `juego.modoSala`, `juego.modoRed`, `juego.equipoRed` y `juego.puntosEquipoRed`: estado del modo y equipos.
- `juego.cambiarCalidad('baja'|'media'|'alta'|'auto')`, `juego.presetGrafico.adaptativo` (nivel y escalón AUTO) y `juego.armasPrecargadas`; `juego.aplicarAjuste('fov', 90)`.
- `juego.pausar()`, `juego.reanudar()`, `juego.abrirAjustes()`, `juego.abrirAyuda()`.

## 4. Arquitectura

```
src/
  logic/      Lógica pura SIN three, SIN DOM y SIN red (testeable en node)
              movimiento, habilidadesMovimiento, proyectiles, bots, mision,
              arsenal, progresion, partidaRed, modosRed, salas, ranking, ajustes
  mundo/      Datos de mapa y campaña (arena1, ciudad, campana)
  historia/   guion.js: misiones, textos, voces, controles y consejos
  audio/      Web Audio procedural + tema y voces propios
  render/     Three.js 0.187: escena, cámara, pixel (postproceso), personaje,
              arma (materiales, ópticas y precarga), armasModelos (geometría
              detallada de las 6 armas), manos, combate, efectosHabilidad,
              entorno, calidad (presets y control adaptativo AUTO), pbr,
              texturas, ciudad, vegetación, propsGLB, primeraPersona
  red/        salaLocal (BroadcastChannel), perfilLocal, rankingLocal,
              rankingSupabase, ajustesLocal
  ui/         DOM/CSS: menú, HUD, portada, entrada, despliegue, pausa,
              ajustes, ayuda, indicador de habilidad, pulso (marcadores del
              Explorador), panel F3, estilo
  version.js  Nombre, versión y edición de publicación
tools/
  prueba-*.mjs    8 suites puras (movimiento, combate, salas, progresión,
                  arsenal, red, ajustes, release)
  humo-navegador.mjs  118 comprobaciones en navegador real con Puppeteer
  simular.mjs     450 partidas por misión para balance
  captura.mjs     captura headless para revisión visual
  exportar-armas.mjs  exportador de los seis GLB de armas (funde por material,
                      conserva cargador/cerrojo y extras de boca/mira/pose)
public/       HDRI 2K, texturas 1K/2K, GLB de armas/personaje/props, audio,
              créditos
supabase/     ranking.sql con RLS
docs/         MANUAL.md, DEFENSA.md
```

**Flujo principal:** `index.html` → `src/main.js` orquesta entrada, estados, bucle fijo de lógica
(`1/120 s`), render interpolado/visual, combate, red, audio y UI. `crearEscena` construye la arena de
campaña y el Distrito 09; `crearArma` y `crearPersonaje` cargan GLB con respaldo procedural; `crearMenu`,
`crearHUD`, `crearPausa`, `crearAjustes` y `crearAyuda` son capas DOM sobre el canvas.

## 5. Reglas y método de trabajo

1. **Diseño en una página con filtro de alcance:** el guion y el alcance están en `diseno.md`; lo que
   quedó fuera (gancho, más mapas, ramas de diálogo, etc.) sigue fuera.
2. **Reglas como lógica pura:** movimiento, bots, proyectiles, misiones, arsenal, progresión, salas, red y
   ajustes no importan Three.js ni el DOM. Se prueban sin navegador y el simulador de balance las reutiliza.
3. **Herramientas para ver:** captura sin pantalla, panel F3, `window.juego` y las capturas que genera
   `npm run humo` en `capturas/`.
4. **Medir antes de tocar el balance:** `npm run simular` corre 450 partidas por misión. En la misión 4,
   moverse y disparar gana el 99 % con marcador medio 10,0–6,2; quedarse quieto gana el 0 %.

## 6. Decisiones de diseño y compromisos

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Three.js 0.187 + Vite 8 + DOM/CSS para la UI | Motor completo o framework de UI | Control total del render PBR y del HUD nítido sin peso extra; build ligero |
| Lógica de juego en JS puro | Todo dentro de la escena 3D | Pruebas deterministas sin navegador, simulador de balance y red reutilizable |
| Multijugador local por `BroadcastChannel` | Servidor dedicado o WebRTC | Entregable completo y verificable en dos pestañas; protocolo y host autoritativo listos para Supabase Realtime |
| Distrito 09 ampliado a 280×280 m para 30 operativos | Mapa nuevo desde cero o mapa pequeño de 140 m | Conserva el casco antiguo como centro de combate, añade anillo exterior y 30 apariciones libres; el render instancia balizas, carriles, líneas y farolas para no disparar las llamadas |
| Duelo por equipos CIAN vs ÁMBAR a 20 bajas | Solo todos contra todos o modo con servidor | Reglas puras en `modosRed.js`, equipos alternos por índice, sin fuego amigo y respawn por bando; se prueba en Node y en dos pestañas |
| Apoyo de mano en pared y encadenado | Wall-run con física plana | Ventana inicial de agarre (`WALL_APOYO_TIEMPO`), gravedad reducida, más pegamento y recarga del 45 % tras el salto; se refleja con mano enguantada y arma apartada |
| Armas procedurales de alta fidelidad + GLB | Modelos low-poly con piezas emisivas | Perfiles extruidos con chaflán, torneados, raíles con dientes, tornillería, calados, ópticas huecas con retícula y rótulos; materiales PBR oscuros con rugosidad/grano procedurales e iluminación de estudio sobria. Se exportan a GLB por material para conservar rendimiento y animaciones |
| Supabase preparado sin conectar por defecto | Depender de credenciales externas | El juego funciona sin configuración; el adaptador y el SQL con RLS están probados |
| Bots con steering y puntería errática | IA táctica con cobertura o navmesh | Encaja con arena/ciudad, da combate legible y es determinista |
| Operativos con implantes → GLB riggeado | GLB humanos/robot low-poly o GLB de Poly Haven masivos | **Grab3D Sci-Fi Soldier** (CC0) se simplificó a ~43 k triángulos y 1K WebP; se conserva el procedural como respaldo |
| Árboles por tarjetas alfa | Árboles GLB de Poly Haven | Los GLB pesaban 44–204 MB y 1,7–4,6 M de triángulos; las tarjetas con sombras recortadas son viables a 60 fps |
| Texturas 1K por defecto y 2K en alta | 2K/4K siempre | Preset medio fluido en equipos modestos; 2K opcional para superficies, fachadas y armas |
| Ajustes y pausa en UI DOM propia | Menú nativo o settings de navegador | Persistencia local, control visual y prueba automatizada en el humo |

## 7. Calidad y evidencia

**Pruebas automáticas**

- `npm run pruebas`: **8 suites, 113 comprobaciones** en Node: movimiento (incluido apoyo de mano y
  encadenado), combate y bots (incluida la IA táctica: coberturas, asomos, flancos, perfiles y determinismo),
  habilidades de clase con contrajuego (escudo frontal/espalda/rotura/lentitud, pulso, impulsos), salas,
  progresión/clases/camuflajes, arsenal y recarga, partida en red (incluidos 30 jugadores, 15/15 equipos, tope
  31, fuego amigo desactivado, victoria/respawn de equipo, snapshots, sincronización de modo y absorción del
  escudo en el host), ajustes y calidad adaptativa (AUTO, escalones e histéresis) y publicación (versión,
  scripts, documentación, recursos, lanzador y limpieza).
- `npm run humo`: **118 comprobaciones** en navegador real con Puppeteer: portada, versión, menú, ajustes
  aplicados/persistidos/restablecidos, ayuda, briefing de expediente, entrada cinematográfica, ceremonia
  de despliegue, movimiento, slide, gestos, mira, pausa con tiempo congelado y ajustes/ayuda anidados,
  reanudación, campaña completa de las cinco misiones, disparo animado de los operativos (brazos, manos,
  fusil visible y retroceso), derrota, epílogo, multijugador entre dos pestañas
  (incluye selector de modo, aforo `x / 30`, cambio sincronizado a duelo por equipos, entrada, HUD con
  marcador/tabla CIAN-ÁMBAR, puntos de equipo, victoria/derrota por bandos y vuelta al vestíbulo), ranking,
  herencia de anfitrión y ausencia de errores de consola.
- `npm run build`: build de producción con Vite 8; comprobada en `vite preview` (servidor estático) con
  `window.__listo`, recursos GLB/HDRI/texturas y navegación de menú sin errores ni peticiones fallidas.
- `npm run simular`: 450 partidas por misión para balance; sin cambios de reglas desde las pruebas.

**Rendimiento medido (GPU real AMD RX 6600, 1920×1080)**

| Configuración | Resultado |
|---|---|
| **Campaña 1.4.0, misión con 3 bots + gore (1280×720, RX 6600)** | **75 fps estables, 0 picos >25 ms en 10 s**; ~310–360 llamadas y ~375 k triángulos (antes ~700–755 llamadas y ~700–750 k) |
| **Distrito 09 ampliado 1.1.0, con vsync (1920×1080)** | **75 fps estables (13,3 ms)** en las seis vistas medidas del mapa de 280 m |
| **Distrito 09 ampliado 1.1.0, sin límite, calidad media** | **90–137 fps** según la vista (inicio 96, centro 90, avenida sur 102, anillo sur 126, anillo este 137, esquina 114) |
| **Distrito 09 ampliado 1.1.0, sin límite, otras calidades (esquina)** | 101 fps en alta y 128 fps en baja |
| **Presupuesto de malla 1.1.0** | ~960–1.800 llamadas y ~0,75–1,10 M triángulos según la vista (instanciado de 30 balizas, carriles, cuñas, líneas y farolas) |
| Con vsync en los tres presets (1.0.0) | 75 fps estables (límite del monitor de pruebas) |
| Sin límite, con armas GLB y operativos GLB, 3 bots (1.0.0) | ~297 fps en media/alta y ~340 fps en baja (fase 5) |
| Sin límite, Distrito 09 1.0.0 (fases 3–4) | ~116–200 fps según preset y vegetación; ~1.020–1.430 llamadas y ~375–511 k triángulos |

**Compatibilidad y degradación**

- Si falla un GLB (armas, operativo, props), se mantiene el modelo procedural equivalente.
- Si falta un HDRI o textura 2K, se usa el entorno procedural o la textura 1K.
- Si el postprocesado no está disponible, el render cae a directo.
- Si Web Audio no existe, el audio es no-op y el juego sigue.
- Si `localStorage` está bloqueado o corrupto, perfil, ranking y ajustes caen a valores por defecto.

## 8. Red y seguridad

- El **host** simula la partida y las balas; valida que el disparo venga de un jugador vivo, con cadencia,
  origen y propiedad de arma (`armaId` contra la dotación de su clase). Un cliente no puede disparar desde
  el otro extremo, saltarse el enfriamiento ni usar un arma de otra clase.
- La sala admite como máximo **30 operativos** (`MAX_JUGADORES_RED`): `agregarJugadorRed` rechaza al 31 y la
  UI deshabilita el inicio si se supera el aforo. En duelo por equipos el host reparte bandos alternos por
  índice ordenado de sala, asigna 15 apariciones por bando, desactiva el fuego amigo (`puedeDaniar`) y
  valida la victoria por `puntosEquipo`; el respawn avanza dos apariciones módulo 30 conservando el equipo.
- Los clientes envían input a 15 Hz e interpolan posiciones 100 ms en el pasado; el host publica snapshots
  a 5 Hz con `modo`, `equipo`, `puntosEquipo` y `aparicion`. Al salir el anfitrión, el siguiente más viejo
  hereda el último snapshot (incluidos modo y bandos). El modo de la sala solo lo cambia el anfitrión
  (`cambiarModo`) y se propaga por latido y evento `modo`.
- El ranking local solo lo escribe el host al final; el adaptador Supabase inserta por sesión y el SQL con
  RLS impide escribir el `user_id` de otro.
- `vatio:perfil:v1`, `vatio:ranking:v1`, `vatio:ajustes:v1` y `vatio:graficos:v1` son las únicas claves
  persistentes; no se envía nada a la red.

## 9. Defensa: preguntas frecuentes

1. **¿Por qué Three.js y no un motor como Unity/Godot?** El objetivo era un juego web autocontenido,
   con build ligero, carga directa y control del pipeline PBR. Three.js 0.187 permite PBR, HDRI PMREM,
   animación esqueletal y postprocesado sin salir del navegador.
2. **¿La lógica está separada de verdad?** Sí: `src/logic/*` no importa Three, DOM ni módulos de red. Las
   ocho suites de `npm run pruebas` se ejecutan en Node y el simulador de balance reutiliza esas reglas.
3. **¿Cómo se garantiza el multijugador sin servidor?** El protocolo está encapsulado en
   `src/red/salaLocal.js` sobre `BroadcastChannel`; el host autoritativo vive en `src/logic/partidaRed.js`
   (apoyado en `src/logic/modosRed.js` para modos, equipos y aforo) y el adaptador Supabase está preparado
   sin credenciales. Cambiar el transporte no cambia las reglas.
4. **¿Por qué no hay multijugador por Internet en 1.1?** El alcance prioriza un multijugador local
   completo y verificable (hasta 30 operativos, dos modos) más ranking persistente y Supabase listo;
   publicar un backend habría exigido cuentas, costes y mantenimiento fuera del filtro de alcance.
5. **¿Cómo se evita que el juego sea injugable en equipos modestos?** Cuatro presets (baja/media/alta/auto):
   texturas 1K por defecto, 2K solo en alta, resolución 0,75× en baja, sin SMAA/bloom en baja, y **AUTO**, que
   parte de MEDIA y baja de escalón (1,0× → 0,85× → 0,70× sin SMAA ni bloom) si los fps caen de 55 durante 2 s,
   recuperándolo tras 6 s por encima de 58 fps. Se suman vegetación reducida, instanciación de follaje, props,
   balizas, carriles, líneas, cuñas y farolas, sombras recortadas en piezas pequeñas, equipo por lotes y gore
   instanciado (~310–360 llamadas con 3 bots). En el mapa ampliado de 1.1.0 se mantienen 75 fps con vsync y
   90–137 fps sin límite a 1080p.
6. **¿Cómo se sostiene un mapa del doble de tamaño con 30 jugadores?** La lógica del mapa (`mundo/ciudad.js`)
   es pura y solo aporta cajas y apariciones; el render (`render/ciudad.js`) escala suelo, aceras, guías y
   skyline e instancia los elementos repetidos: 30 balizas de aparición (anillos animados por instancia,
   discos y haces por equipo), rayas de wall-run, cuñas, líneas y pasos de cebra, farolas (postes, brazos,
   bulbos y charcos), bolardos y barras de luz. Los coches y contenedores nuevos no proyectan sombra de sus
   piezas pequeñas. El apoyo de mano en pared se calcula en la lógica pura (ventana de agarre, gravedad
   reducida, lado respecto a la vista y recarga tras el salto) y el render solo lo representa con
   `crearManoApoyo()` y la pose inclinada del arma.
7. **¿Por qué los árboles no son GLB?** Los modelos CC0 de Poly Haven medían 44–204 MB y 1,7–4,6 M de
   triángulos; se optó por tarjetas alfa con atlas procedural y sombras recortadas, mucho más ligeras.
8. **¿Cómo se añadió realismo sin romper la lógica?** En cinco fases aisladas de render: HDRI/texturas y
   presets, fachadas y props PBR, vegetación, armas GLB/PBR y operativos GLB. Ninguna fase tocó las
   reglas; todas mantienen respaldo procedural/degradación.
9. **¿Cómo se animan los operativos si el GLB solo trae `walk` y `run`?** El `AnimationMixer` cubre
   caminar/correr; reposo con fusil, apuntado, gestos, baile y muerte se resuelven con poses procedurales
   sobre huesos en ejes del modelo. El fusil va anclado al torso con `attach`.
10. **¿Cómo se evita el efecto de "personajes clonados"?** El camuflaje tiñe el blindaje en espacio sRGB
    (los oscuros no se lavan), cada clase añade equipo rígido sobre huesos y el operativo se reconstruye en
    caliente al cambiar clase/camuflaje.
11. **¿Qué pasa si un recurso externo falla?** Cada recurso tiene degradación: GLB → procedural, 2K → 1K,
    HDRI → entorno procedural, postproceso → render directo, Web Audio → silencio, almacenamiento → defaults.
12. **¿Cómo se prueba la UI?** `tools/humo-navegador.mjs` usa Chrome real vía Puppeteer, interactúa con
    selectores reales, comprueba estados de `window.juego`, capturas y errores de consola. Las pruebas
    puras cubren reglas y publicación.
13. **¿Cómo se consigue que las armas no parezcan de juguete?** Se sustituyeron las cajas planas y las
    líneas emisivas por geometría con silueta real: perfiles laterales biselados para receptores, culatas y
    cargadores, piezas torneadas para cañones, bocachas, visores y tambores, raíles Picatinny con dientes,
    tornillería, calados oscuros y rótulos grabados. Los materiales son PBR oscuros (anodizado, pavonado,
    polímero texturizado, FDE, goma, latón, cristal de óptica) con mapas de rugosidad/grano procedurales y
    la escena del arma usa luz de estudio neutra con reflejos del HDRI en vez de neones. Al apuntar, la
    cámara se coloca detrás de la ventana de la óptica o del alza para mirar a través de ella. Todo se
    exporta a GLB (15–17 mallas, 19–35 k triángulos) y se revisa con las capturas `sesion-10-*`.
14. **¿Cómo se consigue que los operativos y el gore dejen de parecer de juguete?** Cada operativo conserva
    su GLB riggeado, pero sobre él se construye un **equipo táctico procedural** en coordenadas del modelo:
    casco con carriles, NVG plegable, auriculares y boom mic; portaplacas con MOLLE, cargadores, radio con
    antena, torniquete y mochila con esterilla; hombreras, brazales, ordenador de muñeca, cinturón con
    cantimplora y granadas, pistolera en el muslo, rodilleras, espinilleras y botas blindadas; Pesada y
    Explorador añaden piezas propias. Todo se fusiona por material (`fusionarPorMaterial`) y se ata a los
    huesos (`attach`), con texturas base desgastadas (`procesarMapaOperativo`), tinte apagado y materiales
    tácticos oscuros. En el gore se sustituyen partículas planas por gotas con textura y estela, niebla,
    salpicaduras persistentes y charcos húmedos con `clearcoat`, más despojos orgánicos con geometría
    irregular (músculo, órganos, intestinos, sesos, hueso, costillas, cráneo, grasa) e implantes; la muerte
    tiene fases (chorro inicial, chorros arteriales programados, derrumbe, golpe final) y varía según la zona
    del impacto (cabeza, torso o pierna). Las capturas `sesion-11-*` lo documentan.
15. **¿Cómo se mantiene el rendimiento con personajes y gore tan detallados?** El equipo táctico se agrupa
    en lotes de material compartidos (color por vértice para tela/polímero y metal) con geometría ligera en
    las piezas pequeñas, y no se redibuja en el mapa de sombras. El gore usa tres lotes instanciados para
    gotas, niebla y chispas/fogonazos y seis `InstancedMesh` para charcos y salpicaduras, con texturas
    creadas una sola vez. Las manos y sus texturas se comparten entre armas, de modo que equipar, reaparecer
    o cambiar de arma no reconstruye nada pesado. En una misión con 3 bots y gore activo se mantienen ~75 fps
    sin picos en 1280×720 (de ~700-755 llamadas de dibujo a ~310-360).
16. **¿Cómo combaten los bots en la 1.4.0?** Con perfiles tácticos puros (`PERFILES_BOT`: Asalto, Pesada y
    Explorador), coberturas derivadas de las cajas del mapa (`puntosDeCobertura`) y una máquina de estados
    `ninguna → cubrir → cubierto → asomar → cubrir/cubierto` o `flanquear`; se repliegan al estar heridos, se
    asoman a disparar solo con línea de visión y se replantean si tardan o si el jugador los rodea. En la arena
    de combate hay dos contenedores de cobertura; los bots no atraviesan cajas, el estado es determinista con
    semilla y `reiniciarTacticaBot` lo limpia al reaparecer. El simulador de balance usa la misma lógica y la
    campaña mantiene 85 % / 100 % / 82 % de victorias con juego activo en las misiones 3, 4 y 5. Desde la
    1.4.1 los bots y los remotos animan el disparo: el fusil permanece visible y brazos, manos y arma
    retroceden con `dispararPersonaje`/`fuegoBot`, con el fogonazo en la boca real del VK-7. En la 1.5.0 el
    fusil en tercera persona va encarado al hombro derecho, con la culata en el hombro y las manos en la
    empuñadura y el guardamanos.
17. **¿Qué trae la 1.6.0?** El **Vecindario futurista** (120 × 120 m): las 10 casas estrenan paneles
    solares con bordes de neón, antena con baliza y radomo, caja de energía, conductos y terminal holográfico;
    se añaden 10 pods técnicos, 12 barreras de energía, 8 pilas de cajas, 8 jardineras con flores de neón y
    4 kioscos holográficos (155 cajas de colisión frente a 113), coches de suspensión, farolas LED y un
    horizonte de torres con bandas de neón. Las **ejecuciones cuerpo a cuerpo estilo Titanfall** se activan
    con `F` sobre un enemigo a ≤ 2,7 m sorprendido por la espalda o herido (≤ 45 % de vida): 1,35 s de
    cinemática en tercera persona con avatar y víctima animados, cartel, sonido y gore, en campaña y en red
    (autoridad del anfitrión, recarga de 2,2 s). El **podio del resultado** monta a los personajes 3D reales
    de los tres mejores (clase y camuflaje) sobre bloques de oro, plata y bronce, con cartelas y confeti.
    El fusil en tercera persona descansa en diagonal baja entre ambas manos y sube al hombro al disparar,
    con retroceso. En el Vecindario se mantienen ~150–210 llamadas de dibujo y 75 fps a 1280×720.
18. **¿Cómo se valida una ejecución en red?** El cliente envía `solicitarEjecucion` con el id objetivo; el
    anfitrión aplica `ejecutarJugadorRed` (`src/logic/partidaRed.js`), que comprueba alcance, espalda o vida
    ≤ 45 %, protección de reaparición, bando (sin compañeros en equipos) y recarga de 2,2 s, y responde con
    `ejecucion` + `baja` (marcada con `ejecucion: true`). El atacante reproduce la cinemática con el remoto
    congelado y lanza el gore al terminar; el resto de clientes ve la baja de inmediato. La lógica pura vive
    en `src/logic/ejecuciones.js` y `partidaRed.js`, cubierta por pruebas de node y de humo.
17. **¿Qué contrajuego tienen las habilidades?** El Impulso del Asalto es lineal y tiene 8,5 s de recarga; el
    Escudo cinético de la Pesada solo cubre un cono frontal de ~109°, absorbe como máximo 55 de daño, dura 2,6 s,
    la ralentiza un 35 % y se rompe al agotarse (espalda y laterales quedan descubiertos); el Paso aéreo del
    Explorador es un impulso de 16 m/s con 7,5 s de recarga y su pulso de rastreo solo da información (20 m / 4 s).
    El escudo se sincroniza en red y lo aplica el host; los efectos visuales y sonoros telegrafían cada uso.
19. **¿Qué queda fuera y por qué?** Gancho, más mapas, ramas de diálogo, voces grabadas, controles táctiles
    y gamepad; el multijugador por Internet sigue pendiente de backend, aunque el adaptador Supabase está listo.
    El filtro de alcance estaba en `diseno.md` desde el día 1 y se respetó.

## 10. Limitaciones conocidas y trabajo futuro

- Multijugador local entre pestañas del mismo navegador (hasta 30 operativos en el mapa ampliado); para
  Internet falta conectar Supabase Realtime o un servidor WebSocket (el adaptador de ranking ya está).
- El duelo por equipos usa dos bandos alternos por índice ordenado de sala; no hay selección manual de
  equipo ni emparejamiento automático.
- Operativos con texturas 1K embebidas; 2K/4K para personajes requeriría más VRAM y otra vuelta de
  rendimiento.
- Sin gamepad ni controles táctiles; la accesibilidad cubre `prefers-reduced-motion` en la portada y el
  ajuste de sacudida de cámara.
- La campaña usa una única arena vertical con variantes de reglas; más mapas serían contenido futuro.
- El ranking online requiere configurar `juego.configurarSupabase(...)`.
- Se podría explorar KTX2/Basis, oclusión ambiental horneada y más variedad de bots.

## 11. Postmortem breve

**Qué funcionó:** separar lógica pura desde la sesión 1 permitió probar y simular reglas sin navegador;
el panel F3 y las capturas headless convirtieron cada cambio visual en evidencia revisable; las fases de
realismo se aislaron del gameplay y cada una mantuvo respaldos; el protocolo de red se diseñó antes de
tener salas y el host autoritativo se pudo validar en dos pestañas.

**Qué costó:** el primer arranque en frío de shaders puede superar 5 s en equipos lentos, lo que obligó a
que la portada espere al primer fotograma y a montar los GLB de personajes después; la vegetación GLB de
terceros era inviable y hubo que construir tarjetas alfa; el rig del operativo tenía escala 0.01 en el
Armature y ejes Mixamo poco intuitivos, resuelto con poses en ejes del modelo y anclaje por `attach`.

**Si se empezara otra vez:** mantener la lógica pura y las herramientas de captura desde el primer día,
definir antes el contrato de estados (incluida la pausa) y presupuestar desde el inicio el peso de los
assets 3D en lugar de descubrirlo al integrarlos.

---

## 12. Enlaces

- Release 1.6.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.6.0
- Release 1.5.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.5.0
- Release 1.4.1: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.4.1
- Release 1.4.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.4.0
- Release 1.3.1: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.3.1
- Release 1.3.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.3.0
- Release 1.2.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.2.0
- Release 1.1.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.1.0
- Release 1.0.0: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.0.0
- Código: https://github.com/javiersansano222/juego-shooter
- Manual: [MANUAL.md](MANUAL.md)
- Diseño y alcance: [../diseno.md](../diseno.md)
- Créditos: [../public/materiales/CREDITOS.txt](../public/materiales/CREDITOS.txt),
  [../public/audio/CREDITOS.txt](../public/audio/CREDITOS.txt)
