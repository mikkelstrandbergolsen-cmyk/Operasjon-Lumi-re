import math
"""Kristiansand sentrum i skala 1:1 fra OpenStreetMap -> city.json for spillet.
Koordinater i meter: x mot øst, z mot sør (three.js), origo ved Torvet. Data: © OpenStreetMap-bidragsytere (ODbL)."""
import xml.etree.ElementTree as ET, math, json, sys
from shapely.geometry import LineString, Polygon, MultiPolygon, box, Point
from shapely.ops import linemerge, polygonize, unary_union
from shapely.validation import make_valid

FILES = ['data/osm-raw/176210d9-map.osm', 'data/osm-raw/c23902e8-map_1.osm']
LAT0, LON0 = 58.14628, 7.99695            # Torvet (samme origo for alle regioner)
BB = (7.9830, 58.1272, 8.0126, 58.1522)   # lon/lat: Kvadraturen, Odderøya, Tangen, Kanalbyen
OUT = 'data/city.json'
if '--flekk' in sys.argv:                 # akt 2: Flekkerøya som egen region (python3 tools/city.py --flekk)
    FILES = ['data/osm-raw/flekkeroy-overpass.osm']; BB = (7.97823, 58.07167, 8.02248, 58.09066); OUT = 'data/flekk.json'
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574
def P(lat, lon): return ((lon - LON0) * KX, -(lat - LAT0) * KY)
X0, Z1 = P(BB[1], BB[0]); X1, Z0 = P(BB[3], BB[2])
CLIP = box(X0, Z0, X1, Z1)

nodes, ways, rels, ntags = {}, {}, {}, {}
for f in FILES:
    for ev, el in ET.iterparse(f):
        if el.tag == 'node':
            nodes[el.get('id')] = (float(el.get('lat')), float(el.get('lon')))
            t = {c.get('k'): c.get('v') for c in el if c.tag == 'tag'}
            if t: ntags[el.get('id')] = t
            el.clear()
        elif el.tag == 'way':
            ways[el.get('id')] = ([c.get('ref') for c in el if c.tag == 'nd'], {c.get('k'): c.get('v') for c in el if c.tag == 'tag'}); el.clear()
        elif el.tag == 'relation':
            rels[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el if m.tag == 'member'], {c.get('k'): c.get('v') for c in el if c.tag == 'tag'}); el.clear()
def pts(refs): return [P(*nodes[r]) for r in refs if r in nodes]
def r1(v): return round(v, 1)
def ring(poly, tol=0.25):
    p = poly.simplify(tol)
    if p.is_empty or not isinstance(p, Polygon): return None
    return [[r1(x), r1(z)] for x, z in list(p.exterior.coords)[:-1]], [[[r1(x), r1(z)] for x, z in list(h.coords)[:-1]] for h in p.interiors]
def polys(g):
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if hasattr(g, 'geoms'): return [q for x in g.geoms for q in polys(x)]
    return []
def area_of(refs_list_outer, refs_list_inner=()):
    outs = [Polygon(pts(r)) for r in refs_list_outer if len(pts(r)) >= 3]
    ins = [Polygon(pts(r)) for r in refs_list_inner if len(pts(r)) >= 3]
    g = unary_union([make_valid(o) for o in outs]) if outs else Polygon()
    if ins: g = g.difference(unary_union([make_valid(i) for i in ins]))
    return make_valid(g)
def rel_rings(mem):
    """sett sammen ytre/indre ringer fra relasjonsmedlemmer (som kan være delte linjer)"""
    res = {}
    for role in ('outer', 'inner'):
        lines = [LineString(pts(ways[w][0])) for t, w, r in mem if t == 'way' and w in ways and (r or 'outer') == role and len(pts(ways[w][0])) >= 2]
        res[role] = [q for q in polygonize(linemerge(lines) if lines else [])] if lines else []
    g = unary_union(res['outer']) if res['outer'] else Polygon()
    if res['inner']: g = g.difference(unary_union(res['inner']))
    return make_valid(g)

