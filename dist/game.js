import { software } from "./software.js";
import { walking } from "./grid.js";
const compat = typeof __COMPAT__ !== "undefined" && __COMPAT__;
let cpu = compat,
  draw;
let R;
import { harbor } from "./world.js";
import { kit, equipment, audio } from "./kit.js";
const B = BABYLON,
  V = B.Vector3,
  C = B.Color3,
  { sin, cos, max, min, random, abs } = Math,
  clamp = (x, a, b) => min(b, max(a, x));
const graphicsStatus = document.getElementById("h7-fx-status");
const graphicsMessage = document.getElementById("h7-fx-message");
if (graphicsStatus) graphicsStatus.dataset.ready = "yes";
if (graphicsMessage) graphicsMessage.textContent = "Game module loaded • impact FX available";
const names = ["infected", "brineback", "lantern", "undertow", "breakwater"],
  height = [1.84, 5.85, 7.81, 6.3, 7.32],
  weak = [1.65, 4.05, 5.1, 5.06, 5.35];
let view = $("view"),
  engine,
  s,
  cam,
  port,
  nav,
  gear,
  snd,
  shadow,
  glow,
  rain,
  light,
  sky,
  flash,
  hemi,
  ready = false,
  playing = false,
  done = false,
  loading = true;
let q = 1,
  scale = 1,
  keys = {},
  aim = false,
  fire = false,
  player,
  controller,
  models = [],
  monsters = [],
  dead = [],
  weapon = 0,
  ammo = kit.map((k) => k[1]),
  reserve = kit.map((k, i) => k[1] * (i === 11 ? 1 : 4)),
  t = 0,
  hp = 100,
  armor = 80,
  stamina = 100,
  kills = 0,
  points = 0,
  shots = 0,
  hits = 0,
  boss = 0,
  defeated = 0,
  cd = 0,
  reload = 0,
  recoil = 0,
  vy = 0,
  nextSpawn = 4,
  step = 0,
  shield = -30,
  grenade = -12,
  lastHit = -10,
  msg = "",
  until = 0,
  night = false,
  startTime,
  elapsed = 0,
  frames = 0,
  load,
  adapt = 0,
  benchmark = 0;
const say = (str, sec = 2) => {
  msg = str;
  until = t + sec;
};
const time = () =>
  [Math.floor(t / 60), Math.floor(t % 60)]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
