# Genera los modelos del Vecindario de IRON VEIL con Blender (bpy) y los
# exporta a public/modelos/vecindario/vecindario.glb.
#
# Uso:
#   blender --background --python tools/blender_vecindario.py
#   (o con la ruta de blender.exe; ver docs/MANUAL.md)
#
# Cada plantilla se exporta como un objeto `PROP_*` con sus materiales PBR por
# nombre (Pared, Tejado, Madera, Cristal, Piedra...). El juego
# (src/render/vecindario.js) instancia esas plantillas con InstancedMesh, aplica
# texturas PBR procedurales y coloca casas, árboles, vallas y props según
# src/mundo/vecindario.js.
#
# Convención: las coordenadas de este script se escriben en el espacio del
# juego (X derecha, Y arriba, Z frente) y se convierten a Blender (Z arriba)
# con `b()`; el exportador glTF devuelve la conversión Y-up automáticamente.

import bpy
import math
import os
from mathutils import Vector, Matrix

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'public', 'modelos', 'vecindario')
ARCHIVO = os.path.join(SALIDA, 'vecindario.glb')

# --- Limpieza ---------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
for bloque in (bpy.data.meshes, bpy.data.materials, bpy.data.objects):
    for item in list(bloque):
        try:
            bloque.remove(item)
        except Exception:
            pass

# --- Materiales (nombres estables: el runtime los mapea a PBR) --------------
COLORES = {
    'Pared': (0.93, 0.89, 0.80, 1),
    'Tejado': (0.72, 0.36, 0.26, 1),
    'Blanco': (0.95, 0.94, 0.90, 1),
    'Madera': (0.66, 0.47, 0.29, 1),
    'Madera_Oscura': (0.36, 0.23, 0.14, 1),
    'Cristal': (0.16, 0.29, 0.38, 1),
    'Cristal_Calido': (1.0, 0.78, 0.42, 1),
    'Piedra': (0.62, 0.60, 0.55, 1),
    'Metal': (0.42, 0.45, 0.50, 1),
    'Metal_Oscuro': (0.14, 0.15, 0.18, 1),
    'Metal_Claro': (0.78, 0.80, 0.84, 1),
    'Farol': (1.0, 0.82, 0.45, 1),
    'Hojas': (0.24, 0.55, 0.20, 1),
    'Hojas_Oscuro': (0.16, 0.40, 0.17, 1),
    'Hojas_Claro': (0.46, 0.72, 0.24, 1),
    'Tronco': (0.34, 0.23, 0.13, 1),
    'Coche_Pintura': (0.90, 0.90, 0.90, 1),
    'Neumatico': (0.06, 0.06, 0.07, 1),
    'Plastico_Rojo': (0.85, 0.22, 0.20, 1),
    'Plastico_Amarillo': (0.95, 0.76, 0.20, 1),
    'Plastico_Azul': (0.20, 0.48, 0.80, 1),
    'Agua': (0.30, 0.66, 0.82, 1),
}
MATERIALES = {}


def material(nombre):
    mat = MATERIALES.get(nombre)
    if mat:
        return mat
    mat = bpy.data.materials.new(nombre)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    col = COLORES.get(nombre, (0.8, 0.8, 0.8, 1))
    bsdf.inputs['Base Color'].default_value = col
    if nombre == 'Cristal':
        bsdf.inputs['Roughness'].default_value = 0.08
        bsdf.inputs['Metallic'].default_value = 0.3
    elif nombre == 'Cristal_Calido':
        bsdf.inputs['Roughness'].default_value = 0.2
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.72, 0.35, 1)
        bsdf.inputs['Emission Strength'].default_value = 1.2
    elif nombre == 'Farol':
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.8, 0.45, 1)
        bsdf.inputs['Emission Strength'].default_value = 2.5
    elif nombre.startswith('Metal'):
        bsdf.inputs['Metallic'].default_value = 0.85
        bsdf.inputs['Roughness'].default_value = 0.35
    elif nombre.startswith('Hojas') or nombre == 'Tronco':
        bsdf.inputs['Roughness'].default_value = 0.85
    else:
        bsdf.inputs['Roughness'].default_value = 0.7
    MATERIALES[nombre] = mat
    return mat


def b(punto):
    """Espacio del juego (X, Y arriba, Z frente) -> Blender (X, Y, Z arriba)."""
    x, y, z = punto
    return Vector((x, -z, y))


