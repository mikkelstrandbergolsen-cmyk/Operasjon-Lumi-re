"""Redigerbar modellbank. Én Blender-enhet er en meter. Lokal front mot -Y."""
import bpy,math,random,json
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
bank={}; mats={}
def start():
 global vs,fs,cs,tips
 vs=[];fs=[];cs=[];tips=[]
def face(ids,col):
 fs.append(ids);cs.append(col)
def box(x,y,z,w,d,h,col):
 j=len(vs)
 for k in [0,h]:
  for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:vs.append((x+u*w/2,y+v*d/2,z+k))
 for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:face([j+i for i in f],col)
def stem(a,b,r,s,col,n=6):
 j=len(vs);a,b=Vector(a),Vector(b);axis=(b-a).normalized()
 u=axis.orthogonal().normalized();v=axis.cross(u)
 for p,t in [(a,r),(b,s)]:
  for k in range(n):
   ang=k*2*pi/n;vs.append(tuple(p+t*(u*cos(ang)+v*sin(ang))))
 for i in range(n):
  k=(i+1)%n;face([j+i,j+k,j+n+k,j+n+i],col)
 face(list(range(j+n,j+2*n)),col)
def save(name):
 m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update()
 assert not m.validate(),name
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 o.location=(len(bank)%6*10,len(bank)//6*11,0)
 colors=list(dict.fromkeys(cs))
 for c in colors:
  if c not in mats:
   mat=bpy.data.materials.new(c);mat.diffuse_color=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1];mats[c]=mat
  m.materials.append(mats[c])
 for poly,c in zip(m.polygons,cs):poly.material_index=colors.index(c)
 m.calc_loop_triangles()
 bank[name]=[ [[round(x,3),round(z,3),round(-y,3)] for x,y,z in vs],colors,[[*t.vertices,t.material_index] for t in m.loop_triangles],tips[:]]
def tree(kind,seed):
 start();rng=random.Random(seed+93);rand=rng.uniform
 con=kind in ['gran','furu']; bark={'bjork':'a9a596','furu':'865437','gran':'554234'}.get(kind,'655141')
 base=(0,0,-.32);tilt=rand(-.43,.43)
 for i in range(5):
  top=(tilt*(i+1)/5,rand(-.12,.12),1.6*(i+1))
  stem(base,top,.245-.041*i,.192-.039*i,bark,8)
  base=top
 for i in range(18):
  t=i/18; a=i*2.399+rand(-.24,.24)
  z=(1.45+6.4*t if kind=='gran' else 4.7+3.2*t if kind=='furu' else 2.25+t*5.3)
  r=(2.45*(1-.82*t) if con else (1.6+1.13*sin(pi*t))*(1.18 if kind=='eik' else .86))*rand(.76,1.13)
  root=(tilt*z/8,0,z);el=(root[0]+cos(a)*r*.55,sin(a)*r*.55,z+(.05 if con else .57))
  stem(root,el,.087*(1-t*.6),.041,bark,5)
  for k in [-1,1]:
   ang=a+.28*k
   tip=(root[0]+cos(ang)*r,sin(ang)*r,el[2]+rand(-.46,.25)+(.0 if con else 1.05))
   stem(el,tip,.042,.012,bark,4)
   tips.append([round(n,2) for n in [tip[0],tip[2],-tip[1],rand(1.6,2.55)*(1-t*.42 if con else 1)]])
 for i in range(5):
  a=i*1.257;stem((0,0,.27),(cos(a)*.62,sin(a)*.62,-.055),.135,.035,bark)
 save(kind+str(seed))
for kind in ['bjork','furu','gran','eik','lonn','lind','rogn','kirsebaer']:
 for seed in range(2):tree(kind,seed)
