"""Build a six-legged tidal scavenger with rigid carapace weights and a looping idle."""
from math import pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
scene.frame_start, scene.frame_end = 1, 61
scene.unit_settings.system = "METRIC"
out = Path(__file__).resolve().parents[1] / "assets/brineback"
out.mkdir(parents=True, exist_ok=True)
parts = []
bones = {"root": ((0, 0, 0), (0, 0, .5), None),
         "thorax": ((0, 0, 1.5), (0, -1, 1.5), "root")}


def surface(name, rgb, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = mat.diffuse_color
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


shell = surface("Oxidized carapace", (.013, .105, .117), .28)
edge = surface("Copper ridges", (.47, .105, .028), .31)
joint = surface("Tendon", (.018, .024, .032), .49)
eye = surface("Amber", (1, .41, .015), .13)


def segment(start, end, width, depth, mat, bone):
    delta = Vector(end) - Vector(start)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12,
        location=(Vector(start) + Vector(end)) / 2)
    obj = bpy.context.object
    obj.scale = (width, depth, delta.length / 2)
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    obj.data.materials.append(mat)
    obj.vertex_groups.new(name=bone).add(list(range(len(obj.data.vertices))), 1, "REPLACE")
    bpy.ops.object.shade_smooth()
    parts.append(obj)


segment((0, -1.7, 1.5), (0, 2, 1.5), 1.42, .85, joint, "thorax")
for i in range(7):
    y = i * .49 - 1.36
    radius = 1.55 - .23 * abs(i-3)
    segment((0, y-.57, 1.75), (0, y+.53, 1.96), radius, radius*.55, shell, "thorax")
    segment((0, y-.28, 2.02), (0, y+.6, 2.3 + radius*.37), .115, .12, edge, "thorax")
for sign, side in [(-1, "L"), (1, "R")]:
    for i in range(3):
        x = sign * (.22 + i*.23)
        segment((x, -1.91+i*.085, 1.9), (x, -1.56+i*.085, 1.95), .104, .11, eye, "thorax")
    for i in range(3):
        offset = i - 1
        hip = (sign*.86, offset*.84, 1.55)
        knee = (sign*(2.65-.29*abs(offset)), offset*1.95, 2.35)
        foot = (sign*(3.28-.47*abs(offset)), offset*2.73, 0)
        upper, lower = f"femur_{side}{i}", f"tibia_{side}{i}"
        bones[upper] = (hip, knee, "root")
        bones[lower] = (knee, foot, upper)
        segment(hip, knee, .33, .29, shell, upper)
        segment(Vector(knee)-Vector((0, 0, .29)), Vector(knee)+Vector((0, 0, .29)),
                .28, .28, edge, lower)
        segment(knee, foot, .21, .17, shell, lower)

bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
body = bpy.context.object
body.name = "SK_Brineback"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.armature_add(enter_editmode=True)
rig = bpy.context.object
rig.name = "Armature"
edit = rig.data.edit_bones
edit.remove(edit[0])
for name, (head, tail, parent) in bones.items():
    bone = edit.new(name)
    bone.head, bone.tail = head, tail
    if parent:
        bone.parent = edit[parent]
bpy.ops.object.mode_set(mode="OBJECT")
body.parent = rig
body.modifiers.new("Exoskeleton", "ARMATURE").object = rig
for frame in range(1, 62, 5):
    wave = sin((frame-1)*pi/30)
    chest = rig.pose.bones["thorax"]
    chest.rotation_mode = "XYZ"
    chest.rotation_euler.x = .06 * wave
    chest.keyframe_insert(data_path="rotation_euler", frame=frame)
rig.animation_data.action.name = "Brineback_TidalIdle"
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "Brineback.blend"), compress=True)
path = str(out / "SK_Brineback.fbx")
bpy.ops.export_scene.fbx(filepath=path, add_leaf_bones=False, bake_anim_use_nla_strips=False,
    bake_anim_use_all_actions=False, bake_anim_simplify_factor=0, apply_scale_options="FBX_SCALE_UNITS")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=path)
arm, = [obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE"]
mesh, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
assert len(arm.data.bones) == 14 and arm.animation_data.action
assert all(len(v.groups) == 1 for v in mesh.data.vertices)
assert mesh.find_armature() == arm
print("Brineback FBX verified", arm.animation_data.action.frame_range, mesh.dimensions)

start, end = map(int, arm.animation_data.action.frame_range)
assert end - start == 60
samples = []
for frame in (start, start+15, end):
    bpy.context.scene.frame_set(frame)
    samples.append([arm.matrix_world @ bone.tail for bone in arm.pose.bones])
assert (samples[1][1] - samples[0][1]).length > .01
for index, bone in enumerate(arm.pose.bones):
    assert (samples[0][index] - samples[2][index]).length < .001
    if bone.name.startswith("tibia"):
        assert (samples[0][index] - samples[1][index]).length < .001
print("Verified looping chest motion and planted feet")
