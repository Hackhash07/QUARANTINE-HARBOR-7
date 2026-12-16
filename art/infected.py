# blender -b -t 3 --python art/infected.py
import bpy as b, math, random, os
from mathutils import Vector as V, Euler
from math import sin,cos,pi
import numpy as np
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(42)
rng=np.random.default_rng(4)
rand=random.uniform
verts=[]; fs=[]; cols=[]; weights={}; mats=[]; uvs=[]
bone='chest'
skin=(.325,.251,.19);sick=(.22,.161,.12);flesh=(.19,.018,.014);blood=(.087,.005,.003);black=(.009,.003,.005);shroud=(.089,.152,.15);pant=(.048,.061,.07);leather=(.04,.024,.014);bonecol=(.50,.39,.19)
def vert(p,c,uv):
 weights.setdefault(bone,[]).append(len(verts));verts.append(p)
 cols.append(tuple(max(0,min(1,v)) for v in c)+(1,));uvs.append(uv)
def face(f,emit):
 fs.append(f);mats.append(int(emit))
def loft(rows,c,n=12,noise=.03,emit=False,tilt=None,tear=0):
 base=len(verts)
 L=0
 for k,(x,y,z,w,d) in enumerate(rows):
  if k:L+=math.dist(rows[k-1][:3],(x,y,z))
  for i in range(n+1):
   t=2*pi*i/n
   r=1+noise*(.4*sin(5*t+2*z)+.6*cos(3*t+31*z))
   dz=tear*(.66+.34*cos(13*t))*(sin(t*7)+.5*cos(4*t)) if k==0 else 0
   p=V((w*r*cos(t),d*r*sin(t),dz))
   if tilt:p=tilt@p
   p+=V((x,y,z))
   val=rand(.75,1.16)*(.69 if not k else 1)
   rgb=c(*p,t) if callable(c) else c
   vert(tuple(p),[v*val for v in rgb],(i/n*w*16,L*2.9))
   a=base+k*(n+1)+i
   if k and i:face((a-n-2,a-n-1,a,a-1),emit)
 face(tuple(range(base+n-1,base-1,-1)),emit)
 face(tuple(range(len(verts)-n-1,len(verts)-1)),emit)
def ell(x,y,z,w,d,h,c,n=8,rx=0,ry=0,rz=0,emit=False):
 rot=Euler((rx,ry,rz)).to_matrix()
 rows=[]
 for i in range(6):
  t=-1.36+2.72*i/5
  p=rot@V((0,0,h*sin(t)))+V((x,y,z))
  rows.append((*p,w*cos(t),d*cos(t)))
 loft(rows,c,n,.045,emit,rot)
def tube(start,end,r,s,c,n=7):
 v=V(end)-V(start)
 rot=v.to_track_quat('Z','Y').to_matrix()
 loft([(*start,r,r),(*end,s,s)],c,n,.03,False,rot)
def wound(x,y,z,t):
 f=sin(89*x+3*sin(y*88))*cos(40*z+1.3*sin(114*x))+.48*cos(z*17+x*45)+.33*sin(y*120)
 return blood if f>.94 else flesh if f>.63 else sick if f>.12 else skin
def fabric(x,y,z,t):
 f=sin(x*48+sin(z*46))*cos(t*6+z*22)+sin(t*9+x*26)+.4*cos(t*32)
 return blood if f>1.16 or (z<1.113 and f>0) else tuple(i*(.7+.24*sin(z*110+t*2)+.15*f) for i in shroud)
bone='hip'
loft([(0,0,.81,.113,.082),(0,.014,.89,.175,.125),(0,.01,.974,.161,.115),(0,.006,1.06,.14,.106)],pant)
loft([(0,0,.971,.161,.119),(0,0,.981,.166,.126),(0,0,1.02,.162,.121),(0,0,1.026,.158,.12)],leather)
ell(0,-.125,.997,.042,.008,.031,(.20,.16,.10))
bone='chest'
loft([(0,.008,.995,.135,.1),(0,.016,1.09,.145,.11),(0,.012,1.168,.152,.119),(0,0,1.28,.179,.131),(0,0,1.37,.201,.134),(0,0,1.462,.22,.137),(0,.008,1.52,.182,.113),(0,0,1.562,.074,.084)],wound,18)
# torn dock worker coverall
loft([(0,0,1.078,.156,.124),(0,0,1.134,.155,.126),(0,0,1.17,.165,.137),(0,0,1.20,.159,.133),(0,0,1.246,.18,.14),(0,0,1.26,.177,.135),(0,0,1.352,.213,.151),(0,0,1.424,.221,.147),(0,0,1.493,.215,.133),(0,0,1.525,.207,.11),(0,0,1.558,.106,.091)],fabric,24,.064,tear=.068)
for j in range(4):
 ell(-.008,-.145,1.218+j*.068,.009,.009,.009,leather,5)
