"""Felles hjelpere for landemerkene: PBR-materialer fra assets/textures (Poly Haven, CC0, se docs/CREDITS.md) og UV-er i meter.

Materialene er bevisst enkle (bildetekstur -> Base Color, normalkart -> Normal Map) slik at glTF-eksporten tar dem med uten tap.
Teksturene er 512 px JPEG, skalert ned i Blender fra 1k-filene til Poly Haven.
Navnet på materialet styrer hvordan spillet behandler det (src/landmarks.js, lmMaterial).
"""
import bpy, bmesh, os

TEX = os.path.join(os.getcwd(), 'assets', 'textures')

def _img(fn, noncolor=False):
    p = os.path.join(TEX, fn)
    im = bpy.data.images.load(p, check_existing=True)
    if noncolor: im.colorspace_settings.name = 'Non-Color'
    return im

def tex_mat(name, color, normal=None, rough=0.8, metal=0.0, nstrength=1.0):
    """Materiale med fargetekstur og eventuelt normalkart fra assets/textures."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = _img(color); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if normal:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = _img(normal, True)
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstrength
        nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m

def uv_box(obj, tile, rot=False):
    """Boksprojeksjon i meter: én teksturrute = tile meter. Vegger får u langs veggen og v oppover."""
    bm = bmesh.new(); bm.from_mesh(obj.data); uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for lp in f.loops:
            p = obj.matrix_world @ lp.vert.co
            if abs(n.z) > 0.7: u, v = p.x, p.y
            else:
                h = (n.x ** 2 + n.y ** 2) ** 0.5 or 1; u, v = (p.x * -n.y + p.y * n.x) / h, p.z
            lp[uv].uv = ((v, u) if rot else (u, v)); lp[uv].uv /= tile
    bm.to_mesh(obj.data); bm.free()
