// Arsenal por clase: arma primaria y secundaria propias, munición y recarga.
// Lógica pura (sin three, sin DOM): la usan campaña, red y las pruebas.
import { ARMAS } from './proyectiles.js';
import { armaConClase, normalizarClase } from './progresion.js';

export const RANURAS = Object.freeze(['primaria', 'secundaria']);

// Catálogo de armas. Las estadísticas base pasan luego por los multiplicadores
// de la clase con `armaConClase`, igual que el fusil original.
export const ARSENAL = {
  vk7: {
    ...ARMAS.rifle,
    id: 'vk7',
    nombre: 'Fusil VK-7',
    tipo: 'Fusil de asalto',
    ranura: 'primaria',
    cargador: 30,
    recarga: 1.8,
    acento: 0x29e6ff,
    bala: 0x9fe8ff,
  },
  titan12: {
    id: 'titan12',
    nombre: 'Titán-12',
    tipo: 'Ametralladora ligera',
    ranura: 'primaria',
    cadencia: 8.5,
    dano: 27,
    velocidad: 60,
    dispersion: 0.012,
    vida: 2,
    color: 0xffc46b,
    cargador: 60,
    recarga: 2.8,
    acento: 0xffb347,
    bala: 0xffc46b,
  },
  avispa9: {
    id: 'avispa9',
    nombre: 'Avispa-9',
    tipo: 'Subfusil',
    ranura: 'primaria',
    cadencia: 8.5,
    dano: 15,
    velocidad: 54,
    dispersion: 0.011,
    vida: 2,
    color: 0xbaffd8,
    cargador: 36,
    recarga: 1.5,
    acento: 0x7dffcf,
    bala: 0xbaffd8,
  },
  k9: {
    id: 'k9',
    nombre: 'P-9 Cóndor',
    tipo: 'Pistola',
    ranura: 'secundaria',
    cadencia: 5.5,
    dano: 24,
    velocidad: 64,
    dispersion: 0.006,
    vida: 2,
    color: 0xffe9a8,
    cargador: 15,
    recarga: 1.35,
    acento: 0xffd166,
    bala: 0xffe9a8,
  },
  colmillo50: {
    id: 'colmillo50',
    nombre: 'Colmillo .50',
    tipo: 'Revólver pesado',
    ranura: 'secundaria',
    cadencia: 2.4,
    dano: 58,
    velocidad: 72,
    dispersion: 0.0032,
    vida: 2,
    color: 0xffb27a,
    cargador: 6,
    recarga: 2.2,
    acento: 0xff8a5c,
    bala: 0xffb27a,
  },
  halcon2: {
    id: 'halcon2',
    nombre: 'Halcón-2',
    tipo: 'Carabina de precisión',
    ranura: 'secundaria',
    cadencia: 3.4,
    dano: 44,
    velocidad: 78,
    dispersion: 0.003,
    vida: 2,
    color: 0xbcd4ff,
    cargador: 8,
    recarga: 1.9,
    acento: 0x8fb8ff,
    bala: 0xbcd4ff,
  },
};

export const DOTACION = Object.freeze({
  asalto: Object.freeze({ primaria: 'vk7', secundaria: 'k9' }),
  pesada: Object.freeze({ primaria: 'titan12', secundaria: 'colmillo50' }),
  explorador: Object.freeze({ primaria: 'avispa9', secundaria: 'halcon2' }),
});

export function ranuraValida(ranura) {
  return RANURAS.includes(ranura);
}

export function otraRanura(ranura) {
  return ranura === 'secundaria' ? 'primaria' : 'secundaria';
}

export function armaBase(id) {
  const arma = ARSENAL[String(id ?? '')];
  return arma ? { ...arma } : null;
}

export function dotacionDeClase(claseId) {
  return DOTACION[normalizarClase(claseId)];
}

export function esArmaDeClase(claseId, armaId) {
  const dotacion = dotacionDeClase(claseId);
  return dotacion.primaria === armaId || dotacion.secundaria === armaId;
}

// Arma de una ranura con los multiplicadores de la clase ya aplicados.
export function armaDeRanura(claseId, ranura = 'primaria') {
  const clase = normalizarClase(claseId);
  const dotacion = DOTACION[clase];
  const id = dotacion[ranuraValida(ranura) ? ranura : 'primaria'];
  return armaConClase(clase, ARSENAL[id]);
}

export function armasDeClase(claseId) {
  return {
    primaria: armaDeRanura(claseId, 'primaria'),
    secundaria: armaDeRanura(claseId, 'secundaria'),
  };
}

// El host resuelve el arma por id solo si pertenece a la dotación de la clase;
// si falta o no es válida cae a la primaria (compatibilidad con clientes viejos).
export function resolverArmaRed(claseId, armaId) {
  const clase = normalizarClase(claseId);
  const base = armaBase(armaId);
  if (base && esArmaDeClase(clase, base.id)) return armaConClase(clase, base);
  return armaDeRanura(clase, 'primaria');
}

// --- Munición y recarga ----------------------------------------------------

export function municionInicial(arma) {
  const capacidad = Math.max(1, Math.floor(Number(arma?.cargador) || 1));
  const recargaTotal = Math.max(0.1, Number(arma?.recarga) || 1);
  return {
    enCargador: capacidad,
    capacidad,
    recargando: false,
    recargaRestante: 0,
    recargaTotal,
  };
}

export function puedeDispararMunicion(municion) {
  return !!municion && !municion.recargando && municion.enCargador > 0;
}

export function dispararMunicion(municion) {
  const enCargador = Math.max(0, Math.floor(Number(municion?.enCargador) || 0) - 1);
  return { ...municion, enCargador };
}

export function iniciarRecargaMunicion(municion, arma) {
  if (!municion) return null;
  const capacidad = Math.max(1, Math.floor(Number(municion.capacidad ?? arma?.cargador) || 1));
  if (municion.recargando || municion.enCargador >= capacidad) return { ...municion, capacidad };
  const recargaTotal = Math.max(0.1, Number(arma?.recarga ?? municion.recargaTotal) || 1);
  return {
    ...municion,
    capacidad,
    recargando: true,
    recargaRestante: recargaTotal,
    recargaTotal,
  };
}

export function pasoRecargaMunicion(municion, dt) {
  if (!municion?.recargando) return { municion, completada: false };
  const delta = Math.max(0, Number(dt) || 0);
  const restante = Math.max(0, (Number(municion.recargaRestante) || 0) - delta);
  if (restante <= 0) {
    return {
      municion: {
        ...municion,
        enCargador: municion.capacidad,
        recargando: false,
        recargaRestante: 0,
      },
      completada: true,
    };
  }
  return { municion: { ...municion, recargaRestante: restante }, completada: false };
}

export function cancelarRecargaMunicion(municion) {
  if (!municion || !municion.recargando) return municion;
  return { ...municion, recargando: false, recargaRestante: 0 };
}

export function progresoRecarga(municion) {
  if (!municion?.recargando || !(municion.recargaTotal > 0)) return 1;
  return Math.max(0, Math.min(1, 1 - municion.recargaRestante / municion.recargaTotal));
}
