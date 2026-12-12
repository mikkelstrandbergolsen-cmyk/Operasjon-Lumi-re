// Lokale Blender-moduler. Bare synlige nærområder fyller instansbufferne.
const Kyst={pilot:false,geo:{},batch:{},cells:new Map(),wind:{value:0},boats:[]};
function coastGeo(key){
 if(Kyst.geo[key])return Kyst.geo[key];
 const [v,c,t]=KYST[key],p=[],colors=[],geo=new THREE.BufferGeometry();
 const palette=c.map(x=>lin('#'+x));
 for(const [a,b,d,k] of t)for(const i of [a,b,d]){p.push(...v[i]);colors.push(...palette[k].toArray())}
 geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 return Kyst.geo[key]=geo;
}
function coastAdd(k,x,y,z,a,s=1,h=s,d=s){
 if(Kyst.pilot && (x< -395||x>80||Math.abs(z)>140))return;
 const cell=Math.floor(x/50)+','+Math.floor(z/50);
 if(!Kyst.cells.has(cell))Kyst.cells.set(cell,[]);
 Kyst.cells.get(cell).push({k,x,y,z,a,s,h,d});
}
function fronts(st,a,c,nx,nz,L,base,eave){
 if(['glass','plain','gothic'].includes(st.kind))return;
 const shop=st.shop&&eave-base>6, bottom=base+(shop?4.2:0), H=eave-bottom;
 const n=Math.max(1,Math.round(L/st.bay)), rows=Math.max(1,Math.round(H/st.fh)), h=H/rows;
 const angle=Math.atan2(nx,nz),type=Math.abs(Math.round(a[0]+3*c[1]))%4;
 for(let j=0;j<n;j++){
  const u=(j+.5)/n,x=a[0]+u*(c[0]-a[0])+nx*.087,z=a[1]+u*(c[1]-a[1])+nz*.087;
  const dy=(TERR.anchor||0)-terrD(x,z);
  const door=!shop && j===Math.floor(n*.35) && h>=2.5 && Math.abs(base+dy-GROUND)<.28;
  if(door)coastAdd('dor'+type,x,GROUND,z,angle);
  if(st.kind==='arch'||h<2)continue;
  const wood=st.kind==='wood',f=st.kind==='funk',wh=f?52:wood?70:78;
  for(let i=door?1:0;i<rows;i++){
   const y=bottom+dy+i*h;
   coastAdd('karm'+type,x,y+h*(128-(f?40:26)-wh)/128,z,angle,L/n*(f?112:wood?47:53)/138,h*wh/192,1);
   if(i&&f&&j%3===0&&L/n>2.4)coastAdd('balkong',x,y+.06,z,angle);
  }
 }
}
function leafMaterial(){
 const c=cnv(256,256),g=c.getContext('2d'),r=rngSeed(187);
 for(let i=0;i<65;i++){
  const a=r()*6.28,l=30+r()*60;
  for(let j=0;j<14;j++){
   const t=l*j/14,x=128+Math.cos(a)*t,y=128+Math.sin(a)*t;
   g.beginPath();g.ellipse(x+r()*21-10,y+r()*21-10,3+r()*3,6+r()*7,a+r()*2,0,6.29);
   const b=Math.round(78+r()*82+(128-y)*.45);
   g.fillStyle='rgb('+[b,b,b-12]+')';g.fill();
  }
 }
 const map=new THREE.CanvasTexture(c);
 const mat=new THREE.MeshLambertMaterial({map,alphaTest:.4,side:THREE.DoubleSide});
 mat.onBeforeCompile=function(s,r){
  THREE.Material.prototype.onBeforeCompile.call(this,s,r);s.uniforms.leafTime=Kyst.wind;
  s.vertexShader='uniform float leafTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.035*uv.y*sin(leafTime*1.9+instanceMatrix[3].x);');
 };
 return mat;
}
function grove(pos,tm,cm){
 const names=['bjork','gran','eik','furu','lind','rogn','lonn','kirsebaer'];
 const leaves=leafMaterial(),parts=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const colors=['#84a950','#365d42','#64833b','#4f774e','#9aad4e','#708b38','#7d9f40','#96a756'].map(lin);
 const winter=SEASON.mode==='winter',m=new THREE.Matrix4(),dummy=new THREE.Object3D();
 const card=new THREE.PlaneGeometry(1,1);
 function put(key,x,y,z,a,w,h,d,color,tilt=0){
  let b=Kyst.batch[key];
  if(!b){
   const cap=key==='blad'?13500:key.startsWith('karm')?1200:200;
   b=Kyst.batch[key]=new THREE.InstancedMesh(color?card:coastGeo(key),color?leaves:parts,cap);
   b.frustumCulled=false;b.receiveShadow=true;
   if(color)b.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);
   b.count=0;scene.add(b);
  }
  if(b.count>=b.instanceMatrix.count)return;
  dummy.position.set(x,y,z);dummy.rotation.set(tilt,a,0,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
  if(color)b.setColorAt(b.count,color);b.setMatrixAt(b.count++,dummy.matrix);
 }
 coastGround(pos);
 const orig=cm.instanceMatrix.array.slice(),prev=new Set();
 let ox=Infinity,oz=Infinity;
 W.treeDetail=()=>{
  Kyst.wind.value=G.t;
  const {x,z}=camera.position;
  if((x-ox)**2+(z-oz)**2<6)return;ox=x;oz=z;
  for(const b of Object.values(Kyst.batch))b.count=0;
  for(const i of prev)cm.instanceMatrix.array.set(orig.subarray(i*16,i*16+16),i*16);
  prev.clear();
  const range=ULTRA?105:G.gfx==='high'?75:G.gfx==='mid'?54:35;
  const near=[];
  pos.forEach(([u,v,s],i)=>{
   if(Kyst.pilot&&(u< -395||u>80||Math.abs(v)>140))return;
   const r=(u-x)**2+(v-z)**2;if(r<range*range)near.push([r,i]);
  });
  near.sort((a,b)=>a[0]-b[0]);
  for(const [r,i] of near.slice(0,ULTRA?110:G.gfx==='high'?66:38)){
   const [u,v,s,pine]=pos[i],kind=pine===1?3:v>1100?[1,3,0,3][i%4]:[0,4,2,6,5,4,7,0][i%8],k=names[kind]+(i%3?0:1),a=i*2.4;
   const f=Math.min(1,(range-Math.sqrt(r))/12);
   m.fromArray(orig,i*16).scale(dummy.scale.setScalar(Math.max(.001,1-f*.999)));cm.setMatrixAt(i,m);prev.add(i);
   put(k,u,1,v,a,s,s,s);
   const tone=winter?lin('#dddddd'):colors[kind];
   for(const [tx,ty,tz,size] of KYST[k][3]){
    const px=u+s*(Math.cos(a)*tx+Math.sin(a)*tz),pz=v+s*(Math.cos(a)*tz-Math.sin(a)*tx),w=size*s*1.38*f;
    for(let j=0;j<2;j++)put('blad',px,1+ty*s,pz,a+tx+j*1.57,w,w,1,tone,(j-.5)*1.05);
   }
  }
  cm.instanceMatrix.needsUpdate=true;
  for(let i=Math.floor((x-range)/50);i<=Math.floor((x+range)/50);i++)
   for(let j=Math.floor((z-range)/50);j<=Math.floor((z+range)/50);j++)
    for(const p of Kyst.cells.get(i+','+j)||[]){
     const d=Math.hypot(p.x-x,p.z-z);
     if(d>=range)continue;
     put(p.k,p.x,p.y,p.z,p.a,p.s,p.h,p.d);
     if(p.k.startsWith('busk'))for(const [tx,ty,tz,w] of KYST[p.k][3]){
       const a=p.a;
       put('blad',p.x+p.s*(Math.cos(a)*tx+Math.sin(a)*tz),1+ty*p.s,p.z+p.s*(Math.cos(a)*tz-Math.sin(a)*tx),a+tx*5,p.s*w,p.s*w,1,colors[2],-.32);
     }
    }
  for(const b of Object.values(Kyst.batch)){b.visible=!!b.count;b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true}
 };
}

