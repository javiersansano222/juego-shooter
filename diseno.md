# IRON VEIL (Vatio) — diseño en una página

**Versión 1.0.0 · publicación final (8 de 8 sesiones).**
*Un juego pequeño que se acaba, porque lo que queda fuera se decide el primer día.*

**Regla central:** *Eliminación a N puntos — cada baja suma un punto, primero a N gana la partida. El movimiento es el arma.*

---

## Lo que entra (filtro de alcance)

- **Movimiento:** doble salto, wall-run, slide — como lógica pura, testeable sin navegador.
- **1 arena vertical**, hecha para el wall-run (paredes largas; el diseño se justifica por la historia).
- **1 arma con proyectiles** (rifle; el diseño admitía 2-3, se recortó a una para llegar a 1.0 sin romper el alcance).
- **1-7 bots** con steering y puntería errática.
- **Historia:** prólogo + 5 misiones + epílogo, **un jugador contra bots**, con briefings de texto. La historia es la puerta de entrada al juego.
- **Progresión y clases:** perfil local con XP y niveles (1-25), tres clases jugables con vida, velocidad, arma y blindaje propios, y diez camuflajes desbloqueables por nivel con patrones procedurales.
- **Multijugador:** sala de código de 4 letras, host autoritativo (15 Hz input / 5 Hz estado / interpolación 100 ms), herencia de anfitrión, ranking local y adaptador de BD con RLS preparado.
- **Distrito 09 (multijugador):** mapa urbano con dos avenidas en cruz, plaza central, cuatro manzanas de edificios, callejones para wall-run, azoteas conectadas por escalerillas y una pasarela elevada. La campaña conserva la arena vertical.
- **Arena neón ilustrada:** low-poly con colores saturados, cielo con degradado, planeta anillado, ciudad lejana, carteles, cristales flotantes y rejilla de energía. Render a resolución completa con antialias, tonemapping, sombras suaves y viñeta. Armas y balas visibles (trazadoras cian propias / naranjas rivales), mira al apuntar y gestos/bailes en tercera persona.
- **Menú, pausa, cuenta atrás, marcador, pantalla final, ajustes, ayuda y sonido.**

## Lo que queda fuera (y sigue fuera)

- ❌ **Gancho (grapple)** — doble salto + wall-run + slide ya dan la firma.
- ❌ **Titan como sistema** con rodeo y arsenal (revisión en sesión 7 solo si sobra margen).
- ❌ Grunts con IA táctica, más mapas de campaña, más de 3 armas. *(Las clases y los desbloqueos se adelantaron como ampliación de la sesión 6: 3 clases y 10 camuflajes.)*
- ❌ Ramas de diálogo, cutscenes 3D, voces grabadas, más de 5 misiones, misiones en red.
- ❌ Controles táctiles (sí gamepad si sobra tiempo).
- ❌ Lag compensation de hitscan.
- Si algo de esta lista llama durante el desarrollo, se decide en el postmortem, no en caliente.

---

## La historia

**Premisa.** En la frontera del mundo de Chispa hay estaciones de recarga que pagan energía a quien gana sus torneos. Tu cuerpo lleva implantes tecnológicos y 400 ciclos sin recarga; la Estación Relámpago te ofrece una última oportunidad: cinco duelos, y si los ganas, energía para un año. Los rivales son operativos humanos con implantes, placas subdérmicas y reflejos aumentados. El torneo *es* la regla central: cada baja suma energía.

**Personajes**

- **Centinela** — la voz de la estación. Guía, fría, humor seco. Habla en los briefings.
- **Trueno** — el rival fijo. Aparece en la misión 3, se inscribe en la 5 y cierra el arco.
- **Estación Relámpago** — mensajes de sistema ambientales (avisos, errores, chicha de fondo).

**Prólogo** *(pantalla de inicio, antes de la misión 1)*

