"""Geometrisjekk av byen: holdeplasser og fortau.

  python3 tests/geo_check.py [test.html]

- Holdeplasser: teller de der stolpen eller et hjørne av skuret står i kjørebanen eller i et hus. Målet er 0.
- Fortau: sampler hvert fortausbånd hver 2. meter og teller punkter inne i hus. Målet er under 1 %.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

PAGE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'test.html')
JS = r"""(() => {
  const out = {};
  if (W.stopParts){
    let bad = 0, sh = 0; const list = [];
    for (const s of W.stopParts){ if (s.shelter) sh++; const hit = s.pts.some(([x, z]) => onCarriage(x, z, 0.05) || insideBldSafe(x, z)); if (hit){ bad++; list.push(s.n); } }
    out.stopp = { antall: W.stopParts.length, med_skur: sh, feil: bad, navn: list };
  }
  // fortau: samme forskyvning som ribbon() i engine.js
  let n = 0, inn = 0;
  for (const r of C.roads){ if (!CARK.has(r.k) || r.k === 'service' || r.b) continue; const sl = r.sl || (r.w >= 9 ? 3.4 : 2.6), sr = r.sr || sl;
    for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx;
      for (let t = 1; t < L; t += 2) for (const off of [r.w / 2 + sl / 2, -(r.w / 2 + sr / 2)]){ const x = a[0] + tx * t + nx * off, z = a[1] + tz * t + nz * off; n++; if (insideBld(x, z, 0)) inn++; } } }
  if (W.walkPts){ let m = 0; for (let i = 0; i < W.walkPts.length; i += 2) if (insideBld(W.walkPts[i], W.walkPts[i + 1], 0)) m++; out.fortau_tegnet = { biter: W.walkPts.length / 2, inne_i_hus: m, prosent: +(100 * m / Math.max(1, W.walkPts.length / 2)).toFixed(2) }; }
  out.fortau = { punkter: n, inne_i_hus: inn, prosent: +(100 * inn / Math.max(1, n)).toFixed(2) };
  return out; })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto('file://' + PAGE)
        for _ in range(90):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("!!(document.getElementById('loader') && document.getElementById('loader').hidden)"): break
        r = await pg.evaluate(JS); print(json.dumps(r, ensure_ascii=False, indent=1)); await b.close()
        ok = (r.get('stopp', {}).get('feil', 1) == 0)
        print('STOPP OK' if ok else 'STOPP FEIL')
asyncio.run(main())