# ---------- land og vann ----------
coast = [LineString(pts(r)) for r, t in ways.values() if t.get('natural') == 'coastline' and len(pts(r)) >= 2]
merged = linemerge(coast); mlines = list(merged.geoms) if hasattr(merged, 'geoms') else [merged]
cut = unary_union([CLIP.exterior] + [l.intersection(CLIP.buffer(1)) for l in mlines])
pieces = list(polygonize(cut))
segs = []
for l in mlines:
    c = list(l.coords)
    for a, b in zip(c, c[1:]): segs.append((a, b))
def is_land(pg):
    """OSM: land ligger til venstre for kystlinjens retning"""
    best = None
    rp = pg.representative_point()
    for a, b in segs:
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if not pg.buffer(0.6).contains(Point(m)) or pg.buffer(-0.6).contains(Point(m)): continue
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
        if L < 0.5: continue
        # z peker mot sør (speilet), så "venstre" i kartet er (dz, -dx) her
        nx, nz = dz / L, -dx / L
        return pg.contains(Point(m[0] + nx * 0.4, m[1] + nz * 0.4))
    return None
land = []
for pg in pieces:
    v = is_land(pg)
    if v is None: v = pg.area > CLIP.area * 0.3   # bit uten kyst: stort = land
    if v: land.append(pg)
landg = unary_union(land)
# innsjøer, elv og havnebassenger
water = []
for wid, (refs, t) in ways.items():
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('landuse') in ('basin', 'reservoir'):
        if len(refs) > 3 and refs[0] == refs[-1]: water.append(make_valid(Polygon(pts(refs))))
for rid, (mem, t) in rels.items():
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank': water.append(rel_rings(mem))
# Otra: elverelasjonen er bare delvis med i filene; bredder + kartkant gir flater, de elvas midtlinje går gjennom er vann
for rid, (mem, t) in rels.items():
    if t.get('water') == 'river':
        banks = [LineString(pts(ways[w][0])) for ty, w, r in mem if ty == 'way' and w in ways and len(pts(ways[w][0])) >= 2]
        cl = [LineString(pts(r)) for r, tt in ways.values() if tt.get('waterway') == 'river' and len(pts(r)) >= 2]
        if banks and cl:
            cl = unary_union(cl)
            for pg in polygonize(unary_union([CLIP.exterior] + [b.intersection(CLIP.buffer(1)) for b in banks])):
                if pg.area < CLIP.area * 0.25 and cl.intersection(pg).length > 40: water.append(pg)
if water: landg = landg.difference(unary_union(water))
landg = make_valid(landg.intersection(CLIP))
LAND = [x for x in (ring(p, 0.4) for p in polys(landg) if p.area > 30) if x]

# ---------- gater ----------
RW = {'motorway': 16, 'trunk': 14, 'primary': 12, 'secondary': 11, 'tertiary': 9.5, 'unclassified': 7, 'residential': 7.5, 'living_street': 6,
      'service': 5, 'pedestrian': 9, 'footway': 2.6, 'path': 2.2, 'cycleway': 2.6, 'steps': 2.6, 'track': 3.5, 'motorway_link': 8, 'trunk_link': 8, 'primary_link': 8, 'secondary_link': 7}
ROADS = []
for wid, (refs, t) in ways.items():
    hw = t.get('highway')
    if hw not in RW or t.get('area') == 'yes' or t.get('tunnel') in ('yes', 'building_passage'): continue
    if t.get('footway') == 'sidewalk' or t.get('footway') == 'crossing': continue
    ls = LineString(pts(refs)).intersection(CLIP)
    for l in (ls.geoms if hasattr(ls, 'geoms') else [ls]):
        if l.is_empty or l.geom_type != 'LineString' or l.length < 2: continue
        w = RW[hw]
        try: w = float(t['width']) if 'width' in t and hw not in ('footway', 'path') else w
        except Exception: pass
        lanes = t.get('lanes')
        if lanes and hw not in ('footway', 'path', 'pedestrian'):
            try: w = max(w, float(lanes) * 3.3)
            except Exception: pass
        ROADS.append({'k': hw, 'w': r1(w), 'n': t.get('name', ''), 'b': 1 if t.get('bridge') == 'yes' else 0,
                      'o': 1 if t.get('oneway') == 'yes' else 0, 'p': [[r1(x), r1(z)] for x, z in l.simplify(0.4).coords]})