> **ESTACIÓN RELÁMPAGO — REGISTRO DE ENERGÍA**
> Operativo con implantes sin recarga detectado. Última recarga: hace 400 ciclos.
> Oferta única: cinco duelos. Ganas energía. Pierdes, y quedas como estás.
> — ¿Entrás o mirás?

**Misión 1 — *Despierta*** · objetivo `alcanzar` la zona de recarga · enseña: doble salto, wall-run, slide

> **CENTINELA:** El suelo está cargado, pero no te alcanza. Corre, salta dos veces, pégate a las paredes y baja deslizándote. La zona de recarga está arriba. Arriba, no al lado.

**Misión 2 — *Primer contacto*** · objetivo `eliminar` a 1 operativo · enseña: disparar

> **CENTINELA:** Operativo de prueba con placas subdérmicas. Se mueve y esquiva: dispara donde va a estar, no donde está. Primera baja, un punto. Así se gana el torneo.

**Misión 3 — *El rival*** · objetivo `sobrevivir` 45 segundos

> **CENTINELA:** Aparece Trueno, un operativo con licencia de torneo y músculo reforzado. No busca puntos. Te busca a ti.
> **TRUENO:** Vos sos el que lleva 400 ciclos parado. Vení, que te enseño a caer.

**Misión 4 — *El torneo*** · objetivo `puntos`: primero a 10, contra 3 operativos

> **CENTINELA:** Torneo oficial. Tres operativos con implantes, reglas de siempre: cada baja, un punto, primero a diez. Trueno no está inscrito. Todavía.

**Misión 5 — *La final*** · objetivo `puntos`: primero a 15, Trueno + 2 operativos · modificador: empiezas 0–3 y luces bajas

> **CENTINELA:** Trueno se inscribió al final. Ventaja de tres puntos por haber llegado antes. Y sí, él pidió la arena con las luces bajas.
> **TRUENO:** Tres puntos de ventaja. Si los remontás, la corriente es tuya.

**Epílogo** *(tras la misión 5)*

> **ESTACIÓN RELÁMPAGO — CARGA COMPLETA**
> Operativo con corriente. Torneo cerrado.
> Trueno no volvió a inscribirse.
> — Recarga aplicada. Hasta la próxima, campeón.

*La historia es un jugador contra operativos controlados por la IA (bots en el código). El online es eliminación a N puntos, sin misiones ni briefings en red.*

---

## Arquitectura

```
src/
  logic/       SIN three, SIN DOM, SIN red (regla 2)
    movimiento.js   mover(estado, input, mapa) → estado     ← wall-run aquí
    proyectiles.js  avanzarBalas(estado, dt) → golpes
    bots.js         pasoBot(bot, jugador, mapa, arma, dt) → input/disparo
    mision.js       objetivos, puntos, respawn y fin de misión
    salas.js        códigos, nombres y lista de jugadores
    partidaRed.js   host autoritativo, validación de disparos, herencia
    ranking.js      entradas y orden del ranking
    progresion.js   XP/niveles, camuflajes, clases y recompensas
  historia/    guion.js — misiones, briefings, líneas (dato, no lógica)
  audio/       audio.js — música y efectos procedurales con Web Audio
  render/      escena, cámara, pixel (render directo), personaje, arma, combate, texturas
  red/         salaLocal.js (BroadcastChannel), rankingLocal.js, rankingSupabase.js y perfilLocal.js
  ui/          menú, HUD, panel F3 y briefings
tools/
  captura.mjs        captura sin pantalla → PNG para que el agente "mire"
  humo-navegador.mjs campaña completa + dos pestañas jugando en red
  simular.mjs        partidas enteras headless: balance antes/después de cada cambio
```

El personaje colisiona con AABB puros dentro de `logic/`; no se añadió un motor
de física aparte. `three` solo se usa en `render/` y en el bucle de `main.js`.

## La red, en cuatro líneas

1. **Cada jugador** simula su personaje y envía posición + input **15 veces por segundo**.
2. **El anfitrión** (el más antiguo de la sala) ejecuta reglas y proyectiles y envía estado **5 veces por segundo**. Si se va, hereda el siguiente.
3. **Los demás personajes** se pintan interpolados, **100 ms en el pasado**. Los disparos viajan como eventos validados por el host.
4. **Al acabar**, cada jugador apunta su resultado en la base de datos; las políticas impiden escribir el de otro.

