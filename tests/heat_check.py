from pathlib import Path
import os, asyncio
# Tester varmesystemet: nivåer, skyggen (rist av og konfronter), avlytting, bilen utenfor hjemmet, antrekk og nedkjøling.
# Bruk: python3 tests/heat_check.py   (bygg test.html --local først)
from playwright.async_api import async_playwright
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots') + '/'; os.makedirs(O, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 800})
        await ctx.add_init_script("try{ localStorage.clear(); localStorage.setItem('lk-fri-save', JSON.stringify({idx:1,money:9000,x:0,z:0,done:false})); }catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e) + (e.stack or '')[:300]))
        await pg.goto(Path('test.html').resolve().as_uri())
        for _ in range(200):
            await pg.wait_for_timeout(500)
            if await pg.evaluate("typeof lobbyOn!=='undefined' && document.getElementById('loader').hidden"): break
        await pg.evaluate("startGame(true); 0"); await pg.wait_for_timeout(2500)
        for _ in range(30):
            if not await pg.evaluate("!!UI.dlg"): break
            await pg.evaluate("document.getElementById('dlg').click()"); await pg.wait_for_timeout(150)
        await pg.evaluate("if(G.inside) HOMEexit(); G.hour=13; setTime(13); PL.x=-37; PL.z=9; 0"); await pg.wait_for_timeout(1500)
        st = "JSON.stringify({v: +ht().v.toFixed(1), lvl: heatLevel(ht().v), hud: document.getElementById('heat').hidden ? '' : document.getElementById('heat').textContent, sh: !!HEAT.sh, car: !!HEAT.car, q: HEAT.q.length})"
        print('start', await pg.evaluate(st))
        await pg.evaluate("for (let i = 0; i < 5; i++) evAdd('merke'); 0"); await pg.wait_for_timeout(1200); print('5 merker', await pg.evaluate(st))
        await pg.screenshot(path=O + 'hud1.jpg', type='jpeg', quality=70, clip={'x': 700, 'y': 0, 'width': 580, 'height': 80})
        # skygget
        await pg.evaluate("heatAdd(25); shadowSpawn(); 0"); await pg.wait_for_timeout(6000); print('skygget', await pg.evaluate(st + " + ' d=' + (HEAT.sh ? Math.hypot(HEAT.sh.a.x-PL.x, HEAT.sh.a.z-PL.z).toFixed(1) : '-')"))
        await pg.evaluate("PL.x += 8; 0"); await pg.wait_for_timeout(8000); print('følger', await pg.evaluate("HEAT.sh ? Math.hypot(HEAT.sh.a.x-PL.x, HEAT.sh.a.z-PL.z).toFixed(1) : 'borte'"))
        await pg.evaluate("(() => { const a = HEAT.sh.a; PL.yaw = Math.atan2(-(a.x - PL.x), -(a.z - PL.z)) + Math.PI; })()"); await pg.wait_for_timeout(800)
        await pg.screenshot(path=O + 'skygge.jpg', type='jpeg', quality=70)
        # rist av
        await pg.evaluate("PL.x += 120; 0"); await pg.wait_for_timeout(14000); print('ristet av', await pg.evaluate(st))
        # konfronter
        await pg.evaluate("heatAdd(12); shadowSpawn(); 0"); await pg.wait_for_timeout(500)
        await pg.evaluate("PL.x = HEAT.sh.a.x + 1.5; PL.z = HEAT.sh.a.z; 0"); await pg.wait_for_timeout(600); await pg.evaluate("IN.act = true; 0"); await pg.wait_for_timeout(600)
        for _ in range(6):
            if not await pg.evaluate("!!UI.dlg"): break
            await pg.evaluate("document.getElementById('dlg').click()"); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(500); print('konfrontert', await pg.evaluate(st + " + ' leave=' + (HEAT.sh && HEAT.sh.leave)"))
        # jaktet: avlytting og bil
        await pg.evaluate("heatAdd(60); 0"); await pg.wait_for_timeout(500)
        await pg.evaluate("phoneMsg('ingrid', 'Testmelding'); 0"); await pg.wait_for_timeout(300); print('jaktet', await pg.evaluate(st + " + ' ingrid=' + (PHONE.msgs.ingrid ? PHONE.msgs.ingrid.list.length : 0)"))
        await pg.evaluate("HEAT.q.forEach(m => m.at = 0); 0"); await pg.wait_for_timeout(800); print('melding levert', await pg.evaluate("PHONE.msgs.ingrid.list.slice(-1)[0].t + ' q=' + HEAT.q.length"))
        await pg.evaluate("PL.x = HOME.door.x + 30; PL.z = HOME.door.z + 10; 0"); await pg.wait_for_timeout(2500); print('ved hjemmet', await pg.evaluate(st))
        await pg.evaluate("(() => { const c = HEAT.car; PL.x = c.x + 9; PL.z = c.z + 6; PL.yaw = Math.atan2(-(c.x - PL.x), -(c.z - PL.z)); })()"); await pg.wait_for_timeout(2000)
        await pg.screenshot(path=O + 'bil.jpg', type='jpeg', quality=70)
        # antrekk og nedkjøling hjemme
        await pg.evaluate("PL.look.top = '#2a2420'; lookSave(); 0"); await pg.wait_for_timeout(300); print('nytt antrekk', await pg.evaluate(st))
        await pg.evaluate("PL.look.top = '#1f2a44'; lookSave(); 0"); await pg.wait_for_timeout(300); print('antrekk igjen samme dag', await pg.evaluate(st))
        await pg.evaluate("HOMEenter(); 0"); await pg.wait_for_timeout(1500); v0 = await pg.evaluate("ht().v")
        await pg.evaluate("for (let i = 0; i < 240; i++) heatTick(1); 0"); print('hjemme 1 time (bil der)', await pg.evaluate("(%s - ht().v).toFixed(2)" % v0))
        await pg.evaluate("HOMEexit(); heatAdd(-100); 0"); await pg.wait_for_timeout(1500); print('rolig', await pg.evaluate(st))
        await pg.evaluate("storySave(); 0"); print('lagret', await pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('lk-fri-save')).ph.x.heat)"))
        print(errs[:8]); await b.close()
asyncio.run(main())
