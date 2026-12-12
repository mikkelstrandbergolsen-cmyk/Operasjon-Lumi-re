"""Rett overlappende grunnflater i data/city.json og data/flekk.json (ren Python, ingen Shapely).
Der to bygg overlapper mer enn 1 m², får det laveste bygget (ved lik høyde det minste) punkter hver 20. cm
langs kanten. Punktene som ligger inne i det andre, flyttes ut til nærmeste kant av det andre (+3 cm),
og punkter på rette linjer fjernes igjen. Et bygg som ligger minst 80 % inne i et annet, er et duplikat
og fjernes (garasje/bod før bolighus). Gjentas til ingen overlapp er igjen (maks 4 runder). Formatet endres ikke.
Kjøres etter tools/city.py: python3 tools/overlap_fix.py [--sjekk]"""
import json, sys, math
from pathlib import Path

def pip(x, z, r):
    c = False; j = len(r) - 1
    for i in range(len(r)):
        xi, zi = r[i]; xj, zj = r[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: c = not c
        j = i
    return c
def area(r): return abs(sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))) / 2
def bbox(r): xs = [p[0] for p in r]; zs = [p[1] for p in r]; return min(xs), min(zs), max(xs), max(zs)
def near_edge(x, z, r):
    best = None
    for i in range(len(r)):
        a, b = r[i - 1], r[i]; dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1e-9
        t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); px, pz = a[0] + dx * t, a[1] + dz * t
        d = math.hypot(x - px, z - pz)
        if best is None or d < best[0]: best = (d, px, pz)
    return best
def overlap(ra, rb, step=0.1):
    """Overlappareal målt i et rutenett på 10 cm."""
    a, b = bbox(ra), bbox(rb); x0, z0, x1, z1 = max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])
    if x0 >= x1 or z0 >= z1: return 0.0
    n = 0; x = x0 + step / 2
    while x < x1:
        z = z0 + step / 2
        while z < z1:
            if pip(x, z, ra) and pip(x, z, rb): n += 1
            z += step
        x += step
    return n * step * step
def dense(r, step=0.2):
    out = []
    for i in range(len(r)):
        a, b = r[i - 1], r[i]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / step))
        out += [[a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] for k in range(n)]
    return out[1:] + out[:1]
def simplify(r, tol=0.01):
    """Fjern punkter som ligger på linja mellom naboene (gjentatt til ingen flere kan fjernes)."""
    r = [p[:] for p in r]; changed = True
    while changed and len(r) > 3:
        changed = False
        for i in range(len(r)):
            a, b, c = r[i - 1], r[i], r[(i + 1) % len(r)]; dx, dz = c[0] - a[0], c[1] - a[1]; L = math.hypot(dx, dz)
            if L < 1e-6 or abs((b[0] - a[0]) * dz - (b[1] - a[1]) * dx) / L < tol: del r[i]; changed = True; break
    return r
def push_out(r, keep):
    out = []
    for x, z in dense(r):
        if pip(x, z, keep):
            d, px, pz = near_edge(x, z, keep); L = d or 1e-9
            x, z = px + (px - x) / L * 0.03, pz + (pz - z) / L * 0.03
        out.append([x, z])
    for tol in (0.03, 0.02, 0.01):   # grovest mulig forenkling som ikke gir overlappen tilbake
        r2 = [[round(x, 2), round(z, 2)] for x, z in simplify(out, tol)]
        if overlap(r2, keep) < 0.05: break
    return r2
def ids_of(bs): return [i for i, b in enumerate(bs) if not b.get('pt') and not b.get('m') and b.get('t') not in ('roof', 'carport')]
def pairs(bs, ids, lim=1.0):
    cell = {}; bb = {i: bbox(bs[i]['r']) for i in ids}
    for i in ids:
        x0, z0, x1, z1 = bb[i]
        for gx in range(int(x0 // 50), int(x1 // 50) + 1):
            for gz in range(int(z0 // 50), int(z1 // 50) + 1): cell.setdefault((gx, gz), []).append(i)
    seen = set(); hits = []
    for l in cell.values():
        for a in range(len(l)):
            for b in range(a + 1, len(l)):
                i, j = l[a], l[b]
                if (i, j) in seen: continue
                seen.add((i, j)); A, B = bb[i], bb[j]
                if A[0] >= B[2] or B[0] >= A[2] or A[1] >= B[3] or B[1] >= A[3]: continue
                o = overlap(bs[i]['r'], bs[j]['r'])
                if o > lim: hits.append((i, j, o))
    return hits

if __name__ == '__main__':
    check = '--sjekk' in sys.argv
    for name in ['city', 'flekk']:
        path = Path('data') / (name + '.json'); C = json.loads(path.read_text()); bs = C['bld']; ids = ids_of(bs)
        hits = pairs(bs, ids); print(name, 'overlapp over 1 m2:', len(hits))
        if check: continue
        drop = set()
        for rnd in range(4):
            if rnd: hits = pairs(bs, [i for i in ids if i not in drop])
            if not hits: break
            for i, j, o in hits:
                if i in drop or j in drop: continue
                small = min(area(bs[i]['r']), area(bs[j]['r']))
                if o > 0.8 * small:   # duplikat i OSM: behold bolighuset, ellers det største
                    minor = lambda k: (bs[k].get('t') in ('garage', 'garages', 'shed', 'carport'), -area(bs[k]['r']))
                    d = max((i, j), key=minor); drop.add(d); print('  fjerner duplikat', d, bs[d].get('t'), 'inne i', j if d == i else i); continue
                hi, hj = bs[i].get('h', 0), bs[j].get('h', 0)
                cut, keep = (i, j) if (hi, -area(bs[i]['r'])) < (hj, -area(bs[j]['r'])) else (j, i)
                old = bs[cut]['r']; new = push_out(old, bs[keep]['r'])
                if area(new) < 0.6 * area(old): print('  hopper over', cut, keep, '(for mye ville forsvunnet)'); continue
                bs[cut]['r'] = new
                print('  ', cut, 'langs', keep, round(o, 2), '->', round(overlap(new, bs[keep]['r']), 2), 'm2')
        if drop: C['bld'] = bs = [b for k, b in enumerate(bs) if k not in drop]; ids = ids_of(bs)
        path.write_text(json.dumps(C, separators=(',', ':'), ensure_ascii=False))
        print(name, 'etter:', len(pairs(bs, ids)))
