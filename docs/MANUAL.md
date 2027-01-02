# Manual de IRON VEIL 1.6.0

Guía para jugar, configurar y solucionar problemas. Para el detalle técnico y de diseño consulta el
[README](../README.md), la [guía de defensa](DEFENSA.md) y el [historial de cambios](../CHANGELOG.md).

## 1. Requisitos y arranque

**Para jugar**

- Navegador de escritorio actualizado con **WebGL2** (Chrome, Edge, Firefox o Safari recientes).
- Teclado y ratón. Se recomienda pantalla a 1920×1080 o 1280×720.
- Audio: se activa tras el primer clic o tecla, como exige el navegador.
- El multijugador local usa dos o más pestañas del **mismo navegador** (`BroadcastChannel`).

**Opción A — paquete publicado (recomendada)**

1. Descarga `iron-veil-1.6.0-web.zip` desde la release:
   https://github.com/javiersansano222/juego-shooter/releases/tag/v1.6.0
2. Descomprímelo y, desde esa carpeta, ejecuta `python Vatio` (Python 3). El lanzador sirve `dist/` en
   `127.0.0.1` y abre el juego en una ventana del navegador.
3. Alternativa sin lanzador: sirve la carpeta `dist/` con cualquier servidor estático, por ejemplo
   `python -m http.server 4173 --directory dist` o `npx serve dist`, y abre la URL local.
   No abras `dist/index.html` con `file://`: los módulos ES, los GLB y los HDRI necesitan HTTP.

**Opción B — desde el código**

```bash
npm install
npm start          # desarrollo + abre el navegador en http://127.0.0.1:5173
npm run dev        # solo servidor de desarrollo
npm run build      # genera dist/ de producción
npm run preview    # sirve dist/ en localhost (por defecto :4173)
```

Si el puerto 5173 está ocupado por un servidor anterior, ciérralo antes de volver a lanzar `npm start`.

## 2. Estados del juego

| Estado | Qué ocurre |
|---|---|
| Portada | Animación de IRON VEIL; se cierra con clic, Enter, Espacio o Escape, o a los 5,2 s del primer fotograma |
| Menú principal | Campaña, Multijugador, perfil (nivel/XP/clase/camuflaje), gráficos, Ajustes y Ayuda |
| Briefing | Expediente de misión: objetivo, lugar, modalidad, rival, dotación y consejo |
| Entrada | Plano cinematográfico con rótulo, objetivo, rival y diálogo; se salta con Espacio, Enter, Escape o clic |
| Despliegue | Ceremonia de facción con voz y barrido de cámara hasta el control |
| Cuenta atrás | 3-2-1-¡YA! en misiones de puntos y multijugador |
| Partida | Juego activo con HUD, objetivo, vida, arma y marcador |
| Pausa | Solo en campaña: congela la partida y ofrece reanudar, reiniciar, ajustes, ayuda o salir |
| Resultado | Medalla, datos, podio con el top 3, clasificación completa, barra de XP y desbloqueos |
| Multijugador | Menú de sala, vestíbulo con código, selector de modo y de mapa (Distrito 09 / Vecindario, hasta 30 operativos), partida a 10 o duelo por equipos a 20, podio final y ranking local |

## 3. Controles

| Entrada | Acción |
|---|---|
| `WASD` o flechas | Mover |
| Ratón | Mirar y apuntar (haz clic en el lienzo para capturar el ratón) |
| `Espacio` | Saltar; otra vez en el aire para doble salto; contra una pared, salto de pared |
| `Shift`, `Q` o `C` | Deslizarse (slide) mientras corres |
| `E` | Habilidad de la clase |
| `F` | Ejecución cuerpo a cuerpo estilo Titanfall (enemigo por la espalda o herido a ≤ 2,7 m) |
| Clic izquierdo | Disparar |
| Clic derecho | Apuntar con la mira: menos dispersión y FOV reducido |
| `R` | Recargar; si la misión ya está completada, repetirla desde su briefing |
| `X` | Cambiar entre arma primaria y secundaria |
| `1`–`4` | Gestos y bailes: saludar, bailar, celebrar y provocar |
| `ESC` | Pausa en campaña; cancela gestos; en pausa vuelve atrás o reanuda |
| `F3` | Panel de datos: fps, llamadas de dibujo, triángulos, estado, vida y red |
| Botón `MENÚ` | Pausa en campaña; en multijugador sale al menú |

