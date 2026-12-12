from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch()
 pg=b.new_page(viewport={'width':930,'height':580})
 pg.on('pageerror',lambda e:print(e.stack[:400]))
 pg.on('console',lambda m:print(m.type,m.text[:260]) if m.type in ['warning','error'] else None)
 pg.goto(Path('index.html').resolve().as_uri())
 pg.wait_for_function("typeof lobbyOn!=='undefined' && lobbyOn",timeout=90000)
 pg.wait_for_timeout(4500)
 print(pg.evaluate('[G.t,renderer.info.render.calls,renderer.getContext().isContextLost()]'))
 b.close()