# ---------- flater (parker, plasser, kaier ...) ----------
def akind(t):
    if t.get('highway') == 'pedestrian' or t.get('area:highway') == 'pedestrian' or (t.get('place') == 'square'): return 'plaza'
    if t.get('leisure') in ('park', 'garden', 'playground', 'recreation_ground', 'dog_park') or t.get('landuse') in ('grass', 'village_green', 'recreation_ground', 'flowerbed', 'meadow'): return 'grass'
    if t.get('natural') in ('wood', 'scrub', 'heath') or t.get('landuse') == 'forest': return 'wood'
    if t.get('natural') in ('beach', 'sand'): return 'beach'
    if t.get('natural') in ('bare_rock', 'cliff', 'rock'): return 'rock'
    if t.get('leisure') in ('pitch', 'sports_centre', 'track'): return 'pitch'
    if t.get('amenity') == 'parking' or t.get('landuse') in ('garages',): return 'parking'
    if t.get('man_made') in ('pier', 'quay', 'breakwater') or t.get('landuse') == 'harbour': return 'quay'
    if t.get('landuse') in ('cemetery',) or t.get('amenity') == 'grave_yard': return 'grass'
    return None
AREAS = []
for wid, (refs, t) in ways.items():
    k = akind(t)
    if not k or len(refs) < 4 or refs[0] != refs[-1]: continue
    g = make_valid(Polygon(pts(refs))).intersection(CLIP)
    for p in polys(g):
        if p.area < 8: continue
        rr = ring(p, 0.3)
        if rr: AREAS.append({'k': k, 'r': rr[0], 'h': rr[1]})
for rid, (mem, t) in rels.items():
    k = akind(t)
    if not k or t.get('type') != 'multipolygon': continue
    for p in polys(rel_rings(mem).intersection(CLIP)):
        rr = ring(p, 0.3)
        if rr and p.area >= 8: AREAS.append({'k': k, 'r': rr[0], 'h': rr[1]})
# brygger som linjer (smale trebrygger)
PIERS = []
for wid, (refs, t) in ways.items():
    if t.get('man_made') in ('pier', 'breakwater') and refs[0] != refs[-1]:
        l = LineString(pts(refs)).intersection(CLIP)
        if l.geom_type == 'LineString' and l.length > 3:
            PIERS.append({'w': r1(float(t.get('width', 3)) if t.get('width', '').replace('.', '').isdigit() else 3), 'p': [[r1(x), r1(z)] for x, z in l.simplify(0.3).coords]})

# ---------- bygg ----------
def levels(t):
    for k in ('building:levels',):
        if k in t:
            try: return max(1.0, float(t[k].split(';')[0].replace(',', '.')))
            except Exception: pass
    return None
DEF_L = {'house': 2, 'detached': 2, 'semidetached_house': 2, 'terrace': 2, 'apartments': 4, 'residential': 3, 'office': 5, 'commercial': 4, 'retail': 3,
         'hotel': 7, 'public': 3, 'school': 3, 'university': 4, 'garage': 1, 'garages': 1, 'shed': 1, 'warehouse': 2, 'industrial': 2, 'service': 1, 'kiosk': 1, 'toilets': 1,
         'church': 3, 'cathedral': 4, 'chapel': 2, 'civic': 3, 'government': 4, 'hospital': 5, 'boathouse': 1.5, 'roof': 1, 'carport': 1, 'hut': 1, 'cabin': 1.5,
         'construction': 1, 'train_station': 2, 'transportation': 2, 'parking': 3, 'silo': 10, 'storage_tank': 3, 'stadium': 3, 'sports_hall': 3}
