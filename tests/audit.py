"""Kvalitetskontroll: skjermbilder av faste steder i flere skjermstørrelser + konsollfeil og tegnekall.
Bruk:  python3 tests/audit.py <mappe>        (f.eks. docs/screenshots/before)
Krever test.html (python3 tools/build.py test.html --local)."""
from pathlib import Path
import os, sys, asyncio, json
from playwright.async_api import async_playwright
ARGS = [] if sys.platform in ("darwin","win32") else ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
OUT = sys.argv[1] if len(sys.argv) > 1 else 'docs/siste'
SIZES = [('mac', 1440, 900, False), ('mac-liten', 1100, 750, False), ('iphone', 393, 852, True), ('iphone-stor', 430, 932, True)]
# navn, JS-uttrykk som gir [x, z, siktX, siktZ, klokke, avstand, pitch]
VIEWS = [
  ('torvet', '[P.torvet.x+30, P.torvet.z+25, P.torvet.x-40, P.torvet.z-10, 13, 9, 0.22]'),
  ('domkirken', '[P.dom.x+40, P.dom.z+35, P.dom.x, P.dom.z, 13, 10, 0.3]'),
  ('posebyen', '[HOME.door.x, HOME.door.z, HOME.door.x+HOME.door.nx*30, HOME.door.z+HOME.door.nz*30, 12, 6, 0.18]'),
  ('markens', '(()=>{const r=C.roads.find(r=>/^Markens/.test(r.n||""));const a=r.p[0],b=r.p[r.p.length-1];return [a[0],a[1],b[0],b[1],14,6,0.15]})()'),
  ('fiskebrygga', '[P.fisk.x-20, P.fisk.z-30, P.fisk.x+10, P.fisk.z+20, 15, 9, 0.25]'),
  ('kunstsilo', '[P.silo.x-60, P.silo.z-40, P.silo.x, P.silo.z, 15, 12, 0.3]'),
  ('kilden', '[P.kilden.x-50, P.kilden.z-50, P.kilden.x, P.kilden.z, 15, 12, 0.3]'),
  ('christiansholm', '[P.fort.x-45, P.fort.z-30, P.fort.x, P.fort.z, 15, 12, 0.3]'),
  ('odderoya', '[P.fyr.x-40, P.fyr.z-60, P.fyr.x, P.fyr.z, 15, 12, 0.3]'),
  ('bystranda', '[P.strand.x, P.strand.z-30, P.strand.x, P.strand.z+30, 13, 10, 0.25]'),
  ('kasino', '[P.casino.x+12, P.casino.z+12, P.casino.x, P.casino.z, 21.8, 9, 0.2]'),
  ('natt-sentrum', '[P.torvet.x+30, P.torvet.z+25, P.torvet.x-40, P.torvet.z-10, 23.5, 9, 0.22]'),
  ('natt-havn', '[P.fisk.x-20, P.fisk.z-30, P.fisk.x+10, P.fisk.z+20, 23.5, 9, 0.25]'),
]
SETUP = """window.__noConfirm = true; localStorage.clear(); startGame(false); UI.dlg = null; document.getElementById('dlg').hidden = true; HOMEexit(); STORY.cine = null; clearActors();
window.__view = (v) => { const [x, z, tx, tz, h, d, p] = v; const s = spotNear(x, z); PL.x = s.x; PL.z = s.z; PL.yaw = Math.atan2(-(tx - s.x), -(tz - s.z)); PL.pitch = p; PL.dist = d; setTime(h); G.hour = h; UI.hint(''); return [Math.round(s.x), Math.round(s.z)]; }; 0"""
async def main():
    os.makedirs(OUT, exist_ok=True); report = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        for name, w, h, mobile in SIZES:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=mobile, has_touch=mobile,
                                      user_agent=('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' if mobile else None))
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:220]) if m.type in ('error', 'warning') and 'GL Driver' not in m.text and 'GPU stall' not in m.text else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERR: ' + str(e)[:300]))
            await pg.goto(Path(sys.argv[2] if len(sys.argv)>2 else 'test.html').resolve().as_uri())
            for i in range(120):
                await pg.wait_for_timeout(1000)
                if await pg.evaluate("!!document.getElementById('loader').hidden && typeof lobbyOn !== 'undefined' && lobbyOn"): break
            await pg.screenshot(path=f'{OUT}/{name}-meny.jpg', type='jpeg', quality=72)
            await pg.evaluate(SETUP); await pg.wait_for_timeout(1500)
            stats = {}
            views = VIEWS if name in ('mac', 'iphone') else VIEWS[:3]
            for vn, code in views:
                v = await pg.evaluate(code); pos = await pg.evaluate('v => window.__view(v)', v); await pg.wait_for_timeout(2200)
                await pg.screenshot(path=f'{OUT}/{name}-{vn}.jpg', type='jpeg', quality=72)
                stats[vn] = await pg.evaluate("({pos: [Math.round(PL.x), Math.round(PL.z)], calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures})")
            await pg.evaluate("UI.togglePause(true)"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'{OUT}/{name}-pause.jpg', type='jpeg', quality=72); await pg.evaluate("UI.togglePause(false)")
            await pg.evaluate("UI.toggleMap(true)"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'{OUT}/{name}-kart.jpg', type='jpeg', quality=72); await pg.evaluate("UI.toggleMap(false)")
            await pg.evaluate("enterInterior('home')"); await pg.wait_for_timeout(1200); await pg.screenshot(path=f'{OUT}/{name}-leilighet.jpg', type='jpeg', quality=72)
            await pg.evaluate("enterInterior('casino')"); await pg.wait_for_timeout(1200); await pg.screenshot(path=f'{OUT}/{name}-kasino-inne.jpg', type='jpeg', quality=72); await pg.evaluate("exitInterior()")
            report[name] = {'stats': stats, 'errors': errs[:30]}
            print(name, json.dumps(report[name], ensure_ascii=False)[:1500])
            await ctx.close()
        await b.close()
    json.dump(report, open(f'{OUT}/rapport.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
asyncio.run(main())
