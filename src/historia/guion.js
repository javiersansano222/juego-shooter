// Dato puro, no lógica: el guion de la historia (ver diseno.md).
export const PROLOGO = {
  sistema: 'ESTACIÓN RELÁMPAGO · REGISTRO DE ENERGÍA',
  titulo: 'Unidad sin corriente',
  boton: 'Aceptar el duelo',
  lineas: [
    {
      quien: 'ESTACIÓN RELÁMPAGO',
      texto: 'Operativo con implantes sin recarga detectado. Última recarga: hace 400 ciclos.',
    },
    {
      quien: 'ESTACIÓN RELÁMPAGO',
      texto: 'Oferta única: cinco duelos. Ganas energía. Pierdes, y quedas como estás.',
    },
    { quien: 'ESTACIÓN RELÁMPAGO', texto: '¿Entrás o mirás?' },
  ],
};

export const MISION_1 = {
  numero: 1,
  id: 'm1',
  titulo: 'Despierta',
  objetivo: 'Alcanza la zona de recarga',
  lugar: 'ARENA DE DUELOS · RUTA DE RECARGA',
  rival: null,
  lineas: [
    {
      quien: 'CENTINELA',
      texto:
        'El suelo está cargado, pero no te alcanza. Corre, salta dos veces, pégate a las paredes y baja deslizándote. La zona de recarga está arriba. Arriba, no al lado.',
    },
  ],
};

export const MISION_2 = {
  numero: 2,
  id: 'm2',
  titulo: 'Primer contacto',
  objetivo: 'Elimina a la unidad de prueba',
  lugar: 'ARENA DE DUELOS · PLATAFORMA DE ENTRADA',
  rival: 'UNIDAD DE PRUEBA',
  lineas: [
    {
      quien: 'CENTINELA',
      texto:
        'Operativo de prueba con placas subdérmicas. Se mueve y esquiva: dispara donde va a estar, no donde está. Primera baja, un punto. Así se gana el torneo.',
    },
  ],
};

export const MISION_3 = {
  numero: 3,
  id: 'm3',
  titulo: 'El rival',
  objetivo: 'Sobrevive 45 segundos',
  lugar: 'ARENA DE DUELOS · ZONA DE CONTACTO',
  rival: 'TRUENO · LICENCIA DE TORNEO',
  lineas: [
    {
      quien: 'CENTINELA',
      texto: 'Aparece Trueno, un operativo con licencia de torneo y músculo reforzado. No busca puntos. Te busca a ti.',
    },
    {
      quien: 'TRUENO',
      texto: 'Vos sos el que lleva 400 ciclos parado. Vení, que te enseño a caer.',
    },
  ],
};

export const MISION_4 = {
  numero: 4,
  id: 'm4',
  titulo: 'El torneo',
  objetivo: 'Primero a 10 bajas',
  lugar: 'ARENA DE DUELOS · TORNEO OFICIAL',
  rival: 'TRES UNIDADES',
  lineas: [
    {
      quien: 'CENTINELA',
      texto:
        'Torneo oficial. Tres operativos con implantes, reglas de siempre: cada baja, un punto, primero a diez. Trueno no está inscrito. Todavía.',
    },
  ],
};

export const MISION_5 = {
  numero: 5,
  id: 'm5',
  titulo: 'La final',
  objetivo: 'Primero a 15 bajas',
  lugar: 'ARENA DE DUELOS · LUCES BAJAS',
  rival: 'TRUENO · VENTAJA 3',
  lineas: [
    {
      quien: 'CENTINELA',
      texto:
        'Trueno se inscribió al final. Ventaja de tres puntos por haber llegado antes. Y sí, él pidió la arena con las luces bajas.',
    },
    {
      quien: 'TRUENO',
      texto: 'Tres puntos de ventaja. Si los remontás, la corriente es tuya.',
    },
  ],
};

export const EPILOGO = {
  sistema: 'ESTACIÓN RELÁMPAGO · CARGA COMPLETA',
  titulo: 'Campeón',
  boton: 'Volver al menú',
  parrafos: [
    'Operativo con corriente. Torneo cerrado.',
    'Trueno no volvió a inscribirse.',
    '— Recarga aplicada. Hasta la próxima, campeón.',
  ],
};

export const MISIONES = {
  m1: MISION_1,
  m2: MISION_2,
  m3: MISION_3,
  m4: MISION_4,
  m5: MISION_5,
};

// Entrada propia del multijugador: no hay misión, pero sí escenario, objetivo
// y una línea de Centinela para presentar el Distrito 09.
export const ENTRADA_RED = {
  lugar: 'DISTRITO 09 · SECTOR URBANO',
  lineas: [
    {
      quien: 'CENTINELA',
      texto:
        'Distrito 09. Cuatro calles, una plaza y ninguna excusa: cada baja suma, y el primero a diez se lleva la corriente.',
    },
  ],
};

export const CONTROLES =
  'WASD mover · ratón mirar · clic disparar · clic derecho apuntar · Espacio saltar (dos veces) · Q/Shift/C deslizarte · 1-4 gestos y bailes';
