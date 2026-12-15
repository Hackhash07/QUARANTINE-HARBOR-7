"""Rain-soaked industrial waterfront, rendered directly from the exported geometry."""
from pathlib import Path
import random
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[1] / "assets"
out = root / "city"
out.mkdir(exist_ok=True)
rng = random.Random(7)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 1152
scene.render.resolution_y = 576
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new("Blue hour")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (.044,.078,.13,1)
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = .1
scene.unit_settings.system = "METRIC"


def material(name, color, rough=.42, glow=0, grain=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = mat.diffuse_color
    bsdf.inputs["Roughness"].default_value = rough
    if glow:
        bsdf.inputs["Emission Color"].default_value = mat.diffuse_color
        bsdf.inputs["Emission Strength"].default_value = glow
    if grain:
        tex = nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = grain
        tex.inputs["Detail"].default_value = 6
        coords = nodes.new("ShaderNodeTexCoord")
        link(coords.outputs["Object"], tex.inputs[0])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .32
        bump.inputs["Distance"].default_value = .085
        link(tex.outputs["Fac"], bump.inputs["Height"])
        link(bump.outputs[0], bsdf.inputs["Normal"])
    return mat


ground = material("Wet asphalt", (.036,.044,.051), .15, grain=3)
ocean = material("Tidal water", (.009,.035,.053), .085, grain=1.6)
steel = material("Black steel", (.036,.046,.054), .28)
rust = material("Oxide", (.37,.072,.016), .33, grain=4)
cement = material("Concrete", (.19,.2,.21), .47, grain=7)
zinc = material("Blue zinc", (.068,.13,.16), .35)
amber = material("Sodium", (1,.26,.033), glow=9)
lit = material("Office", (.52,.82,1), glow=3)
yellow = material("Traffic", (.84,.44,.044), .31)
red = material("Obstruction", (1,.009,.001), glow=16)
geometry = {}


def box(pos, size, mat, rotation=None):
    verts, faces = geometry.setdefault(mat, ([], []))
    offset = len(verts)
    for i in range(8):
        v = Vector([size[j]*(.5 if i & (1 << j) else -.5) for j in range(3)])
        verts.append(Vector(pos) + (rotation @ v if rotation else v))
    for face in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(1,3,7,5),(0,4,6,2)]:
        faces.append(tuple(offset+n for n in face))


def beam(a, b, width, mat):
    axis = Vector(b)-Vector(a)
    box((Vector(a)+Vector(b))/2, (width,width,axis.length), mat, axis.to_track_quat("Z","Y"))


def lamp(pos, power, color, radius):
    data = bpy.data.lights.new("Quay light", "POINT")
    data.energy, data.color, data.shadow_soft_size = power, color, radius
    obj = bpy.data.objects.new("Quay light", data)
    scene.collection.objects.link(obj)
    obj.location = pos
    return data


# Three piers linked by two bridges and a continuous shore road.
box((0,30,-1.72),(500,500,.3),ocean)
box((0,74,-1.1),(200,40,2.2),ground)
for x in (-32,0,32):
    box((x,15,-1.12),(15,80,2.24),ground)
    for y in range(-22,55,5):
        box((x,y,.007),(.11,2.7,.012),yellow)
        for side in (-1,1):
            edge = x+side*7.25
            box((edge,y,.08),(.35,4.93,.16),cement)
            box((edge,y,0),(.34,.42,3.1),steel)
            if y % 15 == 8:
                box((edge,y,3.1),(.14,.14,6.2),steel)
                beam((edge,y,5.7),(edge-side*1.5,y,6.4),.11,steel)
                box((edge-side*1.5,y,6.37),(.84,.35,.11),amber)
                lamp((edge-side*1.5,y,6.1),1100,(1,.32,.095),.48)
    for y in (-6,34):
        if x < 32:
            box((x+16,y,-.47),(17,7,.94),ground)
            for side in (-1,1):
                beam((x+7.5,y+side*3.4,1),(x+24.5,y+side*3.4,1),.13,rust)
                for i in range(9):
                    box((x+8+i*2,y+side*3.4,.5),(.1,.1,1),steel)