for i in range(7):
 x=rand(-.148,.148);y=-.151*math.sqrt(1-(x/.214)**2)
 ell(x,y,1.372+rand(-.07,.05),rand(.005,.025),.008,rand(.018,.115),blood,6,ry=.14)
loft([(0,0,1.488,.08,.082),(0,-.018,1.568,.079,.086),(0,-.036,1.676,.068,.064)],wound)
bone='head'
# skull, separated hanging jaw, nasal cavity, mouth and teeth
loft([(0,-.073,1.617,.047,.051),(0,-.066,1.661,.072,.089),(0,-.05,1.69,.086,.097),(0,-.044,1.718,.086,.103),(0,-.044,1.749,.091,.111),(0,-.031,1.79,.093,.105),(0,-.024,1.829,.08,.089),(0,-.022,1.853,.052,.058),(0,-.024,1.86,.018,.026)],wound,16)
ell(0,-.131,1.637,.056,.038,.058,blood)
ell(0,-.158,1.635,.048,.016,.04,black)
ell(0,-.145,1.594,.047,.028,.021,flesh)
ell(0,-.138,1.591,.041,.025,.02,sick)
ell(0,-.163,1.69,.014,.019,.032,sick,rx=-.36)
ell(0,-.177,1.677,.015,.007,.011,black)
for j in range(-4,5):
 for i in [-1,1]:
  if rand(0,1)<.16:continue
  ell(j*.0086,-.174+.00069*j*j,1.634+i*.022+rand(-.003,.003),.004,.005,rand(.005,.012),bonecol,5)
for a in [-1,1]:
 ell(a*.089,-.036,1.692,.012,.017,.03,sick)
 ell(a*.054,-.139,1.682,.035,.023,.018,sick,ry=-a*.5)
 tube((a*.067,-.084,1.678),(a*.032,-.138,1.59),.019,.014,wound)
 ell(a*.037,-.145,1.718,.037,.017,.025,black,ry=-a*.22)
 ell(a*.037,-.158,1.717,.018,.009,.011,(1,.28,.018),ry=-a*.19,emit=True)
 ell(a*.04,-.146,1.739,.048,.019,.016,sick,ry=-a*.305)
 tube((a*.029,-.156,1.708),(a*.04,-.162,1.665),.006,.001,blood)
 for i in range(4):
  x=rand(.01,.065)
  tube((a*x,-.126,1.768),(a*x,-.101,1.82),.004,.0003,blood)
