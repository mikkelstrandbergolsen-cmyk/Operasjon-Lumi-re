"""Lokal måling i Chromium. Kjør uten parallelle tester for sammenlignbare tall."""
from pathlib import Path
import json,sys
visible="--vindu" in sys.argv
from playwright.sync_api import sync_playwright
out={}
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome" if visible else None,headless=not visible)
    page=b.new_page(viewport={'width':1100,'height':750})
    page.on('pageerror',lambda e:print(e))
    page.goto(Path('docs/sammenlign.html').resolve().as_uri())
    for button in page.locator('nav button').all():
        button.click()
        page.wait_for_function('Array.from(document.images).every(i=>i.complete && i.naturalWidth===1120)')
    page.locator('nav button').first.click()
    page.screenshot(path='docs/sammenligning.jpg')
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("typeof lobbyOn!=='undefined' && lobbyOn",timeout=120000)
    page.evaluate("""window.__noConfirm=true;startGame(false);UI.dlg=null;document.getElementById('dlg').hidden=true;
    HOMEexit();STORY.cine=null;clearActors();setTime(15);0""")
    out["driver"]=page.evaluate("""()=>{const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Ukjent'}""")
    for name,pos in [('Torvet',[-37,9]),('Odderøya',[436,1498])]:
        page.evaluate('([x,z])=>{const p=spotNear(x,z); PL.x=p.x;PL.z=p.z;PL.yaw=0;PL.pitch=.2;}',pos)
        page.wait_for_timeout(3000)
        out[name]=page.evaluate("""async()=>{const a=[];let t=await new Promise(requestAnimationFrame);
        const end=t+5500;
        do {const now=await new Promise(requestAnimationFrame);a.push(now-t);t=now}while(t<end);
        a.sort((x,y)=>x-y);return {x:PL.x,z:PL.z,profil:G.gfx,pikselforhold:renderer.getPixelRatio(),
        bilder:a.length,fps:1000*a.length/a.reduce((x,y)=>x+y),median_ms:a[Math.floor(a.length*.5)],p95_ms:a[Math.floor(a.length*.95)]}}""")
    b.close()
Path('docs/vindu.json' if visible else 'docs/bildetid.json').write_text(json.dumps(out,indent=2))
print(out)
