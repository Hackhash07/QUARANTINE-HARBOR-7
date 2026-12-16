"""Rebuild original Harbor-7 titans with blender -b -t 2 -P art/boss.py."""
import numpy as np
import bpy, math, random, os, sys
from mathutils import Vector as V, Euler
from math import sin,cos,pi,tau
out=os.path.abspath(os.path.join(os.path.dirname(__file__),'../dist'))
random.seed(17)
R=random.uniform
def skin_maps():
 rng=np.random.default_rng(1293)
 S=256
 def turbulence(n):
  a=rng.random((n,n))
  def interpolate(a):
   X=np.arange(S)*n/S
   f=X%1;f=f*f*(3-2*f)
   return a[:,X.astype(int)]*(1-f)+a[:,(X.astype(int)+1)%n]*f
  return interpolate(interpolate(a).T).T
 h=sum(w*(turbulence(n)-.5) for n,w in zip([4,8,16,32,64,128,256],[.48,.35,.23,.17,.13,.09,.087]))
 scars=np.exp(-np.abs(h-.04)*93)
 h-=.055*scars
 v=np.clip(.79+h*1.65-.22*scars,.21,1)
 def image(name,channels,normal=False):
  im=bpy.data.images.new(name,S,S,alpha=False)
  if normal:im.colorspace_settings.name='Non-Color'
  p=np.stack([*channels,np.ones_like(v)],axis=-1)
  im.pixels.foreach_set(p.astype(np.float32).ravel());im.pack()
  return im
 grime=image('Necrosis',(v,v*(1-.35*scars),v*(1-.49*scars)))
 dx=(np.roll(h,1,1)-np.roll(h,-1,1))*3
 dy=(np.roll(h,1,0)-np.roll(h,-1,0))*3
 d=2*np.sqrt(1+dx*dx+dy*dy)
 return grime,image('Scars',(.5+dx/d,.5+dy/d,.5+1/d),True)

def start(skin,shell,glow):
 global tints,mats,verts,faces,ids,colors,groups,bones,b
 bpy.ops.wm.read_factory_settings(use_empty=True)
 tints=[];grime,normal=skin_maps()
 mats=[];verts=[];faces=[];ids=[];colors=[];groups={};bones=[]
 for i,(name,c,r,m) in enumerate([('Hide',skin,.52,.06),('Carapace',shell,.33,.32),('Marrow',(0.60,.46,.31),.47,0),('Infection',glow,.25,.1),('Sinew',(.29,.036,.025),.43,0),('Void',(.009,.002,.004),.47,0),('Oxide',(.31,.136,.047),.38,.55),('Steel',(.25,.27,.26),.29,.76)]):
  mat=bpy.data.materials.new(name);mat.use_nodes=True;nt=mat.node_tree
  bs=nt.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=m
  if i==3:bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=3
  tints.append(c if i!=3 else (1,1,1))
  if i!=3:
   tex=nt.nodes.new('ShaderNodeTexImage');tex.image=grime
   nt.links.new(tex.outputs[0],bs.inputs['Base Color'])
   tex=nt.nodes.new('ShaderNodeTexImage');tex.image=normal
   nm=nt.nodes.new('ShaderNodeNormalMap');nm.inputs[0].default_value=.81
   nt.links.new(tex.outputs[0],nm.inputs[1]);nt.links.new(nm.outputs[0],bs.inputs['Normal'])
  mats.append(mat)
 bone('body',(0,0,0),None)
def bone(name,p,parent='body'):
 global b
 b=name;bones.append((name,p,parent));groups[name]=[]