## Las 8 sesiones

| # | Sesión | Entregable |
|---|---|---|
| 1 | **Diseño + historia + escena** | Esta página con el guion completo, escena base, panel F3 y captura sin pantalla |
| 2 | **El movimiento** | Doble salto + wall-run + slide. **Misión 1 jugable con su briefing** |
| 3 | **Armas, bots y misiones** | Proyectiles, bots de steering, misiones 2 y 3 con sus briefings |
| 4 | **Hito 1: la historia se puede terminar** | Misiones 4 y 5, prólogo y epílogo, cuenta atrás, marcador, pantalla final. Balance con `simular.js` |
| 5 | **Multijugador I** | «Crear sala» de 4 letras, todos se ven moverse |
| 6 | **Multijugador II** ✅ | Vestíbulo, partidas completas en red, disparos validados, herencia de anfitrión, ranking local + SQL con RLS listo. **Rediseño visual:** arena neón para la campaña, Distrito 09 para el multijugador, operativos humanos con implantes y placas subdérmicas, arma VK-7 detallada en primera persona, sangre y despojos, y balas visibles. **Ampliación:** bots más móviles y resistentes, música procedural, mira con clic derecho, slide con Q, gestos/bailes, perfil con XP/niveles, tres clases jugables, diez camuflajes desbloqueables y muerte animada por fases |
| 7 | **Juego completo** ✅ | Pausa en campaña (reanudar, reiniciar, salir), ajustes de audio/controles/cámara/FOV/gráficos persistidos en caliente, ayuda con controles, movimiento, clases y modos, y briefings de expediente con objetivo, lugar, modalidad, rival, dotación y consejo de campo |
| 8 | **Release y defensa** ✅ | Versión 1.0.0 publicada: paquete web con lanzador, release y tag `v1.0.0`, manual de juego, guía de defensa, changelog, suite de publicación y build de producción verificado |

## La presentación

La primera versión pintaba a 180p con `NearestFilter`. El efecto buscaba pixel art, pero en la práctica
ocultaba las armas y las balas y dejaba la arena sin color. La presentación se rehízo sin tocar reglas ni red:

- **Escena:** atardecer espacial con cielo degradado, estrellas, planeta anillado, ciudad lejana, rejilla de
  energía, neones, carteles y haces de luz. La pantalla de título añade una vitrina con el operativo protagonista.
- **Entrada:** plano cinematográfico de la arena o del Distrito 09 con letterbox, rótulo, objetivo, rival y
  subtítulos de Centinela; 8,6 s la primera vez y 3,6 s al repetir. Se salta con Espacio, Enter, Escape o clic
  y después arranca la cuenta atrás 3-2-1.
- **Avatares:** personas con implantes reutilizables (ojo cibernético, brazo y pierna mecánicos, puerto pectoral, mochila de batería, ropa táctica), anillo en los pies, fusil y placa de nombre.
- **Primera persona:** fusil VK-7 con receptor, raíles, guardamanos, cargador curvo, culata, mira holográfica, linterna, manos enguantadas, retroceso, balanceo, fogonazo, humo y casquillos, pintado en una escena superpuesta.
- **Balas e impactos:** núcleo blanco, halo, cola y trazadora; cian para el jugador y naranja para los rivales. Chispas en paredes; sangre direccional, charcos, despojos y chispas del implante al alcanzar o derribar a un operativo. La muerte es una secuencia de 1,3 s: tambaleo y caída, oleadas de sangre y chispas a 0 / 0,22 / 0,55 s y despojos, charcos y fogonazo a 0,9 s.
- **Perfil y aspecto:** el menú principal muestra nivel, barra de XP, las tres clases y los diez camuflajes (los bloqueados indican su nivel). El camuflaje pinta color, acento y patrón digital/camuflaje/rayas/hexagonal en la ropa; las clases añaden piezas propias al personaje.
- **Bots:** más móviles y resistentes, con placas subdérmicas (`blindaje`), esquivas laterales, saltos y reacción al recibir un impacto.
- **Interfaz:** HUD y menús translúcidos con la misma paleta cian/naranja, sin pixelar el texto.
- **Render:** resolución completa, antialias, `ACESFilmicToneMapping` y sombras suaves, con la exposición
  y las luces bajadas para que el neón no deslumbre.
