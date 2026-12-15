# QUARANTINE · HARBOR-7

[Cloud options, build and streaming](docs/cloud.md) · [UE 5.8 project](Harbor7.uproject) · [Brineback skeletal FBX](assets/brineback/SK_Brineback.fbx)

Run `python3 tools/check.py` for the standalone C++ survival tests and texture verification. The diagnostic encounter starts four pursuers and grows to 2,048 crowd agents. Move with WASD, survive 60 seconds and escape north. R restarts the round. UE rendering, packaging and browser play await workstation validation.

Rebuild the original six-legged Brineback prototype with `blender -b --factory-startup --python-exit-code 1 -P tools/brineback.py`. This exports the rig and idle, reimports the FBX and checks weights, loop closure and sampled foot positions.

## Flood door

First environment asset for a UE5 survival game. The closed flood door is a static prop with a bottom-centre pivot and one simple convex collision box. Its wheel and leaf are fixed. The scene includes a preview floor, camera and lights excluded from the FBX.

![Harbor 07 flood door](assets/quay-bulkhead/preview.png)

[Editable Blender scene](assets/quay-bulkhead/SM_H7_FloodDoor.blend) · [FBX](assets/quay-bulkhead/SM_H7_FloodDoor.fbx) · [Textures](assets/quay-bulkhead/textures)

## Rebuild on macOS

Run from the repository root using Python 3 and Blender 5.3. The generator overwrites the generated scene, mesh and preview. Save hand edits separately.

```sh
python3 tools/fetch_bulkhead_textures.py
blender -b --factory-startup --python-exit-code 1 -P tools/bulkhead.py
blender -b --factory-startup --python-exit-code 1 -P tools/verify_fbx.py
```

If Blender is outside PATH, use /Applications/Blender.app/Contents/MacOS/Blender. The verifier checks the FBX in an empty Blender scene. Expected dimensions are 160 × 44.75 × 250 cm with 33,796 triangles, six materials and one tiled UV channel.

Powered by [Poly Haven](https://polyhaven.com). Rob Tuytel’s [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) is CC0. The [manifest](assets/quay-bulkhead/texture-source.json) pins each 2K file and checksum. The fetcher verifies existing files offline and downloads missing or corrupt maps. [API terms](https://github.com/Poly-Haven/Public-API/blob/master/ToS.md)

[Unreal import and development notes](docs/continuation.md)