def sweep(nodes,m=0,n=10,steps=2,flat=1,ridge=.025,groove=0):
 # Contoured section loft around a parallel transported frame.
 path=[V(x) for x in nodes]; points=[]
 for i in range(len(path)-1):
  a,c,d,e=path[max(0,i-1)],path[i],path[i+1],path[min(i+2,len(path)-1)]
  for j in range(steps):
   t=j/steps
   points.append(c+.5*t*(d-a+t*(2*a-5*c+4*d-e+t*(3*(c-d)+e-a))))
 points.append(path[-1])
 start=len(verts)
 for i,q in enumerate(points):
  w=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).xyz.normalized()
  if i==0:u=V((1,0,0)) if abs(w.x)<.86 else V((0,1,0))
  v=w.cross(u).normalized();u=v.cross(w).normalized()
  for k in range(n):
   a=tau*k/n; t=i/(len(points)-1)
   r=max(.001,q.w)*(1+groove*cos(a*5)+R(-ridge,ridge))
   p=q.xyz+r*(cos(a)*u+sin(a)*flat*v)
   groups[b].append(len(verts));verts.append(p)
   col=min(1,R(.77,1.03)*(.78+.22*sin(pi*t))*(1+.13*sin(19*p.z+9*p.y)+.07*sin(20*p.x-7*p.z)))
   if m==3:col=1
   colors.append(tuple(col*a for a in tints[m])+(1,))
   if i:
    j=start+i*n+k;l=start+i*n+(k+1)%n
    faces.append((j-n,l-n,l,j));ids.append(m)
 for j,rev in [(start,True),(start+(len(points)-1)*n,False)]:
  ring=list(range(j,j+n));faces.append(ring[::-1] if rev else ring);ids.append(m)
def oval(x,y,z,rx,ry,rz,m=0,n=12,rough=.045):
 sweep([(x,y,z-rz*cos(pi*i/8),rx*sin(pi*i/8)) for i in range(9)],m,n,1,ry/rx,rough)
def spike(p,q,r,m=2,bend=.03):
 x,y,z=p;a,c,d=q
 sweep([(*p,r),((x+a)/2,(y+c)/2+bend,(z+d)/2,.62*r),(*q,.002)],m,7,2)
def plates(x,y,z,r,num,dy,dz,m=1):
 for i in range(num):
  h=r*(1-.08*i);Y=y+dy*i;Z=z+dz*i
  sweep([(x,Y-.25*h,Z-.48*h,.06*h),(x,Y-.13*h,Z-.21*h,.93*h),(x,Y,Z+.11*h,h),(x,Y+.14*h,Z+.52*h,.66*h),(x,Y+.20*h,Z+.57*h,.08*h)],m,12,1,.45,.035,.09)
def tendril(x,y,z,s,length,rad,phase,m=0):
 pts=[]
 for i in range(13):
  t=i/12;pts.append((x+s*(t*.67+.29*sin(phase+6*t)),y+.42*sin(t*5+phase),z-length*t+.22*sin(t*7),rad*(1-.95*t)))
 sweep(pts,m,8,1)
 for i in range(2,11,2):
  X,Y,Z,r=pts[i];oval(X,Y-r,Z,r*.42,r*.29,r*.54,3,6)
def mouth(x,y,z,r,count):
 oval(x,y,z,r,r*.47,r*1.14,4)
 oval(x,y-r*.14,z,r*.86,r*.47,r,5)
 for s in [-1,1]:
  for i in range(count):
   t=i/(count-1)*1.58-.79
   X=x+t*r;Y=y-r*(.57-.28*t*t);Z=z+s*r*(.90-.68*t*t)
   spike((X,Y,Z),(X-.19*t*r,Y-.13*r,Z-s*r*R(.32,.7)),r*.98/count)
def legs(s,w,h,r,crab=False):
 hip=s*w; knee=s*(w+.30); foot=s*(w+.43)
 bone('thigh'+str(s),(hip,0,h))
 sweep([(hip,.1,h+.42,.35*r),(hip,0,h,r),(knee,-.43,h*.7,1.04*r),(knee,-.5,h*.53,.7*r)],0,14,3)
 plates(knee,-.47-.65*r,h*.60,r*.86,2,.05,.34)
 bone('shin'+str(s),(knee,-.5,h*.53),'thigh'+str(s))
 sweep([(knee,-.48,h*.55,.71*r),(foot,.12,.38*h,.79*r),(foot,.36,.27*h,.58*r),(foot,.04,.18,.43*r)],1,12,3)
 oval(foot,-.16,.20,r*.80,r*1.33,.22,0)
 for i in [-1,0,1]:
  spike((foot+i*r*.43,-.48,.28),(foot+i*r*.83,-.98-.11*(1-abs(i)),.035),r*.29,2)
 for i in range(3):
  spike((foot+s*.26,.12,h*.27+.25*i),(foot+s*.57,.42,h*.23+.29*i),r*.19,2)
