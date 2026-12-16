const B = BABYLON,
  V = B.Vector3,
  C = B.Color3;
export const kit = [
  ["AR-7 REVENANT", 42, 0.092, 42, 1.45],
  ["M-90 BUTCHER", 9, 0.59, 245, 1.9],
  ["DAGGER .50", 14, 0.21, 112, 1.1],
  ["HMG-350 DEVASTATOR", 135, 0.078, 52, 3.2],
  ["RPG-9 LEVIATHAN", 3, 0.9, 490, 3],
  ["MX-20 THUNDERSTORM", 7, 0.54, 264, 2.4],
  ["VANGUARD BOW", 6, 0.75, 385, 1.2],
  ["V-8 CHAINSAW", 180, 0.04, 82, 2.8],
  ["HELIOS-X", 100, 0.055, 52, 1.9],
  ["MJOLNIR RAIL CANNON", 8, 0.71, 590, 2.7],
  ["CERBERUS MINIGUN", 240, 0.046, 41, 3.8],
  ["BLACKSTAR", 4, 1, 950, 4],
];
export function equipment(s, cam) {
  let root = new B.TransformNode("gear", s);
  root.parent = cam;
  // Weapon materials: physically based metal, rubber and painted alloy.
  // Environment reflections come from the harbor HDR cubemap.
  function paint(hex, glow = false, metalness = 0.6, roughness = 0.42) {
    if (!B.PBRMaterial) {
      const basic = new B.StandardMaterial("gear-compat-" + hex, s);
      basic.diffuseColor = C.FromHexString(hex);
      if (glow) basic.emissiveColor = basic.diffuseColor.scale(.5);
      return basic;
    }
    const m = new B.PBRMaterial("weapon-pbr-" + hex, s);
    m.albedoColor = C.FromHexString(hex);
    m.metallic = glow ? 0.12 : metalness;
    m.roughness = glow ? 0.23 : roughness;
    m.environmentIntensity = 0.72;
    m.directIntensity = 1.15;
    if (glow) m.emissiveColor = m.albedoColor.scale(2.3);
    return m;
  }
  let alloy = paint("#414853", false, 0.92, 0.28),
    coal = paint("#15191f", false, 0.72, 0.35),
    rubber = paint("#262930", false, 0.03, 0.88),
    copper = paint("#ae542f", false, 0.85, 0.31),
    blue = paint("#3befff", true),
    orange = paint("#ff4213", true),
    cloth = paint("#444d48", false, 0.02, 0.96),
    lens = paint("#173e54", false, 0.08, 0.08);
  lens.alpha = 0.87;
  // Reusable illuminated reflex reticle: one texture/material for all weapons.
  // A dynamic canvas is created once, never recreated on weapon switching.
  const reticleTexture = new B.DynamicTexture("optic-reticle", { width: 256, height: 256 }, s, false);
  const reticleCanvas = reticleTexture.getContext();
  reticleCanvas.clearRect(0, 0, 256, 256);
  reticleCanvas.strokeStyle = "rgba(255,82,40,0.82)";
  reticleCanvas.lineWidth = 3;
  reticleCanvas.beginPath();
  reticleCanvas.arc(128, 128, 45, 0, Math.PI * 2);
  reticleCanvas.stroke();
  reticleCanvas.strokeStyle = "rgba(255,102,48,0.95)";
  reticleCanvas.lineWidth = 4;
  for (const [x1, y1, x2, y2] of [[128,58,128,96],[128,160,128,198],[58,128,96,128],[160,128,198,128]]) {
    reticleCanvas.beginPath();
    reticleCanvas.moveTo(x1, y1);
    reticleCanvas.lineTo(x2, y2);
    reticleCanvas.stroke();
  }
  reticleCanvas.fillStyle = "#ffad74";
  reticleCanvas.beginPath();
  reticleCanvas.arc(128, 128, 3.5, 0, Math.PI * 2);
  reticleCanvas.fill();
  reticleTexture.hasAlpha = true;
  reticleTexture.update();
  const reticleMaterial = new B.StandardMaterial("reflex-reticle-glass", s);
  reticleMaterial.diffuseTexture = reticleTexture;
  reticleMaterial.opacityTexture = reticleTexture;
  reticleMaterial.emissiveColor = new C(0.48, 0.12, 0.035);
  reticleMaterial.disableLighting = true;
  reticleMaterial.backFaceCulling = false;
  reticleMaterial.useAlphaFromDiffuseTexture = true;
  reticleMaterial.disableDepthWrite = true;
  function change(i) {
    root.getChildMeshes().forEach((m) => m.dispose());
    let large = [3, 4, 5, 10, 11].includes(i),
      energy = i >= 8 && i != 10,
      trim = energy ? blue : orange,
      len = [
        0.58, 0.69, 0.29, 0.73, 0.67, 0.48, 0.54, 0.6, 0.57, 0.74, 0.7, 0.52,
      ][i];
    function part(x, y, z, w, h, d, m, round = false) {
      let a = round
        ? B.MeshBuilder.CreateCylinder(
            "kit",
            { diameter: w, height: d, tessellation: 12 },
            s,
          )
        : B.MeshBuilder.CreateBox("kit", { width: w, height: h, depth: d }, s);
      if (round) a.rotation.x = Math.PI / 2;
      a.parent = root;
      a.position.set(x, y, z);
      a.material = m;
      a.renderingGroupId = 2;
      a.isPickable = false;
      return a;
    }
    let width = large ? 0.158 : 0.105;
    part(0, 0, len * 0.45, width, 0.135, len * 0.85, coal, i === 4);
    part(0, 0.033, len * 0.52, width + 0.008, 0.054, len * 0.81, alloy);
    part(0, -0.05, 0.15, width + 0.004, 0.052, 0.25, rubber);
    for (let side of [-1, 1]) {
      part(side * width * 0.5, 0.025, 0.155, 0.013, 0.035, 0.16, copper);
      for (let j = 0; j < 8; j++)
        part(
          side * width * 0.52,
          0.024,
          0.09 + j * 0.017,
          0.016,
          0.028,
          0.009,
          coal,
        );
      for (let j = 0; j < 9; j++)
        part(
          side * width * 0.51,
          -0.008,
          len * (0.51 + j * 0.044),
          0.012,
          0.052,
          0.014,
          energy ? trim : rubber,
        );
    }
    for (let j = 0; j < len * 42; j++)
      part(0, 0.075, 0.054 + j * 0.02, width * 0.84, 0.015, 0.013, rubber);
    part(0, 0.01, 0.04, 0.074, 0.026, 0.014, coal);
    for (let j = -2; j <= 2; j++)
      part(j * 0.012, 0.01, 0.031, 0.006, 0.011, 0.005, trim);
    for (let j = 0; j < (i === 10 ? 6 : i === 1 ? 2 : 1); j++) {
      let x =
          i === 10
            ? 0.055 * Math.cos(j * 1.047)
            : i === 1
              ? 0.026 * (j * 2 - 1)
              : 0,
        y = i === 10 ? 0.055 * Math.sin(j * 1.047) : 0;
      part(x, y, len, 0.042, 0, 0.29, alloy, true);
      part(x, y, len + 0.113, 0.055, 0, 0.07, coal, true);
    }
    if ([0, 3, 6, 8, 9].includes(i)) {
      for (let j of [-1, 1])
        part(j * 0.047, 0.123, 0.26, 0.014, 0.092, 0.061, alloy);
      part(0, 0.167, 0.26, 0.105, 0.014, 0.061, coal);
      if (i === 9) part(0, 0.125, 0.28, 0.13, 0, 0.28, coal, true);
    }
    if (i === 6)
      for (let side of [-1, 1])
        part(side * 0.18, 0.015, 0.48, 0.41, 0.048, 0.04, copper).rotation.y =
          side * 0.44;
    if (i === 7) {
      part(0, 0, 0.73, 0.035, 0.158, 0.54, alloy);
      for (let j = 0; j < 20; j++)
        part(0, 0.081, 0.51 + j * 0.025, 0.047, 0.025, 0.018, copper);
    }
    if (large || energy)
      for (let j = 0; j < 5; j++)
        part(
          0,
          0,
          len * 0.66 + j * 0.045,
          width * 1.25,
          0,
          0.026,
          j % 2 ? trim : rubber,
          true,
        );
    // Weapon silhouette pass: layered receiver, detachable magazine, stock,
    // charging assembly, optic glass and a restrained muzzle assembly.
    // All elements remain attached to the existing first-person weapon root.
    if (![6, 7].includes(i)) {
      const bodyEnd = Math.max(0.33, len * 0.72);
      part(0, -0.022, bodyEnd * 0.49, width * 1.22, 0.12, bodyEnd * 0.68, alloy);
      part(0, 0.088, bodyEnd * 0.48, width * 0.93, 0.027, bodyEnd * 0.49, coal);
      part(0, -0.115, 0.18, width * 0.67, 0.16, 0.10, rubber);
      const magazine = part(0, -0.174, 0.27, width * 0.76, 0.20, 0.085, coal);
      magazine.rotation.x = -0.16;
      part(0, -0.265, 0.292, width * 0.82, 0.025, 0.098, alloy);
      for (const side of [-1, 1]) {
        part(side * (width * 0.64), 0.012, 0.26, 0.009, 0.078, 0.17, rubber);
        part(side * (width * 0.65), 0.035, 0.32, 0.011, 0.014, 0.056, copper);
        part(side * (width * 0.58), -0.038, 0.17, 0.012, 0.017, 0.066, coal);
      }
      // Distinct optic and lens give a stronger first-person silhouette.
      part(0, 0.153, 0.29, 0.087, 0.074, 0.098, coal);
      part(0, 0.158, 0.344, 0.064, 0.051, 0.009, lens);
      // Optic bezel, recessed front glass, and crisp illuminated reticle.
      for (const side of [-1, 1]) {
        part(side * 0.046, 0.158, 0.354, 0.009, 0.068, 0.018, alloy);
        part(0, 0.158 + side * 0.036, 0.354, 0.102, 0.009, 0.018, alloy);
      }
      const optic = B.MeshBuilder.CreatePlane("optic-illuminated-reticle", { size: 0.064 }, s);
      optic.parent = root;
      optic.position.set(0, 0.158, 0.362);
      optic.material = reticleMaterial;
      optic.renderingGroupId = 2;
      optic.isPickable = false;
      part(0, 0.113, 0.29, 0.042, 0.029, 0.12, alloy);
      // Barrel shroud, ventilation cuts, and a recognizable muzzle brake.
      const muzzleZ = len + 0.24;
      part(0, -0.002, muzzleZ, width * 0.55, 0, 0.13, coal, true);
      part(0, -0.002, muzzleZ + 0.067, width * 0.75, 0, 0.035, alloy, true);
      for (const side of [-1, 1])
        part(side * width * 0.39, 0.006, len * 0.82, 0.015, 0.034, 0.14, copper);
      if ([0, 2, 3, 8, 9, 10].includes(i)) {
        part(0, -0.047, 0.03, width * 0.88, 0.105, 0.22, rubber);
        part(0, -0.043, -0.09, width * 1.05, 0.072, 0.16, alloy);
        for (const side of [-1, 1])
          part(side * width * 0.48, -0.045, -0.11, 0.015, 0.077, 0.12, coal);
      }
    }
    let hand = part(-0.17, -0.175, 0.24, 0.129, 0, 0.41, cloth, true);
    hand.rotation.y = 0.62;
    hand.rotation.x = 1.1;
    part(-0.064, -0.082, 0.38, 0.14, 0, 0.18, coal, true);
    for (let j = 0; j < 4; j++)
      part(
        -0.065,
        -0.048,
        0.32 + j * 0.037,
        0.056,
        0,
        0.11,
        rubber,
        true,
      ).rotation.x = 0.26;
  }
  return { root, change };
}
export function audio() {
  let ac = new AudioContext(),
    master = ac.createGain();
  master.connect(ac.destination);
  let buffer = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
    data = buffer.getChannelData(0);
  for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
  function fx(freq, duration, strength, noise = true, pan = 0, loop = false) {
    let t = ac.currentTime,
      source = noise ? ac.createBufferSource() : ac.createOscillator(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain(),
      p = ac.createStereoPanner();
    if (noise) {
      source.buffer = buffer;
      source.loop = loop;
      filter.frequency.value = freq;
    } else {
      source.type = "sawtooth";
      source.frequency.value = freq;
      source.frequency.exponentialRampToValueAtTime(freq * 0.25, t + duration);
      filter.frequency.value = freq * 2;
    }
    p.pan.value = Math.max(-1, Math.min(1, pan));
    gain.gain.value = strength;
    source.connect(filter).connect(gain).connect(p).connect(master);
    source.start();
    if (!loop) {
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      source.stop(t + duration);
    }
  }
  fx(5600, 1, 0.07, true, 0, true);
  fx(180, 1, 0.29, true, 0, true);
  return { ac, fx, master };
}
