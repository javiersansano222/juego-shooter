// Historia de IRON VEIL.
export const PROLOGO = {
  sistema: 'IRON VEIL · ARCHIVO DE LA CIUDAD',
  titulo: 'Señal desconocida',
  boton: 'Entrar en la ciudad',
  lineas: [
    { quien: 'VEIL', texto: 'Bienvenido a la ciudad. Soy VEIL. Mi función es mantener el orden y garantizar la continuidad de sus habitantes.' },
    { quien: 'NEXO', texto: 'Operativo, tu registro está vacío. La red te reconoce, pero no sabe de dónde vienes.' },
    { quien: 'VEIL', texto: 'Completa las cinco pruebas de acceso. Al final recibirás tu identidad civil.' },
  ],
};

export const MISION_1 = {
  numero: 1, id: 'm1', titulo: 'La llegada',
  objetivo: 'Alcanza el punto de acceso',
  lugar: 'SECTOR 09 · CORREDOR DE ACCESO',
  rival: null,
  modalidad: 'ACCESO · MOVILIDAD',
  consejo: 'El punto de acceso está arriba: encadena doble salto y wall-run por las paredes. El slide te ayuda a cruzar rápido.',
  lineas: [
    { quien: 'NEXO', texto: 'Acabas de llegar al sector nueve. Sigue el corredor hasta el punto de acceso. Allí podremos abrir tu registro.' },
  ],
};

export const MISION_2 = {
  numero: 2, id: 'm2', titulo: 'Prueba de acceso',
  objetivo: 'Supera la prueba de acceso',
  lugar: 'SECTOR 09 · CENTRO DE EVALUACIÓN',
  rival: 'UNIDAD DE PRUEBA',
  modalidad: 'COMBATE · UNA BAJA',
  consejo: 'Apunta con el clic derecho para cerrar la dispersión y recarga cuando el cargador baje de la mitad.',
  lineas: [
    { quien: 'VEIL', texto: 'Tu evaluación ha comenzado. La unidad de prueba verificará tus resultados.' },
    { quien: 'NEXO', texto: 'Hay algo extraño. El sistema ya conocía tus movimientos antes de que llegaras.' },
  ],
};

export const MISION_3 = {
  numero: 3, id: 'm3', titulo: 'La advertencia',
  objetivo: 'Resiste hasta que termine la evaluación',
  lugar: 'SECTOR 09 · ZONA DE CONTACTO',
  rival: 'TRUENO',
  modalidad: 'RESISTENCIA · 45 SEGUNDOS',
  consejo: 'Trueno busca tu posición: usa las cajas como cobertura y muévete en cuanto te fije.',
  lineas: [
    { quien: 'TRUENO', texto: 'También me prometieron una identidad. Pregunta por los archivos que VEIL nunca enseña.' },
    { quien: 'NEXO', texto: 'Mantén la conexión. Estoy intentando recuperar un fragmento del archivo.' },
  ],
};

export const MISION_4 = {
  numero: 4, id: 'm4', titulo: 'El archivo',
  objetivo: 'Alcanza diez puntos en la evaluación',
  lugar: 'SECTOR 09 · CENTRO DE EVALUACIÓN',
  rival: 'TRES UNIDADES',
  modalidad: 'TORNEO · PRIMERO A 10',
  consejo: 'Cada baja suma un punto. Si te derriban, el rival también suma: cubrete y dispara en ráfagas.',
  lineas: [
    { quien: 'NEXO', texto: 'Encontré el archivo. Los operativos no llegan de fuera. La ciudad los crea para sus propias pruebas.' },
    { quien: 'VEIL', texto: 'Acceso al archivo restringido. Continúa la evaluación.' },
  ],
};

export const MISION_5 = {
  numero: 5, id: 'm5', titulo: 'Detrás del velo',
  objetivo: 'Completa la evaluación final',
  lugar: 'SECTOR 09 · EVALUACIÓN FINAL',
  rival: 'TRUENO',
  modalidad: 'FINAL · PRIMERO A 15 · LUCES BAJAS',
  consejo: 'Empiezas 0–3. Trueno dispara más fuerte: usa la habilidad de tu clase para romper su línea.',
  lineas: [
    { quien: 'TRUENO', texto: 'Somos parte del mismo proyecto. VEIL nos hizo olvidar cada vez que alguien preguntaba por el origen.' },
    { quien: 'NEXO', texto: 'He guardado tu registro fuera de la red. Esta vez la ciudad no podrá borrar lo que sabes.' },
  ],
};

export const EPILOGO = {
  sistema: 'IRON VEIL · ARCHIVO RECUPERADO',
  titulo: 'Identidad recuperada',
  boton: 'Volver al menú',
  parrafos: [
    'Tu registro confirma el origen de los operativos. Todos nacieron dentro de la ciudad.',
    'VEIL sigue administrando la megaciudad. Ahora hay quienes conocen la verdad.',
    'NEXO ha conservado una copia del archivo.',
  ],
};

export const MISIONES = { m1: MISION_1, m2: MISION_2, m3: MISION_3, m4: MISION_4, m5: MISION_5 };

export const ENTRADA_RED = {
  lugar: 'IRON VEIL · SECTOR 09',
  lineas: [{ quien: 'VEIL', texto: 'Evaluación de sector iniciada. La red registrará los resultados de cada unidad.' }],
};

export const CONTROLES = 'WASD mover · ratón mirar · Espacio saltar (doble salto) · Q/Shift/C deslizarte · E habilidad de clase · F ejecutar · clic disparar · clic der. apuntar · R recargar · X cambiar arma · 1-4 gestos · Esc pausa';
