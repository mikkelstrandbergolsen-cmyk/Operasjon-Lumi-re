from pathlib import Path
import os, asyncio, sys
# Spiller gjennom sideoppdragene S1–S12 midt i hovedoppdrag 2 og sjekker at hovedoppdraget fortsetter etterpå.
# Bruk: python3 tests/side_check.py [s1 s2 ...]   (uten argumenter: alle)
from playwright.async_api import async_playwright
ONLY = sys.argv[1:] 
STEP = r"""(() => { const sd = STORY.side; if (!sd) return 'ferdig';
  if (STORY.failing) return 'venter';
  if (UI.dlg){ document.getElementById('dlg').click(); return 'dialog'; }
  const ib = document.getElementById('info'); if (!ib.hidden){ const b = document.querySelector('#info-btn button'); b && b.click(); return 'valg'; }
  const S = sd.M.steps[STORY.step]; if (!S) return 'ingen steg ' + STORY.step; const A = id => STORY.actors[id]; const tp = (p, o = 0) => { PL.x = p.x + o; PL.z = p.z + o; };
  switch (S.type){
    case 'goto': if (STORY.target) tp(STORY.target); break;
    case 'talk': { const a = A(S.who); tp(a, 1.2); IN.act = true; break; }
    case 'search': tp(STORY.st.item); IN.act = true; break;
    case 'chase': tp(A(S.who), 0.6); break;
    case 'tail': { const a = A(S.who); PL.x = a.x + 10; PL.z = a.z + 10; if (a.done) {} break; }
    case 'photo': nextStep(); break;
    case 'stealth': { const g0 = STORY.st.goal;   // vent til ingen vakt ser målet, slik en spiller ville gjort
      const seen = S.guards.some(id => { const g = A(id), dx = g0.x - g.x, dz = g0.z - g.z, d = Math.hypot(dx, dz); let da = Math.atan2(dx, dz) - g.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; return d < 17 && Math.abs(da) < 0.75; });
      if (seen){ PL.x = g0.x + 30; PL.z = g0.z + 30; return 'venter på vakta'; } tp(g0); IN.act = true; break; }
    case 'escort': { const v = A(S.who); tp(STORY.st.to); v.x = STORY.st.to.x + 1; v.z = STORY.st.to.z; break; }
    case 'when': setTime(S.from + 0.1); break;
    case 'nextday': lo().day++; break;
    case 'drive': { spotsUpdate(); const c = DRIVE.spots.slice().sort((a,b)=>Math.hypot(a.x-PL.x,a.z-PL.z)-Math.hypot(b.x-PL.x,b.z-PL.z))[0]; driveEnter(c); } break;
    case 'cargo': if (DRIVE.car){ DRIVE.car.x = STORY.st.p.x; DRIVE.car.z = STORY.st.p.z; } tp(STORY.st.p); break;
    case 'need': PHONE.inv.push({ id: S.item, n: S.item, type: 'gear' }); break;
    case 'look': IN.act = true; { const p = STORY.st.p, y = groundY(p.x, p.z) + (S.light ? 18 : 3); camera.lookAt(p.x, y, p.z); camera.updateMatrixWorld(); } if (S.zoom){ camera.fov = 16; camera.updateProjectionMatrix(); } break;
  }
  return S.type + ' ' + STORY.step; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 800})
        await ctx.add_init_script("try{ localStorage.clear(); localStorage.setItem('lk-fri-save', JSON.stringify({idx:1,money:9000,x:0,z:0,done:false})); }catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e) + ' ' + (e.stack or '')[:400])); pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
        await pg.goto(Path('test.html').resolve().as_uri())
        for _ in range(200):
            await pg.wait_for_timeout(500)
            if await pg.evaluate("typeof lobbyOn!=='undefined' && document.getElementById('loader').hidden"): break
        await pg.evaluate("window.__noConfirm=true; startGame(true); 0"); await pg.wait_for_timeout(2500)
        for _ in range(30):
            if not await pg.evaluate("!!UI.dlg"): break
            await pg.evaluate("document.getElementById('dlg').click()"); await pg.wait_for_timeout(150)
        await pg.evaluate("if(G.inside) HOMEexit(); G.hour=13; setTime(13); 0"); await pg.wait_for_timeout(800)
        main0 = await pg.evaluate("JSON.stringify({idx:STORY.idx, step:STORY.step, obj:document.getElementById('obj-t').textContent, k:document.getElementById('obj-k').textContent})")
        print('hoved før', main0)
        for Q in await pg.evaluate("SQ.map(q => q.id)"):
            if ONLY and Q not in ONLY: continue
            m0 = await pg.evaluate("STORY.money")
            # tillit og samtale med informanten
            r = await pg.evaluate(f"""(() => {{ const Q = SQ.find(q => q.id === '{Q}'), I = inf(Q.giver); lo().trust[I.id] = 2; lo().met[I.id] = lo().day + 1; I.p = I.at(); PL.x = I.p.x + 1; PL.z = I.p.z; infTalk(I); const b = [...document.querySelectorAll('#info-btn button')].find(b => b.textContent.startsWith('Oppdrag')); if (!b) return 'ingen knapp'; b.click(); return 'ok'; }})()""")
            await pg.wait_for_timeout(400)
            log = []; last = None; n = 0
            for i in range(700):   # skygging av gjesten i S10 tar ca. 5 min (444 m i gangfart)
                s = await pg.evaluate(STEP)
                if s != last: log.append(s); last = s
                if s == 'ferdig': break
                await pg.wait_for_timeout(250 if not s.startswith('tail') else 600)
            await pg.wait_for_timeout(300)
            st = await pg.evaluate(f"JSON.stringify({{done: sqx().done.includes('{Q}'), money: STORY.money - {m0}, trust: lo().trust[SQ.find(q => q.id === '{Q}').giver], step: STORY.step, obj: document.getElementById('obj-t').textContent, k: document.getElementById('obj-k').textContent, actors: Object.keys(STORY.actors).join(',')}})")
            print(Q, r, st); print('   ', ' > '.join(log)[:400])
        await pg.evaluate('if (DRIVE.on) driveExit(true); 0'); print('hoved etter', await pg.evaluate("JSON.stringify({idx:STORY.idx, step:STORY.step, obj:document.getElementById('obj-t').textContent, ev: lo().ev.map(e=>e.k).join(',')})"))
        await pg.evaluate("storySave(); 0"); print('lagret side', await pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('lk-fri-save')).ph.x.side)"))
        print('\n'.join(errs[:20])); await b.close()
asyncio.run(main())