for a in [-1,1]:
 side=str(a)
 bone='chest'
 ell(a*.109,-.083,1.516,.026,.024,.077,shroud,ry=-a*.78)
 tube((a*.138,-.113,1.51),(a*.085,-.134,1.397),.021,.016,(.215,.101,.032))
 # barnacles
 for j in range(10 if a==1 else 4):
  x=a*rand(.09,.209);y=rand(-.068,.075);z=1.519+.048*(.21-abs(x))/.12
  r=rand(.01,.037)
  ell(x,y,z,r,r,r*1.23,flesh if j%2 else sick,6)
  tube((x,y,z),(x+a*r,y+r,z+r*2.9),r*.71,.002,bonecol,6)
 bone='upper'+side
 ell(a*.223,0,1.44,.082,.093,.103,wound,10)
 loft([(a*.281,-.01,1.129,.042,.047),(a*.279,-.013,1.161,.054,.054),(a*.26,-.008,1.27,.06,.067),(a*.249,-.007,1.332,.063,.073),(a*.22,0,1.452,.064,.071)],wound)
 loft([(a*.26,0,1.28 if a>0 else 1.22,.077,.086),(a*.253,0,1.34,.084,.089),(a*.244,0,1.398,.089,.104),(a*.23,0,1.461,.09,.104),(a*.21,0,1.512,.071,.08),(a*.20,0,1.532,.034,.053)],fabric,16,tear=.087)
 bone='fore'+side
 loft([(a*.305,-.058,.859,.031,.038),(a*.30,-.048,.934,.035,.041),(a*.299,-.035,1.061,.058,.06),(a*.295,-.02,1.104,.058,.066),(a*.278,-.01,1.167,.041,.047)],wound)
 for j in range(3):
  tube((a*(.28+j*.017),-.096,1.087),(a*(.29+j*.012),-.094,.886),.009,.002,blood if j==1 else sick)
 ell(a*.305,-.057,.811,.029,.051,.073,wound)
 for j in range(4):
  y=-.095+j*.025
  p=(a*(.312+j*.003),y,.708+abs(j-1)*.009)
  tube((a*.31,y,.781),p,.012,.01,flesh)
  tube(p,(a*.286,y,.661+abs(j-1)*.008),.011,.005,blood)
 tube((a*.303,-.09,.838),(a*.271,-.133,.76),.02,.008,sick)
 bone='thigh'+side
 loft([(a*.121,-.02,.434,.064,.068),(a*.12,-.01,.489,.081,.096),(a*.115,0,.524,.073,.083),(a*.112,0,.567,.086,.088),(a*.105,.008,.718,.093,.111),(a*.093,.008,.851,.1,.118),(a*.086,.007,.931,.089,.104)],pant)
 ell(a*.184,.003,.714,.027,.075,.093,(.066,.078,.082))
 ell(a*.194,.003,.782,.023,.078,.028,leather)
 ell(a*.12,-.089,.493,.059,.027,.074,leather if a==1 else wound)
 bone='shin'+side
 loft([(a*.121,0,.142,.044,.056),(a*.12,.004,.219,.06,.074),(a*.12,.008,.254,.056,.065),(a*.121,.018,.34,.078,.083),(a*.12,.01,.371,.072,.072),(a*.121,-.017,.452,.066,.081),(a*.12,-.02,.505,.071,.075)],pant,12,tear=.043)
 bone='boot'+side
 loft([(a*.121,-.057,.018,.068,.143),(a*.121,-.058,.044,.07,.145),(a*.121,-.058,.088,.066,.139),(a*.121,-.024,.118,.061,.095),(a*.121,0,.153,.06,.077),(a*.121,0,.205,.063,.074)],leather)
 for j in range(4):
  tube((a*.12-.04,-.088+j*.007,.123+j*.02),(a*.12+.04,-.088+j*.007,.123+j*.02),.006,.006,pant)
mesh=b.data.meshes.new('Drowned')
mesh.from_pydata(verts,[],fs);mesh.update()
obj=b.data.objects.new('Ferryman',mesh)
b.context.collection.objects.link(obj)
for key,indices in weights.items():
 obj.vertex_groups.new(name=key).add(indices,1,'REPLACE')
