# QUARANTINE · HARBOR-7

![Brineback on the central quay](assets/city/Breach.png)

[District overview](assets/city/District.png) · [Blender scene](assets/city/Harbor.blend) · [UE 5.8 project](Harbor7.uproject) · [Cloud and build guide](docs/cloud.md)

## Survival prototype

Survive 60 seconds and reach the north gate. WASD moves, Shift sprints, H spends one of two medical kits, and R restarts. The HUD shows the active objective, health, charge, stamina, kit count, eliminations and each boss's health. Select a power with 1–6 and hold Space to cast. Targets are selected automatically.

| Key | Power | Effect | Energy |
|---|---|---|---|
| 1 | Pulse | One target within 16 m, prioritizing bosses | 0 |
| 2 | Surge | Clears nearby infected and damages bosses within 6 m | 12 |
| 3 | Stasis | Freezes movement within 10 m for 2 seconds | 30 |
| 4 | Ward | Absorbs contact damage for 3 seconds | 25 |
| 5 | Drain | Damages nearby foes and restores up to 12 health | 20 |
| 6 | Nova | Clears infected and damages bosses within 15 m | 65 |

A rotating lead boss rushes while the others pursue, intercept or guard extraction. Contact with a boss breaks cover. A bounded grid separates nearby agents. The 2,048-agent simulation uses lightweight coordinates. It has no district pathfinding yet. The UE diagnostic arena and the rendered city are separate. Runtime graphics, packaging, real-world performance and editor import remain unverified.

## Reproduce the build

Run from the repository root with Python 3, C++17 and Blender 5.3. The first three checks read the existing asset set. The generators overwrite their own outputs.

```sh
python3 tools/check.py
blender -b --factory-startup --python-exit-code 1 -P tools/verify_fbx.py
blender -b --factory-startup --python-exit-code 1 -P tools/verify_cast.py
blender -b --factory-startup --python-exit-code 1 -P tools/brineback.py
blender -b --factory-startup --python-exit-code 1 -P tools/creatures.py
blender -b --factory-startup --python-exit-code 1 -P tools/quay.py
```

The three-pier district includes four bridges, warehouses, gantries, a shore road, wet surfaces and a skyline. The Blender scene adds four rigged creatures, mist, rain geometry and animated lightning. Scrub frames 35–44 to see the flash. FBX carries geometry and basic material slots. Rebuild procedural shading, lighting, water, rain and mist in Unreal before visual comparisons.

## Character import

Run [import_cast.py](tools/import_cast.py) from the editor's Execute Python Script menu. It imports the static district and four skeletal bosses with individual clips. Check Output Log, skeletons, scale and orientation. Missing or incompatible pairs use diagnostic markers. The city is available in the Content Browser for level assembly.

Optional private inputs go in LocalImports at the project root. Use a licensed Mixamo-rigged Zombie.fbx and matching in-place Walk.fbx, Run.fbx, Idle.fbx, Attack.fbx and Death.fbx at 30 fps. Export the character with skin and clips without skin. Different skeletons need retargeting before use. The current runtime selects Walk for up to 24 nearby agents. The other clips are import-only. No third-party character or animation is bundled. Private imports are ignored by Git.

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
