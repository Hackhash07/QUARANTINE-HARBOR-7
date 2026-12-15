"""Read-only Blender checks for the committed city and character exports."""
from pathlib import Path
import bpy

assets = Path(__file__).resolve().parents[1] / "assets"
for name, count in {"Brineback":14, "Lantern":18, "Undertow":14, "Breakwater":8}.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(assets / name.lower() / f"SK_{name}.fbx"))
    scene = bpy.context.scene
    arm, = [obj for obj in scene.objects if obj.type == "ARMATURE"]
    body, = [obj for obj in scene.objects if obj.type == "MESH"]
    assert len(arm.data.bones) == count and body.find_armature() == arm
    assert all(abs(sum(g.weight for g in v.groups) - 1) < .001 for v in body.data.vertices)
    first, last = map(int, arm.animation_data.action.frame_range)
    assert last - first == 60
    poses = []
    for frame in (first, first+15, last):
        scene.frame_set(frame)
        poses.append([arm.matrix_world @ bone.tail for bone in arm.pose.bones])
    assert max((a-b).length for a,b in zip(poses[0], poses[1])) > .01
    assert max((a-b).length for a,b in zip(poses[0], poses[2])) < .001
    print(name, count, "bones, loop OK")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(assets / "city/Harbor.fbx"))
meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
assert len(meshes) >= 10 and all(len(m.data.polygons) for m in meshes)
bpy.ops.wm.open_mainfile(filepath=str(assets / "city/Harbor.blend"), load_ui=False)
scene = bpy.context.scene
assert len([obj for obj in scene.objects if obj.type == "ARMATURE"]) == 4
locations = [obj.matrix_world.translation.copy() for obj in scene.objects if obj.type == "ARMATURE"]
assert all((a-b).length > 5 for i,a in enumerate(locations) for b in locations[i+1:])
assert scene.camera and any(obj.type == "LIGHT" and obj.data.animation_data for obj in scene.objects)
print("District FBX, storm lighting and four distinct spawn locations OK")
