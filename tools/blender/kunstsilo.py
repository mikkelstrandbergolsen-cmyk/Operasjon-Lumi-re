"""Kunstsilo (Silokaia) bygget i Blender og eksportert til assets/landmarks/kunstsilo.glb.
Kjør fra prosjektmappa:  blender --background --factory-startup --python tools/blender/kunstsilo.py

Koordinater: samme som spillet (meter, x øst, z sør, origo ved Torvet). Blender bruker z opp, så spillets z blir Blender -y.
glTF-eksporten (+Y opp) gjør det tilbake til spillets aksene, slik at modellen plasseres i (0, GROUND, 0) uten rotasjon.

Kilder og antakelser:
- Omriss: OSM way 109879084 (building=civic, building:levels=8) og building:part 938171722 (10 × 51 m midtbånd).
- 30 sylindriske siloer, ca. 37–38 m høye: oppgitt av Mikkel. Brukt: 37,5 m.
- Plasseringen 3 rader × 10 i vestre bånd + midtbåndet (20,6 × 50,8 m): MÅ VERIFISERES mot foto/tegning.
- Det østre, lavere bygget: høyde fra OSM-regelen i tools/city.py (8 etasjer × 3,2 + 1,2 = 26,8 m). MÅ VERIFISERES.
- Farger: lys betong. MÅ VERIFISERES.
"""
import bpy, bmesh, math, os
from mathutils import Vector

OUT = os.path.join(os.getcwd(), 'assets', 'landmarks', 'kunstsilo.glb')
H_SILO, H_EAST = 37.5, 26.8

# langakse (u) og tverrakse (n) for bygget, regnet ut fra OSM-punktene
A, B = (4.9, 865.01), (15.16, 914.85)
L = math.hypot(B[0] - A[0], B[1] - A[1]); U = ((B[0] - A[0]) / L, (B[1] - A[1]) / L); N = (U[1], -U[0])
def g2b(x, z, y=0.0): return Vector((x, -z, y))           # spillkoordinat -> Blender
def un(u, n): return (U[0] * u + N[0] * n, U[1] * u + N[1] * n)  # (u, n) -> (x, z)

bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, hexcol, rough=0.85):
    m = bpy.data.materials.new(name); m.use_nodes = True
    c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5))
    c = tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)
    bsdf = m.node_tree.nodes['Principled BSDF']; bsdf.inputs['Base Color'].default_value = c; bsdf.inputs['Roughness'].default_value = rough
    return m
M_CON = mat('betong', '#dcd8cf'); M_RIM = mat('betong_kant', '#bdb8ad'); M_GLASS = mat('glass', '#2a3440', 0.25)

def obj_from_bm(bm, name, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def prism(pts, y0, y1, name, m):
    """loddrett prisme over et polygon i spillkoordinater"""
    bm = bmesh.new(); lo = [bm.verts.new(g2b(x, z, y0)) for x, z in pts]; hi = [bm.verts.new(g2b(x, z, y1)) for x, z in pts]
    n = len(pts)
    for i in range(n): j = (i + 1) % n; bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm.faces.new(hi); bm.faces.new(list(reversed(lo)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return obj_from_bm(bm, name, m)

# --- siloene: 3 rader × 10 sylindre ---
u0, u1 = 848.3, 899.1          # langs bygget
n0, n1 = -180.2, -159.6        # vestre bånd + midtbåndet
pu, pn = (u1 - u0) / 10, (n1 - n0) / 3
R = min(pu, pn) / 2 - 0.05
silos = []
for i in range(10):
    for k in range(3):
        cx, cz = un(u0 + pu * (i + 0.5), n0 + pn * (k + 0.5))
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=R, radius2=R, depth=H_SILO)
        bmesh.ops.translate(bm, verts=bm.verts, vec=g2b(cx, cz, H_SILO / 2))
        silos.append(obj_from_bm(bm, f'silo_{i}_{k}', M_CON))
# kjerne mellom radene (fyller mellomrommene), litt innrykket så sylinderformen synes på fasaden
# kjernen går gjennom sylindrenes midtpunkter, så halve sylinderen står fram på alle fire sider
cu, cn = pu / 2, pn / 2
core = [un(u0 + cu, n0 + cn), un(u1 - cu, n0 + cn), un(u1 - cu, n1 - cn), un(u0 + cu, n1 - cn)]
prism(core, 0, H_SILO - 0.3, 'silo_kjerne', M_CON)
# kant på toppen
rim = [un(u0 + cu - 0.4, n0 + cn - 0.4), un(u1 - cu + 0.4, n0 + cn - 0.4), un(u1 - cu + 0.4, n1 - cn + 0.4), un(u0 + cu - 0.4, n1 - cn + 0.4)]  # takkant over kjernen
prism(rim, H_SILO, H_SILO + 0.8, 'silo_topp', M_RIM)

# --- østre bygg (lavere), omriss fra OSM ---
east = [(21.53, 897.4), (37.88, 894.02), (28.23, 847.89), (12.44, 851.14), (14.25, 859.82), (14.79, 863.01)]
prism(east, 0, H_EAST, 'ost_bygg', M_CON)
prism([(x, z) for x, z in east], H_EAST, H_EAST + 0.7, 'ost_topp', M_RIM)  # enkel takkant (samme omriss)
# vindusbånd på langsiden mot øst (fra (37.88,894.02) til (28.23,847.89)), ett per etasje over sokkelen
ax, az, bx, bz = 37.88, 894.02, 28.23, 847.89
el = math.hypot(bx - ax, bz - az); ex, ez = (bx - ax) / el, (bz - az) / el; ox, oz = -ez * 0.12, ex * 0.12   # utover
for f in range(1, 8):
    y = 1.2 + f * 3.2
    p = [(ax + ex * 2 + ox, az + ez * 2 + oz), (bx - ex * 2 + ox, bz - ez * 2 + oz), (bx - ex * 2 - ox, bz - ez * 2 - oz), (ax + ex * 2 - ox, az + ez * 2 - oz)]
    prism(p, y, y + 1.5, f'vindu_{f}', M_GLASS)

# slå sammen per materiale for få tegnekall
for m in (M_CON, M_RIM, M_GLASS):
    objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials[0] == m]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = 'kunstsilo_' + m.name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_normals=True,
                          export_texcoords=False, export_materials='EXPORT', use_selection=False)
print('LAGRET', OUT, os.path.getsize(OUT), 'byte')
