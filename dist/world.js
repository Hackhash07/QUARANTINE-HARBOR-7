const B = BABYLON,
  V = B.Vector3,
  C = B.Color3,
  H = C.FromHexString,
  M = B.MeshBuilder;
export function harbor(s, R, nav, cam, cpu) {
  const world = R && new R.World({ x: 0, y: -16, z: 0 }),
    solid = [],
    parts = [],
    supplies = [],
    fires = [],
    fragile = [],
    lights = [],
    debris = [];
  const tex = (src, n) => {
    let t = new B.Texture(src, s);
    t.uScale = t.vScale = n;
    return t;
  };
  function mat(color, file, n = 1, normal, shine = 0) {
    const m = new B.StandardMaterial(color, s);
    m.diffuseColor = H(color);
    m.specularColor = new C(0.09, 0.13, 0.17);
    m.specularPower = 42; // 1. Tighter material highlights
    if (file) m.diffuseTexture = tex(file, n);
    if (normal) {
      m.bumpTexture = tex(normal, n);
      m.bumpTexture.level = 0.64; // 2. Stronger surface relief
    }
    if (shine) {
      m.emissiveColor = m.diffuseColor.scale(shine);
      m.disableLighting = true;
    }
    return m;
  }
  const iron = mat("#4e5c62", "rust.jpg", 2, "metal.jpg"),
    amber = mat("#ed682e", "rust.jpg", 1, "metal.jpg"),
    black = mat("#202831"),
    white = mat("#b6d1dd"),
    concrete = mat("#718694", "wall.jpg", 3, "metal.jpg"),
    red = mat("#ff2309", null, 1, null, 4),
    ice = mat("#c9f0ff", null, 1, null, 3),
    green = mat("#32ffa7", null, 1, null, 2),
    yellow = mat("#eeb547"),
    lit = mat("#ffa451", null, 1, null, 1.8);
  const steel = ["#9c3e2b", "#295774", "#496660", "#ce642c"].map((c) =>
    mat(c, "rust.jpg", 1, "metal.jpg"),
  );
  function box(x, y, z, w, h, d, m, fix = false) {
    let a = M.CreateBox("port", { width: w, height: h, depth: d }, s);
    a.position.set(x, y, z);
    a.material = m;
    a.receiveShadows = true;
    parts.push(a);
    if (fix) block(a, w, h, d);
    return a;
  }
  function block(a, w, h, d) {
    let p = a.position,
      col = world?.createCollider(
        R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(
          p.x,
          p.y,
          p.z,
        ),
      );
    solid.push(a);
    a.metadata = { col, w, h, d };
  }
  function beam(p, q, w, m) {
    const v = q.subtract(p),
      c = p.add(q).scale(0.5),
      a = box(c.x, c.y, c.z, w, w, v.length(), m);
    a.lookAt(q);
    return a;
  }
  function sign(x, y, z, str, w, h, col = "#fbe8cd") {
    const a = M.CreatePlane("stencil", { width: w, height: h }, s),
      m = mat("#ffffff"),
      d = new B.DynamicTexture("paint", { width: 512, height: 128 }, s);
    d.hasAlpha = true;
    d.drawText(
      str,
      null,
      98,
      "bold " + Math.min(113, 810 / str.length) + "px Arial",
      col,
      "transparent",
      true,
    );
    m.diffuseTexture = d;
    m.emissiveColor = new C(0.16, 0.19, 0.21);
    m.backFaceCulling = false;
    a.material = m;
    a.position.set(x, y, z);
  }
  function lamp(x, z, h = 7) {
    box(x, h / 2, z, 0.14, h, 0.14, iron, true);
    box(x, h, z, 1.6, 0.25, 0.34, black);
    box(x, h - 0.31, z + 0.08, 1.5, 0.045, 0.12, amber); // 6. Lamp fixture detailing
    box(x, h - 0.08, z - 0.09, 1.42, 0.18, 0.32, ice);
    lights.push(new V(x, h - 0.18, z));
  }
  const pbrRoad = !cpu && new B.PBRMaterial("quay-wet-asphalt", s);
  const road = pbrRoad || mat("#34495e", "road.jpg", 12, "normal.jpg");
  if (pbrRoad) {
    road.albedoTexture = tex("road.jpg", 12);
    road.albedoColor = new C(.72, .72, .72);
    road.bumpTexture = tex("normal.jpg", 12);
    road.bumpTexture.level = .49;
    road.metallicTexture = tex("quay-orm.png", 12);
    road.metallicTexture.gammaSpace = false;
    road.useRoughnessFromMetallicTextureAlpha = false;
    road.useRoughnessFromMetallicTextureGreen = true;
    road.useMetallnessFromMetallicTextureBlue = true;
    road.metallic = 0;
    road.roughness = 1;
    road.maxSimultaneousLights = 7;
    road.environmentIntensity = .66;
    road.clearCoat.isEnabled = true;
    road.clearCoat.intensity = .19;
    road.clearCoat.roughness = .19;
  }
  const floor = M.CreateGround("quay", { width: 84, height: 100 }, s);
  floor.material = road;
  floor.receiveShadows = true;
  world?.createCollider(
    R.ColliderDesc.cuboid(42, 0.2, 50).setTranslation(0, -0.2, 0),
  );
  // Wet asphalt breakup: shallow irregular puddles with subdued reflections.
  // Shared material and deterministic placement keep draw calls predictable.
  const puddleMat = new B.StandardMaterial("rainwater", s);
  puddleMat.diffuseColor = new C(0.09, 0.15, 0.19);
  puddleMat.specularColor = new C(0.66, 0.8, 0.91);
  puddleMat.specularPower = 112;
  puddleMat.alpha = 0.43;
  puddleMat.backFaceCulling = false;
  puddleMat.disableDepthWrite = true;
  if (!cpu) {
    // A shared micro-normal breaks the reflections without a mirror render pass.
    puddleMat.bumpTexture = tex("normal.jpg", 1);
    puddleMat.bumpTexture.level = .18;
  }
  const puddles = [];
  for (let i = 0; i < 34; i++) {
    const seed = i * 2.399963229728653;
    const x = Math.sin(seed) * (2.5 + (i % 7) * 0.66);
    const z = Math.cos(seed * 1.41) * 36;
    const r = 0.48 + (i % 6) * 0.24;
    const shape = [];
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      const wobble = 0.79 + 0.13 * Math.sin(i * 13.7 + k * 2.9)
        + 0.09 * Math.cos(i * 7.1 + k * 4.1);
      shape.push(new V(x + Math.cos(a) * r * wobble, 0.018 + i * 0.000002,
        z + Math.sin(a) * r * 0.48 * wobble));
    }
    // Manual triangle fan avoids the optional earcut dependency of CreatePolygon.
    const p = new B.Mesh("asphalt-puddle", s);
    const positions = [x, 0.018 + i * 0.000002, z];
    for (const v of shape) positions.push(v.x, v.y, v.z);
    const indices = [];
    for (let k = 0; k < 12; k++) indices.push(0, (k + 1) % 12 + 1, k + 1);
    const normals = [];
    B.VertexData.ComputeNormals(positions, indices, normals);
    const data = new B.VertexData();
    data.positions = positions;
    data.indices = indices;
    data.normals = normals;
    data.uvs = [0.5, 0.5, ...shape.flatMap(v => [
      0.5 + (v.x - x) / (2 * r), 0.5 + (v.z - z) / r,
    ])];
    data.applyToMesh(p);
    p.material = puddleMat;
    p.isPickable = false;
    puddles.push(p);
  }
  if (puddles.length > 1) {
    const combined = B.Mesh.MergeMeshes(puddles, true, true);
    if (combined) { combined.name = "wet-asphalt-puddles"; combined.isPickable = false; }
  }
  const ocean = M.CreateGround("bay", { width: 560, height: 560 }, s),
    sea = mat("#112939", null, 1, "normal.jpg");
  ocean.position.y = -0.36;
  sea.bumpTexture.uScale = sea.bumpTexture.vScale = 42;
  sea.bumpTexture.level = 0.75; // 5. Reduce oversized ocean normal distortion
  ocean.material = sea;
  for (let i of [-1, 1]) {
    box(i * 42, 0.15, 0, 0.28, 0.3, 100, concrete, true);
    box(0, 0.15, 50 * i, 84, 0.3, 0.28, concrete, true);
    for (let j = -47; j < 50; j += 5) {
      box(i * 3.35, 0.012, j, 0.09, 0.01, 2, yellow);
      box(i * 3.54, 0.01, j, 0.045, 0.01, 5, white);
      box(i * 41, 0.32, j, 0.38, 0.64, 0.38, yellow);
    }
  }
  // Asphalt wear: deterministic dark patches around the industrial vehicle lanes.
  // Shared material and merged meshes keep the rendering cost bounded.
  const grimeMat = new B.StandardMaterial("asphalt-grime", s);
  grimeMat.diffuseColor = new C(0.045, 0.058, 0.062);
  grimeMat.specularColor = new C(0.02, 0.025, 0.03);
  grimeMat.alpha = 0.38;
  grimeMat.backFaceCulling = false;
  grimeMat.disableDepthWrite = true;
  const grimeMeshes = [];
  for (let i = 0; i < 52; i++) {
    const x = (i % 2 ? 1 : -1) * (6.1 + (i % 9) * 0.68);
    const z = -46 + ((i * 37) % 93);
    const patch = M.CreateDisc("oil-stain", {
      radius: 0.3 + (i % 7) * 0.16, tessellation: 12,
      sideOrientation: B.Mesh.DOUBLESIDE,
    }, s);
    patch.rotation.x = Math.PI / 2;
    patch.scaling.y = 0.45 + (i % 4) * 0.16;
    patch.position.set(x, 0.015, z);
    patch.material = grimeMat;
    patch.isPickable = false;
    grimeMeshes.push(patch);
  }
  if (grimeMeshes.length > 1) {
    const merged = B.Mesh.MergeMeshes(grimeMeshes, true, true);
    if (merged) { merged.name = "merged-asphalt-wear"; merged.isPickable = false; }
  }
  for (let z = -40; z <= 40; z += 20) for (let x of [-5.2, 5.2]) lamp(x, z);
  // VISUAL MILESTONE E: floodlit quarantine checkpoint, cinematic light pools
  // and warning beacons. Purely visual; no new collision or navmesh blockers.
  const checkpointDark = mat("#18252b");
  const checkpointTrim = mat("#a07a39", "rust.jpg", 1, "metal.jpg");
  const checkpointGlow = mat("#ff4d2d", null, 1, null, 2.5);
  function beacon(x, y, z) {
    const cap = M.CreateCylinder("quarantine-warning-beacon", { diameter: 0.42, height: 0.36, tessellation: 12 }, s);
    cap.position.set(x, y, z);
    cap.material = checkpointGlow;
    cap.isPickable = false;

  }
  const lampFace = mat("#ffe1ae", null, 1, null, 1.6);
  // The player spawns at z=-26, facing into this checkpoint.
  for (const x of [-7.1, 7.1]) {
    box(x, 3.4, -13, 0.75, 6.8, 0.85, checkpointDark);
    box(x + Math.sign(x) * .19, 3.45, -13.47, 0.14, 5.9, 0.09, checkpointTrim);
    box(x, 6.6, -13, 1.5, 0.2, 1.2, checkpointTrim);
    beacon(x, 7.02, -13);
    box(x, 6.36, -13.54, .62, .23, .25, lampFace);
    lights.push(new V(x, 6.30, -13.65));

  }
  box(0, 6.8, -13, 14.6, 0.78, 0.9, checkpointDark);
  box(0, 6.82, -13.53, 12.8, 0.12, 0.12, checkpointTrim);
  sign(0, 6.85, -13.61, "QUARANTINE  //  HARBOR 07", 11, 0.92, "#ffb34e");
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.12;
    const stripe = box(x, 0.021, -10.4, 0.38, 0.015, 2.3, i % 2 ? yellow : black);
    stripe.isPickable = false;
  }
  // Two distant industrial signal towers provide recognizable silhouettes.
  for (const x of [-36, 36]) {
    box(x, 11, -40, 0.45, 22, 0.45, iron);
    for (let h = 5; h <= 20; h += 5) {
      box(x, h, -40, 3.4, 0.18, 0.24, iron);
      box(x, h, -40, 0.24, 0.18, 3.4, iron);
    }
    beacon(x, 22.3, -40);
  }
  if (!cpu) {
    let warningTime = 0;
    s.onBeforeRenderObservable.add(() => {
      warningTime += s.getEngine().getDeltaTime() * 0.001;
      const pulse = 0.58 + 0.42 * Math.sin(warningTime * 4.8);
      checkpointGlow.emissiveColor.set(2.2 * pulse, 0.15 * pulse, 0.06 * pulse);
    });
  }
  // VISUAL MILESTONE F: densely dressed quarantine harbor.
  // Decorative objects deliberately have no physics colliders, keeping combat paths clear.
  const hazardPaint = mat("#a48953");
  const cargoGasket = mat("#252d31");
  const cargoLabel = mat("#83796a", "rust.jpg", 1);
  const cargoEdge = mat("#646258", "rust.jpg", 1, "metal.jpg");
  const rustDark = mat("#4c2c24", "rust.jpg", 1);
  const tarpBlue = mat("#153f51");
  const emergency = mat("#ff6b22", null, 1, null, 1.4);
  const warning = mat("#f5ca62", null, 1, null, 1.1);
  const lampGlass = mat("#d4f1ff", null, 1, null, 1.4);
  function propBox(x,y,z,w,h,d,m) {
    const a=box(x,y,z,w,h,d,m);
    a.isPickable=false;
    return a;
  }
  function hazardBarricade(x,z,rot=0) {
    const root=new B.TransformNode("quarantine-roadblock",s);
    root.position.set(x,0,z);
    root.rotation.y=rot;
    for(const dx of [-1.2,1.2]){
      const foot=propBox(dx,0.13,0,0.36,0.26,1.1,rustDark);
      foot.parent=root;
      const post=propBox(dx,0.84,0,0.14,1.5,0.17,iron);
      post.parent=root;
    }
    const panel=propBox(0,1.05,0,2.8,0.85,0.18,hazardPaint);
    panel.parent=root;
    for(let i=-4;i<=4;i++){
      const stripe=propBox(i*0.31,1.05,-0.101,0.14,0.88,0.015,black);
      stripe.rotation.z=-0.52;
      stripe.parent=root;
    }
    const light=propBox(0,1.62,0,0.38,0.17,0.22,emergency);
    light.parent=root;
  }
  // Quarantine lines and roadblocks frame the central combat arena.
  for(const [x,z,r] of [[-13,-22,0],[14,-22,0],[-15,9,0],[15,9,0],[-13,31,0],[14,31,0]]){
    hazardBarricade(x,z,r);
  }
  function watchPost(x,z) {
    const h=5.8;
    for(const dx of [-1.8,1.8]) for(const dz of [-1.8,1.8]){
      propBox(x+dx,h/2,z+dz,0.23,h,0.23,iron);
    }
    propBox(x,h,z,4.1,0.35,4.1,rustDark);
    propBox(x,h+1.5,z,4.3,0.25,4.3,tarpBlue);
    for(const dx of [-1.95,1.95]){
      propBox(x+dx,h+0.76,z,0.12,1.3,4,iron);
    }
    for(const dz of [-1.95,1.95]){
      propBox(x,h+0.76,z+dz,4,1.3,0.12,iron);
    }
    propBox(x,h+1.83,z-1.96,1.5,0.16,0.12,lampGlass);
    beacon(x,h+2.15,z);
    for(let k=0;k<7;k++){
      const step=propBox(x-2.4,h-0.3-k*0.73,z-1.6,0.9,0.1,0.24,iron);
      step.isPickable=false;
    }
  }
  watchPost(-36,-18);
  watchPost(36,17);
  // Barrel clusters, wooden pallets and low industrial machinery.
  const drum=mat("#4b6770","rust.jpg",1);
  const wood=mat("#71543c","wall.jpg",1);
  for(let i=0;i<44;i++){
    const side=i%2?-1:1;
    const x=side*(18+(i*7%18));
    const z=-43+(i*23%86);
    const pallet=propBox(x,0.1,z,1.6,0.2,1.2,wood);
    for(const dz of [-0.42,0,0.42]) propBox(x,0.24,z+dz,1.58,0.08,0.19,wood);
    if(i%3!==0){
      const barrel=M.CreateCylinder("industrial-drum",{height:1.05,diameter:0.68,tessellation:12},s);
      barrel.position.set(x+0.72,0.55,z+0.9);
      barrel.material=i%5===0?hazardPaint:drum;
      barrel.isPickable=false;
      for(const yy of [0.17,0.87]){
        const ring=M.CreateTorus("drum-rim",{diameter:0.69,thickness:0.045,tessellation:12},s);
        ring.position.set(barrel.position.x,yy,barrel.position.z);
        ring.material=iron;
        ring.isPickable=false;
      }
    }
  }
  // High contrast overhead safety lamps and distant searchlight shafts.
  for(let i=0;i<12;i++){
    const x=(i%2?-1:1)*(23+i%4*3);
    const z=-38+Math.floor(i/2)*15;
    propBox(x,4.3,z,0.17,8.6,0.17,iron);
    propBox(x-(x>0?0.65:-0.65),8.56,z,1.5,0.14,0.36,black);
    propBox(x-(x>0?0.65:-0.65),8.42,z,1.3,0.07,0.31,lampGlass);
  }
  // Overhead suspended cables and antenna arrays add recognizable silhouettes.
  for(let i=0;i<7;i++){
    const z=-36+i*12;
    const left=new V(-39,9.5,z),right=new V(39,9.5,z);
    for(let j=0;j<12;j++){
      const a=j/12,b=(j+1)/12;
      const cablePoint=u=>new V(left.x+(right.x-left.x)*u,9.5-2.3*Math.sin(Math.PI*u),z);
      beam(cablePoint(a),cablePoint(b),0.038,black).isPickable=false;
    }
  }
  // Broken caution lines, scattered scrap and tire skid marks.
  for(let i=0;i<90;i++){
    const z=-46+(i*29%92);
    const x=(i%2?-1:1)*(2.5+(i*11%13));
    const scrap=propBox(x,0.035,z,0.2+(i%5)*0.13,0.045,0.07+(i%3)*0.13,i%6?rustDark:hazardPaint);
    scrap.rotation.y=i*2.399;
  }
  function container(x, z, level, c) {
    let y = 1.44 + level * 2.91,
      m = steel[c % 4];
    box(x, y, z, 3, 2.86, 9, m, !level);
    box(x, y + 1.46, z, 3.08, 0.045, 9.08, iron); // 7. Container roof seam
    for (let side of [-1, 1]) {
      for (let j = -4.35; j < 4.5; j += 0.32)
        box(x + side * 1.51, y, z + j, 0.09, 2.7, 0.14, m);
      for (let j of [-1.35, 1.35])
        box(x, y + j, z + side * 4.51, 3, 0.14, 0.1, iron);
      for (let j of [-1.36, -0.32, 0.32, 1.36])
        box(x + j, y, z + side * 4.56, 0.052, 2.68, 0.06, iron);
    }
    // Detail only the spawn-side cargo doors. Render batches retain the existing colliders.
    if (level === 0 && (z === -17 || z === -36) && Math.abs(x) < 14) {
      for (const side of [-1, 1]) {
        box(x, y, z + side * 4.52, .036, 2.61, .022, cargoGasket);
        for (const dx of [-.98, .98]) {
          box(x + dx, y, z + side * 4.57, .038, 2.39, .038, cargoEdge);
          box(x + dx + .12, y - .21, z + side * 4.61, .27, .056, .06, cargoEdge);
          for (const dy of [-.91, .88]) {
            box(x + dx, y + dy, z + side * 4.55, .17, .14, .08, cargoEdge);
          }
        }
        for (const dx of [-1.39, 1.39]) for (const dy of [-1.26, 1.26])
          box(x + dx, y + dy, z + side * 4.55, .18, .16, .10, cargoEdge);
        box(x + .81, y - .55, z + side * 4.54, .28, .22, .041, cargoLabel);
      }
    }
    sign(x + 0.77, y + 0.7, z - 4.6, "H7-" + (304 + c), 1.1, 0.29);
    box(x - 0.78, y - 0.46, z - 4.6, 0.36, 0.36, 0.015, yellow).rotation.z =
      0.785;
  }
  let n = 0;
  for (let z of [-36, -17, 4, 25, 41])
    for (let x of [-30, -12, -8, 9, 24]) {
      if (++n % 6 === 0) continue;
      container(x, z, 0, n);
      if (n % 3) container(x, z, 1, n + 2);
      if (n % 5 === 0) container(x, z, 2, n);
    }
  for (let [x, z, name] of [
    [34, 24, "MEDICAL +"],
    [34, -22, "STORAGE 04"],
    [-22, 33, "WAREHOUSE"],
    [-23, -6, "LAB 07"],
  ]) {
    box(x, 5, z, 13, 10, 18, concrete, true);
    box(x, 10, z, 13.6, 0.45, 18.5, iron);
    box(x, 10.34, z, 12.8, 0.12, 17.6, black); // 8. Recessed warehouse roof
    for (let j = -5; j <= 5; j += 2)
      for (let k of [5, 8])
        box(
          x + j,
          k,
          z - 9.06,
          1.6,
          1.45,
          0.09,
          Math.random() < 0.2 ? lit : black,
        );
    for (let i of [-1, 1])
      for (let j = -8; j <= 8; j += 2) {
        box(x + i * 6.56, 5, z + j, 0.19, 10, 0.16, iron);
        for (let k of [5, 8])
          box(
            x + i * 6.55,
            k,
            z + j + 1,
            0.12,
            1.36,
            1.6,
            Math.random() < 0.18 ? lit : black,
          );
      }
    box(x, 2, z - 9.08, 6, 4, 0.1, iron);
    sign(x, 6.6, z - 9.25, name, 9, 1.6);
  }
  function crane(x, z) {
    for (let i of [-1, 1]) {
      for (let k of [-1, 1]) {
        box(x + 8 * i, 8, z + 3 * k, 0.65, 16, 0.65, amber, true);
        beam(
          new V(x + 8 * i, 9, z + 3 * k),
          new V(x + 3 * i, 16, z + 3 * k),
          0.42,
          amber,
        );
      }
      box(x + 8 * i, 16, z, 0.85, 1, 8, amber);
      box(x + 8 * i, 17, z, 0.23, 0.38, 0.23, red);
      for (let k of [16, 18]) box(x, k, z + 3 * i, 32, 0.48, 0.44, amber);
      for (let j = -16; j < 16; j += 2)
        beam(
          new V(x + j, 16, z + 3 * i),
          new V(x + j + 1, 18, z + 3 * i),
          0.16,
          amber,
        );
      for (let k of [-1, 1]) box(x + i * 1.6, 13, z + k, 0.05, 6, 0.05, black);
    }
    box(x, 10, z, 4, 0.52, 2.6, amber);
    box(x, 9.72, z, 1.6, 0.1, 0.6, ice);
    box(x, 10.43, z, 4.2, 0.11, 2.85, iron); // 9. Crane hoist detailing
    box(x - 5, 14.6, z, 2.3, 2.7, 3, amber);
    box(x - 5, 14.8, z - 1.55, 2, 1.6, 0.1, black);
    sign(x, 17, z - 3.4, "HARBOR   07", 5, 1.35);
  }
  crane(0, -3);
  crane(-31, 15);
  crane(4, 34);
  crane(-36, -31);
  for (let i = 0; i < 58; i++) {
    let x = Math.sin(i * 2.4) * 85,
      z = Math.cos(i * 2.4) * 88,
      h = 8 + Math.random() * 42;
    box(x, h / 2, z, 8, h, 10, concrete);
    box(x, h + 1, z, 0.11, 2, 0.11, iron);
    box(x, h + 2, z, 0.23, 0.23, 0.23, red);
    for (let j = 2; j < h; j += 4)
      box(
        x,
        j,
        z - Math.sign(z) * 5.1,
        6,
        0.58,
        0.2,
        Math.random() < 0.12 ? lit : black,
      );
  }
  for (let [x, z] of [
    [4, -13],
    [-4, 18],
    [16, 7],
    [-18, -31],
    [30, 11],
  ]) {
    box(x, 0.62, z, 2, 1, 4.5, iron, true);
    box(x, 1.34, z, 1.8, 0.72, 2.6, black);
    box(x, 1.73, z, 1.94, 0.12, 2.8, iron);
    for (let i of [-1, 1]) {
      box(x + i * 0.73, 0.76, z - 2.27, 0.38, 0.2, 0.1, red);
      for (let k of [-1, 1]) {
        let a = M.CreateCylinder("tire", { diameter: 0.8, height: 0.3 }, s);
        a.rotation.z = 1.57;
        a.position.set(x + i, 0.4, z + k * 1.48);
        a.material = black;
        parts.push(a);
      }
    }
    fires.push(new V(x, 1.2, z - 1.7));
  }
  for (let [x, z] of [
    [-3, -17],
    [2, 9],
    [9, 15],
    [-17, 6],
    [-4, 28],
  ]) {
    let a = box(x, 0.52, z, 3, 1.04, 0.53, concrete, true);
    fragile.push(a);
    for (let j = -1.15; j < 1.4; j += 0.44) {
      let b = box(x + j, 0.55, z - 0.28, 0.19, 0.71, 0.02, yellow);
      b.rotation.z = -0.42;
      b.setParent(a);
    }
  }
  for (let [x, z] of [
    [-3, -24],
    [6, 4],
    [-6, 23],
    [17, -13],
    [-26, 18],
    [26, 34],
  ]) {
    let a = box(x, 0.37, z, 1.34, 0.74, 0.82, black),
      b = box(x, 0.73, z, 1.37, 0.1, 0.84, green);
    b.setParent(a);
    supplies.push(a);
    for (let i of [0, 1])
      box(
        x,
        0.34,
        z - 0.42,
        i ? 0.1 : 0.42,
        i ? 0.42 : 0.1,
        0.03,
        green,
      ).setParent(a);
  }
  nav?.createNavMesh([floor, ...solid], {
    cs: 0.25,
    ch: 0.2,
    walkableSlopeAngle: 38,
    walkableHeight: 8,
    walkableClimb: 2,
    walkableRadius: 2,
    maxEdgeLen: 40,
    maxSimplificationError: 1.3,
    minRegionArea: 8,
    mergeRegionArea: 20,
    maxVertsPerPoly: 6,
    detailSampleDist: 4,
    detailSampleMaxError: 1,
  });
  nav?.setDefaultQueryExtent(new V(5, 3, 5));
  if (!cpu)
    for (let m of new Set(parts.map((a) => a.material))) {
      let group = parts.filter(
        (a) =>
          a.material === m &&
          !a.parent &&
          !solid.includes(a) &&
          !supplies.includes(a),
      );
      if (group.length > 1) {
        let merged = B.Mesh.MergeMeshes(group, true, true);
        merged.receiveShadows = true;
        merged.freezeWorldMatrix();
      }
    }
  const glow = new B.DynamicTexture("haze", 128, s),
    ctx = glow.getContext(),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.18, "#ffffff70");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glow.hasAlpha = true;
  glow.update();
  glow.wrapU = glow.wrapV = B.Texture.CLAMP_ADDRESSMODE; // 10. Prevent halo texture seams
  const halo = mat("#a2deff", null, 1, null, 0.8);
  halo.diffuseTexture = glow;
  halo.opacityTexture = glow;
  if (!cpu) halo.alphaMode = B.Engine.ALPHA_ADD;
  if (!cpu)
    for (let p of lights) {
      let a = M.CreatePlane("mist", { size: 6 }, s);
      a.position.copyFrom(p);
      a.billboardMode = 7;
      a.material = halo;
    }
  for (let p of fires) {
    if (cpu) continue;
    let f = new B.ParticleSystem("blaze", 210, s);
    f.particleTexture = glow;
    f.emitter = p;
    f.minEmitBox = new V(-0.9, 0, -0.62);
    f.maxEmitBox = new V(0.9, 0.2, 0.62);
    f.direction1 = new V(-1, 2, -0.5);
    f.direction2 = new V(0.6, 3.1, 0.5);
    f.minLifeTime = 0.3;
    f.maxLifeTime = 1;
    f.minSize = 0.08;
    f.maxSize = 0.54;
    f.minScaleY = 1.5;
    f.maxScaleY = 3;
    f.color1 = new B.Color4(1, 0.25, 0.015, 0.9);
    f.color2 = new B.Color4(1, 0.56, 0.07, 1);
    f.colorDead = new B.Color4(0.28, 0.035, 0, 0);
    f.blendMode = B.ParticleSystem.BLENDMODE_ADD;
    f.emitRate = 185;
    f.updateSpeed = 0.016;
    f.start();
  }
  if (!cpu) {
    const smear = new B.DynamicTexture(
        "ripples",
        { width: 128, height: 512 },
        s,
      ),
      brush = smear.getContext();
    for (let i = 0; i < 3500; i++) {
      let v = Math.random(),
        x = Math.random(),
        a = Math.exp(-26 * (x - 0.5) ** 2 - 12 * (v - 0.5) ** 2);
      brush.fillStyle = "rgba(255,255,255," + a * 0.46 + ")";
      brush.fillRect(
        128 * x,
        512 * v,
        Math.random() * 13 + 1,
        Math.random() * 2 + 0.4,
      );
    }
    smear.hasAlpha = true;
    smear.update();
    for (let warm of [true, false]) {
      let m = mat(warm ? "#ff5c14" : "#7fc4ff", null, 1, null, warm ? 1 : 0.51);
      m.opacityTexture = smear;
      m.alphaMode = B.Engine.ALPHA_ADD;
      for (let p of warm ? fires : lights) {
        let a = M.CreateGround(
          "puddle",
          { width: warm ? 5 : 3.5, height: 19 },
          s,
        );
        a.position.set(p.x, 0.024, p.z);
        a.material = m;
      }
    }
  }
  let pool = Array.from(
    { length: 3 },
    () => new B.PointLight("local", V.Zero(), s),
  );
  function update(dt, t) {
    sea.bumpTexture.vOffset += dt * 0.028;
    const pos = cam.position,
      sort = (a, b) => V.DistanceSquared(a, pos) - V.DistanceSquared(b, pos);
    lights.sort(sort);
    fires.sort(sort);
    pool.forEach((l, i) => {
      l.position.copyFrom(i ? lights[i - 1] : fires[0]);
      l.range = i ? 19 : 12;
      l.diffuse = !i ? new C(1, 0.36, 0.13)
        : l.position.z === -13.65 ? new C(1, .79, .48) : new C(.72, .84, 1);
      l.intensity = i ? 1.5 : 2 + Math.random();
    });
    if (!world) return;
    world.timestep = dt;
    world.step();
    for (let o of [...debris]) {
      o.mesh.position.copyFrom(o.body.translation());
      o.mesh.rotationQuaternion.copyFrom(o.body.rotation());
      if ((o.life -= dt) < 0) {
        world.removeRigidBody(o.body);
        o.mesh.dispose();
        debris.splice(debris.indexOf(o), 1);
      }
    }
  }
  const barriers = [...fragile];
  function reset() {
    for (const { body, mesh } of debris.splice(0)) {
      world.removeRigidBody(body);
      mesh.dispose();
    }
    for (const a of barriers) {
      if (fragile.includes(a)) continue;
      const { w, h, d } = a.metadata;
      a.setEnabled(true);
      block(a, w, h, d);
      fragile.push(a);
    }
    for (const box of supplies) box.setEnabled(true);
  }
  function smash(a) {
    if (!fragile.includes(a)) return;
    let p = a.position;
    world?.removeCollider(a.metadata.col, true);
    solid.splice(solid.indexOf(a), 1);
    fragile.splice(fragile.indexOf(a), 1);
    a.setEnabled(false);
    if (!world) return;
    for (let i = 0; i < 10; i++) {
      let body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(p.x + i * 0.28 - 1.3, p.y, p.z)
          .setLinvel(
            Math.random() * 5 - 2,
            Math.random() * 6,
            Math.random() * 6 - 3,
          )
          .setAngvel({ x: 5, y: 3, z: 2 }),
      );
      world?.createCollider(R.ColliderDesc.cuboid(0.13, 0.24, 0.23), body);
      let mesh = box(0, 0, 0, 0.26, 0.48, 0.46, concrete);
      parts.pop(); // Temporary debris is tracked separately.
      mesh.rotationQuaternion = B.Quaternion.Identity();
      debris.push({ body, mesh, life: 4 });
    }
  }
  return {
    pieces: parts,
    fires,
    lights,
    solid,
    fragile,
    supplies,
    road,
    floor,
    world,
    update,
    smash,
    reset,
    glow,
  };
}
