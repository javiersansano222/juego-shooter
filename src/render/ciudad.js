import * as THREE from 'three';
import { CIUDAD, APARICIONES_RED } from '../mundo/ciudad.js';
import {
  texturaAsfalto,
  texturaEdificio,
  texturaLetrero,
  texturaGlow,
} from './texturas.js';
import { cajaRedondeada } from './geometria.js';

// Construye el Distrito 09: calles, manzanas, azoteas, pasarelas, farolas,
// carteles y el horizonte de rascacielos. Toda la colisión vive en
// mundo/ciudad.js; aquí solo se pinta lo que la lógica ya conoce.
export function crearCiudad() {
  const grupo = new THREE.Group();
  grupo.visible = false;

  const animados = {
    anillos: [],
    letreros: [],
    balizas: [],
    esferas: [],
    drones: [],
  };

  // --- Materiales ---------------------------------------------------------
  const cargador = new THREE.TextureLoader();
  function cargarMapa(nombre, repX, repY, color = false) {
    const mapa = cargador.load(import.meta.env.BASE_URL + 'materiales/' + nombre + '.jpg');
    mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
    mapa.repeat.set(repX, repY);
    mapa.anisotropy = 16;
    mapa.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return mapa;
  }

  const matAsfalto = new THREE.MeshPhysicalMaterial({
    map: cargarMapa('asphalt_02-color', 18, 18, true),
    normalMap: cargarMapa('asphalt_02-normal', 18, 18),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: cargarMapa('asphalt_02-roughness', 18, 18),
    roughness: 1,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    envMapIntensity: 1.15,
  });
  const matSuelo = new THREE.MeshPhysicalMaterial({
    color: 0x15171d,
    roughness: 0.9,
    metalness: 0.08,
    clearcoat: 0.05,
    clearcoatRoughness: 0.7,
  });

  const variantes = [
    texturaEdificio({ base: '#333845', base2: '#222633', ventana: '#ffcf8a', acento: '#7fdcff' }),
    texturaEdificio({ base: '#3c3a42', base2: '#28262f', ventana: '#8fdcff', acento: '#ffb347' }),
    texturaEdificio({ base: '#454049', base2: '#2c2832', ventana: '#ff9b6a', acento: '#8ffcff' }),
  ];
  const matTechos = [
    new THREE.MeshPhysicalMaterial({ color: 0x24262e, roughness: 0.9, metalness: 0.12, clearcoat: 0.04, clearcoatRoughness: 0.7 }),
    new THREE.MeshPhysicalMaterial({ color: 0x2a2c35, roughness: 0.86, metalness: 0.16, clearcoat: 0.05, clearcoatRoughness: 0.65 }),
    new THREE.MeshPhysicalMaterial({ color: 0x30303a, roughness: 0.82, metalness: 0.2, clearcoat: 0.06, clearcoatRoughness: 0.6 }),
  ];
  const normalHormigon = cargarMapa('granular_concrete-normal', 6, 12);
  const rugosidadHormigon = cargarMapa('granular_concrete-roughness', 6, 12);
  const colorCubierta = cargarMapa('granular_concrete-color', 3, 3, true);
  const normalCubierta = cargarMapa('granular_concrete-normal', 3, 3);
  const rugosidadCubierta = cargarMapa('granular_concrete-roughness', 3, 3);
  for (const techo of matTechos) {
    techo.map = colorCubierta;
    techo.normalMap = normalCubierta;
    techo.normalScale.set(0.5, 0.5);
    techo.roughnessMap = rugosidadCubierta;
    techo.color.setHex(0xb7b5af);
    techo.roughness = 1;
    techo.metalness = 0;
  }
  const fachadas = variantes.map((map, i) => {
    const relieve = map.clone();
    relieve.colorSpace = THREE.NoColorSpace;
    const lado = new THREE.MeshPhysicalMaterial({
      normalMap: normalHormigon,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: rugosidadHormigon,

      map,
      roughness: 0.76,
      metalness: 0.18,
      clearcoat: 0.06,
      clearcoatRoughness: 0.6,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 0.12,
      envMapIntensity: 1.05,
    });
    return [lado, lado, matTechos[i], matTechos[i], lado, lado];
  });

  const matMuro = new THREE.MeshPhysicalMaterial({
    color: 0x3a3d47,
    roughness: 0.88,
    metalness: 0.12,
    clearcoat: 0.05,
    clearcoatRoughness: 0.7,
  });
  const matMetal = new THREE.MeshPhysicalMaterial({
    color: 0x4a5260,
    roughness: 0.5,
    metalness: 0.68,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.2,
  });
  const matMetalOscuro = new THREE.MeshPhysicalMaterial({
    color: 0x23262e,
    roughness: 0.6,
    metalness: 0.6,
    clearcoat: 0.18,
    clearcoatRoughness: 0.4,
    envMapIntensity: 1.1,
  });
  const matOxido = new THREE.MeshPhysicalMaterial({
    color: 0x6d4432,
    roughness: 0.86,
    metalness: 0.24,
    clearcoat: 0.04,
    clearcoatRoughness: 0.8,
  });
  const matGoma = new THREE.MeshPhysicalMaterial({
    color: 0x101116,
    roughness: 0.94,
    metalness: 0.04,
    clearcoat: 0.04,
    clearcoatRoughness: 0.8,
  });
  const matCristal = new THREE.MeshPhysicalMaterial({
    color: 0x0c1220,
    roughness: 0.08,
    metalness: 0.0,
    transmission: 0.35,
    thickness: 0.15,
    ior: 1.5,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
    emissive: 0x132b3a,
    emissiveIntensity: 0.5,
    envMapIntensity: 1.4,
  });
  const matLuzFria = new THREE.MeshBasicMaterial({ color: 0x9feaff, toneMapped: false });
  const matLuzCalida = new THREE.MeshBasicMaterial({ color: 0xffd18a, toneMapped: false });
  const matBaliza = new THREE.MeshBasicMaterial({
    color: 0xff5a48,
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  });
  const matCinta = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.75,
    toneMapped: false,
  });
  // Neones compartidos por fachadas, rutas y balizas: pocos materiales, mucho
  // contraste frente al asfalto azulado.
  const neonFrio = new THREE.MeshBasicMaterial({ color: 0x8ffcff, toneMapped: false });
  const neonCalido = new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false });
  const neonRosa = new THREE.MeshBasicMaterial({ color: 0xff6fae, toneMapped: false });
  const neonSueloFrio = new THREE.MeshBasicMaterial({
    color: 0x7defff,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const neonSueloCalido = new THREE.MeshBasicMaterial({
    color: 0xffc46b,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const neonRuta = new THREE.MeshBasicMaterial({
    color: 0x9ffcff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const neonRutaCalida = new THREE.MeshBasicMaterial({
    color: 0xffc46b,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const texGlowFrio = texturaGlow('rgba(190,246,255,0.95)', 'rgba(80,200,255,0)');
  const texGlowCalido = texturaGlow('rgba(255,226,170,1)', 'rgba(255,140,50,0)');

  function caja(ancho, alto, fondo, material, x, y, z) {
    const radio = Math.min(0.06, Math.min(ancho, alto, fondo) * 0.14);
    const malla = new THREE.Mesh(cajaRedondeada(ancho, alto, fondo, radio, 2), material);
    malla.position.set(x, y, z);
    malla.castShadow = true;
    malla.receiveShadow = true;
    return malla;
  }

  function letrero(texto, sub, x, y, z, ancho, alto, color, rotY = 0) {
    const material = new THREE.MeshBasicMaterial({
      map: texturaLetrero(texto, color, sub),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), material);
    malla.position.set(x, y, z);
    malla.rotation.y = rotY;
    grupo.add(malla);
    animados.letreros.push({ material, base: 1, fase: Math.random() * 6.28 });
    return malla;
  }

  function glowSprite(textura, color, escala, x, y, z, opacidad = 0.65) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textura,
        color,
        transparent: true,
        opacity: opacidad,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(escala, escala, 1);
    grupo.add(sprite);
    return sprite;
  }

  // --- Suelo, calles y aceras --------------------------------------------
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), matAsfalto);
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = 0.006;
  suelo.receiveShadow = true;
  grupo.add(suelo);

  // Marco oscuro bajo el asfalto (se ve en los bordes del mapa).
  const base = new THREE.Mesh(new THREE.BoxGeometry(140, 1.4, 140), matSuelo);
  base.position.y = -0.7;
  base.receiveShadow = true;
  grupo.add(base);

  // Aceras planas: guían la vista y separan calzada de fachada.
  function materialAcera(rx, ry) {
    return new THREE.MeshStandardMaterial({
      map: cargarMapa('concrete_pavement_02-color', rx, ry, true),
      normalMap: cargarMapa('concrete_pavement_02-normal', rx, ry),
      roughnessMap: cargarMapa('concrete_pavement_02-roughness', rx, ry),
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 1,
      metalness: 0,
    });
  }
  const matAcera = materialAcera(35, 1);
  const matAceraCruzada = materialAcera(1, 35);
  for (const lado of [-1, 1]) {
    grupo.add(caja(140, 0.05, 3.4, matAcera, 0, 0.03, lado * 12.1));
    grupo.add(caja(3.4, 0.05, 140, matAceraCruzada, lado * 12.1, 0.03, 0));
  }
  // Guías de neón en los bordes de la calzada: dibujan las dos avenidas hasta
  // la plaza y separan con claridad calle, acera y fachada.
  for (const lado of [-1, 1]) {
    for (const [desde, hasta] of [[-62, -14], [14, 62]]) {
      const largo = hasta - desde;
      const medio = (desde + hasta) / 2;
      const guiaX = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, largo), lado < 0 ? neonSueloFrio : neonSueloCalido);
      guiaX.position.set(lado * 10.35, 0.045, medio);
      grupo.add(guiaX);
      const guiaZ = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.016, 0.09), lado < 0 ? neonSueloFrio : neonSueloCalido);
      guiaZ.position.set(medio, 0.045, lado * 10.35);
      grupo.add(guiaZ);
    }
  }
  // Cuñas de dirección hacia la plaza en el centro de cada avenida.
  for (let z = -54; z <= 54; z += 9) {
    if (Math.abs(z) < 13) continue;
    for (const ox of [-0.9, 0.9]) {
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.3, 3), neonSueloCalido);
      punta.rotation.x = z < 0 ? Math.PI / 2 : -Math.PI / 2;
      punta.position.set(ox, 0.045, z);
      grupo.add(punta);
    }
  }
  for (let x = -54; x <= 54; x += 9) {
    if (Math.abs(x) < 13) continue;
    for (const oz of [-0.9, 0.9]) {
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.3, 3), neonSueloFrio);
      punta.rotation.z = x < 0 ? -Math.PI / 2 : Math.PI / 2;
      punta.position.set(x, 0.045, oz);
      grupo.add(punta);
    }
  }

  // Líneas discontinuas de las dos avenidas.
  const matLinea = new THREE.MeshBasicMaterial({
    color: 0xd9d4bd,
    transparent: true,
    opacity: 0.52,
    toneMapped: false,
  });
  for (let z = -60; z <= 60; z += 8) {
    if (Math.abs(z) < 12) continue;
    const linea = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 3.4), matLinea);
    linea.rotation.x = -Math.PI / 2;
    linea.position.set(-0.9, 0.02, z);
    grupo.add(linea);
    const linea2 = linea.clone();
    linea2.position.x = 0.9;
    grupo.add(linea2);
  }
  for (let x = -60; x <= 60; x += 8) {
    if (Math.abs(x) < 12) continue;
    const linea = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.3), matLinea);
    linea.rotation.x = -Math.PI / 2;
    linea.position.set(x, 0.02, 0.9);
    grupo.add(linea);
    const linea2 = linea.clone();
    linea2.position.z = -0.9;
    grupo.add(linea2);
  }

  // Pasos de cebra en las cuatro bocacalles.
  for (const [cx, cz, ejeX] of [
    [0, -12.6, true],
    [0, 12.6, true],
    [-12.6, 0, false],
    [12.6, 0, false],
  ]) {
    for (let i = -5; i <= 5; i++) {
      const franja = new THREE.Mesh(
        ejeX ? new THREE.PlaneGeometry(1.1, 3.2) : new THREE.PlaneGeometry(3.2, 1.1),
        matLinea
      );
      franja.rotation.x = -Math.PI / 2;
      franja.position.set(cx + (ejeX ? i * 2.1 : 0), 0.021, cz + (ejeX ? 0 : i * 2.1));
      grupo.add(franja);
    }
  }

  // Tapas de alcantarilla y charcos.
  const matCharca = new THREE.MeshPhysicalMaterial({
    color: 0x111923,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 1.5,
  });
  for (let i = 0; i < 10; i++) {
    const charco = new THREE.Mesh(new THREE.CircleGeometry(0.7 + Math.random() * 1.6, 32), matCharca);
    charco.rotation.x = -Math.PI / 2;
    charco.position.set(-11 + Math.random() * 22, 0.013, -11 + Math.random() * 22);
    grupo.add(charco);
    const tapa = new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), matMetalOscuro);
    tapa.rotation.x = -Math.PI / 2;
    tapa.position.set(-30 + Math.random() * 60, 0.016, -30 + Math.random() * 60);
    grupo.add(tapa);
  }

  // --- Edificios y props --------------------------------------------------
  const torres = [];

  // Detalles arquitectónicos agrupados para reducir las llamadas de dibujo.
  const detallesArquitectonicos = new Map();
  function detalleArquitectonico(material, ancho, alto, fondo, x, y, z) {
    if (!detallesArquitectonicos.has(material)) detallesArquitectonicos.set(material, []);
    const matriz = new THREE.Matrix4().makeScale(ancho, alto, fondo);
    matriz.setPosition(x, y, z);
    detallesArquitectonicos.get(material).push(matriz);
  }
  function anadirEdificio(c) {
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    const x = (c.min[0] + c.max[0]) / 2;
    const y = (c.min[1] + c.max[1]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const malla = new THREE.Mesh(
      cajaRedondeada(ancho, alto, fondo, Math.min(0.06, Math.min(ancho, alto, fondo) * 0.04), 2),
      fachadas[(c.variante ?? 0) % fachadas.length]
    );
    malla.position.set(x, y, z);
    malla.castShadow = true;
    malla.receiveShadow = true;
    grupo.add(malla);
    torres.push({ malla, alto, x, z });

    // Remate de azotea: cornisa y franja de neón en las torres altas.
    const cornisa = caja(ancho + 0.35, 0.22, fondo + 0.35, matTechos[0], x, c.max[1] - 0.02, z);
    grupo.add(cornisa);
    // Petos de cubierta y equipos de ventilación con rejillas.
    const techoY = c.max[1];
    const peto = 0.18;
    for (const lado of [-1, 1]) {
      detalleArquitectonico(matTechos[0], ancho, 0.48, peto, x, techoY + 0.24, z + lado * (fondo / 2 - peto / 2));
      detalleArquitectonico(matTechos[0], peto, 0.48, fondo, x + lado * (ancho / 2 - peto / 2), techoY + 0.24, z);
    }
    if (ancho > 5 && fondo > 5) {
      const ux = x - ancho * 0.24;
      const uz = z + fondo * 0.2;
      const uw = Math.min(2.4, ancho * 0.27);
      const ud = Math.min(2.8, fondo * 0.3);
      detalleArquitectonico(matMetalOscuro, uw + 0.18, 0.16, ud + 0.18, ux, techoY + 0.08, uz);
      detalleArquitectonico(matMetal, uw, 0.85, ud, ux, techoY + 0.58, uz);
      detalleArquitectonico(matGoma, uw * 0.88, 0.035, ud * 0.86, ux, techoY + 1.02, uz);
      for (let l = 0; l < 7; l++) {
        detalleArquitectonico(matMetal, uw * 0.86, 0.04, 0.07, ux, techoY + 1.05, uz + (l - 3) * ud * 0.115);
      }
    }
    // Salientes de hormigón en las fachadas que dan a la calle.
    const ladoX = x >= 0 ? -1 : 1;
    const ladoZ = z >= 0 ? -1 : 1;
    for (let altura = 3.1; altura < alto - 0.6; altura += 3.1) {
      const repisaX = caja(0.22, 0.12, fondo + 0.12, matTechos[0],
        x + ladoX * (ancho / 2 + 0.04), c.min[1] + altura, z);
      const repisaZ = caja(ancho + 0.12, 0.12, 0.22, matTechos[0],
        x, c.min[1] + altura, z + ladoZ * (fondo / 2 + 0.04));
      repisaX.castShadow = repisaZ.castShadow = false;
      grupo.add(repisaX, repisaZ);
    }
    // Caja de escalera en algunas azoteas (silueta reconocible).
    if (alto >= 9 && alto % 2 === 0) {
      grupo.add(caja(3.2, 2.1, 3.2, matTechos[1], x + ancho * 0.2, c.max[1] + 1.05, z - fondo * 0.18));
    }

    // --- Presencia nocturna de la torre -----------------------------------
    const neon = [neonFrio, neonCalido, neonRosa][(Math.abs(Math.round(x + z)) + (c.variante ?? 0)) % 3];
    const sx = x >= 0 ? -1 : 1;
    const sz = z >= 0 ? -1 : 1;
    const caraX = x + sx * (ancho / 2 + 0.035);
    const caraZ = z + sz * (fondo / 2 + 0.035);
    if (alto >= 6) {
      // Aristas luminosas en las dos esquinas que miran a la calle.
      const altoLuz = alto * 0.86;
      const arista1 = caja(0.1, altoLuz, 0.1, neon, caraX, c.min[1] + altoLuz / 2, caraZ);
      arista1.castShadow = false;
      grupo.add(arista1);
      const arista2 = caja(0.1, altoLuz, 0.1, neon, x - sx * (ancho / 2 - 0.5), c.min[1] + altoLuz / 2, caraZ);
      arista2.castShadow = false;
      grupo.add(arista2);
      // Toldo de luz sobre la planta baja.
      const toldo = caja(0.06, 0.16, fondo * 0.72, neon, caraX, c.min[1] + Math.min(4.4, alto * 0.3), z);
      toldo.castShadow = false;
      grupo.add(toldo);
    }
    if (alto >= 14) {
      // Antena de neón y ventanal superior: hitos del perfil de la ciudad.
      const aguja = caja(0.09, 3.2, 0.09, neon, x + ancho * 0.28, c.max[1] + 1.7, z - fondo * 0.22);
      aguja.castShadow = false;
      grupo.add(aguja);
      const panel = caja(ancho * 0.44, 0.22, 0.08, neon, x, c.max[1] - 2.2, caraZ);
      panel.castShadow = false;
      grupo.add(panel);
    }

    // --- Carriles de wall-run en las fachadas que dan a las avenidas ------
    if (alto >= 8) {
      const caras = [];
      if (c.max[0] >= -17 && c.max[0] <= -12) caras.push({ eje: 'x', pos: c.max[0] + 0.06, rotY: Math.PI / 2 });
      if (c.min[0] >= 12 && c.min[0] <= 17) caras.push({ eje: 'x', pos: c.min[0] - 0.06, rotY: -Math.PI / 2 });
      if (c.max[2] >= -17 && c.max[2] <= -12) caras.push({ eje: 'z', pos: c.max[2] + 0.06, rotY: 0 });
      if (c.min[2] >= 12 && c.min[2] <= 17) caras.push({ eje: 'z', pos: c.min[2] - 0.06, rotY: Math.PI });
      for (const cara of caras) {
        const desde = cara.eje === 'x' ? c.min[2] + 2.2 : c.min[0] + 2.2;
        const hasta = cara.eje === 'x' ? c.max[2] - 1.6 : c.max[0] - 1.6;
        let i = 0;
        for (let p = desde; p <= hasta && i < 14; p += 3.2, i++) {
          for (const yy of [3.0, 4.15]) {
            const raya = new THREE.Mesh(
              new THREE.PlaneGeometry(2.2, 0.14),
              i % 2 === 0 ? neonRuta : neonRutaCalida
            );
            if (cara.eje === 'x') raya.position.set(cara.pos, yy, p);
            else raya.position.set(p, yy, cara.pos);
            raya.rotation.y = cara.rotY;
            grupo.add(raya);
          }
        }
      }
    }
  }

  function anadirProp(c) {
    const x = (c.min[0] + c.max[0]) / 2;
    const y = (c.min[1] + c.max[1]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    grupo.add(caja(ancho, alto, fondo, matMetalOscuro, x, y, z));
    // Rejilla del ventilador.
    const ventilador = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(ancho, fondo) * 0.32, Math.min(ancho, fondo) * 0.32, 0.08, 14),
      matMetal
    );
    ventilador.position.set(x, c.max[1] + 0.05, z);
    grupo.add(ventilador);
    const aspa = caja(Math.min(ancho, fondo) * 0.5, 0.05, 0.14, matMetalOscuro, x, c.max[1] + 0.11, z);
    grupo.add(aspa);
    animados.esferas.push(aspa);
  }

  function anadirContenedor(c) {
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    const x = (c.min[0] + c.max[0]) / 2;
    const y = (c.min[1] + c.max[1]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const color = c.color ?? 0xb85a3c;
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.38 });
    grupo.add(caja(ancho, alto, fondo, mat, x, y, z));
    // Costillas y puertas.
    for (let i = -2; i <= 2; i++) {
      grupo.add(caja(ancho + 0.04, alto - 0.2, 0.06, matMetalOscuro, x, y, z + i * (fondo / 6)));
    }
    grupo.add(caja(0.08, alto - 0.28, fondo + 0.04, matMetalOscuro, x - ancho * 0.18, y, z));
    const marca = caja(ancho * 0.55, 0.34, 0.04, matCinta, x, y + alto * 0.24, z + fondo / 2 + 0.04);
    grupo.add(marca);
  }

  function anadirCoche(c) {
    const ancho = c.max[0] - c.min[0];
    const alto = c.max[1] - c.min[1];
    const fondo = c.max[2] - c.min[2];
    const x = (c.min[0] + c.max[0]) / 2;
    const z = (c.min[2] + c.max[2]) / 2;
    const mat = new THREE.MeshStandardMaterial({
      color: c.color ?? 0x9aa4b1,
      roughness: 0.5,
      metalness: 0.55,
    });
    grupo.add(caja(ancho, alto * 0.52, fondo, mat, x, c.min[1] + alto * 0.28, z));
    grupo.add(caja(ancho * 0.64, alto * 0.34, fondo * 0.62, mat, x, c.min[1] + alto * 0.7, z - fondo * 0.02));
    grupo.add(caja(ancho * 0.56, alto * 0.22, fondo * 0.58, matCristal, x, c.min[1] + alto * 0.74, z - fondo * 0.02));
    for (const lado of [-1, 1]) {
      for (const delante of [-1, 1]) {
        const rueda = new THREE.Mesh(
          new THREE.CylinderGeometry(alto * 0.2, alto * 0.2, 0.2, 10),
          matGoma
        );
        rueda.rotation.z = Math.PI / 2;
        rueda.position.set(x + lado * ancho * 0.44, c.min[1] + alto * 0.2, z + delante * fondo * 0.3);
        rueda.castShadow = true;
        grupo.add(rueda);
      }
    }
    // Faros encendidos.
    for (const lado of [-1, 1]) {
      const faro = caja(ancho * 0.16, alto * 0.12, 0.06, matLuzCalida, x + lado * ancho * 0.28, c.min[1] + alto * 0.38, z + fondo * 0.5);
      grupo.add(faro);
    }
  }

  for (const c of CIUDAD) {
    switch (c.tipo) {
      case 'suelo':
        break;
      case 'edificio':
        anadirEdificio(c);
        break;
      case 'prop':
        anadirProp(c);
        break;
      case 'contenedor':
        anadirContenedor(c);
        break;
      case 'coche':
        anadirCoche(c);
        break;
      case 'muro': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMuro, x, y, z));
        // Banda reflectante y valla superior.
        grupo.add(caja(Math.min(ancho, 0.12), 0.22, Math.min(fondo, 0.12), matCinta, x, c.max[1] - 0.5, z + (c.max[2] > 0 ? -0.08 : 0.08)));
        break;
      }
      case 'plaza': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMetal, x, y, z));
        const borde = caja(ancho + 0.12, 0.08, fondo + 0.12, matLuzFria, x, c.max[1] + 0.04, z);
        grupo.add(borde);
        animados.esferas.push(borde);
        break;
      }
      case 'puente': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMetal, x, y, z));
        // Barandillas y chapa antideslizante.
        for (const lado of [-1, 1]) {
          grupo.add(caja(ancho, 0.95, 0.08, matMetalOscuro, x, c.max[1] + 0.475, z + lado * (fondo / 2 - 0.04)));
          grupo.add(caja(ancho, 0.07, 0.1, matLuzFria, x, c.max[1] + 0.95, z + lado * (fondo / 2 - 0.04)));
        }
        for (let px = -0.4; px <= 0.4; px += 0.2) {
          grupo.add(caja(ancho * 0.2 - 0.04, 0.03, fondo - 0.3, matMetalOscuro, x + ancho * px, c.max[1] + 0.02, z));
        }
        break;
      }
      case 'pilar': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMuro, x, y, z));
        grupo.add(caja(ancho + 0.12, 0.16, fondo + 0.12, matCinta, x, 0.9, z));
        break;
      }
      case 'barrera': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMuro, x, y, z));
        grupo.add(caja(ancho * 0.94, 0.16, fondo + 0.02, matCinta, x, y + alto * 0.22, z + 0.02));
        break;
      }
      case 'plataforma': {
        const ancho = c.max[0] - c.min[0];
        const alto = c.max[1] - c.min[1];
        const fondo = c.max[2] - c.min[2];
        const x = (c.min[0] + c.max[0]) / 2;
        const y = (c.min[1] + c.max[1]) / 2;
        const z = (c.min[2] + c.max[2]) / 2;
        grupo.add(caja(ancho, alto, fondo, matMetal, x, y, z));
        grupo.add(caja(ancho + 0.05, 0.05, fondo + 0.05, matLuzCalida, x, c.max[1] + 0.025, z));
        break;
      }
      default:
        break;
    }
  }

  // La plaza central se convierte en faro holográfico.
  for (let i = 0; i < 3; i++) {
    const anillo = new THREE.Mesh(
      new THREE.TorusGeometry(3.6 + i * 1.05, 0.045, 6, 56),
      new THREE.MeshBasicMaterial({
        color: [0x8ffcff, 0xffb347, 0xff6fae][i],
        transparent: true,
        opacity: 0.55 - i * 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    anillo.position.set(0, 4.6 + i * 1.15, 0);
    anillo.rotation.set(Math.PI / 2 + i * 0.2, 0, i * 0.4);
    grupo.add(anillo);
    animados.anillos.push(anillo);
  }
  const hazPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 2.6, 18, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x7ff4ff,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  hazPlaza.position.set(0, 11, 0);
  grupo.add(hazPlaza);
  glowSprite(texGlowFrio, 0x8ffcff, 12, 0, 4.5, 0, 0.18);

  // Carteles del distrito.
  letrero('DISTRITO 09', 'SECTOR URBANO', 0, 6.65, -25.94, 10.5, 1.6, '#8ffcff');
  letrero('ANGEL CITY', 'ZONA DE GUERRA', 26, 4.35, -13.88, 8.4, 2.1, '#ffb347');
  letrero('NOVA//', 'RECARGA · 24H', -13.88, 10.5, 28, 6.6, 1.65, '#8ffcff', Math.PI / 2);
  letrero('DISTRITO 09', 'ACCESO RESTRINGIDO', 39.88, 9.2, -22, 7.4, 1.85, '#ff6fae', -Math.PI / 2);
  letrero('SECTOR 7', null, -30, 6.2, -13.88, 4.8, 1.2, '#8ffcff', 0);
  letrero('MANTENIMIENTO', null, 14.12, 8.5, 24, 5.6, 1.4, '#ffb347', -Math.PI / 2);

  // --- Farolas ------------------------------------------------------------
  // Charco de luz cálida sobre el asfalto: ancla cada farola al suelo y da
  // contraste cálido/frío a las avenidas.
  const geoCharcoLuz = new THREE.CircleGeometry(3.9, 20);
  const matCharcoLuz = new THREE.MeshBasicMaterial({
    map: texGlowCalido,
    color: 0xffc070,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  function farola(x, z, giro = 0) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.2, 8), matMetalOscuro);
    poste.position.set(x, 3.1, z);
    poste.castShadow = true;
    grupo.add(poste);
    const brazo = caja(1.3, 0.12, 0.12, matMetalOscuro, x + Math.cos(giro) * 0.6, 6.1, z + Math.sin(giro) * 0.6);
    brazo.rotation.y = giro;
    grupo.add(brazo);
    const lx = x + Math.cos(giro) * 1.15;
    const lz = z + Math.sin(giro) * 1.15;
    const bulbo = caja(0.34, 0.13, 0.2, matLuzCalida, lx, 6.02, lz);
    grupo.add(bulbo);
    glowSprite(texGlowCalido, 0xffd18a, 1.9, lx, 6.0, lz, 0.52);
    const charcoLuz = new THREE.Mesh(geoCharcoLuz, matCharcoLuz);
    charcoLuz.rotation.x = -Math.PI / 2;
    charcoLuz.position.set(lx, 0.033, lz);
    grupo.add(charcoLuz);
  }
  for (let z = -56; z <= 56; z += 16) {
    if (Math.abs(z) < 12) continue;
    farola(-13.4, z, 0);
    farola(13.4, z, Math.PI);
  }
  for (let x = -56; x <= 56; x += 16) {
    if (Math.abs(x) < 12) continue;
    farola(x, -13.4, Math.PI / 2);
    farola(x, 13.4, -Math.PI / 2);
  }

  // Semáforos en la intersección.
  function semaforo(x, z, giro) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8), matMetalOscuro);
    poste.position.set(x, 2.3, z);
    grupo.add(poste);
    const cajaLuz = caja(0.28, 0.72, 0.24, matMetalOscuro, x, 4.45, z);
    cajaLuz.rotation.y = giro;
    grupo.add(cajaLuz);
    const verde = caja(0.14, 0.14, 0.06, new THREE.MeshBasicMaterial({ color: 0x54ffb0, toneMapped: false }), x, 4.28, z + 0.14);
    verde.rotation.y = giro;
    grupo.add(verde);
    animados.balizas.push({ malla: verde, fase: Math.random() * 6.28, tipo: 'verde' });
  }
  semaforo(-13.2, -13.2, Math.PI / 4);
  semaforo(13.2, 13.2, -Math.PI / 4);

  // --- Apariciones: anillos de energía y haces guía ----------------------
  const geoHazSpawn = new THREE.CylinderGeometry(1.05, 1.35, 9, 16, 1, true);
  const matHazFrio = new THREE.MeshBasicMaterial({
    color: 0x7defff,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const matHazCalido = new THREE.MeshBasicMaterial({
    color: 0xffc46b,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const geoDiscoSpawn = new THREE.CircleGeometry(2.2, 22);
  const matDiscoSpawn = new THREE.MeshBasicMaterial({
    map: texGlowFrio,
    color: 0x8ffcff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  APARICIONES_RED.forEach((a, i) => {
    const calido = i % 2 === 1;
    const anillo = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.04, 6, 28),
      new THREE.MeshBasicMaterial({
        color: calido ? 0xffc46b : 0x8ffcff,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    anillo.rotation.x = -Math.PI / 2;
    anillo.position.set(a.x, a.y + 0.045, a.z);
    grupo.add(anillo);
    animados.anillos.push(anillo);
    const disco = new THREE.Mesh(geoDiscoSpawn, matDiscoSpawn);
    disco.rotation.x = -Math.PI / 2;
    disco.position.set(a.x, a.y + 0.03, a.z);
    grupo.add(disco);
    const haz = new THREE.Mesh(geoHazSpawn, calido ? matHazCalido : matHazFrio);
    haz.position.set(a.x, a.y + 4.5, a.z);
    grupo.add(haz);
  });

  // --- Antenas y balizas de azotea ---------------------------------------
  for (const t of torres) {
    if (t.alto < 14) continue;
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.6, 6), matMetalOscuro);
    mastil.position.set(t.x + 1.2, t.alto + 2.3, t.z - 1.4);
    grupo.add(mastil);
    const baliza = caja(0.22, 0.18, 0.22, matBaliza, t.x + 1.2, t.alto + 4.6, t.z - 1.4);
    grupo.add(baliza);
    animados.balizas.push({ malla: baliza, fase: Math.random() * 6.28, tipo: 'roja' });
  }

  // --- Horizonte: rascacielos fuera del mapa -----------------------------
  const matLejano = new THREE.MeshStandardMaterial({
    color: 0x141926,
    roughness: 0.86,
    metalness: 0.28,
    emissive: 0x0a1420,
    emissiveIntensity: 0.5,
  });
  const matVentanaLejana = new THREE.MeshBasicMaterial({
    color: 0xffcf8a,
    transparent: true,
    opacity: 0.34,
    toneMapped: false,
  });
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * Math.PI * 2 + Math.random() * 0.06;
    const radio = 88 + Math.random() * 66;
    const alto = 12 + Math.random() * 62;
    const ancho = 6 + Math.random() * 14;
    const torre = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, ancho * 0.85), matLejano);
    torre.position.set(Math.cos(ang) * radio, alto / 2 - 1, Math.sin(ang) * radio);
    grupo.add(torre);
    if (Math.random() < 0.36) {
      const ventana = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 0.55, 1.1), matVentanaLejana);
      ventana.position.set(torre.position.x, alto * 0.35, torre.position.z + ancho * 0.43);
      ventana.rotation.y = Math.PI;
      grupo.add(ventana);
    }
    if (i % 9 === 0) {
      const baliza = caja(0.35, 0.35, 0.35, matBaliza, torre.position.x, alto + 0.3, torre.position.z);
      grupo.add(baliza);
      animados.balizas.push({ malla: baliza, fase: Math.random() * 6.28, tipo: 'roja' });
    }
  }

  // --- Luces de la ciudad -------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xd8e5f2, 0x534b43, 1.05);
  grupo.add(hemi);

  const sol = new THREE.DirectionalLight(0xffdfb8, 2.4);
  sol.position.set(62, 84, 28);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.camera.left = -82;
  sol.shadow.camera.right = 82;
  sol.shadow.camera.top = 82;
  sol.shadow.camera.bottom = -82;
  sol.shadow.camera.far = 230;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.02;
  sol.target.position.set(0, 0, 0);
  grupo.add(sol, sol.target);

  const relleno = new THREE.DirectionalLight(0xc2d8ef, 0.65);
  relleno.position.set(-58, 42, -64);
  grupo.add(relleno);

  const luzPlaza = new THREE.PointLight(0xd4e9f2, 10, 22, 1.7);
  luzPlaza.position.set(0, 6, 0);
  grupo.add(luzPlaza);

  const luzCalle = new THREE.PointLight(0xffdbad, 12, 24, 1.8);
  luzCalle.position.set(0, 7, 24);
  grupo.add(luzCalle);

  const luzNorte = new THREE.PointLight(0x5fe4ff, 26, 42, 1.8);
  luzNorte.position.set(0, 9, -30);
  grupo.add(luzNorte);

  const luzEste = new THREE.PointLight(0xff6fae, 26, 42, 1.8);
  luzEste.position.set(32, 8, 0);
  grupo.add(luzEste);

  // --- Drones de tráfico aéreo -------------------------------------------
  for (let i = 0; i < 7; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texGlowCalido,
        color: i % 2 ? 0x9feaff : 0xffd18a,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.scale.set(1.3, 1.3, 1);
    grupo.add(sprite);
    animados.drones.push({
      sprite,
      radio: 32 + Math.random() * 38,
      altura: 18 + Math.random() * 20,
      fase: Math.random() * 6.28,
      velocidad: 0.035 + Math.random() * 0.05,
    });
  }

  // --- Animación ----------------------------------------------------------
  let t = 0;
  for (const [material, matrices] of detallesArquitectonicos) {
    const lote = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, matrices.length);
    matrices.forEach((matriz, i) => lote.setMatrixAt(i, matriz));
    lote.instanceMatrix.needsUpdate = true;
    lote.receiveShadow = true;
    grupo.add(lote);
  }
  function actualizar(dt) {
    t += dt;
    for (let i = 0; i < animados.anillos.length; i++) {
      const a = animados.anillos[i];
      a.rotation.z = t * (0.12 + (i % 4) * 0.03) + i;
      if (i < 3) a.rotation.y = Math.sin(t * 0.3 + i) * 0.22;
      if (a.material) {
        a.material.opacity = 0.24 + Math.sin(t * 1.8 + i) * 0.08;
      }
    }
    for (const l of animados.letreros) {
      l.material.opacity = 0.86 + Math.sin(t * 2.2 + l.fase) * 0.1;
      if (Math.sin(t * 0.7 + l.fase) > 0.996) l.material.opacity = 0.35;
    }
    for (const b of animados.balizas) {
      if (b.tipo === 'roja') {
        b.malla.material.opacity = 0.35 + Math.abs(Math.sin(t * 2.2 + b.fase)) * 0.65;
      } else {
        b.malla.material.color.setHex(Math.sin(t * 4 + b.fase) > 0 ? 0x54ffb0 : 0x3a1f24);
      }
    }
    for (const e of animados.esferas) {
      if (e.material && e.material.color) e.material.color.offsetHSL(0, 0, Math.sin(t * 2) * 0.001);
      e.rotation.y = t * 0.4;
    }
    for (const d of animados.drones) {
      const ang = t * d.velocidad + d.fase;
      d.sprite.position.set(
        Math.cos(ang) * d.radio,
        d.altura + Math.sin(t * 0.7 + d.fase) * 1.2,
        Math.sin(ang) * d.radio
      );
    }
    luzPlaza.intensity = 20 + Math.sin(t * 1.7) * 5;
    luzEste.intensity = 22 + Math.sin(t * 1.25 + 1.2) * 6;
    luzNorte.intensity = 22 + Math.sin(t * 1.4 + 2.4) * 6;
    neonRuta.opacity = 0.34 + 0.14 * Math.sin(t * 2.6);
    neonRutaCalida.opacity = 0.34 + 0.14 * Math.sin(t * 2.6 + 1.7);
    matHazFrio.opacity = 0.07 + 0.035 * (0.5 + 0.5 * Math.sin(t * 2.1));
    matHazCalido.opacity = 0.07 + 0.035 * (0.5 + 0.5 * Math.sin(t * 2.1 + 2.0));
  }

  return { grupo, actualizar };
}
