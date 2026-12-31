// Configuración de las misiones de la campaña. La misma arena para todas.
import { APARICION, ZONA, CHECKPOINTS } from './arena1.js';

const COMBATE = { x: 0, y: 0.02, z: 22, yaw: 0 };

// Tres operativos del torneo: con placas subdérmicas y menos precisos que
// Trueno. Cada uno tiene un perfil táctico (asalto, pesada o explorador).
function unidad(x, z, perfil = 'asalto') {
  return {
    x,
    y: 0.02,
    z,
    perfil,
    error: 0.18,
    vida: 210,
    blindaje: 0.22,
    distMin: 5,
    distMax: 10,
    cadenciaFactor: 0.5,
    danoFactor: 0.65,
    velocidadFactor: 0.65,
  };
}

export const CAMPANA = [
  {
    id: 'm1',
    tipo: 'alcanzar',
    aparicion: APARICION,
    zona: ZONA,
    checkpoints: CHECKPOINTS,
    bots: [],
  },
  {
    id: 'm2',
    tipo: 'eliminar',
    aparicion: { x: 0, y: 0.02, z: 18, yaw: 0 },
    bots: [
      {
        x: 0,
        y: 0.02,
        z: 13.5,
        error: 0.22,
        vida: 150,
        blindaje: 0.18,
        distMin: 5,
        distMax: 9,
      },
    ],
  },
  {
    id: 'm3',
    tipo: 'sobrevivir',
    duracion: 45,
    aparicion: { x: 0, y: 0.02, z: 18, yaw: 0 },
    bots: [
      {
        x: 0,
        y: 0.02,
        z: 13,
        nombre: 'Trueno',
        perfil: 'pesada',
        error: 0.28,
        vida: 360,
        blindaje: 0.25,
        distMin: 6,
        distMax: 11,
        cadenciaFactor: 0.35,
        danoFactor: 0.34,
      },
    ],
  },
  {
    id: 'm4',
    tipo: 'puntos',
    limite: 10,
    aparicion: COMBATE,
    bots: [unidad(0, 13.5, 'asalto'), unidad(-4.5, 18, 'pesada'), unidad(4.5, 18, 'explorador')],
  },
  {
    id: 'm5',
    tipo: 'puntos',
    limite: 15,
    puntosRivalInicial: 3,
    lucesBajas: true,
    aparicion: COMBATE,
    bots: [
      {
        x: 0,
        y: 0.02,
        z: 13.5,
        nombre: 'Trueno',
        perfil: 'pesada',
        error: 0.2,
        vida: 460,
        blindaje: 0.28,
        distMin: 5.5,
        distMax: 10.5,
        cadenciaFactor: 0.45,
        danoFactor: 0.58,
        velocidadFactor: 0.7,
      },
      unidad(-4.5, 18, 'explorador'),
      unidad(4.5, 18, 'asalto'),
    ],
  },
];
