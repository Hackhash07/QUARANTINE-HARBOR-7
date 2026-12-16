import bpy,os,math
from mathutils import Vector
dest=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../dist')
for name,h in zip(['infected','brineback','lantern','undertow','breakwater'],[1.84,5.85,7.81,6.3,7.32]):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=os.path.join(dest,name+'.glb'))
 sc=bpy.context.scene
 sc.render.engine='CYCLES';sc.cycles.samples=3;sc.cycles.max_bounces=2;sc.cycles.use_denoising=False;sc.render.film_transparent=True
 sc.world=bpy.data.worlds.new('night');sc.world.color=(.17,.23,.31)
 bpy.ops.object.camera_add(location=(0,-25,h/2));cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=h*1.35
 cam.rotation_euler=(math.pi/2,0,0)
 for pos,c,s in [((-10,-11,15),(1,.78,.62),4),((10,5,7),(.44,.73,1),6)]:
  bpy.ops.object.light_add(type='SUN',location=pos);o=bpy.context.object;o.data.energy=s;o.data.color=c;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
 sc.render.resolution_x=sc.render.resolution_y=320 if name=='infected' else 512
 for j in range(8 if name=='infected' else 2):
  sc.frame_set(j*3+1 if name=='infected' else j*15+1)
  sc.render.filepath=os.path.join(dest,name+str(j)+'.png');bpy.ops.render.render(write_still=True)
