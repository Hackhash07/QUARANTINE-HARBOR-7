"""Generate additional Harbor bosses. All coordinates are metres."""
from pathlib import Path
from math import pi, sin, cos
import bpy
from mathutils import Vector


def build(name_tag):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_start, scene.frame_end = 1, 61
    scene.unit_settings.system = "METRIC"
    out = Path(__file__).resolve().parents[1] / "assets" / name_tag.lower()
    out.mkdir(parents=True, exist_ok=True)
    parts = []
    bones = {"root": ((0, 0, 0), (0, 0, .4), None)}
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



    def limb(label, a, b, radius, parent, mat):
        bones[label] = (a, b, parent)
        segment(a, b, radius, radius*.85, mat, label)

    if name_tag == "Lantern":
        # Floating bell with eight trailing, articulated stingers.
        limb("bell", (0, 0, 2.9), (0, 0, 5.7), 1.8, "root", shell)
        for i in range(8):
            a = i*pi/4
            def radial(r, z):
                return (r*cos(a), r*sin(a), z)
            segment(radial(.16, 5.74), radial(1.95, 3.48), .33, .34, edge, "bell")
            segment(radial(1.59, 3.8), radial(1.79, 3.64), .21, .18, eye, "bell")
            limb(f"frond{i}", radial(1.36, 3.6), radial(2.1, 1.8), .18, "bell", joint)
            limb(f"tip{i}", radial(2.1, 1.8), radial(1.55, .23), .11, f"frond{i}", edge)
        clip = "BellSurge"
    elif name_tag == "Undertow":
        # A coiled sea serpent with overlapping dorsal scutes and lateral fins.
        last = "root"
        a = (0, 3, .35)
        for i in range(13):
            b = (1.2*sin(i*.54), 2.55-i*.46, .42 + max(0, i-6)*.67)
            label = f"spine{i}"
            r = .24 + i*.042
            limb(label, a, b, r, last, shell)
            segment((a[0], a[1], a[2]+r*.4), (a[0], a[1]+.5, a[2]+r*1.65),
                    r*.25, r*.31, edge, label)
            for side in (-1, 1):
                segment(a, (a[0]+side*r*1.6, a[1]+.45, a[2]), .12, .2, joint, label)
            last, a = label, b
        segment(a, (a[0], a[1]-1.9, a[2]), .85, .56, shell, last)
        for side in (-1, 1):
            x = a[0]+side*.66
            segment((x, a[1]-.9, a[2]), (x, a[1]-1.38, a[2]+.11), .18, .14, eye, last)
        clip = "Coil"
    else:
        # Bivalve with four weight-bearing limbs and opening shell valves.
        limb("core", (0, 0, 1), (0, 0, 3.7), 1.38, "root", joint)
        for sign in (-1, 1):
            label = "valve" + str(sign)
            bones[label] = ((sign*.26, 0, 1.4), (sign*1.35, 0, 4.2), "core")
            for i in range(11):
                a = (i-5)*.21
                segment((sign*.38, 0, 1.5), (sign*1.95*cos(a), 2*sin(a), 4.7-.16*abs(i-5)),
                        .34, .38, shell if i%3 else edge, label)
            for side in (-1, 1):
                foot = (sign*2.3, side*1.75, 0)
                limb(f"strut{sign}_{side}", (sign*.7, side*.6, 2.5), foot, .47, "core", shell)
        for i in range(5):
            segment(((i-2)*.22, -1.2, 2.4), ((i-2)*.22, -1.4, 2.8), .105, .15, eye, "core")
        clip = "ShellFlare"

    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.object
    body.name = "SK_" + name_tag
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

    for frame in range(1, 62, 3):
        phase = (frame-1)*pi/30
        for index, bone in enumerate(rig.pose.bones):
            bone.rotation_mode = "XYZ"
            if bone.name.startswith(("frond", "tip")):
                bone.rotation_euler.x = .29*sin(phase+index*.67)
            elif bone.name.startswith("spine"):
                bone.rotation_euler.z = .083*sin(phase-index*.38)
            elif bone.name.startswith("valve"):
                side = int(bone.name[5:])
                bone.rotation_euler.z = side*.32*(1-cos(phase))
            else:
                continue
            bone.keyframe_insert(data_path="rotation_euler", frame=frame)
    rig.animation_data.action.name = name_tag + "_" + clip
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (name_tag + ".blend")), compress=True)
    path = str(out / ("SK_" + name_tag + ".fbx"))
    bpy.ops.export_scene.fbx(filepath=path, add_leaf_bones=False, bake_anim_use_nla_strips=False,
        bake_anim_use_all_actions=False, bake_anim_simplify_factor=0, apply_scale_options="FBX_SCALE_UNITS")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    arm, = [obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE"]
    mesh, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    assert len(arm.data.bones) == len(bones) and arm.animation_data.action
    assert all(len(v.groups) == 1 for v in mesh.data.vertices)
    assert mesh.find_armature() == arm
    print(name_tag, "FBX verified", arm.animation_data.action.frame_range, mesh.dimensions)


    first, end = map(int, arm.animation_data.action.frame_range)
    assert end-first == 60
    poses = []
    for frame in (first, first+15, end):
        bpy.context.scene.frame_set(frame)
        poses.append([arm.matrix_world @ b.tail for b in arm.pose.bones])
    def delta(i):
        return max((a-b).length for a,b in zip(poses[0], poses[i]))
    assert delta(1) > .05 and delta(2) < .001


for creature in ("Lantern", "Undertow", "Breakwater"):
    build(creature)