def brineback():
 global b
 start((.15,.23,.19),(.034,.102,.12),(1,.23,.018))
 oval(0,0,3.1,1.85,1.40,1.54,0,24)
 oval(0,.48,3.72,2,1.69,1.34,1,24)
 for i in range(-3,4):
  for j in range(4):
   x=.54*i;y=-.47+j*.68;z=4.91-.157*x*x-.18*(y-.4)**2
   oval(x,y,z,.52,.61,.34,1,10);spike((x,y,z+.1),(x*1.31,y+.47,z+R(.55,.96)),.20)
 for s in [-1,1]:
  b='body'
  for i in range(5):
   plates(s*(.57+i*.16),-1.02+.06*i,2.14+i*.28,.49+.07*i,1,0,0)
  for i in range(3):
   oval(s*(.58+.19*i),-1.55+.07*i,3.79+.08*i,.135,.14,.11,3)
  spike((s*.84,-1.24,2.52),(s*.49,-2.14,3.37),.24)
  for i in range(2):
   x=s*(1.28+i*.32)
   sweep([(x,.7+i*.28,3.4,.42),(x*1.72,1.68+i*.73,2.82,.32),(x*1.95,2.19+i*.74,1.91,.26),(x*1.58,2.57+i*.86,0,.01)],1,11)
  legs(s,.9,2.37,.67)
  bone('arm'+str(s),(s*1.45,0,3.7))
  sweep([(s*1.18,0,3.61,.63),(s*2.1,.04,3.75,.85),(s*2.82,-.47,2.56,.55),(s*2.73,-1.13,2.25,.69)],1,15)
  for i in range(5):
   spike((s*(1.76+.23*i),-.15,4.16-.2*i),(s*(2.37+.3*i),.17,4.97-.31*i),.19)
  bone('claw'+str(s),(s*2.82,-.45,2.6),'arm'+str(s))
  oval(s*2.67,-1.52,2.23,.91,1.14,.91,1,15)
  for t in [-1,1]:
   if t==1:bone('pincer'+str(s),(2.67*s,-1.64,2.19),'claw'+str(s))
   sweep([(s*(2.67+.32*t),-1.64,2.19,.51),(s*(2.55+.57*t),-2.67,2.21,.45),(s*(2.34+.53*t),-3.17,2.27,.27),(s*(2.23+.17*t),-3.68,2.39,.016)],1,11)
   for i in range(4):
    spike((s*(2.65+.31*t-.09*i),-2.36-i*.21,2.26),(s*(2.59-.08*i),-2.43-i*.21,2.29),.085)
  b='claw'+str(s)
  for i in range(9):
   x=s*(2.67+R(-.48,.48));y=-1.65+R(-.51,.39)
   oval(x,y,2.97,.12,.13,.18,2,7);oval(x,y,3.12,.074,.074,.065,5,6)
 b='body'
 mouth(0,-1.31,3.10,.59,10)
 oval(0,-1.42,4.05,.43,.26,.29,3)
 for i in range(-3,4):tendril(i*.12,-1.67,2.51,1 if i>0 else -1,R(.52,1.04),.062,i)
