// Configuración de las misiones de la campaña. La misma arena para todas.
import { APARICION, ZONA, CHECKPOINTS } from './arena1.js';

const COMBATE = { x: 0, y: 0.02, z: 22, yaw: 0 };

// Tres unidades de torneo: más lentas y menos precisas que Trueno.
function unidad(x, z) {
  return {
    x,
    y: 0.02,
    z,
    error: 0.15,
    vida: 170,
    distMin: 5,
    distMax: 10,
    cadenciaFactor: 0.5,
    danoFactor: 0.8,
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
    bots: [{ x: 0, y: 0.02, z: 13.5, error: 0.22, vida: 100, distMin: 5, distMax: 9 }],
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
        error: 0.22,
        vida: 300,
        distMin: 6,
        distMax: 11,
        cadenciaFactor: 0.35,
        danoFactor: 0.4,
      },
    ],
  },
  {
    id: 'm4',
    tipo: 'puntos',
    limite: 10,
    aparicion: COMBATE,
    bots: [unidad(0, 13.5), unidad(-4.5, 18), unidad(4.5, 18)],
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
        error: 0.16,
        vida: 350,
        distMin: 5.5,
        distMax: 10.5,
        cadenciaFactor: 0.5,
        danoFactor: 0.7,
        velocidadFactor: 0.7,
      },
      unidad(-4.5, 18),
      unidad(4.5, 18),
    ],
  },
];