- **Audio procedural:** música de menú y efectos de disparo, slide y pared sintetizados con Web Audio
  (sin archivos). Arranca tras el primer gesto del usuario, como exige el navegador.

### Rediseño «claridad y presencia» (0.6.0)

Sin tocar reglas, bots, red ni pruebas, se elevó la presentación para que escena, interfaz y respuesta se
lean de un vistazo:

- **Escena:** cielo de atardecer más cálido, arquitectura con remates de neón, niebla por capas, rutas de
  wall-run señalizadas hacia la plaza, balizas de objetivo/aparición y rejilla de energía. La ciudad gana
  guías de luz en aceras, flechas hacia la plaza, toldos, antenas y pulsos de neón; el render sube a
  `ACESFilmicToneMapping` con exposición 1,08 y sombras suaves, sin postprocesado pesado.
- **Interfaz:** tokens compartidos (`src/ui/estilo.js`). Menú principal con tarjetas grandes, panel de perfil
  con nivel/XP, comparativa de clases, rejilla de camuflajes con muestra procedural y **vista en vivo del
  operativo** dentro del panel. HUD jerarquizado (objetivo arriba izquierda, vida/clase abajo izquierda,
  marcador/tabla arriba derecha), briefing y resultado con medalla, barra de XP animada y tarjeta de
  camuflaje desbloqueado. Multijugador, vestíbulo y ranking siguen el mismo estilo.
- **Arma y personajes:** VK-7 reencuadrado, con líneas de energía que toman el acento del camuflaje, luces
  propias y retroceso/fogonazo expuestos; personajes con mejores materiales, sombra de contacto y placas de
  nombre legibles sobre fondo de cristal.
- **Sensación:** retroceso de cámara al disparar, inclinación y FOV al deslizarse o correr por la pared,
  sacudida y viñeta al recibir daño, pulso de retícula al disparar y marca distinta en impactos y bajas.
  Todo es respuesta visual: la simulación no cambia.

## Las reglas del proyecto

1. **Diseño en una página, con filtro de alcance.** Mínimo jugable, versión 1.0 y fuera.
2. **Reglas como lógica pura, testeable sin navegador.** Sin three, sin DOM, sin red.
3. **Herramientas para que el agente vea.** Captura sin pantalla, panel F3 (oculto hasta pulsar F3) y `juego.saltarA()`: "creo que funciona" → "mira".
4. **Medir antes de tocar el balance.** Simular partidas enteras y contar bajas, rachas y diferencias, antes y después de cada cambio.

**Si se empezara otra vez:** (1) el anfitrión y los mensajes dibujados en la sesión 1 aunque no se programen hasta la 5; (2) la prueba de dos navegadores el mismo día que el primer mensaje por la red; (3) el panel F3 desde la primera escena — *hecho, está en esta sesión*.

## Cierre 1.0.0 (29/12/2026)

- **Publicado:** [release v1.0.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.0.0) con el paquete jugable `iron-veil-1.0.0-web.zip` (build `dist/`, lanzador `Vatio`, `LEEME.txt` y créditos).
- **Documentación:** [README](README.md), [manual de juego](docs/MANUAL.md), [guía de defensa](docs/DEFENSA.md) y [changelog](CHANGELOG.md).
- **Verificación final:** 8 suites puras (86 comprobaciones), 101 comprobaciones de humo en navegador real, build de producción comprobado en `vite preview`, suite de publicación y rendimiento medido por encima de 60 fps a 1080p.
- **Alcance:** todo lo previsto en «Lo que entra» está implementado; «Lo que queda fuera» se mantiene fuera salvo las ampliaciones ya documentadas (clases, camuflajes, arsenal por clase, realismo por fases).

