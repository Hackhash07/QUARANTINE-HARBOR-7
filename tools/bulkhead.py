"""Build a sealed H7 flood door in metres, then export a static UE mesh."""
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Vector

folder = Path(__file__).resolve().parents[1] / "assets/quay-bulkhead"
name = "SM_H7_FloodDoor"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.resolution_x = 800
scene.render.resolution_y = 1000
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new("Overcast")
scene.world.color = (.19, .23, .29)


def material(label, color, metal=.65, rough=.37):
    mat = bpy.data.materials.new(label)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    return mat


paint = material("H7_Painted", (.09, .19, .14))
steel = material("H7_Steel", (.24, .26, .27), .89, .31)
dark = material("H7_Graphite", (.036, .046, .052))
orange = material("H7_Safety", (.87, .13, .018), .28)
ivory = material("H7_Stencil", (.87, .8, .58), .08)
glass = material("H7_BlackGlass", (.006, .021, .027), .45, .1)
tree = paint.node_tree
shader = tree.nodes.get("Principled BSDF")


def texture(suffix, y):
    node = tree.nodes.new("ShaderNodeTexImage")
    node.location = (-850, y)
    path = folder / "textures" / ("green_metal_rust_" + suffix)
    node.image = bpy.data.images.load(str(path))
    if not suffix.startswith("diff"):
        node.image.colorspace_settings.name = "Non-Color"
    return node.outputs[0]


tree.links.new(texture("diff_2k.jpg", 400), shader.inputs["Base Color"])
channels = tree.nodes.new("ShaderNodeSeparateColor")
channels.location = (-480, 0)
tree.links.new(texture("arm_2k.jpg", 0), channels.inputs[0])
tree.links.new(channels.outputs[1], shader.inputs["Roughness"])
tree.links.new(channels.outputs[2], shader.inputs["Metallic"])
normal = tree.nodes.new("ShaderNodeNormalMap")
normal.location = (-470, -330)
tree.links.new(texture("nor_gl_2k.png", -360), normal.inputs["Color"])
tree.links.new(normal.outputs[0], shader.inputs["Normal"])


def finish(mat, bevel=0):
    obj = bpy.context.object
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Edge radius", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def box(pos, size, mat, bevel=.005):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(mat, bevel)


def disk(x, y, z, radius, depth, mat, sides=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=depth,
        location=(x, y, z), rotation=(pi/2, 0, 0))
    return finish(mat, min(.003, depth/5))


def ring(y, z, radius, tube, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=tube,
        major_segments=72, minor_segments=12, location=(0, y, z), rotation=(pi/2, 0, 0))
    bpy.ops.object.shade_smooth()
    finish(mat)


def label(text, x, y, z, size):
    bpy.ops.object.text_add(location=(x, y, z), rotation=(pi/2, 0, 0))
    font = bpy.context.object.data
    font.body = text
    font.size = size
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.extrude = .0006
    font.resolution_u = 4
    bpy.ops.object.convert(target="MESH")
    finish(ivory)


# Recessed seam, pressed steel leaf and a stepped outer coaming.
box((0, 0, 1.25), (1.6, .18, 2.5), paint, .045)
box((0, -.088, 1.25), (1.36, .095, 2.32), dark, .045)
box((0, -.13, 1.25), (1.31, .089, 2.265), paint, .04)
for side in (-1, 1):
    for index in range(10):
        disk(.735*side, -.099, .14+.247*index, .019, .02, steel, 6)
    for z in (.46, 1.25, 2.04):
        box((side*.605, -.179, z), (.22, .051, .12), dark, .012)
        for offset in (-.056, .056):
            disk(side*.605+offset, -.211, z, .017, .02, steel, 6)
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.04, depth=.2,
            location=(side*.66, -.214, z))
        finish(steel, .005)
    for z in (.545, .635, .725, .815):
        box((side*.355, -.185, z), (.328, .028, .04), dark, .009)
        box((side*.355, -.204, z+.015), (.33, .038, .016), paint, .005)

# Inspection port and captive studs.
disk(0, -.19, 1.78, .308, .047, dark)
disk(0, -.214, 1.78, .288, .027, steel)
disk(0, -.23, 1.78, .223, .012, glass)
ring(-.24, 1.78, .222, .012, dark)
for index in range(16):
    angle = index*pi/8
    disk(.26*cos(angle), -.235, 1.78+.26*sin(angle), .014, .019, dark, 6)

disk(0, -.21, 1.12, .138, .091, dark)
disk(0, -.275, 1.12, .065, .115, steel)
for index in range(3):
    spoke = box((0, -.322, 1.12), (.45, .024, .028), orange)
    spoke.rotation_euler.y = index*pi/3
ring(-.322, 1.12, .222, .021, orange)
disk(0, -.342, 1.12, .045, .031, steel, 6)
box((0, -.18, 2.195), (.92, .024, .139), dark)
label("HARBOR   /   07", 0, -.193, 2.195, .105)
label("FLOOD  SEAL", 0, -.176, .393, .067)
box((0, -.179, .24), (1.16, .018, .105), dark)
for i in range(10):
    stripe = box((-.515+i*.114, -.19, .24), (.055, .005, .093), orange, .001)
    stripe.rotation_euler.y = .39

bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = next(iter(scene.objects))
bpy.ops.object.join()
door = bpy.context.object
door.name = door.data.name = name
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# Project at one metre per tile on the dominant plane of each polygon.
mesh = door.data
while mesh.uv_layers:
    mesh.uv_layers.remove(mesh.uv_layers[0])
uv = mesh.uv_layers.new(name="UV0")
for face in mesh.polygons:
    axis = max(range(3), key=lambda i: abs(face.normal[i]))
    for loop in face.loop_indices:
        x, y, z = mesh.vertices[mesh.loops[loop].vertex_index].co
        uv.data[loop].uv = ((y, z), (x, z), (x, y))[axis]
bpy.ops.object.modifier_add(type="TRIANGULATE")
bpy.ops.object.modifier_apply(modifier=door.modifiers[-1].name)
collision = box((0, -.065, 1.25), (1.6, .31, 2.5), dark, 0)
collision.name = collision.data.name = "UCX_" + name + "_00"
collision.display_type = "WIRE"
collision.hide_render = True
door.select_set(True)
bpy.ops.export_scene.fbx(filepath=str(folder / (name+".fbx")), use_selection=True,
    apply_scale_options="FBX_SCALE_UNITS", mesh_smooth_type="FACE",
    path_mode="STRIP", bake_anim=False, axis_forward="-Y", axis_up="Z")


def aim(obj):
    obj.rotation_euler = (Vector((0, 0, 1.25))-obj.location).to_track_quat("-Z", "Y").to_euler()


bpy.ops.object.camera_add(location=(2.15, -6.2, 2.44))
scene.camera = bpy.context.object
scene.camera.data.lens = 74
aim(scene.camera)
for pos, power, color in [((-3, -4, 4.6), 470, (1, .87, .73)),
                          ((3, -2, 2), 165, (.57, .76, 1)),
                          ((1, 1, 4), 410, (.8, .93, 1))]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    light = bpy.context.object
    light.data.energy = power
    light.data.color = color
    light.data.size = 2.5
    aim(light)
box((0, 0, -.06), (30, 30, .12), dark, 0).name = "Preview floor"
scene.render.filepath = "//preview.png"
bpy.ops.object.select_all(action="DESELECT")
door.select_set(True)
bpy.context.view_layer.objects.active = door
bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name+".blend")), compress=True)
bpy.ops.file.make_paths_relative()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath, compress=True)
bpy.ops.render.render(write_still=True)