def lantern():
 global b
 start((.083,.136,.156),(.036,.039,.087),(.04,.82,1))
 sweep([(0,.18,2.94,.43),(0,.28,3.71,.56),(0,.16,4.28,.31),(0,0,5.49,.87),(0,-.18,5.88,.43),(0,-.48,6.3,.31)],0,18,4,.7)
 oval(0,-.44,5.1,.36,.29,.60,3)
 for s in [-1,1]:
  b='body'
  for i in range(7):
   z=4.24+i*.21;r=.38+i*.095
   sweep([(0,.33,z+.12,.08),(s*r,0,z+.08,.114),(s*.72*r,-.47,z,.09),(s*.19,-.71,z-.14,.02)],2,8)
  for i in range(5):
   x=s*(.42+i*.21);y=.28+i*.12
   sweep([(0,.36,5.26,.15),(x*.6,y+.33,6.2,.14),(x,y+.64,7.81-i*.26,.012)],1,8)
   bone('thread'+str(s)+'_'+str(i),(x,y,5.64))
   tendril(x,y,5.64,s,R(3.4,5.1),.14,i+s)
   b='body'
  legs(s,.41,3.46,.35)
  bone('arm'+str(s),(s*.74,0,5.51))
  sweep([(s*.37,.06,5.54,.27),(s*1.17,0,5.62,.34),(s*1.54,.23,4.66,.19),(s*1.86,.26,3.75,.17)],0)
  plates(s*1.06,-.17,5.45,.45,3,.07,.26)
  bone('claw'+str(s),(s*1.86,.26,3.75),'arm'+str(s))
  sweep([(s*1.86,.26,3.75,.2),(s*1.96,-.26,3.38,.23),(s*1.69,-1.12,1.93,.106),(s*1.66,-1.23,1.61,.23)],1)
  for i in range(-2,3):
   x=s*1.66+i*.1
   sweep([(x,-1.23,1.65,.077),(x+i*.09,-1.49,1.34,.079),(x+i*.15,-1.61,.88,.046),(x+i*.11,-1.85,.63,.002)],2,7)
 b='body'
 oval(0,-.59,6.36,.49,.55,.72,1)
 mouth(0,-1,6.12,.3,7)
 for s in [-1,1]:
  for i in range(3):oval(s*(.1+.102*i),-1.13+.055*i,6.52+i*.054,.064,.06,.095,3,8)
 sweep([(0,-.47,6.72,.16),(0,-.67,7.45,.107),(0,-1.42,7.66,.067),(0,-1.88,7.27,.036)],1)
 oval(0,-1.88,7.13,.20,.2,.306,3)
def undertow():
 global b
 start((.085,.17,.19),(.032,.076,.093),(.34,1,.027))
 # Submerged tail, coiled spine, cobra-like hood.
 def point(t):
  return V((.62*sin(7*t),.7+4.3*(1-t)**4-.8*t+.81*sin(4*t),-.42+t*5.7))
 for j in range(6):
  t=j/6; x,y,z=point(t)
  bone('spine'+str(j),(x,y,z),'body' if not j else 'spine'+str(j-1))
  sweep([(*point(t+i/30),1.15-.49*sin(pi*(t+i/30))) for i in range(6)],0,18,1)
  for k in range(3):
   u=t+k/18;x,y,z=point(u);r=1.15-.49*sin(pi*u)
   oval(x,y-r*.67,z,r*.77,r*.35,.26,2,12)
   for s in [-1,1]:
    oval(x+r*.72*s,y,z,r*.4,r*.72,.48,1,10)
    spike((x+r*s,y,z),(x+r*s*1.49,y+.54,z+.57),.166,1)
    oval(x+r*.72*s,y-r*.69,z,.12,.105,.12,3,8)
 bone('head',point(.91),'spine5')
 oval(.34,-.78,5.26,1.25,1.24,1.04,1,20)
 for s in [-1,1]:
  for i in range(6):
   x=.34+s*(1.34+.77*sin(.5*i));z=3.09+i*.55
   sweep([(.34,-.3,4.26+.15*i,.26),(x,.18,z,.17),(x+s*.48,.53,z+.19,.011)],1,9)
   if i:
    sweep([(.34,-.24,4.26+.15*i,.17),(.34+(x-.34)*.84,.12,z-.3,.36),(x,.19,z-.17,.14)],4,10,2,.52)
  for i in range(4):
   oval(.34+s*(.36+.162*i),-1.81+.09*i,5.99+.035*i,.114,.13,.099,3,8)
  tendril(.34+s,-1.25,5.05,s,2.19,.12,.54)
  sweep([(.34+.88*s,-1.16,5.02,.26),(.34+1.35*s,-1.86,4.73,.19),(.34+1.42*s,-2.5,4.89,.13),(.34+1.16*s,-2.93,5.42,.01)],2)
 mouth(.34,-1.73,5.03,.94,15)
 oval(.34,-2.31,5.06,.30,.07,.34,3)