**Movimiento avanzado**

- **Doble salto:** dos impulsos aéreos; el segundo se gasta hasta volver a tocar suelo o pared.
- **Wall-run con apoyo de mano:** corre contra una pared y sigue pulsando hacia ella para avanzar pegado.
  Al engancharte, la mano se apoya en la pared durante los primeros 0,36 s: agarra con más fuerza, frena la
  caída y da un impulso extra; el arma se aparta al lado contrario. Puedes saltar de la pared para despegarte
  y encadenar otra pared en el aire (el salto recarga un 45 % del tiempo de pared).
- **Slide:** deslízate con `Shift`, `Q` o `C` mientras llevas velocidad; bajas la altura de la cámara y
  reduces el perfil hasta que la velocidad baja.

## 4. Campaña

Prólogo → cinco misiones → epílogo. La historia se apoya en **VEIL** (administra la ciudad), **NEXO** (te
guía para recuperar tu registro) y **TRUENO** (rival). El diálogo se cuenta en la entrada; el briefing es
un expediente resumido.

| # | Misión | Objetivo | Modalidad | Rival |
|---|---|---|---|---|
| 0 | Prólogo · Señal desconocida | Entrar en la ciudad | Registro de identidad | — |
| 1 | La llegada | Alcanza el punto de acceso | Acceso · movilidad | — |
| 2 | Prueba de acceso | Supera la prueba de acceso | Combate · una baja | Unidad de prueba |
| 3 | La advertencia | Resiste 45 s | Resistencia | Trueno |
| 4 | El archivo | Alcanza 10 puntos | Torneo · primero a 10 | Tres unidades |
| 5 | Detrás del velo | Completa la evaluación final | Final · primero a 15, luces bajas, empiezas 0–3 | Trueno + 2 unidades |

- **Bots tácticos:** desde la 1.4.0 los enemigos tienen perfil (Asalto, Pesada o Explorador), se cubren detrás de los dos contenedores de la plataforma de combate, se asoman a disparar, se repliegan si están heridos y flanquean; el jugador puede rodear la cobertura para desalojarlos. Trueno usa perfil Pesada. Desde la 1.4.1 los bots y los jugadores remotos muestran el fusil y mueven brazos, manos y arma con retroceso al disparar.
- Al superar una misión se otorga XP según el rendimiento; al subir de nivel se desbloquean camuflajes.
- En misiones de puntos, cada baja tuya suma 1; cada vez que te derriban o caes, suma el rival.
- En el resto de misiones, caer o ser derribado te devuelve al último punto seguro sin terminar la misión.
- El perfil (XP, nivel, clase y camuflaje) se guarda en `localStorage` (`vatio:perfil:v1`).

## 5. Clases, habilidades y armas

| Clase | Vida | Rasgo | Habilidad (`E`) | Primaria | Secundaria |
|---|---:|---|---|---|---|
| Asalto | 100 | Equilibrio: 100 % velocidad, daño y cadencia base | Impulso · 8,5 s: embestida horizontal breve (14 m/s, 0,28 s), lineal y sin daño | Fusil VK-7 | P-9 Cóndor |
| Pesada | 140 | 20 % blindaje, −10 % velocidad, −12 % cadencia, +5 % daño, +15 % dispersión | Escudo cinético · 14 s: escudo frontal de 2,6 s que absorbe hasta 55 de daño y ralentiza un 35 %; la espalda y los laterales no están cubiertos y se rompe al agotarse | Titán-12 | Colmillo .50 |
| Explorador | 85 | +12 % velocidad, +10 % cadencia, −8 % daño, −20 % dispersión, 4 % blindaje | Paso aéreo + pulso · 7,5 s: impulso de 16 m/s (0,34 s; en el aire sostiene la altura) y pulso que marca objetivos a 20 m durante 4 s | Avispa-9 | Halcón-2 |

- El indicador sobre el panel del arma muestra la recarga o el estado activo (porcentaje de escudo, segundos de pulso) con una barra de progreso. El escudo cinético también funciona en multijugador (lo aplica el anfitrión con el escudo sincronizado de cada jugador).

