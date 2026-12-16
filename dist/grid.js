// Small JavaScript-only controller and route grid for browsers without WASM.
const V = BABYLON.Vector3;
export function walking(solid) {
  const p = new V(0, 0.84, -26);
  let grounded = true,
    motion = new V();
  function within(x, z, b, r) {
    return (
      Math.abs(x - b.position.x) < b.metadata.w / 2 + r &&
      Math.abs(z - b.position.z) < b.metadata.d / 2 + r
    );
  }
  function top(x, z) {
    let y = 0;
    for (const b of solid)
      if (within(x, z, b, 0.31))
        y = Math.max(y, b.position.y + b.metadata.h / 2);
    return y;
  }
  const player = {
    translation: () => p.clone(),
    setTranslation: (q) => p.copyFrom(q),
  };
  const controller = {
    computedGrounded: () => grounded,
    computedMovement: () => motion,
    computeColliderMovement(_, delta) {
      let x = p.x,
        z = p.z,
        feet = p.y - 0.84,
        steps = Math.ceil(delta.length() / 0.18) || 1;
      for (let i = 0; i < steps; i++) {
        if (top(x + delta.x / steps, z) <= feet + 0.3) x += delta.x / steps;
        if (top(x, z + delta.z / steps) <= feet + 0.3) z += delta.z / steps;
      }
      const height = top(x, z);
      grounded = feet + delta.y <= height;
      motion.set(x - p.x, grounded ? height - feet : delta.y, z - p.z);
    },
  };
  const w = 83,
    n = w * 99,
    blocked = new Uint8Array(n),
    next = new Int32Array(n),
    queue = new Int32Array(n);
  let last = -1,
    count = -1;
  const point = (id) => new V((id % w) - 41, 0, Math.floor(id / w) - 49);
  function cell(v) {
    if (count !== solid.length) {
      count = solid.length;
      last = -1;
      for (let id = 0; id < n; id++) {
        const { x, z } = point(id);
        blocked[id] = solid.some((b) => within(x, z, b, 0.37));
      }
    }
    const x = Math.min(82, Math.max(0, Math.round(v.x) + 41)),
      z = Math.min(98, Math.max(0, Math.round(v.z) + 49));
    const id = z * w + x;
    if (!blocked[id]) return id;
    for (let r = 1; r < 17; r++)
      for (let i = -r; i <= r; i++)
        for (const [u, k] of [
          [x + i, z - r],
          [x + i, z + r],
          [x - r, z + i],
          [x + r, z + i],
        ]) {
          if (u >= 0 && u < w && k >= 0 && k < 99 && !blocked[k * w + u])
            return k * w + u;
        }
    return 49 * w + 41;
  }
  const nav = {
    getClosestPoint: (v) => point(cell(v)),
    computePath(a, b) {
      const start = cell(a),
        goal = cell(b);
      if (last !== goal) {
        last = goal;
        next.fill(-1);
        next[goal] = goal;
        queue[0] = goal;
        let end = 1;
        for (let i = 0; i < end; i++) {
          const id = queue[i];
          for (const j of [id - w, id + w, id - 1, id + 1]) {
            if (
              j < 0 ||
              j >= n ||
              Math.abs((j % w) - (id % w)) > 1 ||
              blocked[j] ||
              next[j] !== -1
            )
              continue;
            next[j] = id;
            queue[end++] = j;
          }
        }
      }
      let path = [a],
        id = start;
      for (let i = 0; i < 5 && id !== goal && next[id] >= 0; i++) {
        id = next[id];
        path.push(point(id));
      }
      return path;
    },
  };
  return { nav, controller, player };
}
