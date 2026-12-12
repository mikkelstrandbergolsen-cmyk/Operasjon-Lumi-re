"""Kristiansand domkirke bygget i Blender og eksportert til assets/landmarks/domkirken.glb.
Kjør fra prosjektmappa:  blender --background --factory-startup --python tools/blender/domkirken.py

Koordinater som i spillet (meter, x øst, z sør, origo ved Torvet). Modellen plasseres i (0, GROUND, 0).
Kirken bygges i et lokalt system: u langs skipet (østover mot Torvet), v på tvers (sørover) og origo i tårnets midtpunkt.

Kilder:
- Fakta: snl.no og lokalhistoriewiki.no ("Kristiansand domkirke"), Wikipedia ("Kristiansand Cathedral": "The gray, brick church").
  - Nygotisk korskirke fra 1885 av Henrik Thrap-Meyer, 700 000 teglstein.
  - 70 m lang, 39 m bred, tårnet 70 m.
  - Alteret i vest, tårn og hovedinngang i øst mot Torvet, korsarmene nær koret.
- Plan og høyder fra OSM-delene i data/city.json (building:part):
  - skip 26 × 23 m, h 19; korsarm 14 × 39 m, h 19; kor 16 × 14 m, h 19; apsis h 10;
  - fire runde trappetårn h 19 i hjørnene ved korsarmen;
  - forhall 7 × 22,5 m, h 16; tårn 8–9,5 m i kvadrat;
  - tårnmuren opp til 38 m, som stemmer med OPPDRAG_RUNDE3 (kote 38 før spiret).

Antakelser (MÅ VERIFISERES):
- Fargetoner på tegl, skifer og kobber.
- Antall og form på vinduer, rosevinduer i korsarmgavlene, klokkestubåpninger.
- De fire småspirene ved spirfoten og våpenhuset foran tårnet.
"""
import bpy, bmesh, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pbr import tex_mat
from mathutils import Vector

OUT = os.path.join(os.getcwd(), 'assets', 'landmarks', 'domkirken.glb')
O = (-113.25, 16.15)                                   # tårnets midtpunkt i spillet
d = (26.0, -0.95); n = math.hypot(*d); AX = (d[0] / n, d[1] / n); VX = (-AX[1], AX[0])

def g(u, v, y): return Vector((O[0] + AX[0] * u + VX[0] * v, -(O[1] + AX[1] * u + VX[1] * v), y))
if bpy.app.background: bpy.ops.wm.read_homefile(use_empty=True)
else:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
def mat(name, hexcol, rough=0.85):
    m = bpy.data.materials.new(name); m.use_nodes = True
    c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5))
    c = tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; return m
# Poly Haven (CC0, se docs/CREDITS.md), farget om i Blender til tonene under og skalert ned til 512 px:
# tegl = brick_wall_08 (#8e8f8b), skifer = roof_slates_03, stein = sandstone_blocks_08 (lys grå), kobber = metal_plate_02 (irret grønn)
TEGL = tex_mat('tegl', 'tegl_farge.jpg', 'tegl_normal.jpg', rough=0.9); SKIFER = tex_mat('skifer', 'skifer_farge.jpg', 'skifer_normal.jpg', rough=0.6)
STEIN = tex_mat('stein', 'stein_farge.jpg', 'stein_normal.jpg', rough=0.85); KOBBER = tex_mat('kobber', 'kobber_farge.jpg', rough=0.5, metal=0.2)
TILE = {'tegl': 1.9, 'skifer': 3.0, 'stein': 3.0, 'kobber': 2.0}   # meter per teksturrute
VINDU = mat('glassmaleri', '#2a3140', 0.3); DOR = mat('dor', '#3b2a20'); GULL = mat('gull', '#c9a227', 0.3)
BM = {}
def bm_of(m):
    if m.name not in BM: BM[m.name] = (bmesh.new(), m)
    return BM[m.name][0]

