#!/usr/bin/env python3
"""Pakker Quaternius «Universal Base Characters» (CC0) til spillets figurer.

Bruk:  python3 tools/chars.py "<sti til 'Universal Base Characters[Standard]'>"
Lager assets/ubc_m.glb, assets/ubc_f.glb og assets/ubc_skin.json (mørk hudtekstur).

Hver glb har skjelettet, kroppen, øyne, øyenbryn og frisyrene for kjønnet, bundet til samme skjelett.
Kroppen får attributtet _ZONE (vec4: overkropp, underarm, bein, sko) laget fra beinvektene,
slik at klærne kan farges i shaderen (actors.js).
Overflødige UV-sett og fargekanaler fjernes, og teksturene skaleres ned til JPEG.
"""
import sys, os, json, struct, io, base64
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from decimate import decimate   # forenklet kropp (BodyLo) for figurer langt unna

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BODY = os.path.join(SRC, 'Base Characters', 'Godot - UE')
TEX = os.path.join(SRC, 'Base Characters', 'Textures')
HAIR = os.path.join(SRC, 'Hairstyles', 'Rigged to Head Bone', 'glTF (Godot -Unreal)')
SETS = {
  'm': ('Superhero_Male_FullBody', 'T_Superhero_Male_Ligh.png', 'T_Superhero_Male_Dark.png', ['Hair_Buzzed', 'Hair_SimpleParted', 'Hair_Beard']),
  'f': ('Superhero_Female_FullBody', 'T_Superhero_Female_Light_BaseColor.png', 'T_Superhero_Female_Dark_BaseColor.png', ['Hair_Long', 'Hair_Buns', 'Hair_BuzzedFemale']),
}
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def load(path):
  g = json.load(open(path + '.gltf')); b = open(os.path.join(os.path.dirname(path), g['buffers'][0]['uri']), 'rb').read()
  def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = NC[a['type']]; dt = np.dtype(CT[a['componentType']])
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); stride = v.get('byteStride', 0) or n * dt.itemsize
    raw = np.frombuffer(b, dtype=np.uint8, count=stride * (a['count'] - 1) + n * dt.itemsize, offset=off)
    out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], n * dt.itemsize), strides=(stride, 1)).copy().view(dt).reshape(a['count'], n)
    if a.get('normalized') and dt != np.float32: out = out.astype(np.float32) / np.iinfo(dt).max
    return out
  return g, acc

def jpeg(path, size, gray=False, q=82):
  im = Image.open(path).convert('RGB')
  if gray: im = im.convert('L').convert('RGB')
  im = im.resize((size, size), Image.LANCZOS); o = io.BytesIO(); im.save(o, 'JPEG', quality=q, optimize=True); return o.getvalue()

def png(path, size):
  im = Image.open(path).resize((size, size), Image.LANCZOS); o = io.BytesIO(); im.save(o, 'PNG', optimize=True); return o.getvalue()

class Out:
  def __init__(s): s.bin = bytearray(); s.views = []; s.accs = []
  def add(s, arr, target=None, minmax=False, normalized=False, count3=False):
    arr = np.ascontiguousarray(arr); ct = {np.dtype(np.float32): 5126, np.dtype(np.uint16): 5123, np.dtype(np.uint8): 5121, np.dtype(np.uint32): 5125, np.dtype(np.int8): 5120, np.dtype(np.int16): 5122}[arr.dtype]
    while len(s.bin) % 4: s.bin.append(0)
    v = {'buffer': 0, 'byteOffset': len(s.bin), 'byteLength': arr.nbytes}
    if target: v['target'] = target
    if count3: v['byteStride'] = 4
    s.bin += arr.tobytes(); s.views.append(v)
    n = arr.shape[1] if arr.ndim > 1 else 1
    if count3: n = 3
    t = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}[n]
    a = {'bufferView': len(s.views) - 1, 'componentType': ct, 'count': arr.shape[0], 'type': t}
    if normalized: a['normalized'] = True
    if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    s.accs.append(a); return len(s.accs) - 1
  def blob(s, data):
    while len(s.bin) % 4: s.bin.append(0)
    s.views.append({'buffer': 0, 'byteOffset': len(s.bin), 'byteLength': len(data)}); s.bin += data; return len(s.views) - 1

def zone(J, W, names):
  """vec4 per hjørne: overkropp+overarm, underarm, bekken+bein, føtter. Sum av vektene til beina i hver gruppe."""
  grp = np.zeros((len(names), 4), np.float32)
  for i, n in enumerate(names):
    if n in ('spine_02', 'spine_03', 'spine_01') or n.startswith('clavicle') or n.startswith('upperarm'): grp[i, 0] = 1
    elif n.startswith('lowerarm'): grp[i, 1] = 1
    elif n == 'pelvis' or n.startswith('thigh') or n.startswith('calf'): grp[i, 2] = 1
    elif n.startswith('foot') or n.startswith('ball'): grp[i, 3] = 1
  z = np.zeros((len(J), 4), np.float32)
  for k in range(4): z += grp[J[:, k]] * W[:, k:k + 1]
  return z