## Ampliación 1.1.0 (30/12/2026)

- **Distrito 09 ampliado:** el mapa multijugador crece de 140×140 a **280×280 m** manteniendo el casco antiguo como centro y añadiendo un anillo exterior de edificios, pasarelas, escalerillas, cobertura y una avenida de circunvalación. Se dimensiona para **30 operativos** con 30 apariciones únicas (15 por bando en equipos).
- **Duelo por equipos:** segundo modo multijugador (CIAN vs ÁMBAR, 15 vs 15, primero a **20 bajas de equipo**, sin fuego amigo). El anfitrión elige modo en el vestíbulo; se admiten hasta 30 operativos por sala.
- **Apoyo de mano en pared:** el wall-run gana una ventana inicial de agarre con más pegamento, gravedad reducida y tangente extra, lado de pared respecto a la vista y recarga tras el salto; en primera persona se añade una mano enguantada y el arma se aparta.
- **Publicación:** [release v1.1.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.1.0) con `iron-veil-1.1.0-web.zip`. Verificación: 8 suites puras (93 comprobaciones), 110 comprobaciones de humo y rendimiento medido (75 fps con vsync; 90–137 fps sin límite a 1080p).

## Ampliación 1.2.0 (30/12/2026)

- **Arsenal realista:** las seis armas se reconstruyen con geometría de alta fidelidad (perfiles extruidos y biselados, torneados, raíles Picatinny con dientes, tornillería, calados, cargadores, culatas, bípodes, cintas de munición y ópticas huecas con retícula), materiales PBR de acabado real (anodizado, pavonado, polímero texturizado, FDE, goma, latón y cristal oscuro), rótulos grabados e iluminación de estudio neutra; se retiran las líneas emisivas y los neones del arma. Al apuntar se mira a través de la holográfica, los puntos rojos, el alza de apertura o la mira telescópica.
- **Publicación:** [release v1.2.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.2.0) con `iron-veil-1.2.0-web.zip`. Verificación: 8 suites puras (93 comprobaciones), 110 comprobaciones de humo y capturas `sesion-10-*`.

## Ampliación 1.3.0 (30/12/2026)

- **Operativos con equipo táctico detallado:** sobre el GLB riggeado se construye equipo procedural por clase atado a huesos (casco con NVG y comunicaciones, portaplacas con MOLLE, cargadores, radio, torniquete y mochila, hombreras, brazales, ordenador de muñeca, cinturón con cantimplora y granadas, pistolera en el muslo, rodilleras, espinilleras, botas y parches), fusionado por material; Pesada añade placas, visor, mandíbula, canana y mochila de energía; Explorador añade monocular, capucha, rangefinder y cuerda; el mapa base se desgasta y el tinte de camuflaje se apaga hacia una base táctica oscura. El fusil en tercera persona se reconstruye.
- **Gore realista:** chorros arteriales programados, niebla, gotas con textura y estela, salpicaduras y charcos húmedos con `clearcoat` persistentes; despojos orgánicos irregulares (músculo, órganos, intestinos, sesos, hueso, costillas, cráneo, grasa) e implantes con física, rebote, sangrado y manchas; variantes por zona de impacto (cabeza, torso, pierna) mediante `golpeX/Y/Z`.
- **Publicación:** [release v1.3.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.3.0) con `iron-veil-1.3.0-web.zip`. Verificación: 8 suites puras (93 comprobaciones), 110 comprobaciones de humo y capturas `sesion-11-*`.

## Corrección 1.3.1 (31/12/2026)

