// CPU projection for browsers with no 3D device. Shares the world, physics and game state.
const B = BABYLON,
  V = B.Vector3;
export function software(view, port, cam, gear, names) {
  const ctx = view.getContext("2d", { alpha: false, willReadFrequently: false }),
    images = {};
  function image(k) {
    let a = new Image();
    a.src = k;
    images[k] = a;
    return a;
  }
  let frames = names.map((name, i) =>
    Array.from({ length: i ? 2 : 8 }, (_, j) => image(name + j + ".png")),
  );
  const ground = document.createElement("canvas");
  const floorCtx = ground.getContext("2d");
  const surfaces = { "rust.jpg": image("rust.jpg"), "wall.jpg": image("wall.jpg") };
  let asphalt = image("road.jpg"),
    groundKey = "",
    lastKey = "",
    terrain = [],
    heldModel,
    kitMeshes = [];
  function boxData(m) {
    let b = m.getBoundingInfo().boundingBox,
      lo = b.minimum,
      hi = b.maximum,
      mat = m.computeWorldMatrix(true),
      pts = [];
    for (let i = 0; i < 8; i++)
      pts.push(
        V.TransformCoordinates(
          new V(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z),
          mat,
        ),
      );
    return {
      pts,
      c: m.material.diffuseColor ?? m.material.albedoColor ?? new B.Color3(.25, .25, .25),
      radius: b.extendSize.length(),
      source: m,
      surface: surfaces[m.material.diffuseTexture?.name],
      p: m.getAbsolutePosition().clone(),
      lit: m.material.disableLighting,
    };
  }
  let boxes = port.pieces
      .filter((a) => !a.isDisposed())
      .map(boxData)
      .filter((b) => b.radius > 0.07),
    cache = [],
    tex;
  let faces = [
    [0, 2, 3, 1],
    [4, 5, 7, 6],
    [0, 4, 6, 2],
    [1, 3, 7, 5],
    [2, 6, 7, 3],
    [0, 1, 5, 4],
  ];
  const fog = [51, 65, 76];
  function render(t, actors, flash, q, torch, hazards = []) {
    let w = view.width,
      h = view.height,
      f = (0.5 * h) / Math.tan(cam.fov / 2),
      x = w / 2,
      y = h / 2,
      yaw = cam.rotation.y,
      pitch = cam.rotation.x,
      sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      sx = Math.sin(pitch),
      cx = Math.cos(pitch),
      eye = cam.position;
    const transform = (p) => {
      let a = p.x - eye.x,
        b = p.y - eye.y,
        c = p.z - eye.z,
        z = sy * a + cy * c;
      return [a * cy - c * sy, b * cx + z * sx, z * cx - b * sx];
    };
    const project = (p) => [x + (p[0] * f) / p[2], y - (p[1] * f) / p[2]];
    const horizon = y - f * Math.tan(pitch),
      grad = ctx.createLinearGradient(0, 0, 0, h);
    const stop = Math.min(0.99, Math.max(0.01, horizon / h));
    grad.addColorStop(0, "#07141f");
    grad.addColorStop(stop, "#435664");
    grad.addColorStop(1, "#1a2228");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Map the same road tile to the world plane. The old screen-space texture
    // slid with the camera and gave near and far gravel the same apparent size.
    if (asphalt.naturalWidth && horizon < h) {
      const floorKey = [w, h, eye.x, eye.y, eye.z, yaw, pitch].join();
      if (floorKey !== groundKey) {
        groundKey = floorKey;
        ground.width = w;
        ground.height = h;
        tex = floorCtx.createPattern(asphalt, "repeat");
        const perM = asphalt.naturalWidth / 7;
        const worldRow = (Y) => {
          const up = (y - Y) / f;
          const wy = up * cx - sx;
          if (wy >= -0.001) return null;
          const depth = -eye.y / wy;
          return { depth, forward: (cx + up * sx) * depth };
        };
        for (let Y = Math.max(0, Math.ceil(horizon + 1)); Y < h; Y += 2) {
          const a = worldRow(Y + 1), z = worldRow(Y + 2);
          if (!a || !z || a.depth > 55 || a.depth <= 0) continue;
          const u = a.depth / f, du = (z.depth - a.depth) / f;
          const df = z.forward - a.forward;
          const ox = eye.x + sy * a.forward - cy * x * u;
          const oz = eye.z + cy * a.forward + sy * x * u;
          let l = 0, r = w;
          for (const [o,k,lmt] of [[ox,cy*u,42],[oz,-sy*u,50]]) {
            if (Math.abs(k) < 1e-6) { if (Math.abs(o) > lmt) r = -1; continue; }
            const p = (-lmt - o) / k, q = (lmt - o) / k;
            l = Math.max(l, Math.min(p,q));
            r = Math.min(r, Math.max(p,q));
          }
          if (r <= l) continue;
          const b = (sy * df - cy * x * du) * perM;
          const d = (cy * df + sy * x * du) * perM;
          const inv = new DOMMatrix([
            cy * u * perM, -sy * u * perM, b, d,
            ox * perM - b * (Y + 1), oz * perM - d * (Y + 1),
          ]).inverse();
          if (!Number.isFinite(inv.a)) continue;
          tex.setTransform(inv);
          floorCtx.fillStyle = tex;
          floorCtx.globalAlpha = 0.91 * Math.exp(-a.depth / 27);
          floorCtx.fillRect(l, Y, r - l, 2);
        }
      }
      ctx.drawImage(ground, 0, 0);
    }
    function halo(X, Y, r, col, alpha = 1, ratio = 1) {
      if (r < 1 || X < -r || X > w + r) return;
      ctx.save();
      ctx.translate(X, Y);
      ctx.scale(1, ratio);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      let g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.restore();
    }
    let list = [];
    function poly(pts, col, depth, surface) {
      let out = [];
      for (let i = 0; i < pts.length; i++) {
        let a = pts[i],
          b = pts[(i + 1) % pts.length];
        if (a[2] > 0.045) out.push(project(a));
        if (a[2] > 0.045 != b[2] > 0.045)
          out.push(
            project(
              a.map(
                (k, j) => k + ((b[j] - k) * (0.045 - a[2])) / (b[2] - a[2]),
              ),
            ),
          );
      }
      if (
        out.length < 3 ||
        out.every((p) => p[0] < 0) ||
        out.every((p) => p[0] > w) ||
        out.every((p) => p[1] < 0) ||
        out.every((p) => p[1] > h)
      )
        return;
      list.push({
        depth, out, col,
        surface: surface?.naturalWidth && pts.every(p => p[2] > .1) && out.length === 4 ? surface : null,
      });
    }
    function drawBox(b, held = false) {
      let { p, pts, c, source, lit, surface } = b;
      if (!held && (source.isDisposed() || !source.isEnabled())) return;
      let center = transform(p),
        z = center[2],
        r = b.radius;
      if (
        z + r < 0.05 ||
        z - r > 62 ||
        Math.abs(center[0]) > (z * x) / f + r * 2
      )
        return;
      if (!held && z > 14 && r < 1.55) return;
      if (!held && r < .22 && z > 5) return;
      let v = pts.map(transform),
        fade = held ? 0 : 1 - Math.exp(-0.001 * z * z);
      for (let i = 0; i < 6; i++) {
        let face = faces[i].map((j) => v[j]),
          [a, d, e] = face;
        let u = d.map((n, j) => n - a[j]),
          l = e.map((n, j) => n - a[j]);
        if (
          (u[1] * l[2] - u[2] * l[1]) * a[0] +
            (u[2] * l[0] - u[0] * l[2]) * a[1] +
            (u[0] * l[1] - u[1] * l[0]) * a[2] >
          0
        )
          continue;
        let k = lit
          ? 1.8
          : ([0.58, 0.34, 0.4, 0.75, 0.97, 0.19][i] +
              (held ? 0.15 : 0) +
              (held ? flash * 0.07 : 0)) *
            (1 - fade);
        let col =
          "rgb(" +
          [c.r * 201, c.g * 226, c.b * 260]
            .map((v, j) => Math.round(v * k + fog[j] * fade))
            .join(",") +
          ")";
        poly(face, col, face.reduce((n, a) => n + a[2], 0) / 4,
          !held && r > .55 && z < 32 ? surface : null);
      }
    }
    function paint() {
      list.sort((a, b) => b.depth - a.depth);
      for (let a of list) {
        if (a.draw) {
          a.draw();
          continue;
        }
        ctx.beginPath();
        for (let p of a.out) ctx.lineTo(...p);
        ctx.closePath();
        ctx.fillStyle = a.col;
        ctx.fill();
        if (a.surface) {
          // Two affine triangles preserve texture orientation on projected faces.
          const [p0,p1,p2,p3] = a.out;
          const stamp = (p,q,r,flipped) => {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(...p); ctx.lineTo(...q); ctx.lineTo(...r); ctx.closePath(); ctx.clip();
            ctx.transform(q[0]-p[0], q[1]-p[1], r[0]-p[0], r[1]-p[1], p[0],p[1]);
            if (flipped) ctx.transform(-1,0,0,-1,1,1);
            ctx.globalAlpha = .62 * Math.exp(-Math.max(0,a.depth)/38);
            ctx.globalCompositeOperation = "soft-light";
            ctx.drawImage(a.surface,0,0,1,1);
            ctx.restore();
          };
          stamp(p0,p1,p3,false); stamp(p2,p3,p1,true);
        }
        if (a.depth < 6) {
          ctx.lineWidth = 0.65;
          ctx.strokeStyle = "#9ec3e325";
          ctx.stroke();
        }
      }
      list.length = 0;
    }
    for (let s of [-1, 1])
      for (let z = -48; z < 50; z += 4)
        poly(
          [
            [3.3 * s, 0, z],
            [3.42 * s, 0, z],
            [3.42 * s, 0, z + 2.6],
            [3.3 * s, 0, z + 2.6],
          ].map((p) => transform(new V(...p))),
          "#aea170",
          0,
        );
    paint();
    const key = [
      eye.x,
      eye.y,
      eye.z,
      yaw,
      pitch,
      w,
      h,
      cam.fov,
      port.fragile.length,
      port.supplies.filter((b) => b.isEnabled()).length,
    ].join();
    if (key !== lastKey) {
      for (let b of boxes)
        if (Math.abs(b.p.x - eye.x) < 44 && Math.abs(b.p.z - eye.z) < 44)
          drawBox(b);
      lastKey = key;
      terrain = list.slice();
    } else list = terrain.slice();
    for (let zone of hazards) {
      let p = transform(zone.p);
      if (p[2] > 0.1) {
        let [X, Y] = project(p);
        halo(X, Y, (f * 4) / p[2], "#6fff03", 0.6, 0.52);
      }
    }
    for (let a of actors) {
      let v = transform(a.p);
      if (v[2] < 0.15 || Math.abs(v[0]) > (v[2] * x) / f + a.h) continue;
      let [X, Y] = project(v),
        size = (f * a.h) / v[2],
        frame =
          frames[a.b][a.b ? +(a.wind > 0) : Math.floor(t * 9 + a.seed) % 8];
      list.push({
        depth: v[2],
        draw() {
          ctx.fillStyle = "#02050755";
          ctx.beginPath();
          ctx.ellipse(X, Y, size * 0.29, size * 0.07, 0, 0, 7);
          ctx.fill();
          ctx.globalAlpha = Math.max(0.18, 1 - v[2] / 50);
          if (frame.naturalWidth)
            ctx.drawImage(
              frame,
              X - size * 0.675,
              Y - size * 1.175,
              size * 1.35,
              size * 1.35,
            );
          ctx.globalAlpha = 1;
        },
      });
    }
    for (let p of [...port.lights, ...port.fires]) {
      let v = transform(p);
      if (v[2] < 0.5 || v[2] > 48) continue;
      let [X, Y] = project(v),
        r = f / v[2],
        burn = port.fires.includes(p),
        warm = !burn && p.z === -13.65;
      let [rx, ry] = project(transform(new V(p.x, -p.y, p.z)));
      halo(rx, ry, 1.7 * r, burn ? "#ff5c12" : warm ? "#ffbc69" : "#83cbff", 0.24, 3.8);
      list.push({
        depth: v[2] - 0.6,
        draw() {
          halo(X, Y, r * 3, burn ? "#fb4204" : warm ? "#ffc88a" : "#70baff", 0.44);
          if (burn)
            for (let i = 0; i < 24; i++) {
              let k = (i * 0.127 + t * 0.92) % 1;
              halo(
                X + Math.sin(i * 14 + k) * r * 0.73,
                Y - r * k * 2,
                r * 0.42 * (1 - k),
                "#ff6512",
                0.95,
                2.5,
              );
            }
          else halo(X, Y, r, warm ? "#ffe9bd" : "#c2edff", 1, 0.52);
        },
      });
    }
    paint();
    ctx.strokeStyle = "#d4edff40";
    ctx.beginPath();
    for (let j = 0; j < 100 + 60 * q; j++) {
      let X = (j * 119.3 - t * 63 + w * 100) % w,
        Y = (j * 33.8 + t * (420 + j)) % h;
      ctx.moveTo(X, Y);
      ctx.lineTo(X - 1, Y + (j % 19));
    }
    ctx.stroke();
    if (flash > 0.15) halo(x, y, 110, "#ff8239", Math.min(1, flash / 3));
    if (torch) halo(x, y, h * 0.53, "#92c6ef", 0.17);
    if (heldModel !== gear.root.getChildren()[0]) {
      kitMeshes = gear.root.getChildMeshes();
      heldModel = kitMeshes[0];
    }
    for (let a of kitMeshes) drawBox(boxData(a), true);
    paint();

  }
  return render;
}