def aplicar(obj):
    """Hornea ubicación, rotación y escala en la malla y deja el objeto en el origen."""
    matriz = (
        Matrix.Translation(obj.location)
        @ obj.rotation_euler.to_matrix().to_4x4()
        @ Matrix.Diagonal((obj.scale.x, obj.scale.y, obj.scale.z, 1.0))
    )
    obj.data.transform(matriz)
    obj.matrix_world = Matrix.Identity(4)
    obj.location = (0.0, 0.0, 0.0)
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)


def uv_mundo(obj, escala=0.5):
    """UV por metros (proyección por eje dominante de la cara)."""
    malla = obj.data
    capa = malla.uv_layers.active
    if capa is None:
        capa = malla.uv_layers.new(name='UVMap')
    for poligono in malla.polygons:
        normal = poligono.normal
        for indice_bucle in poligono.loop_indices:
            vertice = malla.vertices[malla.loops[indice_bucle].vertex_index].co
            if abs(normal.z) > 0.6:
                u, v = vertice.x, vertice.y
            elif abs(normal.y) > 0.6:
                u, v = vertice.x, vertice.z
            else:
                u, v = vertice.y, vertice.z
            capa.data[indice_bucle].uv = (u * escala, v * escala)


def caja(nombre, centro, tam, mat, giro=0.0, uv=True, escala_uv=0.5, rot_x=0.0):
    """Caja centrada en `centro` (juego), tamaño (sx, sy, sz), giro en Y."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=b(centro), rotation=(rot_x, 0.0, giro))
    obj = bpy.context.active_object
    obj.name = nombre
    sx, sy, sz = tam
    obj.scale = (sx, sz, sy)
    obj.data.materials.append(mat)
    aplicar(obj)
    if uv:
        uv_mundo(obj, escala_uv)
    return obj


def cilindro(nombre, centro, radio_arriba, radio_abajo, altura, mat, segmentos=12, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cone_add(
        vertices=segmentos,
        radius1=radio_abajo,
        radius2=radio_arriba,
        depth=altura,
        location=b(centro),
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = nombre
    obj.data.materials.append(mat)
    aplicar(obj)
    return obj


def esfera(nombre, centro, radio, mat, subdiv=2, escala=(1.0, 1.0, 1.0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radio, location=b(centro))
    obj = bpy.context.active_object
    obj.name = nombre
    obj.scale = (escala[0], escala[2], escala[1])
    obj.data.materials.append(mat)
    aplicar(obj)
    for poligono in obj.data.polygons:
        poligono.use_smooth = True
    return obj


def cono(nombre, centro, radio_abajo, radio_arriba, altura, mat, vertices=8, giro=0.0):
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices,
        radius1=radio_abajo,
        radius2=radio_arriba,
        depth=altura,
        location=b(centro),
        rotation=(0.0, 0.0, giro),
    )
    obj = bpy.context.active_object
    obj.name = nombre
    obj.data.materials.append(mat)
    aplicar(obj)
    return obj


def prisma_tejado(nombre, y_base, ancho, fondo, alto, mat, centro=(0.0, 0.0)):
    """Tejado a dos aguas con cumbrera a lo largo de X (juego)."""
    cx, cz = centro
    hw, hd = ancho / 2.0, fondo / 2.0
    puntos = [
        (cx - hw, y_base, cz - hd), (cx + hw, y_base, cz - hd),
        (cx + hw, y_base, cz + hd), (cx - hw, y_base, cz + hd),
        (cx - hw, y_base + alto, cz), (cx + hw, y_base + alto, cz),
    ]
    caras = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata([b(p) for p in puntos], [], caras)
    malla.update()
    obj = bpy.data.objects.new(nombre, malla)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    uv_mundo(obj, 0.5)
    return obj


def unir(partes, nombre):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in partes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = partes[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = nombre
    obj.data.name = nombre
    return obj


# --- Plantillas -------------------------------------------------------------
def ventana(partes, x, y, z, ancho, alto, cara='front', calida=False):
    """Ventana con marco blanco, cristal y cruceta. `cara`: front/back/side."""
    mat_cristal = material('Cristal_Calido') if calida else material('Cristal')
    if cara == 'front':
        s = 1.0
    elif cara == 'back':
        s = -1.0
    else:
        s = 1.0
    if cara in ('front', 'back'):
        zz = z if cara == 'front' else -z
        partes.append(caja('marco', (x, y, zz + 0.03 * s), (ancho + 0.22, alto + 0.22, 0.12), material('Blanco')))
        partes.append(caja('cristal', (x, y, zz + 0.10 * s), (ancho, alto, 0.06), mat_cristal, uv=False))
        partes.append(caja('cruce-v', (x, y, zz + 0.11 * s), (0.07, alto, 0.08), material('Blanco')))
        partes.append(caja('cruce-h', (x, y, zz + 0.11 * s), (ancho, 0.07, 0.08), material('Blanco')))
    else:
        xx = x
        signo = 1 if x >= 0 else -1
        partes.append(caja('marco', (xx, y, z), (0.12, alto + 0.22, ancho + 0.22), material('Blanco')))
        partes.append(caja('cristal', (xx + 0.055 * signo, y, z), (0.06, alto, ancho), mat_cristal, uv=False))
        partes.append(caja('cruce-v', (xx + 0.085 * signo, y, z), (0.05, alto, 0.07), material('Blanco')))
        partes.append(caja('cruce-h', (xx + 0.085 * signo, y, z), (0.05, 0.07, ancho), material('Blanco')))


def puerta(partes, y, z, ancho=1.15, alto=2.2):
    partes.append(caja('puerta', (0, y, z), (ancho, alto, 0.14), material('Madera_Oscura')))
    partes.append(caja('marco-puerta-sup', (0, y + alto / 2 + 0.1, z + 0.02), (ancho + 0.3, 0.12, 0.18), material('Blanco')))
    for lado in (-1, 1):
        partes.append(caja('marco-puerta', (lado * (ancho / 2 + 0.09), y, z + 0.02), (0.12, alto + 0.1, 0.18), material('Blanco')))
    partes.append(esfera('pomo', (0.4, y, z + 0.12), 0.055, material('Metal_Claro'), subdiv=1))


def porche(partes, z_frente, ancho_porche, h_techo, profundidad=2.4):
    mat_madera = material('Madera')
    mat_blanco = material('Blanco')
    zc = z_frente + profundidad / 2
    partes.append(caja('tarima', (0, 0.18, zc), (ancho_porche, 0.36, profundidad), mat_madera))
    partes.append(caja('escalon', (0, 0.09, z_frente + profundidad + 0.22), (ancho_porche * 0.5, 0.18, 0.42), mat_madera))
    for lado in (-1, 1):
        x = lado * (ancho_porche / 2 - 0.22)
        partes.append(caja('columna', (x, 0.36 + h_techo / 2, z_frente + profundidad - 0.18),
                           (0.17, h_techo, 0.17), mat_blanco))
    partes.append(caja('toldo', (0, 0.36 + h_techo, zc + 0.15), (ancho_porche + 0.5, 0.16, profundidad + 0.5), material('Tejado')))
    partes.append(caja('toldo-fascia', (0, 0.36 + h_techo - 0.02, z_frente + profundidad + 0.42),
                       (ancho_porche + 0.5, 0.22, 0.12), mat_blanco))


def casa_grande():
    W, D, H, RH = 20.0, 16.0, 5.6, 2.8
    p = []
    mat_p = material('Pared')
    p.append(caja('cimientos', (0, 0.22, 0), (W + 0.3, 0.44, D + 0.3), material('Piedra')))
    p.append(caja('paredes', (0, H / 2, 0), (W, H, D), mat_p))
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.append(caja('esquinero', (sx * (W / 2 + 0.02), H / 2, sz * (D / 2 + 0.02)),
                          (0.24, H, 0.24), material('Blanco')))
    p.append(caja('zocalo-frente', (0, 0.5, D / 2 + 0.02), (W + 0.1, 0.55, 0.12), material('Blanco')))
    p.append(caja('zocalo-espalda', (0, 0.5, -D / 2 - 0.02), (W + 0.1, 0.55, 0.12), material('Blanco')))
    p.append(prisma_tejado('tejado', H, W + 1.2, D + 1.2, RH, material('Tejado')))
    p.append(caja('alero-frente', (0, H + 0.04, D / 2 + 0.6), (W + 1.3, 0.16, 0.18), material('Blanco')))
    p.append(caja('alero-espalda', (0, H + 0.04, -D / 2 - 0.6), (W + 1.3, 0.16, 0.18), material('Blanco')))
    p.append(caja('chimenea', (-W * 0.27, H + RH * 0.62 + 0.55, -D * 0.18), (0.9, 2.1, 0.9), material('Piedra')))
    p.append(caja('chimenea-tapa', (-W * 0.27, H + RH * 0.62 + 1.62, -D * 0.18), (1.1, 0.16, 1.1), material('Piedra')))

    puerta(p, 1.1, D / 2 + 0.08)
    ventana(p, -6.3, 1.7, D / 2 + 0.06, 2.0, 1.55, 'front', False)
    ventana(p, 6.3, 1.7, D / 2 + 0.06, 2.0, 1.55, 'front', True)
    for x in (-6.4, -2.2, 2.2, 6.4):
        ventana(p, x, 4.2, D / 2 + 0.06, 1.75, 1.3, 'front', x == 2.2)
    for lado in (-1, 1):
        ventana(p, lado * (W / 2 + 0.04), 1.7, 3.8, 1.7, 1.4, 'side', False)
        ventana(p, lado * (W / 2 + 0.04), 4.2, 3.8, 1.6, 1.25, 'side', False)
        ventana(p, lado * (W / 2 + 0.04), 1.7, -3.6, 1.7, 1.4, 'side', True)
        ventana(p, lado * (W / 2 + 0.04), 4.2, -3.6, 1.6, 1.25, 'side', False)
    ventana(p, -5.2, 1.7, -D / 2 - 0.06, 1.9, 1.45, 'back', False)
    ventana(p, 5.2, 1.7, -D / 2 - 0.06, 1.9, 1.45, 'back', True)
    ventana(p, -2.2, 4.2, -D / 2 - 0.06, 1.7, 1.25, 'back', False)
    ventana(p, 2.2, 4.2, -D / 2 - 0.06, 1.7, 1.25, 'back', False)

    porche(p, D / 2, 6.0, 2.5, 2.4)
    return unir(p, 'PROP_CasaGrande')


def casa_pequena():
    W, D, H, RH = 14.0, 12.0, 3.8, 1.9
    p = []
    p.append(caja('cimientos', (0, 0.22, 0), (W + 0.3, 0.44, D + 0.3), material('Piedra')))
    p.append(caja('paredes', (0, H / 2, 0), (W, H, D), material('Pared')))
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.append(caja('esquinero', (sx * (W / 2 + 0.02), H / 2, sz * (D / 2 + 0.02)),
                          (0.22, H, 0.22), material('Blanco')))
    p.append(caja('zocalo-frente', (0, 0.42, D / 2 + 0.02), (W + 0.1, 0.45, 0.12), material('Blanco')))
    p.append(prisma_tejado('tejado', H, W + 1.0, D + 1.0, RH, material('Tejado')))
    p.append(caja('alero-frente', (0, H + 0.03, D / 2 + 0.5), (W + 1.1, 0.14, 0.16), material('Blanco')))
    p.append(caja('alero-espalda', (0, H + 0.03, -D / 2 - 0.5), (W + 1.1, 0.14, 0.16), material('Blanco')))
    p.append(caja('chimenea', (W * 0.28, H + RH * 0.55 + 0.5, -D * 0.16), (0.75, 1.7, 0.75), material('Piedra')))

    puerta(p, 1.1, D / 2 + 0.08, 1.05, 2.1)
    ventana(p, -4.4, 1.65, D / 2 + 0.06, 1.75, 1.35, 'front', False)
    ventana(p, 4.4, 1.65, D / 2 + 0.06, 1.75, 1.35, 'front', True)
    for lado in (-1, 1):
        ventana(p, lado * (W / 2 + 0.04), 1.65, 2.6, 1.55, 1.25, 'side', False)
        ventana(p, lado * (W / 2 + 0.04), 1.65, -2.6, 1.55, 1.25, 'side', False)
    ventana(p, -3.4, 1.65, -D / 2 - 0.06, 1.7, 1.3, 'back', True)
    ventana(p, 3.4, 1.65, -D / 2 - 0.06, 1.7, 1.3, 'back', False)

    porche(p, D / 2, 4.0, 2.05, 2.1)
    return unir(p, 'PROP_CasaPequena')


def anillo(p, nombre, radio, grosor, y0, y1, mat, segmentos=16):
    alto = y1 - y0
    yc = (y0 + y1) / 2
    largo = (2 * math.pi * radio / segmentos) * 1.06
    for i in range(segmentos):
        ang = i * 2 * math.pi / segmentos
        x = math.cos(ang) * radio
        z = math.sin(ang) * radio
        p.append(caja(nombre, (x, yc, z), (largo, alto, grosor), mat, giro=-(ang + math.pi / 2)))


def fuente():
    p = []
    piedra = material('Piedra')
    claro = material('Blanco')
    p.append(cilindro('base', (0, 0.12, 0), 3.35, 3.5, 0.25, piedra, 16))
    p.append(cilindro('fondo', (0, 0.26, 0), 2.9, 2.9, 0.2, piedra, 16))
    anillo(p, 'pila', 2.88, 0.36, 0.3, 0.98, piedra, 16)
    anillo(p, 'borde', 3.05, 0.4, 0.98, 1.12, claro, 16)
    p.append(cilindro('pedestal', (0, 1.25, 0), 0.55, 0.85, 1.0, piedra, 10))
    p.append(cono('cuenco', (0, 1.95, 0), 0.45, 1.55, 0.45, claro, 12))
    p.append(cilindro('columna-alta', (0, 2.55, 0), 0.26, 0.35, 0.9, piedra, 10))
    p.append(cono('cuenco-alto', (0, 3.05, 0), 0.18, 0.78, 0.28, claro, 12))
    p.append(esfera('remate', (0, 3.42, 0), 0.22, material('Metal_Claro'), 1))
    return unir(p, 'PROP_Fuente')


def gazebo():
    p = []
    madera = material('Madera')
    blanco = material('Blanco')
    teja = material('Tejado')
    p.append(cilindro('base', (0, 0.18, 0), 3.2, 3.35, 0.36, madera, 8))
    for i in range(8):
        ang = i * math.pi / 4 + math.pi / 8
        x, z = math.cos(ang) * 2.82, math.sin(ang) * 2.82
        p.append(caja('poste', (x, 0.36 + 1.35, z), (0.16, 2.7, 0.16), blanco))
    for i in range(8):
        ang = i * math.pi / 4 + math.pi / 8
        x1, z1 = math.cos(ang) * 2.82, math.sin(ang) * 2.82
        if i < 7:
            ang2 = (i + 1) * math.pi / 4 + math.pi / 8
            x2, z2 = math.cos(ang2) * 2.82, math.sin(ang2) * 2.82
            cx, cz = (x1 + x2) / 2, (z1 + z2) / 2
            largo = math.hypot(x2 - x1, z2 - z1)
            giro = math.atan2(-(z2 - z1), x2 - x1)
            p.append(caja('barandilla', (cx, 1.15, cz), (largo, 0.1, 0.1), blanco, giro))
            p.append(caja('barandilla-baja', (cx, 0.72, cz), (largo, 0.08, 0.08), madera, giro))
    p.append(cono('tejado', (0, 4.1, 0), 4.15, 0.05, 2.0, teja, 8))
    p.append(esfera('remate', (0, 5.2, 0), 0.22, material('Metal_Claro'), 1))
    p.append(caja('escalon', (0, 0.09, 3.65), (1.6, 0.18, 0.9), madera))
    return unir(p, 'PROP_Gazebo')


def juegos():
    p = []
    madera = material('Madera')
    oscura = material('Madera_Oscura')
    rojo = material('Plastico_Rojo')
    amarillo = material('Plastico_Amarillo')
    azul = material('Plastico_Azul')
    metal = material('Metal_Oscuro')

    # Plataforma y torre (x 8.95..14, z -16..-12, techo en y 2.1).
    p.append(caja('plataforma', (11.475, 2.0, -14.0), (5.05, 0.2, 4.0), madera))
    for x in (9.05, 13.9):
        for z in (-15.9, -12.1):
            p.append(caja('poste', (x, 1.45, z), (0.18, 2.9, 0.18), oscura))
    p.append(caja('baranda-n', (11.475, 2.75, -15.9), (4.9, 0.12, 0.12), azul))
    p.append(caja('baranda-s', (11.475, 2.75, -12.1), (4.9, 0.12, 0.12), rojo))
    p.append(cono('techo', (11.475, 4.0, -14.0), 3.0, 0.05, 1.5, rojo, 4, math.pi / 4))
    p.append(esfera('remate', (11.475, 4.85, -14.0), 0.18, amarillo, 1))

    # Escalera de 6 peldaños (x 6.25..8.95, z -14.8..-13.2).
    for i in range(6):
        x0 = 6.25 + i * 0.45
        alto = 0.35 * (i + 1)
        p.append(caja('escalon', (x0 + 0.225, alto / 2, -14.0), (0.45, alto, 1.6), madera if i % 2 else oscura))

    # Tobogán: rampa inclinada hacia el este (x 14..16.6) con bordes.
    def rampa(nombre, x0, y0, x1, y1, ancho, grosor, mat):
        dx, dy = x1 - x0, y1 - y0
        largo = math.hypot(dx, dy)
        nx, ny = -dy / largo, dx / largo
        z0, z1 = -14.4 - ancho / 2, -14.4 + ancho / 2
        puntos = []
        for z in (z0, z1):
            puntos.append((x0 - nx * grosor / 2, y0 - ny * grosor / 2, z))
            puntos.append((x1 - nx * grosor / 2, y1 - ny * grosor / 2, z))
            puntos.append((x1 + nx * grosor / 2, y1 + ny * grosor / 2, z))
            puntos.append((x0 + nx * grosor / 2, y0 + ny * grosor / 2, z))
        caras = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        malla = bpy.data.meshes.new(nombre)
        malla.from_pydata([b(pt) for pt in puntos], [], caras)
        malla.update()
        obj = bpy.data.objects.new(nombre, malla)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(mat)
        uv_mundo(obj, 0.5)
        return obj

    p.append(rampa('tobogan', 13.95, 2.06, 16.75, 0.35, 1.25, 0.12, amarillo))
    p.append(rampa('tobogan-borde-a', 13.95, 2.16, 16.75, 0.45, 1.35, 0.08, azul))
    p.append(caja('tobogan-apoyo', (15.8, 0.45, -14.4), (0.16, 0.9, 1.3), metal))
    return unir(p, 'PROP_Juegos')


def arbol_a():
    p = []
    p.append(cono('tronco', (0, 1.45, 0), 0.2, 0.4, 2.9, material('Tronco'), 10))
    blobs = [
        ((0.0, 3.5, 0.0), 1.45, 'Hojas'),
        ((1.05, 3.15, 0.35), 1.05, 'Hojas_Claro'),
        ((-0.95, 3.2, -0.3), 1.1, 'Hojas_Oscuro'),
        ((0.2, 4.45, 0.05), 1.2, 'Hojas_Claro'),
        ((-0.3, 3.35, 0.95), 0.95, 'Hojas'),
        ((0.2, 3.3, -1.0), 1.0, 'Hojas'),
    ]
    for (cx, cy, cz), r, mat in blobs:
        p.append(esfera('copa', (cx, cy, cz), r, material(mat), 2))
    return unir(p, 'PROP_ArbolA')


def arbol_b():
    p = []
    p.append(cono('tronco', (0, 1.2, 0), 0.19, 0.34, 2.4, material('Tronco'), 10))
    p.append(cono('copa-baja', (0, 2.5, 0), 1.55, 0.75, 1.95, material('Hojas_Oscuro'), 10))
    p.append(cono('copa-media', (0, 3.55, 0), 1.25, 0.55, 1.75, material('Hojas'), 10))
    p.append(cono('copa-alta', (0, 4.55, 0), 0.9, 0.05, 1.55, material('Hojas_Claro'), 10))
    return unir(p, 'PROP_ArbolB')


def banco():
    p = []
    madera = material('Madera')
    oscuro = material('Metal_Oscuro')
    for z in (-0.16, 0.0, 0.16):
        p.append(caja('tabla', (0, 0.47, z), (1.8, 0.06, 0.14), madera))
    for y in (0.68, 0.86):
        p.append(caja('respaldo', (0, y, -0.27), (1.8, 0.13, 0.06), madera))
    for lado in (-1, 1):
        x = lado * 0.76
        p.append(caja('pata', (x, 0.24, 0.02), (0.08, 0.48, 0.52), oscuro))
        p.append(caja('respaldo-poste', (x, 0.63, -0.27), (0.08, 0.55, 0.08), oscuro))
        p.append(caja('brazo', (x, 0.68, 0.0), (0.09, 0.07, 0.56), oscuro))
    return unir(p, 'PROP_Banco')


def farola():
    p = []
    oscuro = material('Metal_Oscuro')
    p.append(cilindro('base', (0, 0.13, 0), 0.17, 0.22, 0.26, oscuro, 8))
    p.append(cilindro('poste', (0, 1.75, 0), 0.065, 0.08, 3.05, oscuro, 8))
    p.append(caja('brazo', (0.16, 3.28, 0), (0.4, 0.08, 0.08), oscuro))
    p.append(caja('farol', (0.34, 3.1, 0), (0.3, 0.36, 0.3), material('Farol')))
    p.append(cono('tejadillo', (0.34, 3.38, 0), 0.26, 0.03, 0.22, oscuro, 4, math.pi / 4))
    return unir(p, 'PROP_Farola')


def buzon():
    p = []
    p.append(caja('poste', (0, 0.5, 0), (0.09, 1.0, 0.09), material('Madera_Oscura')))
    p.append(caja('buzon', (0, 1.12, 0.06), (0.44, 0.28, 0.62), material('Blanco')))
    p.append(caja('bandera', (0.24, 1.24, -0.12), (0.05, 0.24, 0.05), material('Plastico_Rojo')))
    return unir(p, 'PROP_Buzon')


def coche():
    p = []
    pintura = material('Coche_Pintura')
    p.append(caja('carroceria', (0, 0.58, 0), (4.5, 0.7, 1.9), pintura))
    p.append(caja('cabina', (-0.15, 1.1, 0), (2.35, 0.62, 1.68), pintura))
    # Cristales laterales, delantero y trasero
    for lado in (-1, 1):
        p.append(caja('cristal-lado', (-0.15, 1.13, lado * 0.855), (2.0, 0.42, 0.04), material('Cristal'), uv=False))
    p.append(caja('cristal-frente', (1.02, 1.1, 0), (0.05, 0.42, 1.5), material('Cristal'), rot_x=0.0, uv=False))
    p.append(caja('cristal-detras', (-1.32, 1.1, 0), (0.05, 0.42, 1.5), material('Cristal'), uv=False))
    for x in (-1.45, 1.45):
        for lado in (-1, 1):
            p.append(cilindro('rueda', (x, 0.37, lado * 0.9), 0.37, 0.37, 0.28, material('Neumatico'), 12,
                              rot=(math.pi / 2, 0, 0)))
    p.append(caja('parachoques-d', (2.3, 0.5, 0), (0.16, 0.2, 1.82), material('Metal_Claro')))
    p.append(caja('parachoques-t', (-2.3, 0.5, 0), (0.16, 0.2, 1.82), material('Metal_Claro')))
    for lado in (-1, 1):
        p.append(caja('faro', (2.27, 0.72, lado * 0.62), (0.06, 0.16, 0.32), material('Farol')))
        p.append(caja('piloto', (-2.27, 0.72, lado * 0.62), (0.06, 0.16, 0.32), material('Plastico_Rojo')))
    return unir(p, 'PROP_Coche')


def arbusto():
    p = []
    p.append(esfera('bola-a', (0, 0.5, 0), 0.62, material('Hojas'), 2, (1.0, 1.0, 1.0)))
    p.append(esfera('bola-b', (0.48, 0.42, 0.2), 0.46, material('Hojas_Claro'), 2))
    p.append(esfera('bola-c', (-0.42, 0.44, -0.16), 0.5, material('Hojas_Oscuro'), 2))
    return unir(p, 'PROP_Arbusto')


# --- Construcción de plantillas --------------------------------------------
plantillas = [
    casa_grande(),
    casa_pequena(),
    fuente(),
    gazebo(),
    juegos(),
    arbol_a(),
    arbol_b(),
    banco(),
    farola(),
    buzon(),
    coche(),
    arbusto(),
]

# Todas las plantillas tienen origen en el suelo y quedan como objetos raíz.
for obj in plantillas:
    obj.location = (0, 0, 0)
    obj.rotation_euler = (0, 0, 0)

os.makedirs(SALIDA, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = plantillas[0]
bpy.ops.export_scene.gltf(
    filepath=ARCHIVO,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='EXPORT',
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_extras=False,
)

print(f'Vecindario exportado: {ARCHIVO} ({os.path.getsize(ARCHIVO)} bytes)')
for obj in plantillas:
    print(f'  {obj.name}: {len(obj.data.polygons)} caras, {len(obj.data.materials)} materiales')
