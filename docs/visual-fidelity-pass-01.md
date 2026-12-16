# Harbor-7 visual fidelity pass 01

This is a rendering baseline, **not** a claim of photorealistic gameplay. The existing Blender concept renders are not Unreal gameplay captures.

## Visual acceptance gate

Compare a fixed third-person camera frame against `docs/approved-concept.png` at 1920×1080. Record GPU, OS, frame time, resolution scale, build SHA and whether the capture is from Blender or Unreal. Never use an offline Cycles render as proof of runtime quality.

1. **Materials:** replace flat base colors with licensed or original physically based base-color, normal, roughness and metallic maps. Validate texel density and UV seams. Wet asphalt needs spatially varying roughness and shallow puddles; do not make the whole road a perfect mirror.
2. **Lighting:** author a physically coherent blue-hour skylight and directional source, orange practical fixtures, restrained fog, exposure and reflections. Avoid uniform ambient fill and blown-out emissives.
3. **Geometry:** give foreground barricades, guns, vehicles and character silhouettes real bevels, wear, joints and layered shapes. Nanite cannot add detail absent from the source mesh.
4. **Characters:** upgrade skin/clothing to layered geometry and authored materials; test close-up deformation, contact shadows, believable movement and impact responses.
5. **Composition:** capture over-the-shoulder combat with readable bosses, strong foreground/midground/background separation and stable temporal antialiasing.
6. **Performance:** measure on target hardware. Compare quality and performance settings, inspect shader compilation, Lumen cost, shadow cost, crowd animation and overdraw before claiming an FPS target.

## Current changes

`Config/DefaultEngine.ini` enables the UE renderer's exposure, bloom, ambient occlusion, motion blur, lens flare and temporal upsampling defaults. These features may already be on in a stock engine; enabling them explicitly is **not** a replacement for authored content. Hardware ray tracing stays off to avoid promising unsupported Mac rendering. Lumen, Nanite and virtual shadows were already configured.

## Verification required before merge

- Open the project in the specified Unreal version and confirm no unknown setting warnings.
- Build and capture the same frame with this branch and main.
- Inspect ghosting, excessive blur, specular flicker and blown highlights.
- Run `python3 tools/check.py` and Blender verification scripts on a machine with the required tools.
- Reject any claim of visual improvement based solely on INI changes.

## Next production priority

Build **one** representative 50×50 m playable combat slice to near-final quality before expanding the five-district world. Include one hero-quality infected, one boss, one weapon, detailed wet pavement, layered fog, debris, decals and grounded reflections. Replace placeholders instead of adding more primitive meshes.
