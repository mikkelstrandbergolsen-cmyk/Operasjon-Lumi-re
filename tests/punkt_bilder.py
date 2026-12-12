"""Før/etter-bilder med låste kameravinkler for ett punkt i del 2.
python3 tests/punkt_bilder.py <html> <utmappe> <sett> [timer]   sett: vei | lys | ..."""
from pathlib import Path
import sys, json
from playwright.sync_api import sync_playwright
SETT = {
 'vei': dict(Kryss=[-222,6,272,-190,0,300], Boliggate=[-92,3,-204,-40,0,-250], Gangfelt1=[-186.2,2.2,-72.7,-197,0,-84], Gangfelt2=[-49.5,2.2,56,-38,0,67], Gangfelt3=[-118.3,2.2,156.8,-129,0,169], Bredt=[24.4,2.6,-79.2,11,0,-88], Gangfelt4=[-251.5,2.2,-135.4,-263,0,-147]),
 'bygg': dict(A=[-360,18,90,-377.8,8,60.8], B=[-370,18,-15,-391.9,6,-37.1], C=[-150,16,270,-174.8,6,251.3], D=[430,16,-235,410.1,6,-256.4], E=[-335,16,58,-355.9,8,36.0], F=[-90,16,-405,-113.1,5,-422.2]),
 'tak': dict(Markens=[-300,1.8,8,-262,4,44], Markens2=[-205,1.8,98,-240,5,66], Takutsikt=[-185,42,35,-120,8,100], Posebyen=[-40,22,-255,-5,5,-300], Gate=[-45,1.8,258,-10,4,285], Trehus=[-30,2.2,-258,-41,5,-275]),
 'odd': dict(Sti=[408,1.8,1671,414,1.5,1690], Sti2=[560,1.8,1689,590,1.5,1668], Svaberg=[330,5,1520,362,0,1590], Skog=[400,2,1200,450,5,1250], Utsikt=[150,70,850,420,10,1350]),
 'lm': dict(Raadhus=[-18,2.5,-22,4,7,-50], Raadhus2=[30,8,-20,4,6,-50], Stasjon=[-498,2.5,102,-514,7,74], Stasjon2=[-470,10,95,-500,6,74], Christiansholm=[345,4,262,383,6,229]),
 'bydel': dict(Posebyen=[-30,2.2,-258,-41,5,-275], Posebyen2=[60,24,-240,95,3,-290], Gjerde=[-1.0,2.2,-390.8,1.06,0.6,-386.37], Tangen=[745,2.2,-95,700,6,-130], Tangen2=[700,30,-60,620,5,-150], Bystranda=[588,1.8,8,622,1,42], Bystranda2=[560,14,90,610,1,30]),
 'vann': dict(Havn=[290,4,380,230,0,430], Speil=[330,2.2,300,383,4,229], Strand=[560,6,90,660,0,0], Svaberg=[330,5,1520,362,0,1590], Gjestehavn=[520,6,60,470,0,150]),
 'lys': dict(Wergeland=[-62,3,-14,-84,2,-37], Wergeland2=[-105,2.5,-58,-84,2,-37], Torvet=[-50,4,25,-72,4,12], Kryss=[-222,6,272,-190,0,300], Festning=[326,8,196,383,5,229]),
}
html, out, sett = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
timer = [float(t) for t in sys.argv[4].split(',')] if len(sys.argv) > 4 else [12, 21]
out.mkdir(parents=True, exist_ok=True); errors = []
with sync_playwright() as p:
  b = p.chromium.launch(channel='chrome', headless=False)
  pg = b.new_page(viewport={'width': 1100, 'height': 750}, device_scale_factor=1)
  pg.on('pageerror', lambda e: errors.append(str(e)))
  pg.add_init_script("localStorage.setItem('lk-fri-gfx','high');localStorage.setItem('lk-fri-migr','1')")
  pg.goto(Path(html).resolve().as_uri())
  pg.wait_for_function('typeof lobbyOn!=="undefined" && lobbyOn', timeout=90000)
  pg.evaluate("""window.__noConfirm=true;startGame(false);UI.dlg=null;document.getElementById('dlg').hidden=true;HOMEexit();STORY.cine=null;clearActors();0""")
  pg.add_style_tag(content="body > :not(#gl){display:none!important} body::after{display:none!important}")
  pg.evaluate("""PL.av.g.visible=false;dynRes=()=>{};renderer.setPixelRatio(1);dispatchEvent(new Event('resize'));window.fix=([x,y,z,a,h,c,t])=>{PL.x=x;PL.z=z;setTime(t);cameraUpdate=()=>{camera.position.set(x,y+terrD(x,z),z);camera.lookAt(a,h+terrD(a,c),c);};};0""")
  for name, v in SETT[sett].items():
    for t in timer:
      pg.evaluate('v=>fix(v)', v + [t]); pg.wait_for_timeout(900)
      pg.screenshot(path=str(out / f'{name}-{t:g}.jpg'), quality=85)
  info = pg.evaluate("({calls:renderer.info.render.calls,tri:renderer.info.render.triangles,tex:renderer.info.memory.textures})")
  b.close()
print(json.dumps(info)); assert not errors, errors[:2]
