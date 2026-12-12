from pathlib import Path
import sys,json
from playwright.sync_api import sync_playwright
baseline=sys.argv[1]=='--baseline'
out=Path('.renaissance') if baseline else Path('docs/visuell')/sys.argv[1]
out.mkdir(exist_ok=True,parents=True)
views=dict(Markens=[-295,3,14,-230,3,75],Torvet=[-50,4,25,-72,4,12],Domkirken=[-35,21,22,-129,30,16],Posebyen=[91,3,-284,157,4,-351],Fiskebrygga=[-63,5,584,-96,5,608],Kilden=[-110,9,756,-35,12,798],Kunstsilo=[-60,14,870,11,15,890],Bystranda=[605,5,25,617,1,90],Odderøya=[410,24,1540,500,5,1660],Christiansholm=[326,12,196,383,7,229],Strandpromenaden=[170,8,410,182,4,350],Tangen=[694,14,100,623,8,-63],Havna=[-220,12,680,-62,8,610],Boliggate=[-92,3,-204,-3,4,-296],Kryss=[-222,10,272,-174,3,324],Park=[-69,3,-17,-84,3,-37],Skog=[382,6,1458,423,3,1502],Butikker=[-356,3,-44,-310,3,0],Bakke=[385,5,1420,436,1,1498],Hjem=[0,2,2,0,1,-3])
errors=[]
profile=sys.argv[2] if len(sys.argv)>2 else 'high'
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=False)
 pg=b.new_page(viewport={'width':1100,'height':750},device_scale_factor=1)
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda m:errors.append(m.text[:400]) if m.type=='error' else None)
 pg.add_init_script("localStorage.setItem('lk-fri-gfx','"+profile+"')")
 pg.goto('http://127.0.0.1:8787/test.html' if baseline else Path('docs/visuell/start.html' if sys.argv[1]=='for' else 'index.html').resolve().as_uri())
 pg.wait_for_function('typeof lobbyOn!=="undefined" && lobbyOn',timeout=90000)
 pg.evaluate("""window.__noConfirm=true;startGame(false);UI.dlg=null;document.getElementById('dlg').hidden=true;HOMEexit();STORY.cine=null;clearActors();setTime(14);0""")
 stats={}
 if baseline:
  import platform
  gpu=pg.evaluate("""()=>{const gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return {gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'ukjent',webgl:gl.getParameter(gl.VERSION),gfx:G.gfx}}""")
  gpu.update(system=platform.platform(),browser=b.version)
  print(gpu,flush=True)
  (out/'gpu.json').write_text(json.dumps(gpu,indent=2),encoding='utf-8')
 for mode in ['ro','gange','løp','bil','topp']:
  pg.evaluate("""mode=>{const p=spotNear(...(mode==='topp'?[436,1498]:mode==='ro'?[-37,9]:[-295,14]));PL.x=p.x;PL.z=p.z;PL.yaw=-2.34;if(mode==='bil')driveEnter(DRIVE.spots.find(s=>s.m));}""",mode)
  pg.wait_for_timeout(700)
  if mode in ['gange','løp','bil']: pg.keyboard.down('w')
  if mode=='løp':pg.keyboard.down('Shift')
  stats[mode]=pg.evaluate("""async()=>{const x=PL.x,z=PL.z,a=[];let t=await new Promise(requestAnimationFrame);const start=t;do{let v=await new Promise(requestAnimationFrame);a.push(v-t);t=v}while(t-start<4000);a.sort((a,b)=>a-b);return {fps:Math.round(10000*a.length/(t-start))/10,ms:[.5,.95,.99].map(p=>+a[Math.floor(p*a.length)].toFixed(2)),meter:+Math.hypot(PL.x-x,PL.z-z).toFixed(2),ratio:renderer.getPixelRatio(),calls:renderer.info.render.calls,tri:renderer.info.render.triangles,tex:renderer.info.memory.textures}}""")
  pg.keyboard.up('w');pg.keyboard.up('Shift')
  if mode=='bil':pg.evaluate('driveExit(true);0')
  print(mode,stats[mode],flush=True)
 (out/'profil.json').write_text(json.dumps(stats,indent=2))
 if baseline:
  b.close()
  if errors:raise RuntimeError(errors[:2])
  if any(stats[k]['meter'] < 1 for k in ('gange','løp','bil')):raise RuntimeError('Ingen bevegelse i målevinduet')
  sys.exit(0)
 pg.add_style_tag(content="body > :not(#gl){display:none!important} body::after{display:none!important}")
 pg.evaluate("""PL.av.g.visible=false;dynRes=()=>{};renderer.setPixelRatio(1);dispatchEvent(new Event('resize'));window.fix=([x,y,z,a,h,c,t])=>{if(!G.inside){PL.x=x;PL.z=z}setTime(t);cameraUpdate=()=>{camera.position.set(x,y+(G.inside?0:terrD(x,z)),z);camera.lookAt(a,h+(G.inside?0:terrD(a,c)),c);};};0""")
 for i,(name,v) in enumerate(views.items()):
  if sys.argv[1]=='pilot' and name not in ['Torvet','Markens','Park','Domkirken']:continue
  if name=='Hjem':pg.evaluate("enterInterior('home');0")
  for hour in [7,12,17,21,23.5]:
   pg.evaluate('v=>fix(v)',v+[hour]);pg.wait_for_timeout(420)
   pg.screenshot(path=str(out/f'{name}-{hour}.jpg'),quality=86)
  print(name,flush=True)
 b.close()
(out/'feil.json').write_text(json.dumps(errors[:10]))
assert not errors,errors[:2]
