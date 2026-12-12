"""Kilden teater- og konserthus (Odderøya) bygget i Blender og eksportert til assets/landmarks/kilden.glb.
Kjør fra prosjektmappa:  blender --background --factory-startup --python tools/blender/kilden.py

Koordinater som i spillet (meter, x øst, z sør, origo ved Torvet). Modellen plasseres i (0, GROUND, 0).

Kilder:
- Omriss: OSM way 273362400 (building=civic, building:levels=8, name=Kilden). Vestsiden (93 m) vender rett mot vannet (sjekket mot landrasteret).
- ALA Architects med SMS Arkitekter, åpnet januar 2012, 16 500 m² (kilden.com).
- Bølgeveggen er kledd i lokal eik med kileformede bord og bryter gjennom glassfasaden mot sjøen. Støttearealene har svarte industrifasader (kilden.com).
- Eikeveggen henger i en cirka 100 m lang stålkonstruksjon med 40 m utkrager, og eikeflaten er cirka 4000 m² (designboom).
  Bordene er 21 mm tykke og 3 m lange (Architect Magazine).

Antakelser (MÅ VERIFISERES):
- Høyde 26,8 m (OSM-regelen i tools/city.py for 8 etasjer).
- Bølgens form: en buet eikeflate fra takkanten ut over kaia, med fri underkant 4–14 m utenfor glasset. Nordenden går nesten ned til bakken, og sørenden står cirka 14 m høyt.
- Foajéen er 9 m dyp (glass), og resten er svart volum. Takfarge og farger generelt.
"""
import bpy, bmesh, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pbr import tex_mat, uv_box
from mathutils import Vector

OUT = os.path.join(os.getcwd(), 'assets', 'landmarks', 'kilden.glb')
H = 26.8
POLY = [(20.8, 739.41), (-41.86, 752.71), (-44.3, 753.23), (-24.91, 843.79), (44.36, 829.19), (26.44, 745.27)]
A, B = (-44.3, 753.23), (-24.91, 843.79)          # vestkanten mot sjøen, nord -> sør
L = math.hypot(B[0] - A[0], B[1] - A[1]); EU = ((B[0] - A[0]) / L, (B[1] - A[1]) / L)
NW = (EU[1], -EU[0])                               # normal ut mot vannet (vest)
if NW[0] > 0: NW = (-NW[0], -NW[1])
FOY = 9.0

def g2b(x, z, y=0.0): return Vector((x, -z, y))
if bpy.app.background: bpy.ops.wm.read_homefile(use_empty=True)
else:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
def mat(name, hexcol, rough=0.85):
    m = bpy.data.materials.new(name); m.use_nodes = True
    c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5))
    c = tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; return m
# Poly Haven: corrugated_iron_02 (mørknet) til den svarte fasaden
M_BLACK = tex_mat('svartmetall', 'svartmetall_farge.jpg', 'svartmetall_normal.jpg', rough=0.55, metal=0.3); M_ROOF = mat('tak', '#2d2f33'); M_GLASS = mat('glass', '#33424f', 0.2)
M_OAK = tex_mat('eik', 'eik_farge.jpg', 'eik_normal.jpg', rough=0.7); M_TRIM = mat('kant', '#3a3c40')   # eik: Poly Haven oak_wood_planks

def link(bm, name, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def prism(pts, y0, y1, name, m, top_m=None):
    bm = bmesh.new(); lo = [bm.verts.new(g2b(x, z, y0)) for x, z in pts]; hi = [bm.verts.new(g2b(x, z, y1)) for x, z in pts]
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm.faces.new(hi); bm.faces.new(list(reversed(lo))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return link(bm, name, m)
def shift(p, d): return (p[0] - NW[0] * d, p[1] - NW[1] * d)   # flytt innover (bort fra vannet)

# --- svart hovedvolum: omrisset uten foajéstripa langs vestkanten ---
core = [POLY[0], POLY[1], shift(A, FOY), shift(B, FOY), POLY[4], POLY[5]]
prism(core, -0.3, H, 'hovedvolum', M_BLACK)
prism([(x, z) for x, z in core], H, H + 0.6, 'takkant', M_TRIM)
# foajé: glassboks mellom vestkanten og hovedvolumet, litt lavere tak
foy = [A, B, shift(B, FOY), shift(A, FOY)]
prism(foy, -0.3, H - 0.4, 'foaje', M_GLASS)
# glassprosser (mørke loddrette lister) langs vestkanten
for k in range(1, int(L / 3)):
    s = k / int(L / 3); x, z = A[0] + EU[0] * L * s + NW[0] * 0.05, A[1] + EU[1] * L * s + NW[1] * 0.05
    p = [(x - EU[0] * 0.08, z - EU[1] * 0.08), (x + EU[0] * 0.08, z + EU[1] * 0.08), (x + EU[0] * 0.08 + NW[0] * 0.2, z + EU[1] * 0.08 + NW[1] * 0.2), (x - EU[0] * 0.08 + NW[0] * 0.2, z - EU[1] * 0.08 + NW[1] * 0.2)]
    prism(p, 0, H - 0.4, f'pross_{k}', M_TRIM)

# --- eikebølgen ---
NS, NT = 64, 16
def dmax(s): return 4 + 10 * math.sin(math.pi * s * 0.8)      # hvor langt underkanten stikker ut fra glasset
def ybot(s): return 1.2 + 13 * s ** 1.25                       # underkantens høyde (nordenden nesten ved bakken)
def pt(s, t):
    out = dmax(s) * math.sin(math.pi * t / 2)
    y = H + 0.6 - (H + 0.6 - ybot(s)) * t ** 1.6
    x, z = A[0] + EU[0] * L * s + NW[0] * out, A[1] + EU[1] * L * s + NW[1] * out
    return x, z, y
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); V = {}
arc = [0.0]
for j in range(1, NT + 1):   # buelengde langs profilen (midt i veggen) for jevne bord
    x0, z0, y0 = pt(0.5, (j - 1) / NT); x1, z1, y1 = pt(0.5, j / NT); arc.append(arc[-1] + math.dist((x0, z0, y0), (x1, z1, y1)))
for i in range(NS + 1):
    for j in range(NT + 1):
        x, z, y = pt(i / NS, j / NT); V[i, j] = bm.verts.new(g2b(x, z, y))
for i in range(NS):
    for j in range(NT):
        f = bm.faces.new((V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]))
        for lp, (a, b) in zip(f.loops, [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]):
            lp[uv].uv = (arc[b] / 3.6, a / NS * L / 1.2)   # teksturen dekker 1,2 m; bordene går langs profilen og strekkes 3x i lengderetningen mot synlig gjentakelse
link(bm, 'eikebolge', M_OAK)
# tynn kant langs underkanten (leppa) så flaten får tykkelse
bm = bmesh.new(); lo, hi = [], []
for i in range(NS + 1):
    x, z, y = pt(i / NS, 1.0); lo.append(bm.verts.new(g2b(x, z, y - 0.35))); hi.append(bm.verts.new(g2b(x, z, y)))
for i in range(NS): bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
link(bm, 'eikekant', M_TRIM)

for o in bpy.data.objects:
    if o.type == 'MESH' and o.data.materials[0] == M_BLACK: uv_box(o, 4.0)   # profilerte plater, 4 m per rute
for m in list(bpy.data.materials):
    objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials[0] == m]
    if not objs: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = 'kilden_' + m.name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG')
print('LAGRET', OUT, os.path.getsize(OUT), 'byte')