- Cada clase tiene munición y cadencia propias por arma; el HUD muestra ranura, cargador, tipo, reserva y
  la otra arma disponible (`X`). Las seis armas tienen modelos realistas independientes: carabina VK-7 con
  óptica holográfica y linterna, pistola P-9 con punto rojo y luz, ametralladora Titán-12 con bípede y caja de
  munición, subfusil Avispa-9 con punto rojo tubular, revólver Colmillo .50 con tambor acanalado y rifle de
  precisión Halcón-2 con mira telescópica. Al mantener el clic derecho se mira a través de la óptica o de las
  miras de hierro de cada arma.
- La recarga se anima en primera persona (inclinación, cargador, cerrojo y vuelta a la pose) y se muestra
  con barra en el HUD. Disparar con el cargador vacío inicia la recarga si no está ya en curso.
- Cambiar de arma cancela la recarga en curso y añade un breve enfriamiento de saque.

## 6. Camuflajes

Se desbloquean por nivel y se equipan desde el menú principal; tiñen el operativo y el arma, y algunos
añaden patrón procedural.

| Camuflaje | Nivel | Patrón | Descripción |
|---|---:|---|---|
| Chispa | 1 | Liso | Cian de la Estación Relámpago con acentos ámbar |
| Ceniza | 2 | Digital | Gris urbano de bajo perfil con pixelado digital |
| Bosque | 3 | Camuflaje | Verde táctico de patrulla con manchas irregulares |
| Desierto | 4 | Camuflaje | Ocre y arena para operar bajo el sol de la estación |
| Hielo | 5 | Digital | Blanco glacial con placas digitales azuladas |
| Magma | 7 | Rayas | Negro volcánico con rayas rojas incandescentes |
| Neón | 9 | Hexagonal | Morado eléctrico con celdas hexagonales rosas |
| Sombra | 12 | Digital | Negro mate de infiltración con luz cian |
| Oro | 15 | Liso | Aleación dorada para operativos veteranos |
| Relámpago | 20 | Rayas | Blanco y cian con rayas amarillas de tormenta |

Los operativos usan un GLB riggeado teñido con el camuflaje; las clases añaden equipo propio (pauldrones y
placa pectoral en Pesada, mochila con antena y brazalete en Explorador, cargador pectoral en Asalto).

## 7. Multijugador local

1. Abre el juego en **dos o más pestañas** del mismo navegador (misma URL). La sala admite hasta **30
   operativos** (`x / 30 OPERATIVOS` en el vestíbulo).
2. En la primera pestaña: **MULTIJUGADOR → CREAR SALA**. Se genera un código de 4 letras.
3. En las demás: **MULTIJUGADOR**, escribe el código y pulsa **UNIRSE**.
4. El **anfitrión** (el jugador más antiguo) elige el **MODO DE PARTIDA**, el **MAPA** (Distrito 09 o Vecindario) y
   pulsa **EMPEZAR PARTIDA** (o **EMPEZAR DUELO**) cuando hay al menos dos unidades. Los invitados ven el modo
   y el mapa sincronizados pero no pueden cambiarlos.
5. Al terminar se muestra el **podio con el top 3** de la partida (1.º al centro en dorado, 2.º a la izquierda en
   plata y 3.º a la derecha en bronce), la clasificación completa y el anfitrión guarda el resultado en el
   ranking local (`vatio:ranking:v1`).

**Modos de partida**

| Modo | Victoria | Equipos | Reglas |
|---|---|---|---|
| Todos contra todos | Primero a **10 bajas** | Sin equipos | Cada operativo suma sus propias bajas |
| Duelo por equipos | Primero a **20 bajas de equipo** | **CIAN** (sur/este) vs **ÁMBAR** (norte/oeste), 15 apariciones cada uno | Equipos alternos por índice ordenado de sala; sin fuego amigo (las balas atraviesan a los compañeros); el respawn conserva el bando y avanza dos apariciones en el anillo |

**Mapas**

- **Distrito 09 (280 × 280 m):** ciudad neón de noche con casco antiguo, anillo exterior, dos pasarelas, dos
  escalerillas a azoteas, contenedores y coches de cobertura, y 30 puntos de aparición repartidos entre ambos
  bandos.
