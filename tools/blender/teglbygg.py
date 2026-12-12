"""Kristiansand rådhus og Kristiansand stasjon bygget i Blender og eksportert til assets/landmarks/raadhus.glb og stasjon.glb.
Kjør fra prosjektmappa:  blender --background --factory-startup --python tools/blender/teglbygg.py

Koordinater som i spillet (meter, x øst, z sør, origo ved Torvet). Modellen plasseres i (0, GROUND, 0), og y er høyde over bakken.
Blender bruker z opp, så spillets z blir Blender -y. glTF-eksporten (+Y opp) gjør det tilbake.

Kilder og antakelser, rådhuset:
- Omriss: OSM-bygget «Kristiansand rådhus» i data/city.json (building:levels=2, roof:shape=hipped, building:material=brick,
  building:colour #573627, roof:colour #2b4252).
- Tegnet av Carl Emil Kaurin, bygget 1863–1864 og innviet 15. september 1864, rød teglstein (no.wikipedia.org: Kristiansand rådhus).
  Mikkel: rød tegl, 1864. Stemmer.
- Etasjehøyde 4,2 m og sokkel 0,9 m: MÅ VERIFISERES.
- Rundbuede vinduer, avstand cirka 3,2 m, lyse gesimser og etasjebånd: MÅ VERIFISERES mot foto.
- Skifertak (mørk blågrå etter roof:colour i OSM), takvinkel cirka 30 grader: MÅ VERIFISERES.

Kilder og antakelser, stasjonen:
- Omriss: OSM-bygget «Kristiansand stasjon» (building=train_station, building:levels=3).
- Tegnet av Paul Due. Åpnet 1895 med Setesdalsbanen (banenor.no). Én kilde sier bygget 1896.
  Murt i tegl, fordi det ble innført murtvang etter bybrannen i 1892 (lokalhistoriewiki.no: Kristiansand stasjon).
- Teglfarge (rød), etasjehøyde 3,4 m, sokkel 0,9 m, vindusformer og takform (valmet skifertak): MÅ VERIFISERES mot foto.
- Den østre delen (x > -506) er gjort én etasje lavere. MÅ VERIFISERES.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

OUTDIR = os.path.join(os.getcwd(), 'assets', 'landmarks')

def g2b(x, z, y=0.0): return Vector((x, -z, y))

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    from pbr import tex_mat
    def mat(name, hexcol, rough=0.85):
        m = bpy.data.materials.new(name); m.use_nodes = True
        c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (1, 3, 5))
        c = tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough
        return m
    return {'tegl': tex_mat('tegl_rod', 'rodtegl_farge.jpg', 'tegl_normal.jpg', rough=0.9),
            'stein': tex_mat('stein', 'stein_farge.jpg', 'stein_normal.jpg', rough=0.85),
            'skifer': tex_mat('skifer', 'skifer_farge.jpg', 'skifer_normal.jpg', rough=0.6),
            'glass': mat('glass', '#26313b', 0.2), 'ramme': mat('ramme', '#e9e4d8', 0.7), 'dor': mat('dor', '#4a2e22', 0.7)}

def obj(bm, name, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def prism(pts, y0, y1, name, m, top=True):
    bm = bmesh.new(); lo = [bm.verts.new(g2b(x, z, y0)) for x, z in pts]; hi = [bm.verts.new(g2b(x, z, y1)) for x, z in pts]; n = len(pts)
    for i in range(n): j = (i + 1) % n; bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    if top: bm.faces.new(hi)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return obj(bm, name, m)

def ccw(pts):
    a = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    return pts if a > 0 else pts[::-1]

def offset(pts, d):
    """flytt hver kant d meter utover (spillkoordinater, mot klokka i x/z gir utover = (dz, -dx))"""
    pts = ccw(pts); n = len(pts); out = []
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        def nrm(a, b): L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return ((b[1] - a[1]) / L, -(b[0] - a[0]) / L)
        n1, n2 = nrm(p0, p1), nrm(p1, p2); bx, bz = n1[0] + n2[0], n1[1] + n2[1]; L = math.hypot(bx, bz) or 1; bx, bz = bx / L, bz / L
        k = d / max(0.3, bx * n1[0] + bz * n1[1]); out.append((p1[0] + bx * k, p1[1] + bz * k))
    return out

def obb(pts):
    best = None
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 1: continue
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        us = [p[0] * ux + p[1] * uz for p in pts]; vs = [-p[0] * uz + p[1] * ux for p in pts]
        A = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or A < best[0]: best = (A, ux, uz, min(us), max(us), min(vs), max(vs))
    return best[1:]

def hip_roof(pts, y, pitch, name, m, ov=0.5):
    """valmet tak over det orienterte omsluttende rektangelet"""
    ux, uz, u0, u1, v0, v1 = obb(pts); u0 -= ov; u1 += ov; v0 -= ov; v1 += ov
    P = lambda u, v, h: g2b(u * ux - v * uz, u * uz + v * ux, h)
    w = min(u1 - u0, v1 - v0) / 2; h = w * math.tan(math.radians(pitch))
    bm = bmesh.new()
    c = [bm.verts.new(P(u0, v0, y)), bm.verts.new(P(u1, v0, y)), bm.verts.new(P(u1, v1, y)), bm.verts.new(P(u0, v1, y))]
    if (u1 - u0) >= (v1 - v0): vm = (v0 + v1) / 2; r = [bm.verts.new(P(u0 + w, vm, y + h)), bm.verts.new(P(u1 - w, vm, y + h))]
    else: um = (u0 + u1) / 2; r = [bm.verts.new(P(um, v0 + w, y + h)), bm.verts.new(P(um, v1 - w, y + h))]
    if (u1 - u0) >= (v1 - v0):
        bm.faces.new((c[0], c[1], r[1], r[0])); bm.faces.new((c[2], c[3], r[0], r[1])); bm.faces.new((c[1], c[2], r[1])); bm.faces.new((c[3], c[0], r[0]))
    else:
        bm.faces.new((c[1], c[2], r[1], r[0])); bm.faces.new((c[3], c[0], r[0], r[1])); bm.faces.new((c[0], c[1], r[0])); bm.faces.new((c[2], c[3], r[1]))
    bm.faces.new(list(reversed(c)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); o = obj(bm, name, m); return o, h

def arch_panel(bm, a, nrm, w, y0, y1, out, seg=8):
    """rundbuet flate (rektangel med halvsirkel på toppen) i planet til en vegg. a = midtpunkt (x, z), nrm = utover"""
    tx, tz = -nrm[1], nrm[0]; r = w / 2; ys = y1 - r
    ring = [(-r, y0), (r, y0)] + [(r * math.cos(math.pi * k / seg), ys + r * math.sin(math.pi * k / seg)) for k in range(seg + 1)]
    vs = [bm.verts.new(g2b(a[0] + tx * s + nrm[0] * out, a[1] + tz * s + nrm[1] * out, yy)) for s, yy in ring[:2] + ring[2:]]
    # rekkefølge: (-r,y0),(r,y0),(r,ys)...(-r,ys) danner en konveks ring. Snu flaten så den peker ut fra veggen.
    f = bm.faces.new(vs); f.normal_update()
    if f.normal.dot(Vector((nrm[0], -nrm[1], 0))) < 0: f.normal_flip()

def facade(pts, M, base, floors, fh, spacing, name, door_edges=(), skip_short=2.6, plinth=True):
    """vinduer, vindusrammer, etasjebånd, gesims og sokkel langs alle kanter"""
    pts = ccw(pts); n = len(pts)
    bg, br, bd = bmesh.new(), bmesh.new(), bmesh.new()
    eave = base + floors * fh
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < skip_short: continue
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nrm = (uz, -ux)
        k = max(1, int((L - 1.2) / spacing)); step = L / k
        for j in range(k):
            t = (j + 0.5) * step; c = (a[0] + ux * t, a[1] + uz * t)
            for f in range(floors):
                y0 = base + f * fh + 0.9; y1 = base + (f + 1) * fh - 0.55
                if f == 0 and i in door_edges and j == k // 2:
                    arch_panel(bd, c, nrm, 1.7, base, base + fh - 0.5, 0.11); arch_panel(br, c, nrm, 2.2, base, base + fh - 0.25, 0.04); continue
                arch_panel(br, c, nrm, 1.55, y0 - 0.15, y1 + 0.15, 0.04)
                arch_panel(bg, c, nrm, 1.2, y0, y1, 0.11)
    o1, o2, o3 = obj(bg, name + '_glass', M['glass']), obj(br, name + '_ramme', M['ramme']), obj(bd, name + '_dor', M['dor'])
    # sokkel, etasjebånd og gesims i lys stein
    bands = [prism(offset(pts, 0.08), 0, base, name + '_sokkel', M['stein'], top=False)] if plinth else []
    for f in range(1, floors): bands.append(prism(offset(pts, 0.07), base + f * fh - 0.2, base + f * fh + 0.08, name + f'_band{f}', M['stein'], top=False))
    bands.append(prism(offset(pts, 0.3), eave - 0.55, eave, name + '_gesims', M['stein']))
    return eave

def join_by_material(prefix):
    mats = {}
    for o in bpy.data.objects:
        if o.type == 'MESH' and len(o.data.polygons): mats.setdefault(o.data.materials[0].name, []).append(o)
        elif o.type == 'MESH': bpy.data.objects.remove(o)
    for mn, objs in mats.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        objs[0].name = prefix + '_' + mn

def export(name):
    from pbr import uv_box
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.materials[0].name in ('tegl_rod', 'stein', 'skifer'): uv_box(o, 1.9 if 'tegl' in o.data.materials[0].name else 2.0)
    out = os.path.join(OUTDIR, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_normals=True,
                              export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG')
    print('LAGRET', out, os.path.getsize(out), 'byte')

# ---------------- rådhuset ----------------
RAADHUS = [(-10.6, -54.2), (9.1, -35.3), (17.6, -44.0), (17.9, -43.8), (19.3, -45.3), (-0.7, -64.4)]
M = setup()
base, fh, floors = 0.9, 4.2, 2
prism(RAADHUS, 0, base + floors * fh, 'raadhus_vegg', M['tegl'])
# hovedinngang midt på langsiden mot Torvet (kanten fra (-10.6,-54.2) til (9.1,-35.3), indeks 0 etter ccw-sjekk)
pts = ccw(RAADHUS); door = [i for i in range(len(pts)) if math.hypot(pts[(i + 1) % len(pts)][0] - pts[i][0], pts[(i + 1) % len(pts)][1] - pts[i][1]) > 20][:1]
eave = facade(RAADHUS, M, base, floors, fh, 3.2, 'raadhus', door_edges=door)
hip_roof(RAADHUS, eave, 30, 'raadhus_tak', M['skifer'], ov=0.45)
join_by_material('raadhus'); export('raadhus')

# ---------------- stasjonen ----------------
STASJON = [(-506.1, 68.3), (-513.3, 68.6), (-513.3, 69.1), (-521.4, 69.3), (-521.4, 68.8), (-530.9, 69.0), (-530.9, 69.6), (-539.0, 69.8), (-539.0, 69.1),
           (-546.3, 69.3), (-546.0, 81.1), (-538.7, 80.8), (-538.7, 80.3), (-530.6, 80.1), (-530.6, 80.7), (-521.1, 80.5), (-521.1, 79.8), (-513.1, 79.6),
           (-513.0, 80.3), (-505.8, 80.1), (-505.8, 79.5), (-504.5, 79.4), (-487.6, 79.1), (-485.3, 76.6), (-485.3, 75.4), (-483.9, 75.0), (-482.7, 73.9),
           (-481.5, 73.9), (-481.6, 69.4), (-482.9, 69.4), (-485.0, 68.2), (-487.2, 68.6), (-506.1, 69.0)]
VEST = [(-506.1, 68.3), (-546.3, 69.3), (-546.0, 81.1), (-505.8, 80.1)]           # hoveddelen, til taket
OST = [(-506.0, 69.0), (-487.2, 68.6), (-485.0, 68.2), (-481.6, 69.4), (-481.5, 73.9), (-485.3, 76.6), (-487.6, 79.1), (-505.9, 79.5)]
M = setup()
base, fh = 0.9, 3.4
prism(STASJON, 0, base + 2 * fh, 'stasjon_vegg', M['tegl'])
prism(VEST, base + 2 * fh - 0.1, base + 3 * fh, 'stasjon_vegg3', M['tegl'])
eave3 = facade(VEST, M, base + 2 * fh, 1, fh, 3.0, 'stasjon_3', plinth=False)
eave2 = facade(STASJON, M, base, 2, fh, 3.0, 'stasjon', door_edges=[i for i in range(len(STASJON)) if abs(STASJON[i][0] + 513) < 1 and abs(STASJON[i][1] - 79.6) < 0.5])
hip_roof(VEST, eave3, 32, 'stasjon_tak', M['skifer'], ov=0.5)
hip_roof(OST, eave2, 32, 'stasjon_tak_ost', M['skifer'], ov=0.5)
join_by_material('stasjon'); export('stasjon')