def solid(m, rings):
    """Lukket prisme/kropp: rings = liste av like lange punktlister (u, v, y), nederst først."""
    bm = bm_of(m); R = [[bm.verts.new(g(*p)) for p in r] for r in rings]; k = len(rings[0]); fs = []
    for a, b in zip(R, R[1:]):
        for i in range(k): j = (i + 1) % k; fs.append(bm.faces.new((a[i], a[j], b[j], b[i])))
    fs.append(bm.faces.new(list(reversed(R[0])))); fs.append(bm.faces.new(R[-1]))
    c = sum((v.co for r in R for v in r), Vector()) / (k * len(R))
    for f in fs:
        f.normal_update()
        if f.normal.dot(f.calc_center_median() - c) < 0: f.normal_flip()
def poly_prism(m, pts, y0, y1): solid(m, [[(u, v, y0) for u, v in pts], [(u, v, y1) for u, v in pts]])
def box(m, u0, u1, v0, v1, y0, y1): poly_prism(m, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y0, y1)
def flat(m, pts, out):
    """Flat flate (vindu, dør) med normal ut langs out (u, v)."""
    bm = bm_of(m); f = bm.faces.new([bm.verts.new(g(*p)) for p in pts]); f.normal_update()
    o = g(out[0], out[1], 0) - g(0, 0, 0)
    if f.normal.dot(o) < 0: f.normal_flip()
def pyramid(m, cu, cv, r, y0, y1, sides=4, rot=math.pi / 4):
    bm = bm_of(m); base = [bm.verts.new(g(cu + r * math.cos(rot + i * 2 * math.pi / sides), cv + r * math.sin(rot + i * 2 * math.pi / sides), y0)) for i in range(sides)]
    top = bm.verts.new(g(cu, cv, y1)); c = g(cu, cv, (y0 + y1) / 2)
    for i in range(sides):
        f = bm.faces.new((base[i], base[(i + 1) % sides], top)); f.normal_update()
        if f.normal.dot(f.calc_center_median() - c) < 0: f.normal_flip()
def cyl(m, cu, cv, r, y0, y1, seg=12): poly_prism(m, [(cu + r * math.cos(i * 2 * math.pi / seg), cv + r * math.sin(i * 2 * math.pi / seg)) for i in range(seg)], y0, y1)

def wing(axis, s0, s1, c, hw, eave, ridge, o=0.6):
    """Kirkefløy med teglvegger, gavler og skifertak. axis 'u': mønet går langs u; 'v': langs v."""
    P = (lambda s, a: (s, c + a)) if axis == 'u' else (lambda s, a: (c + a, s))
    prof = [(-hw, 0), (hw, 0), (hw, eave), (0, ridge), (-hw, eave)]
    solid(TEGL, [[(*P(s0, a), y) for a, y in prof], [(*P(s1, a), y) for a, y in prof]])
    t, k = 0.35, (ridge - eave) / hw
    for sg in (1, -1):   # to takflater med tykkelse
        q = [(sg * (hw + o), eave - o * k), (0, ridge + 0.12), (0, ridge + 0.12 - t), (sg * (hw + o), eave - o * k - t)]
        solid(SKIFER, [[(*P(s0 - o * 0.5, a), y) for a, y in q], [(*P(s1 + o * 0.5, a), y) for a, y in q]])
    box(STEIN, *(sorted((s0, s1)) if axis == 'u' else (c - 0.2, c + 0.2)), *((c - 0.2, c + 0.2) if axis == 'u' else sorted((s0, s1))), ridge + 0.05, ridge + 0.3)

