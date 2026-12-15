# Harbor-7 development handoff

## Verify the first prop in UE5

Blender 5.3 generated and reimported the mesh on macOS. Epic Games Launcher was present. Unreal Editor and a project file were not found during the initial check. This repository currently contains the asset pipeline. Runtime gameplay and editor import remain unverified.

1. In Epic Games Launcher → Unreal Engine → Library, install an editor compatible with the target project if needed. Open the Harbor-7 project when available, or use a blank test project for import.
2. Enable Python Editor Script Plugin and Editor Scripting Utilities, restart, then choose Tools → Execute Python Script and select [import_ue.py](../tools/import_ue.py). Existing destination assets are skipped. Check the Output Log. Importer defaults vary between UE versions.
3. For manual import, drag the FBX into /Game/Harbor7/Quay as a static mesh at scale 1. Import custom collision, disable automatic collision, generate lightmap UVs and skip automatic materials. Import diff, arm and nor_dx separately. Confirm 250 cm height and one box in Show → Simple Collision. The box covers the frame and excludes the projecting wheel. [Epic FBX guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/fbx-static-mesh-pipeline-in-unreal-engine)
4. Make a material for H7_Painted. Wire sRGB diff to Base Color, linear Masks arm RGB to Ambient Occlusion, Roughness and Metallic respectively, and linear Normalmap nor_dx to Normal. Assign the other five slots using the linear colors, metallic and roughness in [bulkhead.py](../tools/bulkhead.py). Compare against the preview. Test player collision on both sides.
5. Profile the closed door with Nanite enabled and disabled on supported hardware under Lumen. Keep simple collision for Chaos. Before animating, split the leaf and wheel into independently pivoted meshes and replace the solid blocker with frame and moving-leaf collision.

## Resources and next playable test

The public Fab listings below showed free UE samples. Account entitlements, exact target-version support and project-specific licensing still need confirmation in the signed-in account. Check each listing’s license, platform and engine version before adding it to the library. In Launcher → Unreal Engine → Library → Fab Library, create sample projects separately. Keep raw third-party downloads in ignored LocalImports/.

- [City Sample](https://www.fab.com/listings/4898e707-7855-404b-af0e-a505ee690e68) covers Mass crowds, World Partition, Niagara, Chaos and lighting. [Buildings](https://www.fab.com/listings/008fe959-5511-428e-93bd-f99b1179f6d5) and [UE-only vehicles](https://www.fab.com/listings/2909157b-ddfa-4cef-a925-69dc2467021f) are separate options.
- [Lyra](https://www.fab.com/listings/93faede1-4434-47c0-85f1-bf27c0820ad0) is the reference for modular gameplay and multiplayer ownership. [Game Animation Sample](https://www.fab.com/listings/880e319a-a59e-4ed2-b268-b32dac7fa016) covers Motion Matching and traversal. Review the AI restrictions on both listings before using sample content.
- Sign into [Mixamo](https://www.mixamo.com/) with an Adobe ID. First search for Zombie Idle, Zombie Walk, Zombie Run and Zombie Attack. These are search targets pending catalog verification. Use the same humanoid for every clip. Download FBX Binary at 30 fps, With Skin for the first reference and Without Skin for subsequent clips. Choose In Place for movement driven by the character controller. Import clips against the reference skeleton, match retarget poses and map hips, spine and limbs in UE IK Rig and IK Retargeter. Check foot sliding and loop seams. [Adobe FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)
- [Blender](https://github.com/blender/blender) background Python handles repeatable builds. [Blender MCP](https://github.com/ahujasid/mcp-for-blender) supports live scene inspection and camera views. The current build runs independently of an MCP server.

Next test a dock lane with four concurrent boss spawn zones and progressively larger Mass crowds. Record CPU and GPU frame times, crowd counts and animation costs before setting population budgets. Use custom Blender armatures for non-humanoid bosses. No boss, horde simulation, acquired marketplace pack or Mixamo clip is included in this milestone.
