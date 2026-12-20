// Habilidades de desplazamiento. El estado se integra con las colisiones normales.
export const HABILIDADES = {
  asalto: { nombre: 'Impulso', recarga: 8, duracion: .28, velocidad: 14 },
  pesada: { nombre: 'Descenso asistido', recarga: 12, duracion: 1.1 },
  explorador: { nombre: 'Paso aéreo', recarga: 7, duracion: .34, velocidad: 16 },
};

export function actualizarHabilidad(e, input, clase, wx, wz, fx, fz, dt) {
  e.habilidadEspera = Math.max(0, (e.habilidadEspera || 0) - dt);
  e.habilidadTiempo = Math.max(0, (e.habilidadTiempo || 0) - dt);
  const config = HABILIDADES[clase];
  if (!input.habilidad || !config || e.habilidadEspera > 0) return;
  e.habilidadTipo = clase;
  e.habilidadEspera = config.recarga;
  e.habilidadTiempo = config.duracion;
  e.habilidadX = wx || wz ? wx : fx;
  e.habilidadZ = wx || wz ? wz : fz;
  if (clase === 'pesada') {
    e.vy = Math.max(e.vy, e.enSuelo ? 3.2 : -1.5);
    e.enSuelo = false;
    e.deslizando = false;
  } else {
    e.vx = e.habilidadX * config.velocidad;
    e.vz = e.habilidadZ * config.velocidad;
  }
}
