from pathlib import Path
import os, asyncio, sys
from playwright.async_api import async_playwright
ARGS = [] if sys.platform in ("darwin","win32") else ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); pg = await b.new_page(viewport={'width': 1280, 'height': 760})
        errs = []; pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error',) else None); pg.on('pageerror', lambda e: errs.append('PAGEERR: ' + str(e)))
        await pg.goto(Path('test.html').resolve().as_uri())
        for i in range(120):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("!!document.getElementById('loader').hidden && lobbyOn"): break
        await pg.evaluate("window.__noConfirm = true; startGame(false); UI.dlg && (UI.dlg=null); document.getElementById('dlg').hidden=true; HOMEexit(); STORY.cine=null")
        await pg.wait_for_timeout(1500)
        for sh in sys.argv[1:]:
            name, code = sh.split('=', 1); r = await pg.evaluate(code); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'tests/shots/{name}.png'); print(name, r)
        print('\n'.join(errs[:20]))
        await b.close()
asyncio.run(main())