- **Brazos y rifle:** se restaura la pose de arma original (ambas manos sobre el fusil) y se corrige el VK-7 en tercera persona: guardamanos, raíl, ranuras y linterna delante del receptor, cañón conectado y escala/posición ajustadas al pecho.
- **Rendimiento:** equipo táctico en lotes de material compartidos con color por vértice y geometría ligera (sin sombra propia); gore instanciado (gotas, niebla y chispas en tres lotes; charcos y salpicaduras en seis `InstancedMesh`); manos y texturas de guantes compartidas entre armas para evitar reconstrucciones al reaparecer o cambiar de arma. En misión con 3 bots: ~310-360 llamadas de dibujo y 75 fps estables sin picos (antes ~700-755 llamadas y tirones de 67 ms cada ~3 s).
- **Publicación:** [release v1.3.1](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.3.1) con `iron-veil-1.3.1-web.zip`. Verificación: 8 suites puras (93 comprobaciones), 110 comprobaciones de humo, build de producción y capturas `sesion-11-*` regeneradas.

## Ampliación 1.4.0 (31/12/2026)

- **IA táctica con coberturas:** los bots de campaña tienen perfiles (Asalto, Pesada, Explorador), eligen puntos de cobertura derivados de las cajas del mapa desde los que quedan ocultos (cabeza y torso), se cubren, se asoman a disparar con línea de visión, se repliegan al estar heridos, flanquean y se replantean si tardan o si el jugador los rodea. La arena de combate suma dos contenedores de cobertura de 1,9 m en los flancos norte, fuera del carril central y de la ruta de la misión 1. Trueno usa perfil Pesada; las misiones 4 y 5 reparten los tres perfiles.
- **Habilidades con contrajuego:** Asalto · Impulso (embestida lineal de 14 m/s, 0,28 s, recarga 8,5 s); Pesada · Escudo cinético (escudo frontal de ~109° que absorbe hasta 55 de daño durante 2,6 s, ralentiza un 35 % y tiene 14 s de recarga; espalda y laterales descubiertos; se rompe al agotarse); Explorador · Paso aéreo + pulso (16 m/s durante 0,34 s, mantiene altura en el aire, y pulso que marca objetivos a 20 m durante 4 s; recarga 7,5 s). El escudo se sincroniza y lo aplica el host en red; el HUD muestra estado y barra de progreso; efectos en primera persona, ondas, marcadores y firmas sonoras propias.
- **Rendimiento y calidad:** preset gráfico AUTO con control adaptativo por histéresis (baja de escalón tras 2 s por debajo de 55 fps: 1,0x → 0,85x → 0,70x sin SMAA ni bloom; recupera tras 6 s por encima de 58 fps), manteniendo texturas y sombras de la base MEDIA. Precarga en tiempo muerto de los GLB de las seis armas tras el arranque. El equipo táctico en lotes, el gore instanciado y las manos compartidas de la 1.3.1 mantienen ~310–360 llamadas y 75 fps estables con 3 bots y gore.
- **Balance (`npm run simular`):** con la IA táctica y el jugador simulado en la zona de duelo (z 15,8–23): misión 3 85 % (44 s), misión 4 100 % (10,0–5,6), misión 5 82 % (14,7–13,1) con juego activo.
- **Publicación:** [release v1.4.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.4.0) con `iron-veil-1.4.0-web.zip`. Verificación: 8 suites puras (108 comprobaciones), 111 comprobaciones de humo, build de producción y captura `sesion-12-ia-habilidades.png`.

## Corrección 1.4.1 (02/01/2027)

- **Animación de disparo de personajes:** `dispararPersonaje(grupo)` (`src/render/personaje.js`) activa un retroceso de 0,26 s que `animarOperativoGLB` aplica sobre `POSE_ARMA` (hombros, brazos, antebrazos y manos) y sobre el fusil anclado al torso (7 cm atrás y 0,14 rad de cabeceo en ejes locales del hueso, con vuelta suave). El fusil permanece visible en la pose de tiro; solo se oculta en gestos y al morir. También se anima el cuerpo procedural de respaldo.
- **Fogonazo y remotos:** `combate.fuegoBot(id, opciones)` (`src/render/combate.js`) localiza la malla del bot o del remoto, dispara el retroceso y coloca fogonazo y chispas en la boca real del VK-7 en tercera persona (con posición lógica de respaldo). Los bots de campaña y los proyectiles visuales de red (`src/main.js`) lo usan, de modo que los disparos de los remotos también mueven el arma y las manos.
- **Publicación:** [release v1.4.1](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.4.1) con `iron-veil-1.4.1-web.zip`. Verificación: 8 suites puras (108 comprobaciones), 112 comprobaciones de humo (nueva: retroceso y fusil visible en operativo GLB), build de producción.