BLD = []
def addb(poly, t):
    if poly.is_empty or poly.area < 6: return
    b = t.get('building') or t.get('building:part') or 'yes'
    if b in ('no', 'ruins', 'collapsed'): return
    L = levels(t); h = None
    for k in ('height', 'building:height'):
        if k in t:
            try: h = float(t[k].lower().replace('m', '').replace(',', '.').strip())
            except Exception: pass
    if h is None: h = (L or DEF_L.get(b, 3)) * 3.2 + (0.6 if b in ('house', 'detached', 'semidetached_house', 'terrace', 'apartments', 'residential') else 1.2)
    mh = 0.0
    try: mh = float(t.get('min_height', 0))
    except Exception: pass
    if t.get('man_made') == 'silo': b = 'silo'
    if t.get('man_made') == 'storage_tank': b = 'storage_tank'
    for p in polys(poly):
        rr = ring(p, 0.2)
        if not rr: continue
        o = {'r': rr[0], 'h': r1(h), 't': b}
        if rr[1]: o['i'] = rr[1]
        if L: o['L'] = L
        if mh: o['m'] = r1(mh)
        if 'building:part' in t and 'building' not in t: o['pt'] = 1
        for k, kk in (('roof:height', 'rh'), ('roof:shape', 'rs'), ('building:colour', 'c'), ('roof:colour', 'rc'), ('building:material', 'mat'), ('name', 'n'), ('addr:street', 'st'), ('addr:housenumber', 'hn'), ('amenity', 'am'), ('shop', 'sh'), ('tourism', 'tu')):
            if k in t: o[kk] = t[k]
        BLD.append(o)
parts_parents = set()
for rid, (mem, t) in rels.items():
    if t.get('type') == 'building':
        for ty, ref, role in mem:
            if role == 'outline' and ty == 'way': parts_parents.add(ref)
has_parts = set()
for wid, (refs, t) in ways.items():
    if 'building:part' in t and len(refs) > 3: has_parts.add(wid)
for wid, (refs, t) in ways.items():
    if ('building' in t or 'building:part' in t or t.get('man_made') in ('silo', 'storage_tank')) and len(refs) > 3 and refs[0] == refs[-1]:
        if wid in parts_parents and has_parts: continue
        if t.get('building') == 'roof' and t.get('layer', '0').startswith('-'): continue
        g = make_valid(Polygon(pts(refs)))
        if not g.intersects(CLIP): continue
        addb(g.intersection(CLIP), t)
for rid, (mem, t) in rels.items():
    if 'building' in t and t.get('type') == 'multipolygon':
        g = rel_rings(mem)
        if g.intersects(CLIP): addb(g.intersection(CLIP), t)

# bygg som er delt opp i deler (building:part): dropp omrisset, gi delene omrissets type og navn
from shapely.strtree import STRtree
parts = [b for b in BLD if b.get('pt')]
if parts:
    pp = [Polygon(b['r']).representative_point() for b in parts]
    tree = STRtree(pp)
    keep = []
    for b in BLD:
        if b.get('pt'): keep.append(b); continue
        poly = Polygon(b['r'])
        hits = [i for i in tree.query(poly) if poly.contains(pp[i])]
        if len(hits) >= 1:
            for i in hits: parts[i].setdefault('n', b.get('n')); parts[i]['t'] = b['t'] if parts[i]['t'] == 'yes' else parts[i]['t']; parts[i].setdefault('c', b.get('c')) if b.get('c') else None
            continue
        keep.append(b)
    BLD = keep
# ---------- punkter: trær, steder og navn ----------
TREES = []; POI = []
for nid, t in ntags.items():
    if nid not in nodes: continue
    x, z = P(*nodes[nid])
    if not (X0 < x < X1 and Z0 < z < Z1): continue
    if t.get('natural') == 'tree': TREES.append([r1(x), r1(z)])
    if t.get('amenity') == 'fountain': POI.append({'n': t.get('name') or 'Fontene', 'x': r1(x), 'z': r1(z), 'k': 'fountain'})
    nm = t.get('name')
    if nm and any(k in t for k in ('amenity', 'shop', 'tourism', 'historic', 'leisure', 'office', 'craft', 'place', 'public_transport', 'man_made')):
        POI.append({'n': nm, 'x': r1(x), 'z': r1(z), 'k': t.get('amenity') or t.get('shop') or t.get('tourism') or t.get('historic') or t.get('leisure') or t.get('office') or t.get('place') or t.get('man_made') or ''})
