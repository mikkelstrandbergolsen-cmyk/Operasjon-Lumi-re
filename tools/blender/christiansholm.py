"""Christiansholm festning bygget i Blender og eksportert til assets/landmarks/christiansholm.glb.
Kjør fra prosjektmappa:  blender --background --factory-startup --python tools/blender/christiansholm.py

Koordinater som i spillet (meter, x øst, z sør, origo ved Torvet). Modellen plasseres i (0, GROUND, 0), og y er høyde over bakken.

Kilder og antakelser:
- Omriss: OSM way 172698773 (building=civic, 2 etasjer, stein, pyramideformet tegltak). Sirkeltilpasning: diameter cirka 36 m.
  Mikkel: rundt tårn cirka 35 m bredt. Det stemmer.
- Høyde på ytterveggen: 7,6 m (OSM-regelen i tools/city.py: 2 etasjer × 3,2 + 1,2). MÅ VERIFISERES.
- Indre tårn: cirka 6 m høyere enn ytterveggen (Mikkel), altså 13,6 m. Diameteren 14 m: MÅ VERIFISERES.
- Takform: tegltak, slakt over ringen og pyramide/kjegle på tårnet (OSM: roof:shape=pyramidal, roof:material=roof_tiles).
  Takhøyder og vinkler: MÅ VERIFISERES.
- Skyteskår: 16 rundt ytterveggen. Antall og plassering: MÅ VERIFISERES.
- Inngangsbygget mot nordvest: utstikkeren i OSM-omrisset, høyde 4,5 m. MÅ VERIFISERES.
- Ytre mur: OSM way 172698770 (barrier=retaining_wall, historic=fort), med åpning ved porten (OSM-node barrier=gate).
  Høyde over bakken 0,9 m: MÅ VERIFISERES.
- Fire kanoner: OSM-noder historic=cannon. Utforming: enkel og generisk.
- Farger: lys stein og rødbrunt tegl. MÅ VERIFISERES.
"""
import bpy, bmesh, math, os
from mathutils import Vector

OUT = os.path.join(os.getcwd(), 'assets', 'landmarks', 'christiansholm.glb')
H_WALL, H_TOWER, R_TOWER = 7.6, 13.6, 7.0

RING = [(401.26, 233.31), (401.67, 228.56), (400.91, 223.8), (398.79, 219.49), (395.74, 215.73), (391.74, 212.97), (387.22, 211.42), (382.46, 211.09),
        (373.41, 213.85), (369.65, 217.06), (366.89, 220.82), (365.25, 225.35), (364.83, 230.33), (365.72, 234.86), (367.65, 239.17), (370.83, 242.93),
        (374.7, 245.58), (379.17, 247.24), (384.04, 247.69), (388.8, 246.8), (393.15, 244.81), (396.79, 241.83), (399.61, 237.84)]
ENTRY = [(377.52, 211.97), (375.94, 207.22), (370.53, 208.98), (373.41, 213.85)]
WALL = [(361.25, 208.85), (361.67, 216.32), (348.28, 230.45), (355.61, 251.66), (375.86, 255.72), (391.82, 277.64), (422.31, 270.66), (429.99, 249.38),
        (415.52, 244.97), (402.63, 226.72), (400.07, 220.4), (396.38, 215.3), (391.89, 212.56), (387.95, 211.0), (390.87, 199.1), (381.94, 201.86), (361.25, 208.85)]
GATE = (354.0, 225.0)
CANNONS = [(395, 273), (401, 272), (410, 270), (420, 265)]

