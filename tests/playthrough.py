import os, sys, asyncio, time
from playwright.async_api import async_playwright
ARGS = [] if sys.platform == "darwin" else ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); pg = await b.new_page(viewport={'width': 1100, 'height': 700})
        errs = []; pg.on('pageerror', lambda e: errs.append('PAGEERR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file://' + os.path.abspath('test.html'))
        for i in range(60):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("!!document.getElementById('loader').hidden"): break
        await pg.evaluate("window.__noConfirm = true; localStorage.clear()"); await pg.click('#b-new'); await pg.wait_for_timeout(1500)
        # kjør gjennom stegene med juks: teleporter, trykk E, hopp over dialoger
        cheat = """(() => { const M = MISSIONS[STORY.idx]; if (!M) return 'FERDIG'; const S = M.steps[STORY.step]; if (!S) return 'mellom';
          if (UI.dlg){ document.getElementById('dlg').click(); return 'dlg ' + S.type; }
          if (POKER.on){ const b = document.querySelector('#poker .pk-b[data-a=call]'); if (!b.disabled) b.click(); return 'poker'; }
          const t = STORY.target; if (!t && ['goto','escort','talk'].includes(S.type)) return 'vent ' + STORY.idx + ':' + STORY.step + ' ' + S.type;
          if (S.type === 'goto' || S.type === 'escort'){ PL.x = t.x; PL.z = t.z; if (S.type === 'escort'){ const v = STORY.actors[S.who]; v.x = t.x + 1; v.z = t.z; } }
          if (S.type === 'talk'){ PL.x = t.x + 1.5; PL.z = t.z; IN.act = true; }
          if (S.type === 'search'){ PL.x = STORY.st.item.x; PL.z = STORY.st.item.z; IN.act = true; }
          if (S.type === 'tail'){ const k = STORY.actors[S.who]; PL.x = k.x - 15; PL.z = k.z; if (k.path) { k.pi = k.path.length; k.done = true; } }
          if (S.type === 'leave') HOMEexit();
          if (S.type === 'enter') enterInterior(S.k);
          if (S.type === 'casino'){ const t = CAS.tables.find(t => t.k === 'poker'); PL.x = t.x; PL.z = t.z; IN.act = true; }
          if (S.type === 'photo'){ nextStep(); document.body.classList.remove('photo'); }
          if (S.type === 'chase'){ const k = STORY.actors[S.who]; PL.x = k.x + 1; PL.z = k.z; }
          if (S.type === 'stealth'){ for (const id of S.guards) STORY.actors[id].x += 500; PL.x = STORY.st.goal.x; PL.z = STORY.st.goal.z; IN.act = true; }
          return STORY.idx + ':' + STORY.step + ' ' + S.type; })()"""
        seen = []; t0 = time.time()
        for k in range(800):   # tilfeldige pokerhender kan ta over 100 s
            r = await pg.evaluate(cheat)
            if not seen or seen[-1] != r: seen.append(r)
            if r == 'FERDIG': break
            await pg.wait_for_timeout(250)
        print(' | '.join(seen)); print('tid', round(time.time() - t0), 's'); print('\n'.join(errs[:10]))
        await pg.screenshot(path='tests/shots/d_end.png'); await b.close()
asyncio.run(main())