for row in range(3):
    for index in range(15):
        x, y = (index-7)*12, 62+row*15
        height = rng.randint(3,7+row*6)*3
        box((x,y,height/2),(10,11,height),rng.choice([cement,steel,zinc]))
        box((x,y,height+.13),(10.4,11.4,.26),steel)
        box((x+1,y,height+1.2),(4,5,2.4),zinc)
        box((x,y,height+2.5),(.2,.2,.2),red)
        for level in range(2,height,3):
            for col in range(-4,5,2):
                mat = rng.choice([lit,amber]) if rng.random()<.23 else steel
                box((x+col,y-5.55,level),(1.4,.13,1.48),mat)
for x in (-32,32):
    for y in (5,23,42):
        box((x,y,4),(12,14,8),zinc)
        for side in (-1,1):
            for i in range(15):
                box((x+side*6,y+i-7,4),(.16,.09,8),steel)
            beam((x+side*6,y-7,8),(x,y-7,10.8),.23,rust)
        box((x,y-7,3),(6,.25,6),steel)
        box((x,y-7.22,6.5),(4,.3,.14),lit)

for x,y in [(-11,15),(12,39),(-42,50),(42,21)]:
    for side in (-1,1):
        base = x+side*3
        beam((base,y,0),(x+side,y,19),.63,rust)
        beam((x+side,y,19),(x,y,27),.38,rust)
        beam((x,y,27),(x+side*12,y,20),.095,steel)
    for z in (19,20.5):
        box((x,y,z),(31,.75,.34),rust)
    for i in range(-15,15):
        beam((x+i,y,19),(x+i+1,y,20.5),.125,rust)
    box((x,y,27),(.4,.4,.4),red)
    box((x-2,y,18),(3,2.2,2),steel)
    box((x-2,y-1.13,18),(2.8,.06,.85),lit)
    beam((x+9,y,19),(x+9,y,8),.075,steel)
    box((x+9,y,8),(.6,.6,.8),yellow)

for x,y,count in [(-5,-12,2),(5,-1,1),(-5,6,2),(5,14,3),(-5,23,1),(5,28,2),(-5,41,3)]:
    for level in range(count):
        z = 1.3+level*2.61
        mat = rng.choice([rust,zinc,steel])
        box((x,y,z),(2.5,6,2.55),mat)
        for side in (-1,1):
            for i in range(24):
                box((x+side*1.26,y-2.9+i*.25,z),(.085,.12,2.4),mat)
            for dx in (-.88,-.24,.24,.88):
                box((x+dx,y+side*3.025,z),(.05,.08,2.43),cement)
            box((x,y+side*3.03,z+1.22),(2.5,.11,.11),steel)

# Pipework, repair plates and high-contrast district signage.
for x in (-6.7,6.7):
    for y in (-17, 3, 19, 45):
        for z in (.43,.77):
            beam((x,y,z),(x,y+6,z),.11,steel)
        for j in range(4):
            box((x,y+2*j,.4),(.15,.14,.81),rust)
for x in (-6,6):
    box((x,17,4.15),(.44,.44,8.3),steel)
    beam((x,17,6.2),(.69*x,17,8.1),.25,yellow)
box((0,17,8.3),(13,.52,1.64),steel)
for z in (7.55,9.05):
    box((0,16.7,z),(13,.075,.057),yellow)
bpy.ops.object.text_add(location=(0,16.69,8.28),rotation=(1.570796,0,0))
sign = bpy.context.object
sign.data.body = "QUARANTINE    /    HARBOR  07"
sign.data.size = .64
sign.data.align_x = "CENTER"
sign.data.align_y = "CENTER"
sign.data.extrude = .015
sign.data.materials.append(lit)
bpy.ops.object.convert(target="MESH")
for x in (-5,5):
    box((x,16.61,8.28),(.22,.21,.22),red)
    lamp((x,16.2,8.25),80,(1,.014,.004),.4)
for j in range(520):
    x, y = rng.uniform(-7,7), rng.uniform(-9,39)
    box((x,y,.012),(rng.uniform(.02,.16),rng.uniform(.035,.24),.017),rng.choice([steel,cement,rust]))

rain = material("Rain", (.13,.21,.27), glow=.38)
for i in range(3300):
    a = Vector((rng.uniform(-13,13),rng.uniform(-7,33),rng.uniform(.25,13)))
    beam(a, a+Vector((.04,0,.24)),.006,rain)