# sirkeltilpasning (minste kvadrater, Kåsa): x² + z² + D x + E z + F = 0
import itertools
sx = sum(p[0] for p in RING); sz = sum(p[1] for p in RING); n = len(RING)
mx, mz = sx / n, sz / n
uu = [(p[0] - mx, p[1] - mz) for p in RING]
Suu = sum(u * u for u, v in uu); Svv = sum(v * v for u, v in uu); Suv = sum(u * v for u, v in uu)
Suuu = sum(u ** 3 for u, v in uu); Svvv = sum(v ** 3 for u, v in uu); Suvv = sum(u * v * v for u, v in uu); Svuu = sum(v * u * u for u, v in uu)
b1, b2 = (Suuu + Suvv) / 2, (Svvv + Svuu) / 2; det = Suu * Svv - Suv * Suv
uc, vc = (b1 * Svv - b2 * Suv) / det, (b2 * Suu - b1 * Suv) / det
CX, CZ = mx + uc, mz + vc; R = math.sqrt(uc * uc + vc * vc + (Suu + Svv) / n)
print('SIRKEL', round(CX, 2), round(CZ, 2), 'r', round(R, 2))

def g2b(x, z, y=0.0): return Vector((x, -z, y))
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, hexcol, rough=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True
    c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5))
    c = tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; return m
M_STONE = mat('stein', '#d3cdc1'); M_TRIM = mat('stein_kant', '#a8a196'); M_ROOF = mat('tegl', '#8c4a34'); M_DARK = mat('apning', '#1d1f22')
M_IRON = mat('jern', '#2a2b2d'); M_WOOD = mat('tre', '#5a3e2a'); M_WALL = mat('mur', '#9d978c')

def link(bm, name, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def ring_solid(r0, r1, y0, y1, name, m, seg=64, cap=True):
    """kjegle/sylinder rundt festningens sentrum, fra radius r0 ved y0 til r1 ved y1"""
    bm = bmesh.new()
    if r1 < 0.01: bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=0, depth=y1 - y0)
    else: bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r0, radius2=r1, depth=y1 - y0)
    bmesh.ops.translate(bm, verts=bm.verts, vec=g2b(CX, CZ, (y0 + y1) / 2)); return link(bm, name, m)
def prism(pts, y0, y1, name, m):
    bm = bmesh.new(); lo = [bm.verts.new(g2b(x, z, y0)) for x, z in pts]; hi = [bm.verts.new(g2b(x, z, y1)) for x, z in pts]
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm.faces.new(hi); bm.faces.new(list(reversed(lo))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return link(bm, name, m)
def box(cx, cz, ang, w, d, y0, y1, name, m):
    """boks med senter (cx, cz), bredde w langs retningen ang (radianer i x-z-planet) og dybde d"""
    ux, uz = math.cos(ang), math.sin(ang); nx, nz = -uz, ux
    pts = [(cx + ux * w / 2 + nx * d / 2, cz + uz * w / 2 + nz * d / 2), (cx - ux * w / 2 + nx * d / 2, cz - uz * w / 2 + nz * d / 2),
           (cx - ux * w / 2 - nx * d / 2, cz - uz * w / 2 - nz * d / 2), (cx + ux * w / 2 - nx * d / 2, cz + uz * w / 2 - nz * d / 2)]
    return prism(pts, y0, y1, name, m)

# --- hovedbygget ---
ring_solid(R, R, -0.3, H_WALL, 'yttervegg', M_STONE)
ring_solid(R + 0.35, R + 0.35, H_WALL, H_WALL + 0.45, 'gesims', M_TRIM)
ring_solid(R + 0.5, R_TOWER - 0.2, H_WALL + 0.45, H_WALL + 2.2, 'ringtak', M_ROOF, cap=False)
ring_solid(R_TOWER, R_TOWER, H_WALL, H_TOWER, 'taarn', M_STONE)
ring_solid(R_TOWER + 0.3, R_TOWER + 0.3, H_TOWER, H_TOWER + 0.4, 'taarn_gesims', M_TRIM)
ring_solid(R_TOWER + 0.6, 0, H_TOWER + 0.4, H_TOWER + 4.4, 'taarntak', M_ROOF, seg=48)
ring_solid(0.25, 0.25, H_TOWER + 4.2, H_TOWER + 5.3, 'spir', M_IRON, seg=12)
# skyteskår i ytterveggen (hopper over sektoren mot inngangen i nordvest)
a_entry = math.atan2(sum(p[1] for p in ENTRY) / 4 - CZ, sum(p[0] for p in ENTRY) / 4 - CX)
for k in range(16):
    a = k / 16 * 2 * math.pi
    if abs(math.atan2(math.sin(a - a_entry), math.cos(a - a_entry))) < 0.35: continue
    x, z = CX + math.cos(a) * (R + 0.02), CZ + math.sin(a) * (R + 0.02)
    box(x, z, a + math.pi / 2, 1.2, 0.3, 3.0, 4.1, f'skar_{k}', M_DARK)
for k in range(8):   # små vinduer i tårnet
    a = (k + 0.5) / 8 * 2 * math.pi; x, z = CX + math.cos(a) * (R_TOWER + 0.02), CZ + math.sin(a) * (R_TOWER + 0.02)
    box(x, z, a + math.pi / 2, 0.9, 0.3, H_WALL + 2.8, H_WALL + 4.2, f'taarnvindu_{k}', M_DARK)
# inngangsbygget
prism(ENTRY, -0.3, 4.5, 'inngang', M_STONE); prism(ENTRY, 4.5, 4.85, 'inngang_kant', M_TRIM)
dx, dz = (ENTRY[1][0] + ENTRY[2][0]) / 2, (ENTRY[1][1] + ENTRY[2][1]) / 2; da = math.atan2(ENTRY[2][1] - ENTRY[1][1], ENTRY[2][0] - ENTRY[1][0])
box(dx, dz, da, 1.6, 0.35, 0, 2.6, 'dor', M_WOOD)

# --- ytre mur med åpning ved porten ---
def near_gate(a, b):
    ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); t = max(0, min(1, ((GATE[0] - ax) * (bx - ax) + (GATE[1] - az) * (bz - az)) / (L * L)))
    return math.hypot(ax + (bx - ax) * t - GATE[0], az + (bz - az) * t - GATE[1]) < 3, t, L