uv=mesh.uv_layers.new()
color=mesh.color_attributes.new(name='Decay',type='FLOAT_COLOR',domain='POINT')
for i,p in enumerate(color.data):p.color=cols[i]
for a in mesh.loops:uv.data[a.index].uv=uvs[a.vertex_index]
img=b.data.images.new('Mottling',width=256,height=256)
tex=np.zeros((256,256))
for s,g in [(1,.11),(2,.07),(4,.065),(8,.055),(16,.04)]:
 layer=rng.normal(0,g,(256//s,256//s)).repeat(s,axis=0).repeat(s,axis=1)
 for i in range(s//2):layer=(layer+np.roll(layer,1,axis=0)+np.roll(layer,1,axis=1))/3
 tex+=layer
tex=np.clip(tex+.775,.25,1)
img.pixels=np.stack([tex,tex,tex,np.ones_like(tex)],axis=-1).astype('f').ravel()
img.pack()
for name in ['Salt rot','Signal']:
 m=b.data.materials.new(name)
 m.use_nodes=True
 tree=m.node_tree
 surf=tree.nodes.get('Principled BSDF')
 surf.inputs['Roughness'].default_value=.58
 if name=='Signal':
  surf.inputs['Emission Color'].default_value=(1,.175,.004,1)
  surf.inputs['Emission Strength'].default_value=4
 else:
  image=tree.nodes.new('ShaderNodeTexImage');image.image=img
  attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Decay'
  mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
  tree.links.new(image.outputs[0],mix.inputs[1])
  tree.links.new(attr.outputs[0],mix.inputs[2])
  tree.links.new(mix.outputs[0],surf.inputs['Base Color'])
 mesh.materials.append(m)
for i,p in enumerate(mesh.polygons):
 p.use_smooth=True;p.material_index=mats[i]
arm=b.data.armatures.new('Rig')
rig=b.data.objects.new('Drowned rig',arm)
b.context.collection.objects.link(rig)
b.context.view_layer.objects.active=rig;rig.select_set(True)
b.ops.object.mode_set(mode='EDIT')
def add(name,head,tail,parent=None):
 x=arm.edit_bones.new(name)
 x.head=head;x.tail=tail
 if parent:x.parent=arm.edit_bones[parent]
add('hip',(0,0,.887),(0,0,1.036))
add('chest',(0,0,1.036),(0,0,1.56),'hip')
add('head',(0,0,1.56),(0,-.065,1.838),'chest')
for a in [-1,1]:
 s=str(a)
 add('upper'+s,(a*.218,0,1.461),(a*.28,-.01,1.159),'chest')
 add('fore'+s,(a*.28,-.01,1.159),(a*.305,-.055,.801),'upper'+s)
 add('thigh'+s,(a*.097,0,.889),(a*.12,-.02,.484),'hip')
 add('shin'+s,(a*.12,-.02,.484),(a*.12,0,.125),'thigh'+s)
 add('boot'+s,(a*.12,0,.125),(a*.12,-.18,.051),'shin'+s)
b.ops.object.mode_set(mode='POSE')
rig.scale=(1.045,)*3
obj.parent=rig
obj.modifiers.new('Deform','ARMATURE').object=rig
sc=b.context.scene
sc.frame_start=1;sc.frame_end=25;sc.render.fps=24
for frame in range(1,26,2):
 t=2*pi*(frame-1)/24
 def pose(name,x,y,z,move=None):
  p=rig.pose.bones[name]
  q=p.bone.matrix_local.to_quaternion()
  p.rotation_quaternion=q.inverted()@Euler((x,y,z)).to_quaternion()@q
  p.keyframe_insert('rotation_quaternion',frame=frame)
  if move:
   p.location=q.inverted()@V(move)
   p.keyframe_insert('location',frame=frame)
 pose('hip',0,.041*sin(t),.11*cos(t),(.041*sin(t),0,-.047+.026*sin(t*2-.76)+.012*cos(t)-(.070,.068,.051,.008,.001,.022,.046,.047,.039,.008,.013,.043,.070)[frame//2]))
 pose('chest',.32+.063*sin(2*t),.091*sin(t),-.32*cos(t))
 pose('head',-.194+.07*sin(2*t+.81),-.23+.14*cos(3*t),.24*cos(t)+.068*sin(3*t))
 for a in [-1,1]:
  s=str(a);u=t+(pi if a==1 else 0)
  knee=max(0,-sin(u))
  pose('thigh'+s,-.20-.545*cos(u)-.49*knee,0,0)
  pose('shin'+s,.34+.81*knee-.13*cos(u),0,0)
  pose('boot'+s,-.14+.46*cos(u)-.063*sin(u),0,0)
  pose('upper'+s,-.90-.185*a+.34*cos(u+.27),-a*(.22+.10*sin(u)),a*.12)
  pose('fore'+s,-.56-.18*sin(u),a*(.091+.095*sin(u)),.13*a)
rig.animation_data.action.name='Pursue'
b.ops.object.mode_set(mode='OBJECT')
sc.frame_set(1)
path=os.path.abspath(os.path.join(os.path.dirname(__file__),'../dist/infected.glb'))
b.ops.export_scene.gltf(filepath=path,export_format='GLB',export_animation_mode='ACTIONS',export_force_sampling=True,export_yup=True,export_vertex_color='ACTIVE')
