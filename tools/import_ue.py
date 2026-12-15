"""Run from Unreal Editor's Execute Python Script menu."""
from pathlib import Path
import unreal

source = Path(__file__).resolve().parents[1] / "assets/quay-bulkhead"
destination = "/Game/Harbor7/Quay"
files = [source / "SM_H7_FloodDoor.fbx"]
files.extend(sorted(path for path in (source / "textures").iterdir()
                    if path.suffix in (".jpg", ".png") and "_nor_gl_" not in path.name))
if len(files) != 4 or not all(path.is_file() for path in files):
    raise RuntimeError("Restore the flood door FBX and texture maps before importing")

library = unreal.EditorAssetLibrary
asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
for path in files:
    target = destination + "/" + path.stem
    if library.does_asset_exist(target):
        unreal.log("Keeping existing asset " + target)
        continue
    task = unreal.AssetImportTask()
    task.set_editor_property("filename", str(path))
    task.set_editor_property("destination_path", destination)
    task.set_editor_property("automated", True)
    task.set_editor_property("replace_existing", False)
    task.set_editor_property("save", False)
    if path.suffix == ".fbx":
        options = unreal.FbxImportUI()
        options.set_editor_property("import_as_skeletal", False)
        options.set_editor_property("import_materials", False)
        options.set_editor_property("import_textures", False)
        mesh_options = options.get_editor_property("static_mesh_import_data")
        mesh_options.set_editor_property("auto_generate_collision", False)
        mesh_options.set_editor_property("generate_lightmap_u_vs", True)
        task.set_editor_property("options", options)
    asset_tools.import_asset_tasks([task])
    if not library.does_asset_exist(target):
        raise RuntimeError(f"Check the Output Log for {target} and the active FBX importer")
    asset = library.load_asset(target)
    if "_arm_" in path.name:
        asset.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_MASKS)
        asset.set_editor_property("srgb", False)
    elif "_nor_dx_" in path.name:
        asset.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
        asset.set_editor_property("srgb", False)
    if not library.save_loaded_asset(asset, only_if_is_dirty=False):
        raise RuntimeError("Unable to save " + target)
    unreal.log("Imported " + target)