const sound = (...args) => snd?.fx(...args);
window.configure = () => {
  if (snd)
    snd.master.gain.value = $("sound").classList.contains("muted")
      ? 0
      : $("volume").value / 100;
  if (!engine || !glow || !port) return;
  q =
    $("quality").selectedIndex ||
    (/swiftshader|llvmpipe/i.test(engine.getGlInfo?.()?.renderer || "")
      ? 1
      : engine.isWebGPU
        ? 4
        : 3);
  scale = [0, 1.65, 1.35, 1, 0.9, 0.78][q];
  if (cpu) {
    let res = [0, 0.62, 0.75, 0.85, 1, 1][q];
    view.width = Math.round(innerWidth * res);
    view.height = Math.round(innerHeight * res);
    port.solid.forEach((a) => a.computeWorldMatrix(true));
  } else engine.setHardwareScalingLevel(scale);
  if (rain) rain.emitRate = 700 + 350 * q;
  glow.isEnabled = q >= 2;
  s.shadowsEnabled = q >= 3;
  $("info").textContent =
    (cpu
      ? "CPU"
      : engine.isWebGPU
        ? "WebGPU"
        : "WebGL " + engine.webGLVersion) +
    "  /  " +
    $("quality").options[q].text +
    "  /  " +
    Math.round(load || 0) +
    " ms startup" +
    (cpu
      ? " • Software graphics. Enable hardware acceleration and reload for full 3D."
      : "");
};
let runtime;
function freshCanvas() {
  const next = view.cloneNode(false);
  view.replaceWith(next);
  view = next;
  bindCanvas();
}
async function limit(task, ms, phase) {
  window.phase(phase);
  let timer;
  try {
    return await Promise.race([
      task,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(phase + " timed out")), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function init() {
  try {
    if (
      !cpu &&
      (await limit(B.WebGPUEngine.IsSupportedAsync, 2000, "Checking graphics"))
    ) {
      let e = new B.WebGPUEngine(view, { antialias: true });
      await limit(e.initAsync(), 3500, "Starting WebGPU");
      engine = e;
    }
  } catch (e) {
    console.warn(e);
    freshCanvas();
  }
  if (!cpu && !engine)
    try {
      let probe = document.createElement("canvas").getContext("webgl2"),
        debug = probe?.getExtension("WEBGL_debug_renderer_info");
      const slow =
        debug &&
        /swiftshader|llvmpipe/i.test(
          probe.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        );
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
      if (slow && $("quality").selectedIndex === 0)
        throw Error("Software device");
      engine = new B.Engine(view, true, {
        preserveDrawingBuffer: true,
        stencil: true,
      });
    } catch {
      cpu = true;
      freshCanvas();
    }
  if (cpu) {
    engine = new B.NullEngine({
      renderWidth: innerWidth,
      renderHeight: innerHeight,
      textureSize: 512,
    });
  }
  s = new B.Scene(engine);
  s.clearColor = new B.Color4(0.18, 0.27, 0.34, 1);
  s.fogMode = B.Scene.FOGMODE_EXP2;
  s.fogColor = new C(0.18, 0.28, 0.36);
  s.fogDensity = 0.029;
  cam = new B.FreeCamera("eyes", new V(0, 1.68, -26), s);
  cam.minZ = 0.028;
  cam.maxZ = 300;
  cam.fov = 1.14;
  let rc;
  if (!compat) {
    const [physics, navigation] = await limit(
      Promise.all([import("./rapier.mjs"), import("./recast.es6.js")]),
      8500,
      "Loading physics",
    );
    R = physics.default;
    [, rc] = await limit(
      (runtime ??= Promise.all([R.init(), navigation.default.call({})])),
      5000,
      "Starting physics",
    );
  }
  const tasks = cpu
    ? []
    : names.map((n) =>
        B.SceneLoader.LoadAssetContainerAsync("./", n + ".glb", s),
      );
  if (!cpu) models = await limit(Promise.all(tasks), 9000, "Loading creatures");
  window.phase("Building harbor");
  if (!compat) nav = new B.RecastJSPlugin(rc);
  hemi = new B.HemisphericLight("overcast", new V(0.2, 1, -0.2), s);
  hemi.diffuse = new C(0.72, 0.81, 0.91);
  hemi.intensity = 0.44;
  hemi.groundColor = new C(0.21, 0.25, 0.33);
  sky = new B.DirectionalLight("moon", new V(-0.42, -0.8, 0.48), s);
  sky.diffuse = new C(0.73, 0.84, 1);
  sky.intensity = 0.46;
  sky.position = new V(17, 38, -22);
  shadow = cpu
    ? { addShadowCaster() {}, removeShadowCaster() {} }
    : new B.ShadowGenerator(1024, sky);
  shadow.usePercentageCloserFiltering = true;
  shadow.filteringQuality = 2;
  light = new B.SpotLight(
    "torch",
    cam.position,
    cam.getForwardRay().direction,
    0.95,
    5,
    s,
  );
  light.range = 32;
  light.intensity = 1.52;
  flash = new B.PointLight("spark", cam.position, s);
  flash.diffuse = new C(1, 0.42, 0.12);
  flash.range = 8;
  flash.intensity = 0;
  const env = cpu ? null : new B.HDRCubeTexture("clouds.hdr", s, 128);
  s.environmentTexture = env;
  s.environmentIntensity = 0.42;
  port = harbor(s, R, nav, cam, cpu);
  for (let m of s.materials)
    if (m instanceof B.StandardMaterial) m.maxSimultaneousLights = 7;
  for (let a of port.solid) shadow.addShadowCaster(a);
  // Improve the spawn-side barrier without changing navigation, collisions or damage.
  // Keep its existing proxy when the optional scanned asset cannot load.
  const appearanceScene = s, appearancePort = port, appearanceShadow = shadow;
  if (!cpu) B.SceneLoader.LoadAssetContainerAsync("./", "dock-barrier.glb", appearanceScene)
    .then((asset) => {
      if (appearanceScene.isDisposed || s !== appearanceScene) { asset.dispose(); return; }
      const proxy = appearancePort.fragile[0];
      if (!proxy || !proxy.isEnabled()) { asset.dispose(); return; }
      const stripeMeshes = proxy.getChildMeshes();
      const model = asset.instantiateModelsToScene(n => "scanned-dock-" + n);
      const mount = new B.TransformNode("dock-barrier-appearance", appearanceScene);
      mount.parent = proxy;
      mount.position.y = -.51;
      mount.scaling.set(1.92, 1.25, .84);
      for (const child of model.rootNodes) {
        child.parent = mount;
        for (const mesh of child.getChildMeshes()) {
          mesh.isPickable = false;
          mesh.receiveShadows = true;
          appearanceShadow.addShadowCaster(mesh);
        }
      }
      stripeMeshes.forEach(mesh => { mesh.isVisible = false; });
      proxy.isVisible = false;
    })
    .catch(err => console.warn("Using dock barrier proxy", err.message));

  if (compat) {
    ({ nav, player, controller } = walking(port.solid));
  } else {
    player = port.world.createCollider(
      R.ColliderDesc.capsule(0.49, 0.32).setTranslation(0, 0.84, -26),
    );
    controller = port.world.createCharacterController(0.025);
    controller.enableAutostep(0.46, 0.22, true);
    controller.enableSnapToGround(0.25);
  }
  glow = cpu ? {} : new B.GlowLayer("bloom", s, { mainTextureRatio: 0.35 });
  glow.intensity = 0.56;
  // CINEMATIC RENDERER G: filmic image treatment, volumetric atmosphere,
  // lightning storm, and responsive color grading. Quality-gated for M2 hardware.
  let cinematic = null;
  let stormFlash = null;
  let stormTime = 0;
  let nextLightning = 5;
  if (!cpu) {
    try {
      cinematic = new B.DefaultRenderingPipeline("harbor7-cinematic", true, s, [cam]);
      cinematic.fxaaEnabled = true;
      cinematic.bloomEnabled = true;
      cinematic.bloomThreshold = 0.72;
      cinematic.bloomWeight = 0.13;
      cinematic.bloomKernel = 48;
      cinematic.bloomScale = 0.5;
      cinematic.imageProcessingEnabled = true;
      const ip = s.imageProcessingConfiguration;
      ip.toneMappingEnabled = true;
      ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
      ip.exposure = 1.25;
      ip.contrast = 1.18;
      ip.vignetteEnabled = true;
      ip.vignetteWeight = 1.45;
      ip.vignetteStretch = 0.2;
      ip.vignetteColor = new B.Color4(0.015, 0.035, 0.055, 1);
      ip.vignetteBlendMode = B.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
      cinematic.chromaticAberrationEnabled = false;
      cinematic.grainEnabled = true;
      cinematic.grain.intensity = 6;
      cinematic.grain.animated = true;
    } catch (err) {
      console.warn("Optional cinematic effects disabled", err);
      try { cinematic?.dispose(); } catch {}
      cinematic = null;
    }
    stormFlash = new B.HemisphericLight("lightning-sky", new V(0, 1, 0), s);
    stormFlash.diffuse = new C(0.66, 0.82, 1);
    stormFlash.intensity = 0;
    const stormTint = new C(0.18, 0.28, 0.36);
    s.onBeforeRenderObservable.add(() => {
      const dt = Math.min(0.08, s.getEngine().getDeltaTime() / 1000);
      stormTime += dt;
      const flashPhase = stormTime - nextLightning;
      let flashAmount = 0;
      if (flashPhase >= 0 && flashPhase < 0.55) {
        flashAmount = flashPhase < 0.075 ? 2.8 :
          flashPhase < 0.17 ? 0.12 :
          flashPhase < 0.25 ? 1.8 : 0;
      }
      if (flashPhase > 0.6) nextLightning = stormTime + 9 + Math.random() * 17;
      stormFlash.intensity = flashAmount;
      sky.intensity = 0.46 + flashAmount * 0.2;
      s.fogColor = stormTint.scale(1 + flashAmount * 0.23);
    });
  }
  gear = equipment(s, cam);
  gear.change(0);
  if (!cpu) {
    rain = new B.ParticleSystem("storm", 3000, s);
    rain.particleTexture = port.glow;
    rain.emitter = cam.position;
    rain.minEmitBox = new V(-14, 11, -14);
    rain.maxEmitBox = new V(14, 12, 14);
    rain.direction1 = new V(-2, -19, 1);
    rain.direction2 = new V(-2, -24, 1);
    rain.minLifeTime = 0.68;
    rain.maxLifeTime = 0.84;
    rain.minScaleX = 0.043;
    rain.maxScaleX = 0.07;
    rain.minScaleY = 0.45;
    rain.maxScaleY = 1.18;
    rain.color1 = rain.color2 = new B.Color4(0.57, 0.76, 1, 0.45);
    rain.updateSpeed = 0.017;
    rain.start();
  }
  if (cpu) draw = software(view, port, cam, gear, names);
  configure();
  window.onresize = () => (cpu ? configure() : engine.resize());
  spawnInitial();

  if (!cpu) {
    await limit(s.whenReadyAsync(), 6000, "Preparing scene");
    s.render();
  } else {
    cam.getViewMatrix(true);
    draw(0, monsters, 0, q, false);
  }
  load = performance.now();
  ready = true;
  loading = false;
  configure();
  window.gameReady();
  $("label").textContent = "Start survival";
  if (window.queued) {
    window.queued = false;
    play();
  }
  engine.runRenderLoop(() => {
    if (!playing) return;
    try {
      let dt = Math.min(
        0.1,
        (performance.now() - (window.lastFrame || performance.now() - 16)) /
          1000,
      );
      window.lastFrame = performance.now();
      tick(dt);
      if (cpu) {
        cam.getViewMatrix(true);
        draw(t, monsters, flash.intensity, q, light.isEnabled(), hazards);
      } else s.render();
      frames++;
    } catch (error) {
      pause();
      $("status").textContent = error.message;
      console.error(error);
    }
  });
}
function spawnInitial() {
  for (let [x, z] of [
    [0, -12],
    [-2, -9],
    [2, -4],
    [-4, 0],
    [0.8, 6],
    [-2, 12],
  ])
    spawn(0, x, z, 0);
}
function spawn(b, x, z, type) {
  let m = cpu
      ? { rootNodes: [], animationGroups: [], dispose() {} }
      : models[b].instantiateModelsToScene((n) => n, false, {
          doNotInstantiate: true,
        }),
    root = new B.TransformNode("actor", s);
  for (let a of m.rootNodes) a.parent = root;
  let p = nav.getClosestPoint(new V(x, 0, z));
  root.position.set(p.x, 0, p.z);
  let size = b
    ? 1
    : [1, 0.96, 0.59, 1, 1.45, 1.08, 1.07, 1.18, 0.93, 1.1][type];
  root.scaling.setAll(size);
  if (!b && type === 2) root.scaling.y = 0.34;
  m.animationGroups[0]?.start(true);
  let life = b
    ? [0, 4900, 3900, 4600, 6500][b]
    : [95, 75, 55, 105, 340, 130, 110, 135, 100, 185][type];
  shadow.addShadowCaster(root, true);
  let a = {
    root,
    m,
    p: root.position,
    b,
    type,
    life,
    total: life,
    size,
    route: [],
    repath: 0,
    last: -4,
    seed: random() * 7,
    awake: b > 0 || z < 3,
    born: t,
    h: height[b] * root.scaling.y,
    wind: 0,
  };
  monsters.push(a);
  if (b) {
    say(names[b].toUpperCase() + "   //   CONTACT", 3);
    sound(78, 2, 0.6, false);
    sound(290, 2, 1);
  }
}
function hurt(a, d) {
  if (a.life <= 0) return;
  a.life -= d;
  if (a.life > 0) return;
  points += a.b ? 2500 : 100;
  kills++;
  if (a.b) defeated++;
  monsters.splice(monsters.indexOf(a), 1);
  a.m.animationGroups.forEach((g) => g.stop());
  a.end = t;
  dead.push(a);
  if (!a.b && a.type === 7) {
    let zone = B.MeshBuilder.CreateDisc("spore", { radius: 4 }, s);
    zone.rotation.x = Math.PI / 2;
    zone.position.copyFrom(a.p);
    zone.position.y = 0.045;
    let mat = new B.StandardMaterial("spore", s);
    mat.emissiveColor = new C(0.27, 0.85, 0.025);
    mat.alpha = 0.35;
    mat.backFaceCulling = false;
    zone.material = mat;
    hazards.push({ p: a.p.clone(), end: t + 6, zone });
  }
}
const hazards = [];
function blast(p, r, d) {
  sound(310, 0.98, 1.8);
  flash.position = p.clone();
  flash.intensity = 10;
  for (let a of [...monsters])
    if (V.Distance(a.p, p) < r + a.h * 0.55) hurt(a, d);
  for (let a of [...port.fragile])
    if (V.Distance(a.position, p) < r) port.smash(a);
  if (cpu) return;
  let f = new B.ParticleSystem("burst", 90, s);
  f.particleTexture = port.glow;
  f.emitter = p.clone();
  f.direction1 = new V(-9, -5, -9);
  f.direction2 = new V(9, 9, 9);
  f.manualEmitCount = 90;
  f.minLifeTime = 0.12;
  f.maxLifeTime = 0.5;
  f.minSize = 0.25;
  f.maxSize = 2;
  f.color1 = f.color2 = new B.Color4(1, 0.31, 0.04, 1);
  f.colorDead = new B.Color4(1, 0.15, 0, 0);
  f.targetStopDuration = 0.55;
  f.disposeOnStop = true;
  f.start();
}
function switchTo(i) {
  weapon = (i + 12) % 12;
  gear.change(weapon);
  reload = 0;
  cd = 0.22;
  recoil = 0.09;
}
function refill() {
  if (!reload && reserve[weapon] && ammo[weapon] < kit[weapon][1]) {
    reload = kit[weapon][4];
    sound(2200, 0.35, 0.36);
  }
}
// Reusable combat feedback: short-lived GPU sparks and a damage-edge vignette.
let damageOverlay;
function damageVignette() {
  if (!damageOverlay) {
    damageOverlay = document.createElement("div");
    damageOverlay.id = "harbor-damage-vignette";
    Object.assign(damageOverlay.style, {
      position: "fixed", inset: "0", zIndex: "25", pointerEvents: "none",
      opacity: "0", transition: "opacity 240ms ease-out",
      background: "radial-gradient(ellipse at center, transparent 35%, rgba(145,0,0,.65) 100%)"
    });
    document.body.appendChild(damageOverlay);
  }
  damageOverlay.style.transition = "none";
  damageOverlay.style.opacity = "0.85";
  requestAnimationFrame(() => {
    if (!damageOverlay) return;
    damageOverlay.style.transition = "opacity 440ms ease-out";
    damageOverlay.style.opacity = "0";
  });
}
function impactSparks(position, energy = false) {
  if (!s || !port?.glow || cpu) return;
  const sparks = new B.ParticleSystem("hit-sparks", 24, s);
  sparks.particleTexture = port.glow;
  sparks.emitter = position.clone();
  sparks.minEmitBox = new V(-0.06, -0.06, -0.06);
  sparks.maxEmitBox = new V(0.06, 0.06, 0.06);
  sparks.direction1 = new V(-2, 0.4, -2);
  sparks.direction2 = new V(2, 3, 2);
  sparks.minLifeTime = 0.08;
  sparks.maxLifeTime = 0.42;
  sparks.minSize = 0.075;
  sparks.maxSize = 0.21;
  sparks.color1 = energy ? new B.Color4(0.2, 0.9, 1, 1) : new B.Color4(1, 0.75, 0.32, 1);
  sparks.color2 = energy ? new B.Color4(0.1, 0.4, 1, 0.7) : new B.Color4(1, 0.27, 0.08, 0.7);
  sparks.colorDead = new B.Color4(0, 0, 0, 0);
  sparks.emitRate = 0;
  sparks.manualEmitCount = 28;
  sparks.targetStopDuration = 0.03;
  sparks.disposeOnStop = true;
  sparks.start();
}
// Screen-space hit confirmation, designed to remain legible in rain and darkness.
let hitMarker;
function showHitMarker(critical = false) {
  if (!hitMarker) {
    hitMarker = document.createElement("div");
    hitMarker.id = "h7-hit-marker";
    Object.assign(hitMarker.style, {
      position: "fixed", left: "50%", top: "50%", width: "36px", height: "36px",
      marginLeft: "-18px", marginTop: "-18px", pointerEvents: "none",
      zIndex: "30", opacity: "0", transition: "opacity 110ms ease-out, transform 110ms ease-out",
      transform: "scale(1.2)"
    });
    hitMarker.innerHTML = '<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><path d="M6 6l8 8M30 6l-8 8M6 30l8-8M30 30l-8-8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
    document.body.appendChild(hitMarker);
  }
  hitMarker.style.color = critical ? "#ff9c40" : "#e6faff";
  hitMarker.style.transition = "none";
  hitMarker.style.opacity = "1";
  hitMarker.style.transform = "scale(0.85)";
  clearTimeout(showHitMarker.timer);
  showHitMarker.timer = setTimeout(() => {
    hitMarker.style.transition = "opacity 140ms ease-out, transform 140ms ease-out";
    hitMarker.style.opacity = "0";
    hitMarker.style.transform = "scale(1.2)";
  }, 75);
}
// Physical-looking impact decals. Bounded lifetime and count prevent scene buildup.
const impactDecals = [];
function impactScorch(position, energy = false, normal = null) {
  if (cpu || !s || !position) return;
  const decal = B.MeshBuilder.CreateDisc("impact-scorch", {
    radius: energy ? 0.19 : 0.115, tessellation: 12,
    sideOrientation: B.Mesh.DOUBLESIDE
  }, s);
  const surfaceNormal = normal || new V(0, 1, 0);
  decal.position.copyFrom(position).addInPlace(surfaceNormal.scale(0.025));
  decal.lookAt(decal.position.add(surfaceNormal));
  const material = impactScorch.materials ||= [];
  const index = energy ? 1 : 0;
  if (!material[index]) {
    const m = new B.StandardMaterial(energy ? "plasma-impact" : "bullet-impact", s);
    m.diffuseColor = energy ? new C(0.06, 0.32, 0.41) : new C(0.035, 0.027, 0.025);
    m.emissiveColor = energy ? new C(0.015, 0.14, 0.2) : new C(0, 0, 0);
    m.specularColor = new C(0, 0, 0);
    m.alpha = energy ? 0.62 : 0.73;
    m.backFaceCulling = false;
    material[index] = m;
  }
  decal.material = material[index];
  decal.isPickable = false;
  impactDecals.push({ mesh: decal });
  while (impactDecals.length > 36) impactDecals.shift().mesh.dispose();
}
function shoot(i) {
  let k = kit[i],
    bomb = i === -1;
  if (!bomb) {
    if (cd > 0 || reload > 0) return;
    if (!ammo[i]) {
      refill();
      return;
    }
    ammo[i]--;
    shots++;
    cd = k[2];
    recoil = min(0.065, 0.009 + k[2] * 0.063);
    sound(640 + i * 120, 0.19 + k[2] * 0.3, 0.76);
    sound(i >= 8 ? 560 + i * 33 : 110 + i * 13, 0.25, 0.29, false);
  }
  let ray = cam.getForwardRay(i === 7 ? 2.7 : 110),
    dir = ray.direction,
    o = ray.origin;
  let dist = ray.length,
    target,
    critical = false,
    object,
    impactNormal;
  for (let a of [...port.solid, port.floor]) {
    let pick = ray.intersectsMesh(a);
    if (pick.hit && pick.distance < dist) {
      dist = pick.distance;
      object = a;
      impactNormal = pick.getNormal(true);
    }
  }
  for (let a of monsters) {
    a.awake = true;
    let diff = a.p.subtract(o),
      along = V.Dot(diff, new V(dir.x, 0, dir.z)) / (dir.x ** 2 + dir.z ** 2);
    if (along < 0 || along > dist) continue;
    let point = o.add(dir.scale(along)),
      dy = point.y - a.p.y,
      rad = (a.b ? a.h * 0.28 : 0.38 * a.size) + (i === 1 ? along * 0.055 : 0);
    if (
      Math.hypot(point.x - a.p.x, point.z - a.p.z) > rad ||
      dy < 0 ||
      dy > a.h + 0.1
    )
      continue;
    target = a;
    dist = along;
    critical = abs(dy - (a.b ? weak[a.b] : a.h * 0.9)) < a.h * 0.12;
  }
  let impact = o.add(dir.scale(min(dist, bomb ? 15 : 95)));
  if (bomb || [4, 5, 11].includes(i)) {
    blast(impact, i === 11 ? 10 : 6, bomb ? 310 : k[3]);
  } else {
    flash.position = o.add(dir.scale(1.1));
    flash.diffuse = i >= 8 ? new C(0.1, 0.85, 1) : new C(1, 0.42, 0.12);
    flash.intensity = 3;
    if (target) {
      impactSparks(impact, i >= 8);
      hurt(
        target,
        k[3] * (critical ? 2.5 : 1) * (i === 1 && dist > 15 ? 0.4 : 1),
      );
    }
    else if (object) {
      impactSparks(impact, i >= 8);
      impactScorch(impact, i >= 8, impactNormal);
      port.smash(object);
    }
  }
  if (target) {
    if (!bomb) { hits++; showHitMarker(critical); }
    $("reticle").style.color = critical ? "orange" : "red";
    setTimeout(() => ($("reticle").style.color = ""), 100);
  }
  if (!bomb) cam.rotation.x = max(-1.43, cam.rotation.x - recoil * 0.29);
}
function damage(d) {
  if (t - shield < 4 || t - lastHit < 0.38) return;
  let absorbed = min(armor, d * 0.66);
  armor -= absorbed;
  hp -= d - absorbed;
  lastHit = t;
  sound(240, 0.55, 0.75);
  damageVignette();
}
function enemies(dt, pos) {
  let goal = nav.getClosestPoint(pos);
  if (boss < 4 && t > 18 + boss * 20) {
    let point = pos.add(cam.getForwardRay().direction.scale(19));
    let v = nav.getClosestPoint(
      new V(clamp(point.x, -39, 39), 0, clamp(point.z, -47, 47)),
    );
    if (V.Distance(v, pos) < 9) v = nav.getClosestPoint(pos.scale(0.45));
    if (V.Distance(v, pos) < 8)
      v = nav.getClosestPoint(new V(0, 0, pos.z + 15));
    spawn(++boss, v.x, v.z, 0);
  }
  if (t > nextSpawn) {
    nextSpawn = t + max(0.46, 2.2 - t * 0.018);
    if (monsters.length < [0, 22, 32, 46, 64, 90][q]) {
      let angle = random() * 6.28,
        p = nav.getClosestPoint(
          new V(
            clamp(pos.x + 24 * sin(angle), -40, 40),
            0,
            clamp(pos.z + 24 * cos(angle), -48, 48),
          ),
        );
      if (V.Distance(pos, p) > 10)
        spawn(
          0,
          p.x,
          p.z,
          Math.floor(random() * min(10, 2 + Math.floor(t / 6))),
        );
    }
  }
  for (let a of monsters) {
    let { p, b, type, root, m } = a,
      v = pos.subtract(p);
    v.y = 0;
    let d = v.length(),
      phase = a.life < a.total * 0.5;
    if (!a.awake && (d < 19 || t > 12)) {
      let sight = new B.Ray(p.add(new V(0, 1, 0)), v.clone().normalize(), d);
      if (
        t > 12 ||
        !port.solid.some((ob) =>
          sight.intersectsBox(ob.getBoundingInfo().boundingBox),
        )
      )
        a.awake = true;
    }
    if (!a.awake || (!b && type === 3 && d > 12 && t - a.born < 7)) continue;
    if (b && t - a.born < 2) {
      p.y = -a.h * (1 - (t - a.born) / 2);
      continue;
    }
    p.y = 0;
    if (t > a.repath) {
      a.repath = t + 0.32 + random() * 0.36;
      let dest = goal;
      if (((!b && [1, 9].includes(type)) || b === 2) && d > 6)
        dest = nav.getClosestPoint(
          goal.add(new V(4 * sin(a.seed + t * 0.6), 0, 3 * cos(a.seed))),
        );
      a.route = nav.computePath(nav.getClosestPoint(p), dest).slice(1);
    }
    while (a.route.length && V.Distance(a.route[0], p) < 0.68) a.route.shift();
    let go = (a.route[0] || pos).subtract(p);
    go.y = 0;
    go.normalize();
    let speed =
      (b
        ? [0, 1.6, 3.25, 2.3, 1.9][b]
        : [1.1, 4.4, 2, 3.7, 1.5, 2.8, 1.7, 1.6, 2.55, aim ? 4 : 2][type]) *
      (phase ? 1.32 : 1) *
      (1 + min(0.35, t * 0.003));
    if (b === 3) {
      speed *= 1 + 0.7 * sin(t * 2);
      p.y = -1.4 * max(0, sin(t * 2));
    }
    if (b)
      for (let other of monsters) {
        if (other === a || !other.b) continue;
        let sep = p.subtract(other.p);
        sep.y = 0;
        let len = sep.length();
        if (len < 5) {
          if (len < 0.1) sep.set(b > other.b ? 1 : -1, 0, 0);
          p.addInPlace(sep.normalize().scale((5 - len) * dt * 0.9));
        }
      }
    let reach = b ? 4.6 : 1.45;
    if (d > reach * 0.76 && !a.wind) {
      for (let other of monsters)
        if (a !== other && V.DistanceSquared(p, other.p) < 1.1)
          go.addInPlace(p.subtract(other.p).scale(0.85));
      go.y = 0;
      go.normalize();
      p.addInPlace(go.scale(min(dt * speed, d)));
      if (!b && m.animationGroups[0])
        m.animationGroups[0].speedRatio = clamp(speed / 1.65, 0.7, 2.3);
    }
    let face = d < reach ? v : go;
    root.rotation.y = Math.atan2(face.x, face.z);
    if ((b === 1 || b === 4) && port.fragile.length)
      for (let ob of [...port.fragile])
        if (V.Distance(p, ob.position) < 4) port.smash(ob);
    if (type === 6 && t - a.last > 9) {
      sound(530, 1, 0.1, false);
      monsters.forEach((e) => (e.awake = true));
      a.last = t - 2;
    }
    if (b === 2 && d < 13 && t - a.last > 6 && d > 5) {
      light.setEnabled(false);
      say("LANTERN   /   LIGHT LOST", 1);
      a.last = t - 2;
    }
    if (b === 3 && d < 12 && t - a.last > 6 && d > 6) {
      vy = max(vy, 4.8);
      a.last = t - 2;
      sound(155, 0.7, 0.55);
    }
    if (
      d < reach &&
      t - a.last > (b ? 2.7 : 1.22) &&
      !a.wind &&
      !port.solid.some((ob) =>
        new B.Ray(
          p.add(new V(0, 1.18, 0)),
          v.clone().normalize(),
          d,
        ).intersectsBox(ob.getBoundingInfo().boundingBox),
      )
    ) {
      a.last = t;
      if (b) {
        a.wind = t + 0.94;
        m.animationGroups[0]?.stop();
        m.animationGroups[phase ? 2 : 1]?.start(false);
        say(names[b].toUpperCase() + "   /   EVADE", 0.9);
      } else damage(type === 4 ? 21 : 10);
      sound(
        b ? 68 : 135 + a.seed * 11,
        0.55,
        b ? 0.32 : 0.08,
        false,
        (cos(cam.rotation.y) * -v.x + sin(cam.rotation.y) * v.z) / max(1, d),
      );
    }
    if (a.wind && t > a.wind) {
      if (d < reach + (phase ? 2 : 1)) {
        damage(b === 4 ? 41 : 28);
        if (b === 1) vy = 6;
        if (b === 4) stamina = 0;
      }
      a.wind = 0;
      sound(140, 0.8, 0.8);
    }
    if (!cpu && b && t - a.last > 2 && !m.animationGroups[0].isPlaying)
      m.animationGroups[0].start(true);
  }
  for (let a of [...dead]) {
    let age = t - a.end;
    a.root.rotation.x = min(1.53, age * 3);
    a.p.y = -max(0, age - 1) * a.h;
    if (age > 2) {
      shadow.removeShadowCaster(a.root, true);
      a.m.dispose();
      a.root.dispose();
      dead.splice(dead.indexOf(a), 1);
    }
  }
  for (let h of [...hazards])
    if (h.end < t) {
      h.zone.dispose(false, true);
      hazards.splice(hazards.indexOf(h), 1);
    } else if (V.Distance(h.p, pos) < 4) {
      say("SPORE CLOUD", 0.3);
      damage(5);
    }
}
function tick(dt) {
  t += dt;
  let y = cam.rotation.y,
    f = +!!keys.KeyW - !!keys.KeyS,
    r = +!!keys.KeyD - !!keys.KeyA,
    walk = f || r,
    run = walk && keys.ShiftLeft && stamina > 1,
    crouch = keys.KeyC;
  stamina = clamp(stamina + dt * (run ? -18 : 12), 0, 100);
  let delta = new V(sin(y) * f + cos(y) * r, 0, cos(y) * f - sin(y) * r)
    .normalize()
    .scale(dt * (crouch ? 2 : run ? 8 : 4.6));
  if (controller.computedGrounded() && vy <= 0) vy = keys.Space ? 7 : 0;
  vy -= dt * 17;
  delta.y = vy * dt;
  controller.computeColliderMovement(player, delta);
  let off = controller.computedMovement(),
    p = player.translation();
  p.x = clamp(p.x + off.x, -41.35, 41.35);
  p.z = clamp(p.z + off.z, -49.3, 49.3);
  p.y += off.y;
  player.setTranslation(p);
  if (walk && t > step) {
    step = t + (run ? 0.29 : 0.46);
    sound(490, 0.18, 0.17);
  }
  cam.position.set(
    p.x,
    p.y +
      (crouch ? 0.24 : 0.84) +
      (walk ? 0.037 * sin(t * (run ? 15 : 10)) : 0),
    p.z,
  );
  cam.fov +=
    ((aim ? (weapon === 9 ? 0.36 : 0.71) : run ? 1.3 : 1.14) - cam.fov) *
    min(1, dt * 13);
  let pos = new V(p.x, 0, p.z);
  cd -= dt;
  recoil *= Math.exp(-14 * dt);
  flash.intensity *= Math.exp(-21 * dt);
  if (reload > 0 && (reload -= dt) <= 0) {
    let take = min(kit[weapon][1] - ammo[weapon], reserve[weapon]);
    ammo[weapon] += take;
    reserve[weapon] -= take;
    reload = 0;
  }
  if (fire) shoot(weapon);
  let dip = sin((Math.PI * reload) / kit[weapon][4]);
  gear.root.position.set(
    (aim ? 0 : 0.244) + (!aim && walk ? 0.012 * cos(t * 9) : 0),
    (aim ? -0.17 : -0.247) + recoil - 0.11 * dip + 0.005 * sin(t * 4),
    0.28 - recoil,
  );
  gear.root.rotation.set((aim ? 0 : -0.09) - recoil * 2 + dip * 0.58, aim ? 0 : -0.128, dip * -0.76);
  light.position = cam.position;
  light.direction = cam.getForwardRay().direction;
  port.update(dt, t);
  enemies(dt, pos);
  if (random() < dt * 0.12) {
    hemi.intensity = 4;
    sound(165, 2.7, 1.45);
  }
  hemi.intensity += (0.52 - hemi.intensity) * min(1, dt * 6);
  s.fogDensity = 0.024 + min(0.018, t * 0.00016);
  let box = port.supplies.find(
    (a) => a.isEnabled() && V.Distance(pos, a.position) < 2.5,
  );
  if (box && keys.KeyE) {
    box.setEnabled(false);
    hp = min(100, hp + 42);
    armor = min(100, armor + 38);
    reserve.forEach((v, i) => (reserve[i] += kit[i][1]));
    say("RESUPPLIED");
    sound(740, 0.32, 0.08, false);
    box = null;
  }
  updateHud(box);
  let seconds = (elapsed + performance.now() - startTime) / 1000;
  benchmark = frames / seconds;
  if (cpu && $("quality").selectedIndex === 0 && seconds > adapt + 3) {
    adapt = seconds;
    if (benchmark < 22 && view.width > 640) {
      view.width = Math.round(view.width * 0.82);
      view.height = Math.round(view.height * 0.82);
    }
  }
  if (!cpu && $("quality").selectedIndex === 0 && seconds > adapt + 3) {
    let fps = engine.getFps();
    adapt = seconds;
    scale = clamp(scale + (fps < 37 ? 0.25 : fps > 58 ? -0.1 : 0), 1, 3);
    engine.setHardwareScalingLevel(scale);
  }
  $("perf").textContent =
    $("stats").checked || keys.Tab
      ? metrics() +
        "\n" +
        monsters.length +
        " HOSTILES   " +
        defeated +
        "/4 BOSSES"
      : "";
  if (hp <= 0 || defeated === 4) {
    done = true;
    pause();
  }
}
function updateHud(box) {
  $("notice").textContent = box
    ? "[ E ]   RESUPPLY"
    : until > t
      ? msg
      : t - shield < 4
        ? "SHIELD ACTIVE"
        : reload > 0
          ? "RELOADING"
          : !ammo[weapon]
            ? reserve[weapon]
              ? "[ R ]   RELOAD"
              : "EMPTY   /   SWITCH WEAPON"
            : "";
  $("hud").style.background =
    "radial-gradient(ellipse,transparent 42%," +
    (t - lastHit < 0.32
      ? "#b50000cb"
      : t - shield < 4
        ? "#1dbbdfaa"
        : "#0009") +
    " 100%)";
  $("clock").textContent = time();
  $("score").textContent = points + " PTS   /   " + kills + " KILLS";
  $("bosses").innerHTML = monsters
    .filter((a) => a.b)
    .map(
      (a) =>
        '<div style="background:linear-gradient(90deg,#852716cb ' +
        (a.life / a.total) * 100 +
        '%,#07121bbf 0)">' +
        names[a.b].toUpperCase() +
        "</div>",
    )
    .join("");
  $("health").textContent = "+ " + Math.ceil(max(0, hp));
  $("armor").textContent =
    "ARMOR " +
    Math.ceil(armor) +
    "   /   Q " +
    (t - shield > 24 ? "READY" : Math.ceil(24 - t + shield)) +
    "   G " +
    (t - grenade > 10 ? "READY" : Math.ceil(10 - t + grenade));
  $("energy").value = stamina;
  $("gun").textContent = kit[weapon][0];
  $("count").textContent = ammo[weapon] + " / " + reserve[weapon];
}
function metrics() {
  return (
    (cpu
      ? "CPU"
      : engine.isWebGPU
        ? "WebGPU"
        : "WebGL " + engine.webGLVersion) +
    "  " +
    view.width +
    "×" +
    view.height +
    "  " +
    benchmark.toFixed(1) +
    " avg FPS\n" +
    Math.round(load) +
    " ms load  " +
    (performance.memory
      ? Math.round(performance.memory.usedJSHeapSize / 1048576) + " MiB JS heap"
      : "")
  );
}
function pause() {
  if (!playing) return;
  elapsed += performance.now() - startTime;
  playing = false;
  fire = aim = false;
  keys = {};
  captured = false;
  document.exitPointerLock?.();
  snd?.ac.suspend();
  $("menu").hidden = false;
  $("menu").classList.add("overlay");
  $("brand").hidden = true;
  $("exit").hidden = false;
  $("heading").hidden = false;
  $("heading").textContent = done
    ? hp <= 0
      ? "Signal lost"
      : "Harbor secured"
    : "Paused";
  $("label").textContent = done ? "Retry survival" : "Resume";
  $("report").innerText =
    time() +
    "   /   " +
    points +
    " PTS   /   " +
    kills +
    " KILLS\n" +
    defeated +
    "/4 BOSSES   /   " +
    Math.round((100 * hits) / max(1, shots)) +
    "% DIRECT HITS\n" +
    metrics();
}
function resetRound() {
  for (const a of [...monsters, ...dead]) {
    shadow.removeShadowCaster(a.root, true);
    a.m.dispose();
    a.root.dispose();
  }
  monsters.length = dead.length = 0;
  for (const h of hazards.splice(0)) h.zone.dispose(false, true);
  port.reset();
  player.setTranslation({ x: 0, y: 0.84, z: -26 });
  port.world?.step();
  cam.position.set(0, 1.68, -26);
  cam.rotation.setAll(0);
  cam.fov = 1.14;
  view.style.filter = "";
  flash.intensity = 0;
  hemi.intensity = 0.44;
  light.setEnabled(true);
  done = night = aim = fire = false;
  keys = {};
  hp = stamina = 100;
  armor = 80;
  t =
    kills =
    points =
    shots =
    hits =
    boss =
    defeated =
    cd =
    reload =
    recoil =
    vy =
    step =
    until =
      0;
  elapsed = frames = adapt = benchmark = 0;
  nextSpawn = 4;
  shield = -30;
  grenade = -12;
  lastHit = -10;
  weapon = 0;
  ammo = kit.map((k) => k[1]);
  reserve = kit.map((k, i) => k[1] * (i === 11 ? 1 : 4));
  gear.change(0);
  spawnInitial();
  $("perf").textContent = "";
  $("reticle").style.color = "";
}
window.play = () => {
  if (playing) return;
  if (done) resetRound();
  try {
    if (!snd) snd = audio();
    snd.ac.resume().catch(console.warn);
  } catch (e) {
    console.warn(e);
  }
  configure();
  if (!ready) {
    window.queued = true;
    if (!loading) {
      loading = true;
      boot();
    }
    window.waitForGame();
    return;
  }
  playing = true;
  startTime = window.lastFrame = performance.now();
  $("menu").hidden = true;
  $("hud").hidden = false;
  view.focus();
  view.requestPointerLock?.()?.catch(() => say("CLICK TO CAPTURE MOUSE"));
  if (!t) {
    say("ELIMINATE ALL FOUR MUTATIONS", 3);
    updateHud(null);
  }
};
let captured = false;
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && captured) pause();
  captured = document.pointerLockElement === view;
};
window.onblur = pause;
window.onkeydown = (e) => {
  if (!playing) return;
  e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  let i = "1234567890-=".indexOf(e.key);
  if (i >= 0) switchTo(i);
  if (e.code === "KeyP" || e.code === "Escape") pause();
  if (e.code === "KeyF") light.setEnabled(!light.isEnabled());
  if (e.code === "KeyR") refill();
  if (e.code === "KeyN") {
    night = !night;
    view.style.filter = night
      ? "brightness(1.85) grayscale(1) sepia(1) hue-rotate(65deg)"
      : "";
  }
  if (e.code === "KeyQ" && t - shield > 24) {
    shield = t;
    sound(520, 0.64, 0.2, false);
  }
  if (e.code === "KeyG" && t - grenade > 10) {
    grenade = t;
    shoot(-1);
  }
};
window.onkeyup = (e) => (keys[e.code] = false);
function bindCanvas() {
  view.oncontextmenu = (e) => e.preventDefault();
  view.onwheel = (e) => {
    if (playing) switchTo(weapon + Math.sign(e.deltaY));
  };
  view.onmousedown = (e) => {
    if (!playing) return;
    if (!document.pointerLockElement)
      view.requestPointerLock?.()?.catch(() => {});
    if (e.button === 0) {
      fire = true;
      shoot(weapon);
    }
    if (e.button === 2) aim = true;
  };
}
bindCanvas();
window.onmouseup = (e) => {
  if (e.button === 0) fire = false;
  if (e.button === 2) aim = false;
};
document.onmousemove = (e) => {
  if (!playing) return;
  let d = $("sense").value * (aim ? 0.000135 : 0.00027);
  cam.rotation.y += e.movementX * d;
  cam.rotation.x = clamp(cam.rotation.x + e.movementY * d, -1.43, 1.43);
};
async function boot() {
  loading = true;
  try {
    await init();
  } catch (error) {
    console.error(error);
    const failedSoftware = cpu;
    ready = false;
    loading = false;
    engine?.stopRenderLoop();
    port?.world?.free();
    nav?.dispose?.();
    engine?.dispose();
    port = engine = nav = rain = undefined;
    monsters = [];
    models = [];
    freshCanvas();
    cpu = true;
    if (!compat && (!R || failedSoftware)) {
      window.recover();
      return;
    }
    if (!failedSoftware) {
      $("status").textContent = "STARTING SOFTWARE GRAPHICS";
      return boot();
    }
    window.stopWaiting();
    runtime = undefined;
    $("status").textContent =
      "Startup failed: " + String(error.message || error).slice(0, 80);
    $("label").textContent = "Retry";
  }
}
boot();
