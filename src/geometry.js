// Klipp fortau i plan før terrenget deler dem. Behold uv ved alle skjæringer.
function cutWalk(g){
  bldAt(0,0);
  const cache=new Map(), out=new GB();
  function cutters(b){
    if(cache.has(b)) return cache.get(b);
    const pts=b.r.map(p=>new THREE.Vector2(...p));
    const list=THREE.ShapeUtils.triangulateShape(pts,[]).map(ids=>{
      const t=ids.map(i=>b.r[i]);
      if(signedArea(t)<0)t.reverse();
      return t.map(([x,z],i)=>{
        const [u,v]=t[(i+1)%3], dx=u-x,dz=v-z;
        return p=>dx*(p[2]-z)-dz*(p[0]-x)+.012*Math.hypot(dx,dz);
      });
    });
    cache.set(b,list);return list;
  }
  for(let i=0;i<g.i.length;i+=3){
    const tri=g.i.slice(i,i+3).map(k=>[g.p[3*k],g.p[3*k+1],g.p[3*k+2],g.u[2*k],g.u[2*k+1]]);
    const X=tri.map(p=>p[0]),Z=tri.map(p=>p[2]),near=new Set();
    for(let a=Math.floor(Math.min(...X)/24);a<=Math.floor(Math.max(...X)/24);a++)
      for(let b=Math.floor(Math.min(...Z)/24);b<=Math.floor(Math.max(...Z)/24);b++)
        for(const building of _bGrid.get(a+','+b)||[])near.add(building);
    let parts=[tri];
    for(const b of near){
      if(!b.r.some(([x,z])=>x>=Math.min(...X)-.02)&&!b.r.some(([x,z])=>z>=Math.min(...Z)-.02))continue;
      for(const planes of cutters(b)){
        const next=[];
        for(const poly of parts){
          if(planes.some(f=>poly.every(p=>f(p)<0))){next.push(poly);continue}
          let rest=poly;
          for(const f of planes){
            const outside=tinClipPoly(rest,p=>-f(p));
            if(outside.length>2)next.push(outside);
            rest=tinClipPoly(rest,f);
            if(rest.length<3)break;
          }
        }
        parts=next;
      }
    }
    for(const poly of parts){
      const first=out.v;
      for(const [x,y,z,u,v] of poly)out.vert(x,y,z,0,1,0,u,v,WHITE);
      for(let j=2;j<poly.length;j++)out.tri(first,first+j-1,first+j);
    }
  }
  return out;
}
// Finn eksakte ytterverdier i skjæringen mellom grunnflate og høydenett.
function footRange(b){
  const h=b.i||[], v=p=>new THREE.Vector2(...p), pts=[b.r,...h].flat();
  let low=Infinity,high=-Infinity;
  for(const t of THREE.ShapeUtils.triangulateShape(b.r.map(v),h.map(r=>r.map(v))))
    tinPieces(t.map(i=>[pts[i][0],0,pts[i][1]]),poly=>{
      for(const [x,_,z] of poly){const d=terrD(x,z);low=Math.min(low,d);high=Math.max(high,d)}
    });
  return [low,high];
}
// Asfalt: innenfor halve veibredden fra en bilvei, eller i en kryssplate. segs: forhåndsfiltrerte segmenter for fart.
function inAsphalt(x,z,segs,js){
  for(const [a,b,w] of segs||roadSegs(x,z,60)){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;let t=((x-a[0])*dx+(z-a[1])*dz)/L2;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<=w/2)return true}
  for(const j of js||juncs(x,z,60))if(Math.hypot(x-j.x,z-j.z)<=j.w/2)return true;
  return false;
}
function roadSegs(x,z,R){const out=[];for(const r of C.roads){if(!CARK.has(r.k))continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];if(Math.min(a[0],b[0])>x+R||Math.max(a[0],b[0])<x-R||Math.min(a[1],b[1])>z+R||Math.max(a[1],b[1])<z-R)continue;out.push([a,b,r.w])}}return out}
function juncs(x,z,R){return [...(W.junctions||new Map()).values()].filter(j=>j.n>=2&&Math.hypot(j.x-x,j.z-z)<R+j.w)}
// Gangfelt fra kant til kant: kutt stripen der den går inn på fortauet, og forleng den der den stopper i kjørebanen.
function crossEdges(path){
  const a=path[0],b=path[path.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)return null;
  const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,segs=roadSegs(mx,mz,L/2+30),js=juncs(mx,mz,L/2+30);
  const step=.1,s0=-16,flags=[];for(let s=s0;s<=L+16;s+=step)flags.push(inAsphalt(a[0]+ux*s,a[1]+uz*s,segs,js));
  let best=null;for(let i=0;i<flags.length;){if(!flags[i]){i++;continue}let k=i;while(k<flags.length&&flags[k])k++;
    const lo=s0+i*step,hi=s0+(k-1)*step,mid=L/2,score=(lo<=mid&&hi>=mid?1e3:0)+(hi-lo);if(!best||score>best[2])best=[lo,hi,score];i=k}
  if(!best||best[1]-best[0]<2.5||best[1]-best[0]>32)return null;
  if(best[0]<=s0+step||best[1]>=L+16-step)return null;   // veien fortsetter langs stripen: ikke et ekte tverrgående gangfelt
  const A=[a[0]+ux*(best[0]-.3),a[1]+uz*(best[0]-.3)],B=[a[0]+ux*(best[1]+.3),a[1]+uz*(best[1]+.3)];
  for(const e of [A,B])if(inAsphalt(e[0],e[1],segs,js)||!walkable(e[0],e[1],.12))return null;   // slutter i en annen vei, i sjøen eller i et hus
  return [A,B];
}
function crossing(path){
  const a=path[0],b=path[path.length-1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(len<.5)return path;
  const u=(b[0]-a[0])/len,v=(b[1]-a[1])/len;
  return path.map((p,i)=>{
    if(i&&i!==path.length-1)return p;
    const sign=i?1:-1;
    for(let d=0;d<=4;d+=.2){
      const x=p[0]+sign*u*d,z=p[1]+sign*v*d;
      if(insideBld(x,z))break;
      if(!onCarriage(x,z)&&walkable(x,z,.12))return [x,z];
    }
    for(let d=.25;d<=2.5;d+=.25){
      for(const k of [-1,1]){
        const x=p[0]+k*d*u,z=p[1]+k*d*v;
        if(!onCarriage(x,z)&&walkable(x,z,.12))return [x,z];
      }
    }
    for(let d=.4;d<=4;d+=.4)for(const k of [-1,1])for(const t of [0,.4,.8,1]){
      const x=p[0]+d*(u*sign-v*k*t),z=p[1]+d*(v*sign+u*k*t);
      if(!onCarriage(x,z)&&walkable(x,z,.12)&&!insideBld((p[0]+x)/2,(p[1]+z)/2))return [x,z];
    }
    return p;
  });
}

// Del ganglinjen ved ufremkommelige felt. Behold originalen for måling.
function laneSections(l){
  if(!l.off)return [l];
  const spans=[];
  let from=0;
  const end=t=>{if(t-from>=2)spans.push({...l,start:from,len:t-from})};
  for(let t=0;t<l.len;t+=.5){
    const [x,z]=laneAt(l,t);
    if(insideBld(x,z)||!onLand(x,z)){end(t-.5);from=t+.5}
  }
  end(l.len);
  return spans;
}
