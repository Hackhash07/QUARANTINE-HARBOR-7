"""Check the actual FBX in a clean scene."""
from pathlib import Path
import bpy

name = "SM_H7_FloodDoor"
path = Path(__file__).resolve().parents[1] / "assets/quay-bulkhead" / (name + ".fbx")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(path), use_image_search=False)
objects = bpy.context.scene.objects
hull = "UCX_" + name + "_00"
assert set(objects.keys()) == {name, hull}, objects.keys()
door = objects[name]
print("Dimensions", tuple(door.dimensions), "triangles", len(door.data.polygons))
print("Materials", door.data.materials.keys())
assert abs(door.dimensions.x - 1.6) < .001
assert abs(door.dimensions.z - 2.5) < .001
assert len(objects[hull].data.vertices) == 8
assert len(door.data.uv_layers) == 1
assert len(door.data.materials) == 6
assert all(len(face.vertices) == 3 for face in door.data.polygons)
assert door.location.length < .001
print("Flood door round trip passed")