for wid, (refs, t) in ways.items():
    nm = t.get('name')
    if nm and ('building' in t or 'amenity' in t or 'tourism' in t or 'historic' in t or 'leisure' in t) and len(refs) > 2:
        p = pts(refs); x = sum(a for a, b in p) / len(p); z = sum(b for a, b in p) / len(p)
        if X0 < x < X1 and Z0 < z < Z1:
            POI.append({'n': nm, 'x': r1(x), 'z': r1(z), 'k': t.get('amenity') or t.get('tourism') or t.get('historic') or t.get('leisure') or t.get('building', '')})

# ---------- overganger, lyskryss, busser ----------
CROSS = []; SIGNALS = []; STOPS = []; BUS = []
for wid, (refs, t) in ways.items():
    if t.get('footway') == 'crossing' or t.get('highway') == 'crossing':
        l = LineString(pts(refs)).intersection(CLIP)
        if l.geom_type == 'LineString' and 2 < l.length < 40: CROSS.append({'p': [[r1(x), r1(z)] for x, z in l.coords], 's': 1 if t.get('crossing') in ('traffic_signals',) else 0, 'm': 0 if t.get('crossing') in ('unmarked', 'informal') else 1})
for nid, t in ntags.items():
    if nid not in nodes: continue
    x, z = P(*nodes[nid])
    if not (X0 < x < X1 and Z0 < z < Z1): continue
    if t.get('highway') == 'traffic_signals' or t.get('crossing') == 'traffic_signals': SIGNALS.append([r1(x), r1(z)])
    if t.get('highway') == 'bus_stop' or t.get('public_transport') == 'platform' and t.get('bus') == 'yes': STOPS.append({'x': r1(x), 'z': r1(z), 'n': t.get('name', '')})
    if t.get('highway') == 'crossing' and t.get('crossing') in ('marked', 'traffic_signals', 'zebra', 'uncontrolled'): CROSS.append({'n': [r1(x), r1(z)], 's': 1 if t.get('crossing') == 'traffic_signals' else 0, 'm': 1})
seen = set()
for rid, (mem, t) in rels.items():
    if t.get('route') != 'bus': continue
    ref = t.get('ref') or t.get('name', '?')
    if ref in seen: continue
    seen.add(ref)
    lines = [LineString(pts(ways[w][0])) for ty, w, r in mem if ty == 'way' and w in ways and r in ('', 'forward', 'backward') and len(pts(ways[w][0])) >= 2]
    if not lines: continue
    m = linemerge(unary_union(lines).intersection(CLIP))
    for l in (m.geoms if hasattr(m, 'geoms') else [m]):
        if l.geom_type == 'LineString' and l.length > 120: BUS.append({'r': ref, 'p': [[r1(x), r1(z)] for x, z in l.simplify(0.5).coords]})

# ---------- fortau: tilpass vei- og fortausbredde til husfasadene ----------
from shapely.strtree import STRtree
from shapely.geometry import Polygon as _Poly
_bp = []
for o in BLD:
    try:
        g = _Poly(o['r'])
        if g.is_valid and g.area > 6 and not o.get('pt'): _bp.append(g)
    except Exception: pass
_tree = STRtree(_bp)
def _ray(x, z, nx, nz, L=22.0):
    seg = LineString([(x, z), (x + nx * L, z + nz * L)]); best = L
    for i in _tree.query(seg):
        g = _bp[i]; it = seg.intersection(g.exterior)
        if it.is_empty: continue
        for q in (it.geoms if hasattr(it, 'geoms') else [it]):
            if q.geom_type == 'Point': best = min(best, math.hypot(q.x - x, q.y - z))
            elif hasattr(q, 'coords'):
                for c in q.coords: best = min(best, math.hypot(c[0] - x, c[1] - z))
        if g.contains(Point(x, z)): best = 0
    return best