for i in range(3):
 start();rnd=random.Random(i)
 for j in range(8):
  a=j*pi/4;end=(cos(a)*.52,sin(a)*.52,rnd.uniform(.35,.83))
  stem((0,0,-.08),end,.04,.012,'554331',4)
  tips.append([end[0],end[2],-end[1],1.2])
 save('busk'+str(i))
 start()
 for k,(r,h) in enumerate([(1,-.52),(1.08,.12),(.7,.51),(.4,.64)]):
  for j in range(9):
   a=j*2*pi/9;s=r*rnd.uniform(.82,1.1)
   vs.append((cos(a)*s,sin(a)*s*.68,h+rnd.uniform(-.05,.05)))
   if k:
    n=k*9+j;v=k*9+(j+1)%9;face([n-9,v-9,v,n],['887e72','9a9087','978e82'][i])
 face(list(range(27,36)),'ada398');save('berg'+str(i))
for k in range(4):
 start()
 for x in [-.54,.54]:box(x,0,0,.085,.17,1.55,'e9e3d6')
 for z in [0,1.5]:box(0,0,z,1.2,.17,.08,'f2eddf')
 for j in range(k%2+1):box(-.5+(j+1)/(2+k%2),-.03,0,.038,.07,1.5,'ece5d6')
 for j in range(k//2+1):box(0,-.04,1.5*(j+1)/(k//2+2),1,.06,.035,'ece5d6')
 box(0,-.065,-.055,1.32,.32,.07,'b9b3ab');save('karm'+str(k))
 start();box(0,0,0,1.2,.15,2.23,['264139','793c30','324050','774f32'][k])
 for x in [-.65,.65]:box(x,0,0,.1,.24,2.33,'e6dcc7')
 for x in [-.27,.27]:
  for z in [.16,.83,1.5]:box(x,-.085,z,.445,.045,.56,'43576a' if z>1 else '37443c')
 box(0,0,2.27,1.52,.42,.10,'dfd4c4');box(.41,-.17,1,.18,.12,.045,'c79141');save('dor'+str(k))
start()
for x in [-1,1]:
 for z in [0,.96]:box(x,-.54,z,.045,1.1,.045,'394449')
box(0,-.54,0,2.15,1.15,.13,'b1aaa0');box(0,-1.08,.97,2.05,.07,.055,'394449')
for j in range(16):box(-1+j*2/15,-1.08,.12,.025,.025,.86,'41484a')
save('balkong')
start()
for j in range(5):box(0,j*.115,.47,1.82,.095,.055,'956640')
for x in [-.68,.68]:box(x,.25,0,.09,.44,.48,'343c3b');box(x,.48,.4,.06,.06,.54,'343c3b')
for z in [.65,.81]:box(0,.49,z,1.82,.06,.13,'a3754d')
save('benk')
for typ in ['snekke','seil','sjark']:
 start()
 for k,(w,z) in enumerate([(.67,-.32),(1.08,.62),(1.1,.73)]):
  for i,(x,y) in enumerate([(-.8,-3),(.8,-3),(1,-1),(1,1),(.72,2.25),(0,3.4),(-.72,2.25),(-1,1),(-1,-1)]):
   vs.append((w*x,y,z+max(0,y-1)*.12))
   if k:
    n=k*9+i;v=k*9+(i+1)%9;face([n-9,v-9,v,n],'2b4557' if k==2 else 'f0e9d9')
 face(list(range(18,27)),'ac845f')
 box(0,.15,.73,1.56,2.45,.43,'ebe4d5')
 box(0,.18,1.16,1.48,2.27,.48,'314b59');box(0,.18,1.64,1.72,2.55,.09,'dedacd')
 if typ=='seil':stem((0,.54,1.72),(0,.54,8.1),.055,.031,'c7c3b7');stem((0,.54,2),(0,-2,2),.04,.04,'b3b8af')
 else:box(0,-3,.16,.52,.51,.86,'28323c')
 if typ=='sjark':box(0,-1.9,.74,1.41,.92,.55,'a95932');box(0,0,1.74,.58,.35,.2,'de8f33')
 save(typ)
start()
for x in [-.89,.89]:box(x,0,0,.21,.19,.14,'343d43');box(x,-.105,.025,.18,.02,.08,'94b3c6')
box(0,0,0,.51,.04,.12,'ebe7dc');save('speil')
bpy.ops.wm.save_as_mainfile(filepath=str(Path('assets/kyst.blend').resolve()),compress=True)
Path('assets/kyst.json').write_text(json.dumps(bank,separators=(',',':')))
print('Modeller',len(bank))