def breakwater():
 global b
 start((.29,.175,.133),(.075,.072,.061),(1,.052,.007))
 oval(0,.16,3.11,1.03,.79,.64)
 sweep([(0,0,3,.72),(0,.08,3.76,.88),(0,.14,4.16,.78),(0,.04,5.23,1.57),(0,.06,5.84,1.31),(0,.14,6.04,.63)],0,20,3,.68)
 for s in [-1,1]:
  b='body'
  for i in range(4):
   oval(.39*s,-.53-.09*i,3.57+.37*i,.37,.23,.26,4)
   plates(.63*s,-.63-.12*i,3.42+.38*i,.49,1,0,0,7 if i==2 else 1)
  oval(.81*s,-.68,5.44,.81,.56,.54)
  plates(.88*s,-1.03,5.38,.79,2,.06,.33)
  for i in range(3):
   spike((s*(.71+.31*i),.29,5.81),(s*(1.12+.44*i),.87,7.09-.19*i),.30)
  legs(s,.72,3.18,.68)
  plates(1.11*s,-.46,1.05,.55,3,.02,.23,7)
  bone('arm'+str(s),(1.43*s,0,5.45))
  oval(1.76*s,0,5.52,.84,.91,.86,1,14)
  sweep([(1.52*s,0,5.69,.68),(1.98*s,-.06,5.28,.81),(2.28*s,.12,4.56,.68),(2.39*s,.28,3.87,.54)],0,14,3)
  for i in range(3):
   plates(s*1.97,-.12,5.57+i*.29,.94-.11*i,1,0,0,6 if i==1 else 1)
   spike((2.31*s,0,5.49+i*.27),(3.10*s,.15,5.72+i*.49),.17,7)
  for i in range(4):
   oval(s*(1.64+.22*i),-.82,5.51,.08,.08,.08,7,7)
  bone('claw'+str(s),(2.39*s,.28,3.87),'arm'+str(s))
  sweep([(2.39*s,.25,4.12,.54),(2.43*s,-.31,3.53,.79),(2.31*s,-.84,2.72,.54),(2.29*s,-1,2.35,.42)],4,13,3)
  for i in range(5):
   r=.68+.12*sin(.73*i)
   sweep([(2.39*s,-1+i*.27,2.42+i*.31,r),(2.39*s,-.76+i*.27,2.69+i*.31,r+.06)],1 if i%2 else 7,12,1)
   spike((s*2.98,-.81+i*.27,2.49+i*.31),(s*3.57,-.93+i*.27,2.66+i*.31),.15,6)
  oval(2.29*s,-1.13,2.05,.67,.65,.66)
  for i in range(4):
   x=s*(1.81+.314*i);z=2.07-.055*i
   oval(x,-1.63,z,.203,.33,.42,1)
   oval(x,-1.51,z-.27,.195,.27,.23,0)
   spike((x,-1.81,z),(x,-2.21,z+.12),.14,7)
 b='body'
 oval(0,-.49,6.32,.65,.68,.82)
 mouth(0,-1.03,6.13,.34,8)
 plates(0,-.71,6.86,.73,1,0,0)
 for s in [-1,1]:
  oval(s*.23,-1.13,6.56,.154,.104,.089,3)
  spike((s*.46,-.89,5.91),(s*.57,-1.41,6.51),.14)
 for k in range(3):
  r=.396-.097*k
  sweep([(0,-1.01-.146*k,5.35,r),(0,-1.17-.146*k,5.35,r)],3 if k==2 else (6 if k==1 else 7),12,1)