def smooth(P, idx, it=24, lam=0.5, mu=-0.53):
  """Taubin-glatting av kroppen (sveiset på posisjon), gir (forskyvning, normaler) per hjørne."""
  key = np.round(P / 1e-4).astype(np.int64); _, wid, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
  Q = P[wid].astype(np.float64); n = len(Q); tri = inv[idx.reshape(-1, 3)]
  e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); e = np.unique(e, axis=0)
  deg = np.bincount(e[:, 0], minlength=n).astype(np.float64)[:, None]
  for i in range(it):
    for f in (lam, mu):
      avg = np.zeros_like(Q); np.add.at(avg, e[:, 0], Q[e[:, 1]]); avg /= np.maximum(deg, 1); Q = Q + f * (avg - Q)
  fn = np.cross(Q[tri[:, 1]] - Q[tri[:, 0]], Q[tri[:, 2]] - Q[tri[:, 0]]); N = np.zeros_like(Q)
  for c in range(3): np.add.at(N, tri[:, c], fn)
  N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
  return (Q[inv] - P).astype(np.float32), N[inv].astype(np.float32)

def build(k):
  base, tl, td, hairs = SETS[k]
  g, acc = load(os.path.join(BODY, base))
  sk = g['skins'][0]; jn = [g['nodes'][j]['name'] for j in sk['joints']]
  ibm = acc(sk['inverseBindMatrices'])
  # skjelettnoder: alle noder uten mesh
  keep = [i for i, n in enumerate(g['nodes']) if 'mesh' not in n]
  remap = {o: i for i, o in enumerate(keep)}
  O = Out(); nodes = []
  for o in keep:
    n = {kk: v for kk, v in g['nodes'][o].items() if kk in ('name', 'translation', 'rotation', 'scale')}
    ch = [remap[c] for c in g['nodes'][o].get('children', []) if c in remap]
    if ch: n['children'] = ch
    nodes.append(n)
  arm = [i for i, n in enumerate(nodes) if n['name'] == 'Armature'][0]
  skin = {'joints': [remap[j] for j in sk['joints']], 'inverseBindMatrices': O.add(ibm.astype(np.float32))}
  images, textures, materials, meshes = [], [], [], []
  def tex(data, mime):
    images.append({'bufferView': O.blob(data), 'mimeType': mime}); textures.append({'source': len(images) - 1}); return len(textures) - 1
  def mat(name, t, rough, ds=False):
    materials.append({'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': t}, 'metallicFactor': 0, 'roughnessFactor': rough}, 'doubleSided': ds}); return len(materials) - 1
  t_body = tex(jpeg(os.path.join(TEX, tl), 1024), 'image/jpeg')
  t_hair = tex(jpeg(os.path.join(HAIR, g['images'][1]['uri']) if False else os.path.join(SRC, 'Hairstyles', 'Textures', 'T_Hair_%d_BaseColor.png' % (1 if k == 'm' else 2)), 512, gray=True), 'image/jpeg')
  t_eye = tex(png(os.path.join(TEX, 'T_Eye_Brown.png'), 128), 'image/png')
  m_body = mat('Body', t_body, 0.72); m_hair = mat('Hair', t_hair, 0.8, True); m_brow = mat('Brow', t_hair, 0.8, True); m_eye = mat('Eyes', t_eye, 0.3)
  def prim(acc_, p, jmap, zone_=False):
    J = acc_(p['attributes']['JOINTS_0']).astype(np.int64); W = acc_(p['attributes']['WEIGHTS_0']).astype(np.float32)
    J = jmap[J].astype(np.uint16); W = W / np.maximum(W.sum(1, keepdims=True), 1e-6)
    N = acc_(p['attributes']['NORMAL']).astype(np.float32); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
    N4 = np.zeros((len(N), 4), np.int8); N4[:, :3] = np.round(N * 127)
    UV = acc_(p['attributes']['TEXCOORD_0']).astype(np.float32)
    uvq = (UV.min() >= 0 and UV.max() <= 1)
    W8 = np.round(W * 255).astype(np.int32); W8[:, 0] += 255 - W8.sum(1)
    a = {'POSITION': O.add(acc_(p['attributes']['POSITION']).astype(np.float32), 34962, True),
         'NORMAL': O.add(N4, 34962, normalized=True, count3=True),
         'TEXCOORD_0': O.add(np.round(UV * 65535).astype(np.uint16) if uvq else UV, 34962, normalized=uvq),
         'JOINTS_0': O.add(J.astype(np.uint8), 34962), 'WEIGHTS_0': O.add(W8.astype(np.uint8), 34962, normalized=True)}
    idx = acc_(p['indices']).reshape(-1); idx = idx.astype(np.uint16 if idx.max() < 65535 else np.uint32)
    if zone_:
      a['_ZONE'] = O.add(np.clip(np.round(zone(J, W, jn) * 255), 0, 255).astype(np.uint8), 34962, normalized=True)
      D, SN = smooth(acc_(p['attributes']['POSITION']).astype(np.float64), idx.astype(np.int64))
      print('  glatting maks', round(float(np.abs(D).max()), 4), 'm')
      D4 = np.zeros((len(D), 4), np.int16); D4[:, :3] = np.round(np.clip(D / 0.1, -1, 1) * 32767)
      S4 = np.zeros((len(SN), 4), np.int8); S4[:, :3] = np.round(SN * 127)
      a['_SMOOTHD'] = O.add(D4, 34962, normalized=True); a['_SMOOTHN'] = O.add(S4, 34962, normalized=True)
      lo = decimate(acc_(p['attributes']['POSITION']), idx.astype(np.int64), 2600).astype(idx.dtype)
      print('  BodyLo', len(idx) // 3, '->', len(lo) // 3, 'trekanter')
      return {'attributes': a, 'indices': O.add(idx, 34963), 'lo': O.add(lo, 34963)}
    return {'attributes': a, 'indices': O.add(idx, 34963)}
  ident = np.arange(len(jn))
  matmap = {'MI_Hair_1': m_brow, 'MI_Hair_2': m_brow, 'MI_Eyes': m_eye}
  for ni, n in enumerate(g['nodes']):
    if 'mesh' not in n: continue
    ps = []
    for p in g['meshes'][n['mesh']]['primitives']:
      mn = g['materials'][p['material']]['name']; isb = mn.startswith('MI_Superhero')
      q = prim(acc, p, ident, zone_=isb); q['material'] = m_body if isb else matmap[mn]; ps.append(q)
    nm = 'Body' if any(q['material'] == m_body for q in ps) else ('Eyes' if ps[0]['material'] == m_eye else 'Brows')
    lo = [{'attributes': q['attributes'], 'indices': q.pop('lo'), 'material': q['material']} for q in ps if 'lo' in q]
    meshes.append({'name': nm, 'primitives': ps}); nodes.append({'name': nm, 'mesh': len(meshes) - 1, 'skin': 0}); nodes[arm].setdefault('children', []).append(len(nodes) - 1)
    if lo:   # samme punkter og attributter, bare færre trekanter
      meshes.append({'name': 'BodyLo', 'primitives': lo}); nodes.append({'name': 'BodyLo', 'mesh': len(meshes) - 1, 'skin': 0}); nodes[arm].setdefault('children', []).append(len(nodes) - 1)
  for h in hairs:
    hg, hacc = load(os.path.join(HAIR, h)); hn = [hg['nodes'][j]['name'] for j in hg['skins'][0]['joints']]
    jmap = np.array([jn.index(x) for x in hn])
    for n in hg['nodes']:
      if 'mesh' not in n: continue
      ps = []
      for p in hg['meshes'][n['mesh']]['primitives']:
        q = prim(hacc, p, jmap); q['material'] = m_hair; ps.append(q)
      meshes.append({'name': h, 'primitives': ps}); nodes.append({'name': h, 'mesh': len(meshes) - 1, 'skin': 0}); nodes[arm].setdefault('children', []).append(len(nodes) - 1)
  gl = {'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'asset': {'version': '2.0', 'generator': 'tools/chars.py (Quaternius UBC, CC0)'}, 'scene': 0, 'scenes': [{'nodes': [arm]}], 'nodes': nodes,
        'meshes': meshes, 'skins': [skin], 'materials': materials, 'textures': textures, 'images': images,
        'samplers': [], 'accessors': O.accs, 'bufferViews': O.views, 'buffers': [{'byteLength': len(O.bin)}]}
  js = json.dumps(gl, separators=(',', ':')).encode()
  while len(js) % 4: js += b' '
  while len(O.bin) % 4: O.bin.append(0)
  out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(O.bin)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(O.bin)) + b'BIN\0' + bytes(O.bin)
  open(os.path.join(ROOT, 'assets', 'ubc_%s.glb' % k), 'wb').write(out)
  print(k, 'glb', len(out) // 1024, 'kB', [m['name'] for m in meshes])
  return base64.b64encode(jpeg(os.path.join(TEX, td), 1024)).decode()

skin = {k: build(k) for k in SETS}
json.dump(skin, open(os.path.join(ROOT, 'assets', 'ubc_skin.json'), 'w'))
print('skin', sum(len(v) for v in skin.values()) // 1024, 'kB')
