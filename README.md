# Harbor-7 · The Last Survivor

[Play on desktop](https://harbor-7-last-survivor.butterycycle130.chatgpt.site/)

One continuous survival round on an 84 × 100 m quay. Clear the four bosses to win. They arrive at 18, 38, 58 and 78 simulation seconds. A surviving boss stays in the fight as the next arrives. The timer limits each step to 100 ms, so simulation time slows at very low frame rates. The frame counter uses wall time.

Use WASD to move, Shift to sprint, C to crouch, Space to jump over low obstacles and E at green cases for supplies. Mouse buttons fire and aim. Use the wheel or 1 through 0, minus and equals to select a slot. R reloads, Q activates the shield, G triggers a blast, F toggles light and N toggles the vision filter. Tab displays statistics. P pauses and recaptures are available through Resume.

## Run and verify

Serve dist/ over HTTPS or localhost. From the repository root run `python3 -m http.server 5173 --directory dist` and visit http://localhost:5173. All player assets are included. Use npm ci for development tools and npm test for syntax checks. With Chromium installed at /usr/bin/chromium, npm run round runs a Playwright regression using local files, restoring health to test simultaneous bosses and injecting damage to verify victory. The instrumentation is confined to the test.

The browser source is on an independent web-survival branch. The Unreal branch has no dependency on it. The deployed files in dist/ are also the editable source. game.js controls simulation, world.js builds the scene and physics, kit.js builds equipment and audio, and software.js handles browsers without hardware graphics. menu.js runs before the engine. The game requests WebGPU first and falls back to WebGL. Auto uses CPU projection on SwiftShader or when WebGL is absent. In CPU mode, actors are rendered from Blender frames in a projected 3D scene. Select a manual preset then reload to try software WebGL. Avoid it on slow CPUs.

## Assets and scope

Blender regeneration scripts in art/ export the infected, four bosses and CPU animation frames. Run Blender in background mode with -P and the path to each script, running fallback.py last. Title art is generated. No title artwork is used in the game world. Poly Haven's CC0 aerial_asphalt_01, concrete_wall_004, rusty_metal_02 and kloppenheim_06_puresky supply the texture and environment files. Third party terms are in dist/licenses.txt. See RESEARCH.md for the upstream review.

This is a playable slice. The port has exterior structures, no explorable hospital or underground lab. Enemies share one base infected rig. Several types primarily change scale and behavior. There are no full ragdolls, helicopter wreck, large streamed city, fluid simulation, hundreds-agent benchmark, TAA or ray tracing. Weather and reflections use approximations. Babylon particles replace Effekseer. Meshoptimizer was not integrated. The CPU path simplifies materials, occlusion, lighting, equipment and effects. It can show overlapping surfaces or actors. WebGPU and physical Mac performance are unverified. Hardware acceleration is recommended.

## Loading recovery

Open [compatibility mode](https://harbor-7-last-survivor.butterycycle130.chatgpt.site/compat.html) for a smaller build. This runs the same round and Canvas renderer using Babylon.js math and scene components, grid navigation, and simpler collisions. It omits dynamic debris, GPU effects and skeletal playback. No WebAssembly, graphics adapter, or GLB download is required. The main menu offers a shortcut while loading and switches after 12 seconds of waiting for Start. The compatibility page reports a download issue if startup still stalls.

After editing the shared game modules, run `npm run compat` to regenerate the standalone browser bundle and page. Run `node tests/loading.cjs` with Chromium at /usr/bin/chromium for normal, compatibility, failed dependency and stalled script tests.

## Dock materials pass (review branch)

This pass keeps the existing encounter, routes, collision, and live deployment unchanged.
- Hardware graphics: the dock uses normal-mapped wet asphalt, a non-metallic roughness map, a restrained clear coat, and warmer checkpoint fixtures. The first breakable barrier can load Amal Kumar's [CC0 Concrete Road Barrier](https://polyhaven.com/a/concrete_road_barrier) from Poly Haven; its existing collision and breakable state are retained. If the asset does not load, the old appearance stays visible.
- Compatibility graphics: the road texture is anchored to the ground instead of sliding in screen space, nearby containers receive textured faces, and the fallback no longer assumes every material has a diffuseColor. The smaller bundle now includes the geometry types it needs.
- Assets: `quay-orm.png` is a wet roughness remap of the existing CC0 Poly Haven aerial asphalt. `dock-barrier.glb` is a locally packed derivative of the CC0 asset. Its textures are resized to 768 pixels; `build/pack-barrier.py` documents the conversion.
- Verify using `npm test`, `npm run compat`, `node tests/loading.cjs compat cpu` and `npm run round`. Set `CHROMIUM` if Chromium is not at its standard location. Use `node tests/dock-capture.cjs /tmp/dock cpu` for matched gameplay camera positions.
- This is a graphics and compatibility pass, not a photorealistic native build. The existing character, vehicle and equipment models still limit realism. MacBook M2 performance has not been measured.
