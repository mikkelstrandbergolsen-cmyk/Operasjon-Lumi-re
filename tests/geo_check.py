from pathlib import Path
"""Geometrisjekk av byen: holdeplasser og fortau.

  python3 tests/geo_check.py [test.html]

- Holdeplasser: teller de der stolpen eller et hjørne av skuret står i kjørebanen eller i et hus. Målet er 0.
- Fortau: sampler hvert fortausbånd hver 2. meter og teller punkter inne i hus. Målet er under 1 %.
- Terreng (GRAFIKK_RUNDE 1.5): feiler hvis groundY på Odderøytoppen er under 85 m, eller hvis bakke, vei, fortau
  eller bygg svever eller ligger under bakken mer enn 0,3 m. Bakkelag og veier: hver trekant måles i tyngdepunktet
  (shaderen løfter hjørnene, mellom dem er flaten rett) mot groundY. Bygg: grunnmuren mot laveste bakke langs veggene.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

PAGE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'test.html')
JS = r"""(() => {
  const out = {};
  const matrix=new THREE.Matrix4(), tree=W.treeMesh.tm;
  let trunkFail=0;
  for(let i=0;i<tree.count;i++){
    tree.getMatrixAt(i,matrix);
    const x=matrix.elements[12],z=matrix.elements[14];
    if(!onLand(x,z)||onCarriage(x,z,.5)||insideBld(x,z)) trunkFail++;
  }
  out.vegetasjon={stammer:tree.count,feil:trunkFail};
  out.lykt={antall:W.lampPos.length,feil:W.lampPos.filter(([x,z])=>insideBld(x,z)||onCarriage(x,z,.1)).length};
  const cross=C.cross.filter(c=>c.p&&c.p.length);
  out.gangfelt={linjer:cross.length,uten_kjorebane:cross.filter(c=>!c.p.some(([x,z],i)=>{
    const a=c.p[i-1]||[x,z];return onCarriage(x,z)||onCarriage((a[0]+x)/2,(a[1]+z)/2);
  })).length};
  // hele gangfeltet: hver halve meter langs stripen, og begge ender mot fortau
  { const g={tegnet:W.crossDrawn.length,ende_i_veien:0,ende_langt_inn_paa_fortau:0,ende_i_hus:0,ende_ikke_gangbar:0,for_lite_vei:0,stripe_i_hus:0,feil:0,eksempler:[]};
    for(const pts of W.crossDrawn){
      const a=pts[0],b=pts[pts.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L<.5) continue;
      const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L; let on=0,n=0,inB=0,bad=[];
      for(let s=.6;s<=L-.6;s+=.5){const x=a[0]+ux*s,z=a[1]+uz*s;n++;if(onCarriage(x,z))on++;if(insideBld(x,z))inB++;}
      for(const [e,d] of [[a,1],[b,-1]]){ if(inAsphalt(e[0],e[1])) bad.push('ende_i_veien'); if(!inAsphalt(e[0]+ux*d*1.0,e[1]+uz*d*1.0)) bad.push('ende_langt_inn_paa_fortau'); if(insideBld(e[0],e[1])) bad.push('ende_i_hus'); else if(!walkable(e[0],e[1],.12)) bad.push('ende_ikke_gangbar'); }
      if(n&&on/n<.8) bad.push('for_lite_vei'); if(inB) bad.push('stripe_i_hus');
      for(const k of new Set(bad)) g[k]++;
      if(bad.length){g.feil++; if(g.eksempler.length<12) g.eksempler.push([Math.round((a[0]+b[0])/2),Math.round((a[1]+b[1])/2),[...new Set(bad)].join('+')]);}
    }
    out.gangfelt_hele=g; }
  let samples=0,bad=0;
  for(const lane of W.lanes){
    if(!lane.off) continue;
    for(let s=1;s<lane.len;s+=2){
      const [x,z]=laneAt(lane,s);
      samples++;
      if(insideBld(x,z)) bad++;
    }
  }
  out.ganglinje={punkter:samples,inne_i_hus:bad};
  out.arkiv=typeof POKER==='undefined' && typeof ROUL==='undefined' &&
    typeof BJ==='undefined' && !document.querySelector('#poker,#cg') &&
    MISSIONS[6].steps.filter(s=>s.desk!==undefined).length===3;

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
  if (TERR.H){
    const t = { toppen: +groundY(436, 1498).toFixed(2), torvet: +groundY(-50, -4).toFixed(2) };
    let tri = 0, bad = 0, mx = 0;
    for (const m of W.terrMeshes || []){ const g = m.geometry, P = g.attributes.position.array, I = g.index ? g.index.array : null, n3 = I ? I.length : P.length / 3; let y0 = 1e9; for (let i = 1; i < P.length; i += 3) y0 = Math.min(y0, P[i]);
      for (let k = 0; k < n3; k += 3){ let cx = 0, cz = 0, h = 0, skip = false; for (let q = 0; q < 3; q++){ const v = I ? I[k + q] : k + q, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (y - y0 > 0.1) skip = true; cx += x / 3; cz += z / 3; h += terrD(x, z) / 3; }
        if (skip) continue; tri++; const e = Math.abs(h - terrD(cx, cz)); mx = Math.max(mx, e); if (e > 0.3) bad++; } }
    t.bakke_vei = { trekanter: tri, avvik_over_30cm: bad, prosent: +(100 * bad / Math.max(1, tri)).toFixed(3), maks_m: +mx.toFixed(2) };
    let nb = 0, sv = 0, sm = 0, svl = [];
    for (const b of C.bld){ if (b.gy === undefined) continue; nb++; let lo = 1e9, hi = -1e9; const r = b.r;
      for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / 2)); for (let k = 0; k <= n; k++){ const d = terrD(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n); lo = Math.min(lo, d); hi = Math.max(hi, d); } }
      if (b.gy - lo > 0.3){ sv++; if (svl.length < 8) svl.push([+r[0][0].toFixed(0), +r[0][1].toFixed(0), +(b.gy - lo).toFixed(2)]); }
      if (lo - b.gy > 0.3) sm++; }
    t.bygg = { antall: nb, svever: sv, under_bakken: sm, eksempler: svl };
    out.terreng = t; }
  return out; })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(Path(PAGE).resolve().as_uri())
        for _ in range(90):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("!!(document.getElementById('loader') && document.getElementById('loader').hidden)"): break
        r = await pg.evaluate(JS); print(json.dumps(r, ensure_ascii=False, indent=1)); assert r["arkiv"] and not r["vegetasjon"]["feil"]; await b.close()
        ok = (r.get('stopp', {}).get('feil', 1) == 0)
        print('STOPP OK' if ok else 'STOPP FEIL')
        t = r.get('terreng')
        if t:
            tok = t['toppen'] >= 85 and t['bakke_vei']['avvik_over_30cm'] == 0 and t['bygg']['svever'] == 0 and t['bygg']['under_bakken'] == 0
            print('TERRENG OK' if tok else 'TERRENG FEIL')
            if not (ok and tok): sys.exit(1)
asyncio.run(main())