// Skjær og buskfelt hentes fra kartets landdekke. Unngå kjørebaner og grunnmurer.
function coastGround(pos){
 const r=rngSeed(208),clear=(x,z)=>onLand(x,z)&&!onCarriage(x,z,1.5)&&!insideBld(x,z,1.8)&&!nearStreet(x,z);
 pos.forEach(([x,z,s],i)=>{
  if(i%3||!clear(x+1.4,z))return;
  coastAdd('busk'+(i%7%3),x+1.4,1,z,i,s*.82);
 });
 for(const area of C.areas){
  if(!['wood','grass','rock'].includes(area.k))continue;
  const ring=area.r,xx=ring.map(p=>p[0]),zz=ring.map(p=>p[1]);
  const x0=Math.min(...xx),z0=Math.min(...zz),w=Math.max(...xx)-x0,h=Math.max(...zz)-z0;
  for(let i=0;i<Math.min(5000,w*h/32);i++){
   const x=x0+w*r(),z=z0+h*r();
   if(!pip(x,z,ring)||!clear(x,z))continue;
   if(area.k==='rock'||(z>940&&Math.abs(terrD(x-2,z)-terrD(x+2,z))>1.1)){
    const s=1.2+r()*2;coastAdd('berg'+i%3,x,.82,z,r()*6,s,.65+r()*1.4,s);
   }else if(G.gfx!=='low')coastAdd('busk'+i%3,x,1,z,r()*6,.22+r()*.44);
  }
 }
}
function moor(){
 const types=['seil','snekke','sjark'],mat=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:25});
 noTerrain(mat);
 for(const pier of C.piers){
  const a=pier.p[0],b=pier.p[pier.p.length-1],l=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(l<8)continue;
  const u=(b[0]-a[0])/l,v=(b[1]-a[1])/l;
  for(let t=5;t<l;t+=13){
   const d=(Math.max(2.5,pier.w)*.5+2.3)*(t%2?1:-1),x=a[0]+t*u-d*v,z=a[1]+t*v+d*u;
   if(!onLand(a[0]+t*u,a[1]+t*v)||Kyst.boats.some(o=>Math.hypot(o.position.x-x,o.position.z-z)<10))continue;
   let ok=true;
   for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++)if(onLand(x+i*u-j*v,z+i*v+j*u)||terrD(x+i*u-j*v,z+i*v+j*u)>.1)ok=false;
   if(!ok)continue;
   const o=new THREE.Mesh(coastGeo(types[Kyst.boats.length%3]),mat);
   o.position.set(x,0,z);o.rotation.order='YXZ';o.rotation.y=Math.atan2(u,v);
   Kyst.boats.push(o);scene.add(o);
  }
 }
}
// Omtrentlig avstand til kysten fra landmasken. Ingen påstand om målte dybder.
function coastWater(){
 if(G.gfx==='low')return;
 const w=Math.ceil(W.mw/2),h=Math.ceil(W.mh/2),pixels=new Uint8Array(w*h).fill(60);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w;
  pixels[k]=W.land[j*2*W.mw+i*2]?0:Math.min(60,i?pixels[k-1]+1:60,j?pixels[k-w]+1:60);
 }
 for(let i=w*h-1;i>=0;i--)pixels[i]=Math.min(pixels[i],i%w<w-1?pixels[i+1]+1:60,i+w<w*h?pixels[i+w]+1:60);
 const map=new THREE.DataTexture(pixels,w,h,THREE.LuminanceFormat);
 map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
 const wm=W.water,compile=wm.onBeforeCompile;
 wm.onBeforeCompile=function(s,r){
  compile.call(this,s,r);
  s.uniforms.shore={value:map};s.uniforms.bounds={value:new THREE.Vector4(BB[0],BB[1],2*w,2*h)};
  s.vertexShader='varying vec2 port;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nport=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader='varying vec2 port;uniform sampler2D shore;uniform vec4 bounds;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 coast=(port-bounds.xy)/bounds.zw;
    float dist=texture2D(shore,coast).r*255.;
    if(all(greaterThan(coast,vec2(0.)))&&all(lessThan(coast,vec2(1.)))){
      float ripple=sin(dist*5.-tide*47.+sin(port.x*.61+port.y*.7));
      diffuseColor.rgb*=mix(vec3(1.45,1.65,1.28),vec3(.71,.9,1.),smoothstep(.0,14.,dist+.28*ripple));
      diffuseColor.rgb+=vec3(.095,.14,.15)*(1.-smoothstep(.3,1.6,dist))*(.55+.45*ripple);
    }`);
 };
 wm.customProgramCacheKey=()=> 'kyststripe';wm.needsUpdate=true;
}
const weather={mode:lsGet('lk-fri-weather')||'sun',cover:{value:0},time:{value:0}};
function cloudSky(){
 const m=skyMesh.material;
 m.uniforms.cover=weather.cover;m.uniforms.clockSky=weather.time;
 const canvas=cnv(256,256),ctx=canvas.getContext('2d'),r=rngSeed(827);
 const a=ctx.createImageData(256,256);
 for(let i=0;i<a.data.length;i+=4){a.data[i]=r()*255;a.data[i+3]=255}
 ctx.putImageData(a,0,0);const tex=new THREE.CanvasTexture(canvas);tex.wrapT=tex.wrapS=THREE.RepeatWrapping;
 m.uniforms.skyNoise={value:tex};
 m.fragmentShader='uniform float clockSky,cover;uniform sampler2D skyNoise;\n'+m.fragmentShader.replace('c = mix(c, pow',`
 vec2 xy=vP.xz/(max(.02,h)+.09)*.014+vec2(clockSky*.0001,0.);
 float n=texture2D(skyNoise,xy).r*.55+texture2D(skyNoise,xy*2.75).r*.29+texture2D(skyNoise,xy*6.8).r*.16;
 float layer=smoothstep(.56-.25*cover,.79-.18*cover,n)*smoothstep(.0,.18,h);
 c=mix(c,hor*(.89+.37*n),layer*.78);
 c=mix(c,hor*.64,cover*.53);
 c = mix(c, pow`);
 m.needsUpdate=true;
 const p=new Float32Array((G.gfx==='low'?260:850)*6);
 for(let i=0;i<p.length;i+=6){p[i]=r()*28-14;p[i+2]=r()*28-14;p[i+1]=r()*17-5;p[i+3]=p[i]+.035;p[i+4]=p[i+1]-.24;p[i+5]=p[i+2]}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));
 const mat=new THREE.LineBasicMaterial({color:0xc7dcf3,transparent:true,opacity:.38,depthWrite:false});noTerrain(mat);
 weather.rain=new THREE.LineSegments(geo,mat);weather.rain.frustumCulled=false;weather.rain.visible=false;scene.add(weather.rain);
 weather.road=W.terrMeshes.find(o=>o.material.userData.road)?.material;
}
function coastTick(dt){
 weather.time.value=G.t;
 const rain=weather.rain;
 if(!rain)return;
 rain.visible=!G.inside&&weather.mode==='rain'&&SEASON.mode!=='winter';
 if(rain.visible){
  rain.position.copy(camera.position);const p=rain.geometry.attributes.position;
  for(let i=1;i<p.array.length;i+=6){let y=p.array[i]-dt*13;if(y< -5)y+=17;p.array[i]=y;p.array[i+3]=y-.24}p.needsUpdate=true;
 }
 for(const b of Kyst.boats){
  const t=G.t+b.position.x;
  b.position.y=.048*Math.sin(t*1.24);b.rotation.z=.033*Math.sin(t*.97);b.rotation.x=.014*Math.cos(t*.82);
 }
}
{const old=setTime;setTime=function(h){
 old(h);const rain=weather.mode==='rain',f=rain?1:weather.mode==='cloud'?.65:0;
 weather.cover.value=f;sun.intensity*=1-f*.62;
 if(f)scene.fog.far*=1-.32*f;
 if(weather.road)weather.road.color.setScalar(rain?.63:1);
};}