for i in range(len(WALL) - 1):
    a, b = WALL[i], WALL[i + 1]; ng, t, L = near_gate(a, b); ang = math.atan2(b[1] - a[1], b[0] - a[0])
    spans = [(0, 1)] if not ng else [(0, max(0, t - 2.2 / L)), (min(1, t + 2.2 / L), 1)]
    for s0, s1 in spans:
        if (s1 - s0) * L < 0.5: continue
        x0, z0 = a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0; x1, z1 = a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1
        box((x0 + x1) / 2, (z0 + z1) / 2, ang, math.hypot(x1 - x0, z1 - z0) + 0.9, 0.9, -2.5, 0.9, f'mur_{i}_{s0:.2f}', M_WALL)
        box((x0 + x1) / 2, (z0 + z1) / 2, ang, math.hypot(x1 - x0, z1 - z0) + 1.0, 1.05, 0.9, 1.05, f'murkant_{i}_{s0:.2f}', M_TRIM)

# --- kanoner, rettet utover fra festningen ---
for i, (x, z) in enumerate(CANNONS):
    a = math.atan2(z - CZ, x - CX)
    box(x, z, a, 1.6, 0.9, 0, 0.55, f'lavett_{i}', M_WOOD)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.2, radius2=0.15, depth=2.6)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=Vector((0, 0, 0)), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'Y'))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=Vector((0, 0, 0)), matrix=__import__('mathutils').Matrix.Rotation(-a, 3, 'Z'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=g2b(x + math.cos(a) * 0.4, z + math.sin(a) * 0.4, 0.8)); link(bm, f'kanon_{i}', M_IRON)

# slå sammen per materiale
for m in list(bpy.data.materials):
    objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials[0] == m]
    if not objs: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = 'christiansholm_' + m.name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_normals=True, export_texcoords=False, export_materials='EXPORT')
print('LAGRET', OUT, os.path.getsize(OUT), 'byte')
