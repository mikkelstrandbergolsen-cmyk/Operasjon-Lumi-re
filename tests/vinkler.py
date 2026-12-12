from pathlib import Path
import asyncio,sys,os,json
from playwright.async_api import async_playwright
views={
'domkirken':[-35,21,22,-129,30,16,16],
'kilden':[-110,9,756,-35,12,798,18],
'havn':[-63,6,584,-96,5,608,20.8],
'strand':[605,6,25,617,1,90,13],
'park':[-69,3,-17,-84,3,-37,15],
'gate':[-69,4,-17,-84,3,-37,23.8],
'kyst':[410,24,1540,500,5,1660,19]}
async def run():
 out=sys.argv[2]
 os.makedirs(out,exist_ok=True)
 async with async_playwright() as p:
  b=await p.chromium.launch()
  page=await b.new_page(viewport={'width':1120,'height':700})
  page.on('pageerror',lambda e:print(e))
  page.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
  await page.goto(Path(sys.argv[1]).resolve().as_uri())
  await page.wait_for_function('typeof lobbyOn!=="undefined" && lobbyOn',timeout=150000)
  await page.evaluate("""window.__noConfirm=true; startGame(false); UI.dlg=null; document.getElementById('dlg').hidden=true; HOMEexit(); STORY.cine=null;clearActors(); document.body.classList.remove('photo');
  window.fix=([x,y,z,a,h,c,t])=>{PL.x=x;PL.z=z;setTime(t);cameraUpdate=()=>{camera.position.set(x,y+terrD(x,z),z);camera.lookAt(a,h+terrD(a,c),c);};};0""")
  await page.add_style_tag(content="body > :not(#gl){display:none!important}")
  for name,v in views.items():
   await page.evaluate('v=>fix(v)',v)
   await page.wait_for_timeout(3500 if name=='domkirken' else 1800)
   await page.screenshot(path=f'{out}/{name}.jpg',quality=88)
  await b.close()
asyncio.run(run())
