# Historial de cambios — IRON VEIL

Todas las versiones relevantes del proyecto. El detalle de sesiones y fases vive en
[README.md](README.md) y [diseno.md](diseno.md); el manual de juego está en
[docs/MANUAL.md](docs/MANUAL.md) y la guía de exposición en [docs/DEFENSA.md](docs/DEFENSA.md).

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

[1.0.0]: https://github.com/javiersansano222/juego-shooter/releases/tag/v1.0.0