- **Vecindario (120 × 120 m, desde la 1.5.0; futurista desde la 1.6.0):** colonia residencial diurna con 10 casas
  (paneles solares con neón, antenas, radomo, terminales holográficos y tiras LED), parque central con fuente
  luminosa, gazebo octogonal y torre de juegos con tobogán, 10 pods técnicos, 12 barreras de energía, 8 pilas de
  cajas, 8 jardineras con flores de neón, 4 kioscos holográficos, 4 coches de suspensión, 25 árboles con aro
  luminoso, bancos, farolas LED, setos y vallas blancas, horizonte de torres con bandas de neón, partículas de agua
  y pétalos y nubes volumétricas. Tiene su propio sol con sombras dinámicas y 30 apariciones libres (15 por
  equipo). El anfitrión lo elige en el vestíbulo y el cambio se sincroniza al instante con toda la sala; el fondo
  del vestíbulo muestra el mapa elegido.
- **Ejecuciones cuerpo a cuerpo (tecla `F`, desde la 1.6.0):** si tienes a un enemigo a menos de 2,7 m y lo
  sorprendes por la espalda, o está herido por debajo del 45 % de su vida (sin protección de reaparición), pulsa
  **F** para ejecutarlo al estilo de Titanfall: tu personaje y la víctima protagonizan una animación en tercera
  persona de 1,35 s con cartel «EJECUCIÓN», golpe de cámara y remate con gore. Durante la ejecución tu personaje
  es invulnerable y no puede moverse ni disparar. En red la valida el anfitrión (recarga de 2,2 s, no se ejecuta a
  compañeros en duelo por equipos). El botón `MENÚ`/`Esc` no interrumpe la animación.
- **Postura del arma:** en tercera persona los operativos portan el fusil en diagonal baja mientras esperan y lo
  suben al hombro derecho durante 1,15 s al disparar, con retroceso de brazos, manos y arma.
- **Fin de partida:** al terminar una partida multijugador el panel de resultado se coloca a la izquierda y a la
  derecha aparece el **podio 3D con los personajes reales de los tres mejores** (ganador celebrando en el bloque
  dorado, segundo en plata y tercero en bronce) con cartelas de nombre, bajas, clase y equipo; debajo del panel
  se mantiene la clasificación completa.
- El marcador del HUD muestra CIAN a la izquierda y ÁMBAR a la derecha, con `· TÚ` en el bando propio y el
  objetivo «PRIMERO A 20»; la tabla lateral lista hasta 30 jugadores ordenados por bando y el resultado
  declara el equipo ganador, la clasificación con distintivos y el podio de los tres mejores.
- El host simula las reglas y las balas, valida cadencia, origen y propiedad del arma, y envía estado a 5 Hz;
  los clientes envían posición e input a 15 Hz e interpolan 100 ms en el pasado. El modo y el mapa viajan en el
  vestíbulo (eventos `modo` y `mapa` y latido del anfitrión) y en cada snapshot de partida.
- Si el anfitrión cierra su pestaña, el siguiente jugador hereda la partida con el último snapshot (modo,
  mapa, puntos de equipo y bandos incluidos) y puede cambiar el modo o el mapa de la sala si vuelve al
  vestíbulo.
- Clase y camuflaje se comparten al entrar y en cada snapshot; el host resuelve el arma con el `armaId`
  validado contra la dotación de la clase.
- Supabase es opcional: el adaptador y `supabase/ranking.sql` (con RLS) están listos, sin conexión por
  defecto. Consulta el README para configurarlo con `juego.configurarSupabase(...)`.

## 8. Ajustes y calidad

Se abren desde **AJUSTES** en el menú principal o desde **PAUSA → AJUSTES**. Todos los cambios se aplican
al instante y se guardan en `localStorage` (`vatio:ajustes:v1`); los gráficos usan `vatio:graficos:v1`.

| Ajuste | Valores | Defecto |
|---|---|---|
| Volumen general | 0–100 % | 70 % |
| Música | 0–100 % | 60 % |
| Efectos | 0–100 % | 90 % |
| Música en los menús | Sí / No | Sí |
| Sensibilidad del ratón | 0,40×–2,40× (paso 0,05) | 1,00× |
| Invertir eje vertical | Sí / No | No |
| Campo de visión (FOV) | 64–100° | 76° |
| Sacudida de cámara y cabeceo | Sí / No | Sí |
| Calidad gráfica | Baja / Media / Alta / Auto | Media |

