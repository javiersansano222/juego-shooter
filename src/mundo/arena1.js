// Geometría de la arena de la misión 1. Dato puro: lo usan la lógica y el render.
// Cajas como [x1, y1, z1, x2, y2, z2].
export const APARICION = { x: 0, y: 0.02, z: 18, yaw: 0 };

export const CAJAS = [
  // Recorrido: plataforma de inicio → salto → doble salto → wall-run → torre → recarga
  { tipo: 'plataforma', nombre: 'inicio', min: [-7, -2, 12], max: [7, 0, 24] },
  { tipo: 'plataforma', nombre: 'p1', min: [-5, -2, 2], max: [5, 1.2, 8] },
  { tipo: 'plataforma', nombre: 'p2', min: [-3, -2, -8], max: [3, 2.8, -2] },
  { tipo: 'muro', nombre: 'muro-wallrun', min: [-5.4, -2, -24], max: [-4.8, 8, -6] },
  { tipo: 'plataforma', nombre: 'p3', min: [-3, -2, -34], max: [3, 1.5, -24] },
  // Torre final: dos paredes enfrentadas para encadenar saltos de pared.
  // Arriba no hay techo: la recarga flota en la salida del pozo.
  { tipo: 'muro', nombre: 'torre-oeste', min: [-3, -2, -40], max: [-2.4, 13, -34] },
  { tipo: 'muro', nombre: 'torre-este', min: [2.4, -2, -40], max: [3, 13, -34] },
  // Coberturas tácticas de la plataforma de combate: dos contenedores en los
  // flancos norte (dejan libres el carril central y la zona de duelo) donde
  // los bots se cubren, se asoman a disparar y desde los que flanquean.
  { tipo: 'cobertura', nombre: 'contenedor-oeste', min: [-5.3, 0, 13.8], max: [-3.9, 1.9, 15.2] },
  { tipo: 'cobertura', nombre: 'contenedor-este', min: [3.9, 0, 13.8], max: [5.3, 1.9, 15.2] },
];

// Zona de recarga (meta de la misión 1)
export const ZONA = { min: [-1.5, 12, -39], max: [1.5, 13.5, -35] };

// Puntos seguros: al caer se vuelve al último tocado
export const CHECKPOINTS = [
  { min: [-7, 0, 12], max: [7, 2, 24] },
  { min: [-3, 2.8, -8], max: [3, 5, -2] },
  { min: [-3, 1.5, -34], max: [3, 3.5, -24] },
];