def finish(name):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 for m in mats:mesh.materials.append(m)
 for p,i in zip(mesh.polygons,ids):p.material_index=i;p.use_smooth=True
 uv=mesh.uv_layers.new(name='Surface')
 xyz=np.asarray(verts)
 idx=np.fromiter((loop.vertex_index for loop in mesh.loops),dtype=int)
 axis=np.repeat(np.abs(np.array([p.normal for p in mesh.polygons])).argmax(1),[len(q) for q in faces])
 uv.data.foreach_set('uv',np.stack((xyz[idx,(axis+1)%3],xyz[idx,(axis+2)%3]),axis=1).astype(np.float32).ravel()*.84)
 col=mesh.color_attributes.new(name="Color",type='BYTE_COLOR',domain="POINT")
 col.data.foreach_set('color',[x for c in colors for x in c])
 obj=bpy.data.objects.new(name,mesh);sc=bpy.context.scene;sc.collection.objects.link(obj)
 arm=bpy.data.armatures.new('Skeleton');rig=bpy.data.objects.new(name+' Rig',arm)
 sc.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig
 bpy.ops.object.mode_set(mode='EDIT')
 for key,p,parent in bones:
  bn=arm.edit_bones.new(key);bn.head=p;bn.tail=V(p)+V((0,0,.31))
  if parent:bn.parent=arm.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 for key,idx in groups.items():
  g=obj.vertex_groups.new(name=key)
  if idx:g.add(idx,1,'REPLACE')
 obj.parent=rig;obj.modifiers.new('Skeleton','ARMATURE').object=rig
 sc.frame_start=1;sc.frame_end=49;sc.render.fps=24
 rig.animation_data_create()
 for motion in ['Hunt','Strike','Surge']:
  rig.animation_data.action=bpy.data.actions.new(motion)
  rig.animation_data.action.use_fake_user=True
  for frame in range(1,50,3):
   t=tau*(frame-1)/48
   for bn in rig.pose.bones:
    k=bn.name;s=-1 if '-' in k else 1
    angle=(0,0,0)
    if k=='body':
     angle=(.042*cos(2*t),.051*sin(t),-.09*sin(t))
     if name=='undertow':angle=(0,0,0)
     else:
      bn.location=(.09*sin(t),.039*(1+cos(2*t))-.09,0);bn.keyframe_insert('location',frame=frame)
    if k.startswith('arm'):angle=(-s*.259*sin(t),s*.037*cos(t),.036*cos(t))
    if k.startswith('claw'):angle=(.148*(1+s*sin(t+.54)),.088*cos(t),.039*s)
    if k.startswith('thigh'):angle=(-s*.39*sin(t),0,.037*sin(t))
    if k.startswith('shin'):angle=(.47*max(0,s*cos(t)),0,0)
    if k.startswith('spine'):
     p=int(k[-1]);angle=(.083*sin(2*t-.8*p),.106*cos(t-.73*p),.039*sin(t))
    if k=='head':angle=(.19*cos(2*t),.26*cos(t),.12*sin(t))
    if motion!='Hunt':
     pulse=sin(t*.5)**4; wind=sin(t)*sin(t*.5)
     lunge=motion=='Surge'
     angle=(0,0,0)
     if k=='body':
      angle=(.17*pulse-.11*wind,0,.27*wind if not lunge else .03*wind)
      bn.location=(0,.06*wind,.49*pulse);bn.keyframe_insert('location',frame=frame)
     if k.startswith('arm') and (lunge or s==1):
      angle=(-1.06*pulse+.27*wind,s*.29*pulse,-s*.21*pulse)
     if k.startswith('claw'):
      angle=(-.47*pulse,.18*wind,-s*.13*pulse)
     if k.startswith('spine'):
      angle=(.15*pulse-.085*wind,0 if lunge else .16*wind,0)
     if k=='head':angle=(-.89*pulse,.23*wind,0)
    if k.startswith('thread'):
     u=2*t+int(k[-1])*.87
     angle=(.29*sin(u)-(.86*pulse if motion!='Hunt' else 0),s*.17*cos(u),.36*sin(u))
    if k.startswith('pincer'):
     angle=(0,0,s*(.24+.23*sin(t*2) if motion=='Hunt' else .52-.59*pulse))
    mat=bn.bone.matrix_local.to_quaternion();bn.rotation_quaternion=mat.inverted() @ Euler(angle).to_quaternion() @ mat
    bn.keyframe_insert('rotation_quaternion',frame=frame)
  rig.animation_data.action.name=motion
 rig.animation_data.action=bpy.data.actions['Hunt']
 sc.frame_set(1)
 print('bounds',name,len(verts),[(min(axis),max(axis)) for axis in zip(*verts)],flush=True)
 bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_animation_mode='ACTIONS')
if __name__=='__main__':
 for build in [brineback,lantern,undertow,breakwater]:
  build();finish(build.__name__)
