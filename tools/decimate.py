"""Forenkling av en trekantmesh med kvadrikfeil (QEM) og halvkantkollaps.

Et punkt u slås alltid sammen med et eksisterende nabopunkt v, så den forenklede meshen
bruker de samme punktene (og dermed samme UV, beinvekter og klessoner) som originalen.
Bare indekslisten er ny. Kanter med bare én trekant (UV-sømmer og hull) holdes på plass:
et sømpunkt kan bare flyttes langs sømmen.

  idx_lo = decimate(P, idx, target_tris)
"""
import heapq
import numpy as np


def decimate(P, idx, target, weld=1e-6):
  P = np.asarray(P, np.float64); F = np.asarray(idx, np.int64).reshape(-1, 3).copy()
  nv = len(P)
  # kvadrikker per punkt fra trekantplanene (vektet med areal)
  Q = np.zeros((nv, 4, 4))
  a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
  n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); nn = n / np.maximum(ar[:, None], 1e-12)
  pl = np.concatenate([nn, -(nn * a).sum(1, keepdims=True)], 1)
  K = pl[:, :, None] * pl[:, None, :] * ar[:, None, None]
  for k in range(3): np.add.at(Q, F[:, k], K)
  # nabolag
  vf = [set() for _ in range(nv)]
  for fi, f in enumerate(F):
    for v in f: vf[v].add(fi)
  ec = {}
  for f in F:
    for i in range(3):
      e = (min(f[i], f[(i + 1) % 3]), max(f[i], f[(i + 1) % 3])); ec[e] = ec.get(e, 0) + 1
  bnd = np.zeros(nv, bool); bedge = set()
  for e, k in ec.items():
    if k == 1: bnd[e[0]] = bnd[e[1]] = True; bedge.add(e)
  # sømkanter får et ekstra plan vinkelrett på flaten, så sømmen holder formen
  for (u, v) in bedge:
    fs = list(vf[u] & vf[v])
    if not fs: continue
    d = P[v] - P[u]; L = np.linalg.norm(d)
    if L < 1e-12: continue
    m = np.cross(d, nn[fs[0]]); ml = np.linalg.norm(m)
    if ml < 1e-12: continue
    m /= ml; p = np.append(m, -m.dot(P[u])); KK = np.outer(p, p) * L * L * 10
    Q[u] += KK; Q[v] += KK
  alive_f = np.ones(len(F), bool); alive_v = np.ones(nv, bool); ver = np.zeros(nv, np.int64)
  def cost(u, v):
    if bnd[u] and not ((min(u, v), max(u, v)) in bedge): return None
    h = np.append(P[v], 1.0); return float(h @ (Q[u] + Q[v]) @ h)
  heap = []
  def push(u):
    nb = set()
    for fi in vf[u]: nb.update(F[fi])
    nb.discard(u)
    for v in nb:
      c = cost(u, v)
      if c is not None: heapq.heappush(heap, (c, u, v, ver[u], ver[v]))
  for u in range(nv): push(u)
  nf = int(alive_f.sum())
  while nf > target and heap:
    c, u, v, vu, vv = heapq.heappop(heap)
    if not alive_v[u] or not alive_v[v] or ver[u] != vu or ver[v] != vv: continue
    # trekanter som forsvinner (har både u og v) og trekanter som flyttes
    gone = [fi for fi in vf[u] if v in F[fi]]
    if not gone: continue
    moved = [fi for fi in vf[u] if v not in F[fi]]
    ok = True
    for fi in moved:  # ingen vending og ingen trekant som klappes sammen
      f = F[fi]; q = np.where(f == u, v, f)
      n0 = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]); n1 = np.cross(P[q[1]] - P[q[0]], P[q[2]] - P[q[0]])
      if n0.dot(n1) <= 0.2 * np.linalg.norm(n0) * np.linalg.norm(n1) or np.linalg.norm(n1) < 1e-12: ok = False; break
    if not ok: continue
    # topologi: felles naboer av u og v må være akkurat de i trekantene som forsvinner
    nu = set(); nvv = set()
    for fi in vf[u]: nu.update(F[fi])
    for fi in vf[v]: nvv.update(F[fi])
    common = (nu & nvv) - {u, v}; exp = set()
    for fi in gone: exp.update(F[fi])
    if common - exp: continue
    for fi in gone:
      alive_f[fi] = False; nf -= 1
      for w in F[fi]: vf[w].discard(fi)
    for fi in moved:
      F[fi][F[fi] == u] = v; vf[v].add(fi)
    vf[u] = set(); alive_v[u] = False; Q[v] += Q[u]
    if bnd[u]:  # sømkanter flyttes over til v
      for e in [e for e in bedge if u in e]:
        bedge.discard(e); w = e[0] if e[1] == u else e[1]
        if w != v: bedge.add((min(v, w), max(v, w)))
    ver[v] += 1; push(v)
    nb = set()
    for fi in vf[v]: nb.update(F[fi])
    for w in nb:
      if w != v: ver[w] += 1; push(w)
  return F[alive_f].reshape(-1)