## Ampliación 1.5.0 (02/01/2027)

- **Podio de la partida:** la pantalla de resultado muestra un podio con los tres mejores jugadores de la partida (oro al centro, plata a la izquierda, bronce a la derecha) con medalla, nombre, puntos y equipo; debajo queda la clasificación completa.
- **Fusil al hombro:** en tercera persona el rifle pasa a ir encajado en el hombro derecho con la culata en el hombro y las manos en empuñadura y guardamanos; `POSE_ARMA` incluye hombros y se conserva el retroceso al disparar.
- **Mapa Vecindario:** barrio residencial de 120 × 120 m para el multijugador con 10 casas con porche, parque central con fuente, gazebo y juegos, coches, bancos, farolas, 24 árboles, setos, vallas blancas, césped y flores; modelos exportados desde Blender (`tools/blender_vecindario.py` → `vecindario.glb`), instancing masivo, sol con sombra ortogonal ±64 m, partículas de agua y pétalos, nubes volumétricas raymarched en el cielo y materiales PBR, con ~145–152 llamadas y 75 fps a 1280×720. Seleccionable en el vestíbulo (Distrito 09 / Vecindario) y sincronizado por la sala y la partida en red.
- **Publicación:** [release v1.5.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.5.0) con `iron-veil-1.5.0-web.zip`. Verificación: 8 suites puras (111 comprobaciones), 116 comprobaciones de humo, build de producción y capturas `sesion-13-*`.

## Ampliación 1.6.0 (02/01/2027)

- **Vecindario futurista:** colonia residencial del futuro con casas de paneles solares y marcos de neón, antenas con radomo, cajas de energía, conductos y terminales holográficos; 10 pods técnicos, 12 barreras de energía, 8 pilas de cajas, 8 jardineras con flores de neón, 4 kioscos holográficos, coches de suspensión, farolas LED, árboles con aro luminoso y horizonte de torres con bandas de neón. 155 cajas de colisión (antes 113), ~850 KB de GLB, instancing y 75 fps a 1280×720.
- **Ejecuciones cuerpo a cuerpo estilo Titanfall:** tecla `F`; lógica pura en `src/logic/ejecuciones.js` (alcance 2,7 m, por la espalda o vida ≤ 45 %, sin protección, 1,35 s de animación, 2,2 s de recarga). En campaña congela a los bots y lanza una cinemática en tercera persona con `avatarJugador` y la víctima, cartel `EJECUCIÓN`, sonido propio y gore al rematar; en red la solicita el cliente y la valida el anfitrión (`ejecutarJugadorRed`), con evento `ejecucion` + `baja.ejecucion`.
- **Podio 3D con personajes:** `src/render/podio.js` monta un diorama con bloques de oro, plata y bronce, los operativos reales de los tres mejores (clase, camuflaje y puntos), cartelas, focos, anillos y confeti; el panel de resultado se desplaza a la izquierda en pantalla ancha.
- **Postura del fusil:** pose de reposo con el fusil en diagonal baja entre ambas manos y pose de hombro al disparar con transición suave y retroceso (`animarOperativoGLB`, `aplicarPoseArma`).
- **Publicación:** [release v1.6.0](https://github.com/javiersansano222/juego-shooter/releases/tag/v1.6.0) con `iron-veil-1.6.0-web.zip`. Verificación: 8 suites puras (113 comprobaciones), 118 comprobaciones de humo, build de producción y capturas `sesion-14-*`.
