"""Bildetid i synlig Chrome, 1100 x 750, høy profil, pikselforhold låst til 1.
python3 tests/ytelse.py <html> [ut.json]   Moduser: ro (Torvet), gange og løp (Markens), bil, topp (Odderøya)."""
from pathlib import Path
import sys, json
from playwright.sync_api import sync_playwright
html = sys.argv[1]; stats = {}
with sync_playwright() as p:
  b = p.chromium.launch(channel='chrome', headless=False)
  pg = b.new_page(viewport={'width': 1100, 'height': 750}, device_scale_factor=1)
  pg.add_init_script("localStorage.setItem('lk-fri-gfx','high');localStorage.setItem('lk-fri-migr','1')")
  pg.goto(Path(html).resolve().as_uri()); pg.wait_for_function('typeof lobbyOn!=="undefined" && lobbyOn', timeout=90000)
  pg.evaluate("""window.__noConfirm=true;startGame(false);UI.dlg=null;document.getElementById('dlg').hidden=true;HOMEexit();STORY.cine=null;clearActors();setTime(14);dynRes=()=>{};renderer.setPixelRatio(1);0""")
  for mode in ['ro', 'gange', 'løp', 'bil', 'topp']:
    pg.evaluate("""mode=>{const p=spotNear(...(mode==='topp'?[436,1498]:mode==='ro'?[-37,9]:[-295,14]));PL.x=p.x;PL.z=p.z;PL.yaw=-2.34;if(mode==='bil')driveEnter(DRIVE.spots.find(s=>s.m));}""", mode)
    pg.wait_for_timeout(1500)
    if mode in ['gange', 'løp', 'bil']: pg.keyboard.down('w')
    if mode == 'løp': pg.keyboard.down('Shift')
    stats[mode] = pg.evaluate("""async()=>{const a=[];let t=await new Promise(requestAnimationFrame);const start=t;do{let v=await new Promise(requestAnimationFrame);a.push(v-t);t=v}while(t-start<5000);a.sort((a,b)=>a-b);return {fps:Math.round(10000*a.length/(t-start))/10,ms:[.5,.95,.99].map(p=>+a[Math.floor(p*a.length)].toFixed(1)),calls:renderer.info.render.calls,tri:renderer.info.render.triangles}}""")
    pg.keyboard.up('w'); pg.keyboard.up('Shift')
    if mode == 'bil': pg.evaluate('driveExit(true);0')
    print(mode, stats[mode], flush=True)
  b.close()
if len(sys.argv) > 2: Path(sys.argv[2]).write_text(json.dumps(stats, indent=1, ensure_ascii=False))