for mat,(verts,faces) in geometry.items():
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("SM_H7_"+mat.name.replace(" ","_"),mesh)
    scene.collection.objects.link(obj)
    if mat in (rust, zinc, cement):
        bevel = obj.modifiers.new("Edge highlights","BEVEL")
        bevel.width, bevel.segments = .024, 2

bpy.ops.export_scene.fbx(filepath=str(out/"Harbor.fbx"), object_types={"MESH"},
    apply_scale_options="FBX_SCALE_UNITS", bake_anim=False)
# Add atmospheric depth only to the cinematic scene.
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,54,19))
fog = bpy.context.object
fog.name = "Sea mist"
fog.scale = (215,112,55)
mist = bpy.data.materials.new("Aerosol")
mist.use_nodes = True
tree = mist.node_tree
tree.nodes.remove(tree.nodes.get("Principled BSDF"))
volume = tree.nodes.new("ShaderNodeVolumeScatter")
volume.inputs["Density"].default_value = .013
volume.inputs["Color"].default_value = (.58,.73,.92,1)
tree.links.new(volume.outputs[0],tree.nodes.get("Material Output").inputs["Volume"])
fog.data.materials.append(mist)
scene.cycles.volume_bounces = 0
for name,x,y in [("Brineback",.5,2),("Lantern",-9,12),("Undertow",9,11),("Breakwater",0,20)]:
    bpy.ops.import_scene.fbx(filepath=str(root/name.lower()/("SK_"+name+".fbx")))
    for obj in bpy.context.selected_objects:
        if obj.type == "ARMATURE":
            anchor = bpy.data.objects.new(name+" placement",None)
            scene.collection.objects.link(anchor)
            anchor.location = (x,y,0 if abs(x)<7 else -1.5)
            obj.parent = anchor
        if obj.type == "MESH":
            for mat in obj.data.materials:
                if not mat.get("detailed"):
                    mat["detailed"] = True
                    tree = mat.node_tree
                    bsdf = tree.nodes.get("Principled BSDF")
                    noise = tree.nodes.new("ShaderNodeTexNoise")
                    noise.inputs["Scale"].default_value = 42
                    noise.inputs["Detail"].default_value = 7
                    bump = tree.nodes.new("ShaderNodeBump")
                    bump.inputs["Distance"].default_value = .075
                    bump.inputs["Strength"].default_value = .52
                    tree.links.new(noise.outputs["Fac"],bump.inputs["Height"])
                    tree.links.new(bump.outputs[0],bsdf.inputs["Normal"])
                    ramp = tree.nodes.new("ShaderNodeValToRGB")
                    ramp.color_ramp.elements[0].position = .28
                    ramp.color_ramp.elements[0].color = (.002,.004,.005,1)
                    ramp.color_ramp.elements[1].position = .72
                    ramp.color_ramp.elements[1].color = bsdf.inputs["Base Color"].default_value[:]
                    tree.links.new(noise.outputs["Fac"],ramp.inputs[0])
                    tree.links.new(ramp.outputs[0],bsdf.inputs["Base Color"])
                if mat.name.startswith("Amber"):
                    bsdf = mat.node_tree.nodes.get("Principled BSDF")
                    bsdf.inputs["Emission Color"].default_value = (1,.12,.01,1)
                    bsdf.inputs["Emission Strength"].default_value = 8

lamp((-3,4,5),4000,(.16,.65,1),1.6)
lamp((3,-3,4),1700,(1,.32,.11),1)
flash = lamp((3,24,18),28000,(.41,.66,1),4)
for frame,power in [(1,28000),(35,28000),(36,380000),(38,47000),(40,240000),(44,28000)]:
    flash.energy = power
    flash.keyframe_insert(data_path="energy",frame=frame)
scene.frame_set(1)
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object
cam.data.lens = 33
cam.data.clip_end = 800
bpy.context.preferences.filepaths.save_version = 0
for shot,pos,target in [("Breach",(-2.6,-9.5,1.25),(0,3,2.95)),("District",(52,-54,38),(0,28,4))]:
    cam.location = pos
    cam.rotation_euler = (Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
    scene.render.filepath = "//"+shot+".png"
    if shot == "Breach":
        bpy.ops.wm.save_as_mainfile(filepath=str(out/"Harbor.blend"),compress=True)
    bpy.ops.render.render(write_still=True)