def lancet(cu, cv, out, w, y0, y1, frame=True):
    """Spissbuevindu på en vegg. cu, cv: punkt på veggflaten; out: utoverpekende enhetsvektor (u, v)."""
    tu, tv = -out[1], out[0]; e = 0.06
    def P(a, y, dd=e): return (cu + tu * a + out[0] * dd, cv + tv * a + out[1] * dd, y)
    sh = y1 - w * 0.8
    pts = [P(-w / 2, y0), P(w / 2, y0), P(w / 2, sh), P(w * 0.3, sh + (y1 - sh) * 0.62), P(0, y1), P(-w * 0.3, sh + (y1 - sh) * 0.62), P(-w / 2, sh)]
    flat(VINDU, [(p[0], p[1], p[2]) for p in pts], out)
    if frame:   # steinomramming: litt større spissbue rett bak glasset, og sålbenk
        W, d2 = w + 0.5, 0.03
        fr = [P(-W / 2, y0 - 0.25, d2), P(W / 2, y0 - 0.25, d2), P(W / 2, sh), P(W * 0.3, sh + (y1 + 0.35 - sh) * 0.62, d2), P(0, y1 + 0.35, d2), P(-W * 0.3, sh + (y1 + 0.35 - sh) * 0.62, d2), P(-W / 2, sh, d2)]
        flat(STEIN, fr, out)
def rose(cu, cv, out, r, y):
    tu, tv = -out[1], out[0]
    for rr, m, dd in ((r + 0.35, STEIN, 0.03), (r, VINDU, 0.06)):
        flat(m, [(cu + tu * rr * math.cos(a) + out[0] * dd, cv + tv * rr * math.cos(a) + out[1] * dd, y + rr * math.sin(a)) for a in (i * 2 * math.pi / 20 for i in range(20))], out)

# ---------------- hoveddeler (mål fra OSM-delene) ----------------
NAVE_U0, NAVE_U1, NHW = -24.4, -5.9, 11.5
TR_U0, TR_U1, THW = -38.8, -24.4, 19.6
CH_U0, CHW = -47.4, 7.2
EAVE, RIDGE = 10.0, 19.0
wing('u', NAVE_U0, NAVE_U1, 0, NHW, EAVE, RIDGE)                    # skip
wing('v', -THW, THW, (TR_U0 + TR_U1) / 2, (TR_U1 - TR_U0) / 2, EAVE, RIDGE)   # korsarmer
wing('u', CH_U0, TR_U0, 0, CHW, EAVE, RIDGE)                       # kor
wing('v', -11.4, 11.4, -2.35, 3.55, 11.0, 16.0)                    # forhall på begge sider av tårnet
# apsis: halv åttekant med valmet tak opp mot kormønet
AP = [(CH_U0, CHW * 0.88), (-51.0, 5.0), (-53.6, 1.8), (-53.6, -1.8), (-51.0, -5.0), (CH_U0, -CHW * 0.88)]
poly_prism(TEGL, AP, 0, EAVE)
bm = bm_of(SKIFER); apex = bm.verts.new(g(CH_U0, 0, RIDGE - 0.4))
ring = [bm.verts.new(g(u + (u - CH_U0) * 0.08, v * 1.08, EAVE - 0.4)) for u, v in AP]
for i in range(len(ring) - 1):
    f = bm.faces.new((ring[i], ring[i + 1], apex)); f.normal_update()
    if f.normal.dot(f.calc_center_median() - g(CH_U0 - 2, 0, EAVE)) < 0: f.normal_flip()
# sokkel i lys stein rundt hele kirken
for u0, u1, hw in ((NAVE_U0, NAVE_U1, NHW), (CH_U0, TR_U0, CHW)): box(STEIN, u0, u1, -hw - 0.15, hw + 0.15, 0, 0.9)
box(STEIN, TR_U0 - 0.15, TR_U1 + 0.15, -THW - 0.15, THW + 0.15, 0, 0.9)
# fire runde trappetårn i hjørnene mellom korsarm, skip og kor
for cu, cv in ((-23.4, 12.0), (-23.4, -12.0), (-39.6, 8.2), (-39.6, -8.2)):
    cyl(TEGL, cu, cv, 1.8, 0, 13); cyl(STEIN, cu, cv, 2.0, 12.6, 13.4); pyramid(SKIFER, cu, cv, 2.05, 13.4, 19.5, 12, 0)
    for y in (4, 8.5): lancet(cu + 1.8 * 0.7, cv + 1.8 * 0.7 * (1 if cv > 0 else -1), (0.707, 0.707 if cv > 0 else -0.707), 0.45, y, y + 1.6, False)