CARK = {'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link', 'motorway_link', 'trunk_link'}
# midtlinja flyttes mot midten mellom fasadene (én fast forskyvning per gate, maks ±2,5 m, myk overgang på 18 m inn mot kryss). Endepunkter som deles med andre veier står fast.
from collections import Counter
_ends = Counter((round(q[0]), round(q[1])) for r in ROADS for q in (r['p'][0], r['p'][-1]))
SHIFT = {'veier': 0, 'maks': 0.0}
for r in ROADS:
    if r['k'] not in CARK or r['b']: continue
    l = LineString(r['p']); L = l.length
    if L < 16: continue
    n = max(2, int(L / 6)); smp = []
    for i in range(n + 1):
        d = L * i / n; a = l.interpolate(max(0, d - 1)); b = l.interpolate(min(L, d + 1)); c = l.interpolate(d)
        tx, tz = b.x - a.x, b.y - a.y; tl = math.hypot(tx, tz) or 1; nx, nz = -tz / tl, tx / tl
        dl, dr = _ray(c.x, c.y, nx, nz), _ray(c.x, c.y, -nx, -nz)
        smp.append((d, c.x, c.y, nx, nz, (dl - dr) / 2 if 0.5 < dl < 22 and 0.5 < dr < 22 else 0.0))
    meas = sorted(o for *_, o in smp if o != 0.0)
    if len(meas) < max(3, len(smp) * 0.4): continue
    med = max(-2.5, min(2.5, meas[len(meas) // 2]))   # én fast forskyvning per gate (median), så gata blir rett
    if abs(med) < 0.5: continue
    sm = [med] * len(smp)
    fix0 = _ends[(round(r['p'][0][0]), round(r['p'][0][1]))] > 1; fix1 = _ends[(round(r['p'][-1][0]), round(r['p'][-1][1]))] > 1
    out, mx = [], 0.0
    for (d, x, z, nx, nz, _), o in zip(smp, sm):
        f = min(1.0, d / 18 if fix0 else 1.0, (L - d) / 18 if fix1 else 1.0); f = f * f * (3 - 2 * f); o = o * max(0.0, f); mx = max(mx, abs(o)); out.append((x + nx * o, z + nz * o))
    if mx < 0.3: continue
    if fix0: out[0] = tuple(r['p'][0])
    if fix1: out[-1] = tuple(r['p'][-1])
    r['p'] = [[r1(x), r1(z)] for x, z in LineString(out).simplify(0.25).coords]; SHIFT['veier'] += 1; SHIFT['maks'] = max(SHIFT['maks'], round(mx, 1))
print('midtlinjer flyttet', SHIFT)
for r in ROADS:
    if r['k'] not in CARK or r['b']: continue
    l = LineString(r['p']); n = max(2, int(l.length / 6)); dl, dr = [], []
    for i in range(1, n):
        d = l.length * i / n; a = l.interpolate(max(0, d - 1)); b = l.interpolate(min(l.length, d + 1)); c = l.interpolate(d)
        tx, tz = b.x - a.x, b.y - a.y; tl = math.hypot(tx, tz) or 1; nx, nz = -tz / tl, tx / tl
        dl.append(_ray(c.x, c.y, nx, nz)); dr.append(_ray(c.x, c.y, -nx, -nz))
    def q(v):
        v = sorted(x for x in v if x > 0.5)
        return v[int(len(v) * 0.2)] if v else 22.0
    L_, R_ = q(dl), q(dr)
    minw = 4.6 if r['o'] else 5.6
    m = min(L_, R_)
    if m < 22 and m < r['w'] / 2 + 1.6: r['w'] = r1(max(minw, 2 * (m - 1.6)))
    def sw(d): return r1(3.0 if d >= 22 else max(1.3, min(4.5, d - r['w'] / 2 - 0.15)))
    r['sl'], r['sr'] = sw(L_), sw(R_)
out = {'cross': CROSS, 'signals': SIGNALS, 'stops': STOPS, 'bus': BUS, 'bbox': [r1(X0), r1(Z0), r1(X1), r1(Z1)], 'land': LAND, 'roads': ROADS, 'areas': AREAS, 'piers': PIERS, 'bld': BLD, 'trees': TREES, 'poi': POI,
       'credit': '© OpenStreetMap-bidragsytere (ODbL)'}
json.dump(out, open(OUT, 'w'), separators=(',', ':'), ensure_ascii=False)
print('land', len(LAND), 'gater', len(ROADS), 'flater', len(AREAS), 'brygger', len(PIERS), 'bygg', len(BLD), 'trær', len(TREES), 'poi', len(POI),
      'størrelse m', round(X1 - X0), 'x', round(Z1 - Z0))
