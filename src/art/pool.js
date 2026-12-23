import { T } from './engine.js';
import { lightCopy } from './glow.js';

// Many copies of one baked model, drawn with one call for each material.
const white = new T.Color(0xffffff),
  same = new T.Matrix4(),
  full = new T.Matrix4();
const clones = new Map();
function shared(m, cache) {
  if (!cache.has(m)) cache.set(m, lightCopy(m));
  return cache.get(m);
}
// "tinted" colours every part. Otherwise only textured walls take the colour.
export function pool(world, root, max, { shadows = false, tinted = false, cache = clones } = {}) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mesh = new T.InstancedMesh(o.geometry, shared(o.material, cache), max);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, white);
    mesh.count = 0;
    mesh.visible = mesh.frustumCulled = false;
    mesh.castShadow = shadows && o.castShadow;
    mesh.receiveShadow = o.receiveShadow;
    mesh.userData.own = o.userData.baked;
    mesh.matrixAutoUpdate = false;
    const at = inverse.clone().multiply(o.matrixWorld),
      m = o.material;
    parts.push({ mesh, at: at.equals(same) ? null : at, tint: tinted || (m.map && !m.transparent) });
    world.add(mesh);
  });
  let n = 0;
  return {
    add(matrix, color = white) {
      if (n >= max) return;
      for (const { mesh, at, tint } of parts) {
        mesh.setMatrixAt(n, at ? full.multiplyMatrices(matrix, at) : matrix);
        mesh.setColorAt(n, tint ? color : white);
      }
      n++;
    },
    // Show what was added since the last flush.
    flush() {
      for (const { mesh } of parts) {
        if (!n && !mesh.count) continue;
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = n > 0;
      }
      n = 0;
    },
    shadows(on) {
      for (const { mesh } of parts) mesh.castShadow = on && !mesh.material.transparent;
    },
  };
}
