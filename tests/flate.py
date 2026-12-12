from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=False)
 pg=b.new_page()
 pg.goto(Path(sys.argv[1]).resolve().as_uri())
 pg.wait_for_function("typeof lobbyOn!=='undefined' && lobbyOn",timeout=90000)
 res=pg.evaluate("""()=>{
 const out={bygg:0,hjorner:0,tin:0,gap:0,hoydeforskjell:0,gjennomTak:0,fortau:0,treff:0,gangfelt:0,ender:0,kilden:[]};
 for(const b of C.bld){
  if(b.gy==null||b.m)continue;
  out.bygg++;
  const r=b.r,holes=b.i||[], all=[r,...holes].flat(), V=p=>new THREE.Vector2(...p);
  out.hjorner+=all.length;
  let lo=Infinity,hi=-Infinity;
  for(const ids of THREE.ShapeUtils.triangulateShape(r.map(V),holes.map(h=>h.map(V)))){
    tinPieces(ids.map(i=>[all[i][0],0,all[i][1]]),poly=>{
      for(const [x,_,z] of poly){const h=terrD(x,z);out.tin++;lo=Math.min(lo,h);hi=Math.max(hi,h)}
    });
  }
  if((b.foot??b.gy)-lo>.30)out.gap++;
  if(hi-b.gy>.30)out.hoydeforskjell++;
  if(hi>b.gy+b.h+(b.lift||0))out.gjennomTak++;
 }
 for(const m of W.terrMeshes){
  if(m.material.map!==TX.walk)continue;
  const g=m.geometry,p=g.attributes.position,I=g.index;
  for(let i=0;i<(I?I.count:p.count);i+=3){
   const a=[0,1,2].map(k=>I?I.getX(i+k):i+k);
   out.fortau++;
   if(a.some((v,j)=>{let u=a[(j+1)%3];return insideBld(p.getX(v),p.getZ(v))||insideBld((p.getX(v)+p.getX(u))/2,(p.getZ(v)+p.getZ(u))/2)}))out.treff++;
  }
 }
 for(const path of W.crossDrawn||C.cross.filter(c=>c.m&&c.p).map(c=>c.p)){
   out.gangfelt++;
   for(const p of [path[0],path[path.length-1]])if(!walkable(...p,.1)||onCarriage(...p))out.ender++;
 }
 const pos=spotNear(P.kilden.x-50,P.kilden.z-50);
 out.kilden=[pos.x,pos.z,onLand(pos.x,pos.z),C.land.some(([r,hs])=>pip(pos.x,pos.z,r)&&!hs.some(h=>pip(pos.x,pos.z,h)))];
 return out;
 }""")
 print(json.dumps(res,indent=2))
 b.close()
