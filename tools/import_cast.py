"""Run in the UE editor. Optional private inputs must share one Mixamo rig."""
from pathlib import Path
import unreal

root = Path(__file__).resolve().parents[1]
library = unreal.EditorAssetLibrary
tools = unreal.AssetToolsHelpers.get_asset_tools()


def import_file(path, destination, skeleton=None, city=False):
    task = unreal.AssetImportTask()
    options = unreal.FbxImportUI()
    options.set_editor_property("automated_import_should_detect_type", False)
    options.set_editor_property("import_as_skeletal", not city)
    options.set_editor_property("import_mesh", skeleton is None)
    options.set_editor_property("import_animations", not city)
    options.set_editor_property("import_materials", skeleton is None)
    options.set_editor_property("import_textures", skeleton is None)
    kind = unreal.FBXImportType.FBXIT_SKELETAL_MESH
    if skeleton:
        kind = unreal.FBXImportType.FBXIT_ANIMATION
        options.set_editor_property("skeleton", skeleton)
    if city:
        kind = unreal.FBXImportType.FBXIT_STATIC_MESH
        options.get_editor_property("static_mesh_import_data").set_editor_property("combine_meshes", True)
    options.set_editor_property("mesh_type_to_import", kind)
    for key, value in dict(filename=str(path), destination_path=destination, options=options,
                           automated=True, replace_existing=False, save=True).items():
        task.set_editor_property(key, value)
    tools.import_asset_tasks([task])
    if not task.imported_object_paths:
        raise RuntimeError(f"Check import log for {path.name}")


def require(folder, name, kind):
    target = folder + "/" + name
    if not library.does_asset_exist(target):
        candidates = [p for p in library.list_assets(folder, recursive=False)
                      if isinstance(library.load_asset(p), kind)]
        if len(candidates) != 1 or not library.rename_asset(candidates[0], target):
            raise RuntimeError(f"Resolve the import manually at {target}")
    asset = library.load_asset(target)
    if not isinstance(asset, kind):
        raise TypeError(target)
    return asset


for boss in ("Brineback", "Lantern", "Undertow", "Breakwater"):
    folder = "/Game/Harbor7/Cast/" + boss
    if not library.list_assets(folder):
        import_file(root / "assets" / boss.lower() / f"SK_{boss}.fbx", folder)
    require(folder, "SK_" + boss, unreal.SkeletalMesh)
    require(folder, "A_" + boss, unreal.AnimSequence)

district = "/Game/Harbor7/District"
if not library.list_assets(district):
    import_file(root / "assets/city/Harbor.fbx", district, city=True)
require(district, "Harbor", unreal.StaticMesh)

private = root / "LocalImports"
model = private / "Zombie.fbx"
if model.exists():
    folder = "/Game/Harbor7/Private/Zombie"
    if not library.list_assets(folder):
        import_file(model, folder)
    zombie = require(folder, "SK_Zombie", unreal.SkeletalMesh)
    for motion in ("Walk", "Idle", "Run", "Attack", "Death"):
        path = private / (motion + ".fbx")
        if path.exists():
            clips = folder + "/" + motion
            if not library.list_assets(clips):
                import_file(path, clips, zombie.get_editor_property("skeleton"))
            require(clips, "A_" + motion, unreal.AnimSequence)
else:
    unreal.log_warning("No LocalImports/Zombie.fbx. Skipped private character import.")