# strebepilarer og vinduer langs skipet
for u in (-22.0, -17.6, -13.2, -8.8):
    for sg in (1, -1):
        box(STEIN, u - 0.45, u + 0.45, sg * NHW, sg * (NHW + 1.0), 0, 7.6) if sg > 0 else box(STEIN, u - 0.45, u + 0.45, -NHW - 1.0, -NHW, 0, 7.6)
        pyramid(STEIN, u, sg * (NHW + 0.5), 0.66, 7.6, 9.2)
for u in (-19.8, -15.4, -11.0, -7.4):
    for sg in (1, -1): lancet(u, sg * NHW, (0, sg), 1.5, 2.6, 8.4)
# korsarmene: rosevindu og to spissbuer i hver gavl, vinduer på øst- og vestsiden
for sg in (1, -1):
    uc = (TR_U0 + TR_U1) / 2
    rose(uc, sg * THW, (0, sg), 2.3, 12.6)
    for du in (-2.6, 2.6): lancet(uc + du, sg * THW, (0, sg), 1.5, 2.4, 9.0)
    for cu, out in ((TR_U0, (-1, 0)), (TR_U1, (1, 0))): lancet(cu, sg * 15.6, out, 1.5, 2.6, 8.4)
    for cu in (TR_U0, TR_U1):   # hjørnepilarer med småspir
        box(STEIN, cu - 0.55, cu + 0.55, sg * THW - 0.55, sg * THW + 0.55, 0, EAVE + 1.4); pyramid(KOBBER, cu, sg * THW, 0.6, EAVE + 1.4, EAVE + 5.0)
# koret og apsis
for sg in (1, -1): lancet(-43.1, sg * CHW, (0, sg), 1.4, 2.6, 8.4)
for i in range(len(AP) - 1):
    (u0, v0), (u1, v1) = AP[i], AP[i + 1]; L = math.hypot(u1 - u0, v1 - v0); nu, nv = (v1 - v0) / L, -(u1 - u0) / L
    if nu > 0.01: nu, nv = -nu, -nv
    lancet((u0 + u1) / 2, (v0 + v1) / 2, (nu, nv), 1.2, 2.6, 7.8)
# forhallen: vinduer mot øst på hver side av tårnet
for sg in (1, -1):
    lancet(1.2, sg * 8.0, (1, 0), 1.4, 2.4, 7.6); lancet(1.2, sg * 8.0, (1, 0), 1.0, 9.0, 13.6, False)

# ---------------- tårnet ----------------
T0, T1 = 4.7, 4.2
box(TEGL, -T0, T0, -T0, T0, 0, 27.0); box(STEIN, -T0 - 0.15, T0 + 0.15, -T0 - 0.15, T0 + 0.15, 26.6, 27.4)
box(TEGL, -T1, T1, -T1, T1, 27.4, 38.0); box(STEIN, -T0, T0, -T0, T0, 37.6, 38.6)
box(STEIN, -T0 - 0.15, T0 + 0.15, -T0 - 0.15, T0 + 0.15, 0, 1.2)
for cu in (-T0, T0):
    for cv in (-T0, T0):   # hjørnestrebepilarer med småspir over gesimsen
        box(STEIN, cu - 0.7, cu + 0.7, cv - 0.7, cv + 0.7, 0, 27.0)
        box(STEIN, cu - 0.55, cu + 0.55, cv - 0.55, cv + 0.55, 27.0, 40.0); pyramid(KOBBER, cu, cv, 0.62, 40.0, 45.5)