**Presets gráficos**

| Preset | Texturas | Resolución interna | Sombras | Postproceso / vegetación |
|---|---|---|---|---|
| Baja | 1K | 0,75× | 1024 | Sin SMAA ni bloom; sin flores/hierba y follaje sin sombra; AC de fachada ocultos |
| Media | 1K | 1,0× | 2048 | SMAA + bloom + vegetación completa |
| Alta | 2K | hasta 1,5× DPR | 2048 | SMAA + bloom + vegetación completa + anisotropía 16 |
| Auto | 1K | 1,0× → 0,85× → 0,70× | 2048 | Parte de Media; si los fps caen por debajo de 55 durante 2 s baja de escalón (primero resolución, luego quita SMAA y bloom) y lo recupera tras 6 s por encima de 58 fps |

- **RESTABLECER** devuelve audio, controles, cámara y calidad a los valores por defecto.
- Si notas caídas de rendimiento, prueba **Auto** o **Baja** y desactiva la sacudida de cámara; el panel **F3** muestra
  fps, llamadas, triángulos y estado de red.
- Las seis armas se precargan en segundo plano tras el arranque, así que el primer cambio de arma (`X`) no
  provoca tirones de carga.

## 9. Pausa y ayuda

- En campaña, `ESC` o el botón **MENÚ** abren la pausa. La partida queda congelada (tiempo, bots,
  proyectiles, partículas y animaciones). Desde ahí puedes reanudar (`ESC` o **REANUDAR**), reiniciar la
  misión, abrir Ajustes o Ayuda, o salir al menú.
- Perder el pointer lock (por ejemplo, al salir el navegador del bloqueo del ratón o cambiar de ventana)
  pausa la campaña automáticamente. En multijugador no se pausa porque la partida es en tiempo real.
- **AYUDA** (menú o pausa) resume controles, movimiento, modos y las tres clases con su habilidad y armas.
  Se cierra con **VOLVER** o `ESC`.

## 10. Solución de problemas

- **No arranca `npm start`: “port already in use” en 5173.** Queda un servidor Vite anterior; ciérralo o
  usa otro puerto (`npm run dev -- --port 5174`). No dejes servidores de prueba abiertos.
- **No se oye nada.** El navegador bloquea el audio hasta el primer clic o tecla; además revisa los tres
  volúmenes en Ajustes y que la pestaña no esté silenciada. La música de menús solo suena en título, menú,
  multijugador y vestíbulo.
- **No aparece el ratón para mirar.** Haz clic sobre el lienzo para capturarlo; si el navegador lo deniega,
  vuelve a hacer clic. `ESC` lo libera y pausa la campaña.
- **Un personaje se ve procedural en lugar del soldado GLB.** Es el respaldo previsto si `operativo.glb`
  tarda o falla; se sustituye en cuanto carga. Si falta el archivo, el juego sigue funcionando.
- **No carga un HDRI o una textura 2K.** Se usa el entorno procedural o la versión 1K de respaldo; no
  bloquea la partida.
- **El multijugador no encuentra la sala.** Debe estar en el mismo navegador y en la misma URL; el código
  tiene 4 letras sin I ni O. Si nadie contesta en 2,2 s, el juego avisa.
- **Quiero empezar de cero.** Borra en la consola del navegador las claves `vatio:perfil:v1`,
  `vatio:ranking:v1`, `vatio:ajustes:v1` y `vatio:graficos:v1`, y recarga.
- **La página se queda en negro o no pasa de la portada.** Comprueba que WebGL2 está activado y que el
  navegador no está bloqueando el canvas por hardware; actualiza los controladores gráficos si hace falta.

## 11. Créditos y licencias

- **IRON VEIL** es un proyecto propio (código y diseño). Versión 1.6.0.
- **Poly Haven (CC0):** HDRI 2K, asfalto y props GLB (banco, papelera, aire acondicionado).
- **ambientCG (CC0):** fachadas, hormigón y texturas de armas (`Metal009`, `Plastic006`).
- **Grab3D (CC0):** *Sci-Fi Soldier* riggeado, base del operativo GLB.
- **Voz:** datos de Sharvard / University of Edinburgh (CC BY 3.0), modelo Piper.
- Detalle completo en `public/materiales/CREDITOS.txt` y `public/audio/CREDITOS.txt`.