for out in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    for a in (-1.2, 1.2): lancet(out[0] * T1 + (-out[1]) * a, out[1] * T1 + out[0] * a, out, 1.1, 29.5, 35.5)   # klokkestue
    if out != (-1, 0): lancet(out[0] * T0, out[1] * T0, out, 1.3, 16.0, 22.0)
    rose(out[0] * T0, out[1] * T0, out, 1.1, 24.6) if out != (-1, 0) else None
# hovedportal mot Torvet og våpenhus foran
box(TEGL, T0, T0 + 1.6, -2.4, 2.4, 0, 6.2); box(STEIN, T0, T0 + 1.7, -2.5, 2.5, 6.0, 6.4)
pyramid(SKIFER, T0 + 0.8, 0, 2.7, 6.4, 9.4, 4, 0)
flat(DOR, [(T0 + 1.66, -1.0, 0.1), (T0 + 1.66, 1.0, 0.1), (T0 + 1.66, 1.0, 3.6), (T0 + 1.66, 0, 4.8), (T0 + 1.66, -1.0, 3.6)], (1, 0))
flat(STEIN, [(T0 + 1.63, -1.4, 0.05), (T0 + 1.63, 1.4, 0.05), (T0 + 1.63, 1.4, 3.8), (T0 + 1.63, 0, 5.3), (T0 + 1.63, -1.4, 3.8)], (1, 0))
# spiret: åttekantet kobberspir med fire spirgavler, kule og kors
SP0, SP1 = 38.6, 68.6
pyramid(KOBBER, 0, 0, T1 * 0.92, SP0, SP1, 8, math.pi / 8)
for out in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    tu, tv = -out[1], out[0]; b = T1 * 0.84
    bm = bm_of(KOBBER); a = bm.verts.new(g(out[0] * b + tu * 1.7, out[1] * b + tv * 1.7, SP0)); c = bm.verts.new(g(out[0] * b - tu * 1.7, out[1] * b - tv * 1.7, SP0))
    t = bm.verts.new(g(out[0] * b, out[1] * b, SP0 + 5.0)); k = bm.verts.new(g(out[0] * (b - 2.2), out[1] * (b - 2.2), SP0 + 5.0))
    for f in (bm.faces.new((a, c, t)), bm.faces.new((a, t, k)), bm.faces.new((c, k, t))):
        f.normal_update()
        if f.normal.dot(f.calc_center_median() - g(0, 0, SP0 + 2)) < 0: f.normal_flip()
cyl(GULL, 0, 0, 0.35, SP1 - 0.2, SP1 + 0.5, 8)
box(GULL, -0.12, 0.12, -0.12, 0.12, SP1 + 0.5, SP1 + 2.4); box(GULL, -0.12, 0.12, -0.75, 0.75, SP1 + 1.5, SP1 + 1.8)

# ---------------- UV i meter (boksprojeksjon) og eksport ----------------
for name, (bm, m) in BM.items():
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        nn = f.normal; ax = max(range(3), key=lambda i: abs(nn[i]))
        for lp in f.loops:
            co = lp.vert.co
            lp[uv].uv = ((co.x + co.y) * 0.5, co.z * 0.5) if ax == 2 and m in (TEGL, STEIN) else ((co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y))
    if m is SKIFER:   # takflater: u langs mønet, v nedover takfallet
        for f in bm.faces:
            nn = f.normal; h = Vector((nn.x, nn.y, 0))
            if h.length < 1e-4: continue
            h.normalize(); along = Vector((-h.y, h.x, 0))
            for lp in f.loops: co = lp.vert.co; lp[uv].uv = (co.dot(along), co.z / max(0.2, math.sqrt(max(1e-4, 1 - nn.z * nn.z))))
    sc = TILE.get(m.name, 1.0)
    for f in bm.faces:
        for lp in f.loops: lp[uv].uv = lp[uv].uv / sc
    me = bpy.data.meshes.new('domkirken_' + name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new('domkirken_' + name, me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_flat(); o.select_set(False)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG')
print('LAGRET', OUT, os.path.getsize(OUT), 'byte')
