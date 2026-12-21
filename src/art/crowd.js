import { T } from './engine.js';

// Draw every distant actor using a small, shared set of instanced primitives.
// Body, head and limbs still use the simulated heading, step, role and load.
const pose = new T.Object3D(),
  tint = new T.Color();
let ellipsoid, block;
export function startCrowd(world) {
  if (!ellipsoid) {
    const mat = new T.MeshStandardMaterial({ roughness: 0.9 });
    const batch = (geometry) => {
      const mesh = new T.InstancedMesh(geometry, mat, 3200);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      world.add(mesh);
      return mesh;
    };
    ellipsoid = batch(new T.SphereGeometry(1, 8, 6));
    block = batch(new T.BoxGeometry(2, 2, 2));
  }
  // The speed test borrows the crowd for its own scene.
  if (ellipsoid.parent !== world) world.add(ellipsoid, block);
  ellipsoid.count = block.count = 0;
}
export function endCrowd() {
  for (const m of [block, ellipsoid])
    if (m.count) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
}
const skinTones = [0x8b4a30, 0xf1b889, 0x4d291e, 0xc27e50, 0xffd1af, 0xa05e3e];
const colors = [0xe5553b, 0x3daaa0, 0xffbc38, 0x526ccd, 0xca5072, 0x76a142];
export function distant(kind, id, x, z, yaw, v, t, a, load = 0) {
  const guest = kind === 'guest',
    crew = kind === 'staff',
    chef = kind === 'chef',
    office = !guest && !crew && !chef;
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const skin = skinTones[id % 6],
    hair = id % 4 === 0 ? 0x703616 : 0x251916;
  const shirt = guest
    ? colors[id % 6]
    : chef
      ? 0xfffae8
      : crew
        ? 0xffd371
        : kind === 'manager'
          ? 0x162740
          : 0x963a50;
  const apron = guest || office ? shirt : v.ink;
  const walking = a?.gait || 0,
    sit = !!a?.sitting;
  const phase = a?.phase || 0,
    swing = -Math.cos(phase) * walking;
  const hip = (sit ? 0.56 : 0.79) - 0.038 * walking * Math.cos(2 * phase);
  const reach = a?.reach ? Math.max(0, 1 - 2.3 * (t - a.reach)) : 0;
  const eat = sit && a.stage === 'eat' ? 0.5 + 0.5 * Math.sin(t * 3.5) : 0;
  const scale = crew || chef ? 1.18 : 1.1;
  function part(mesh, c, u, y, f, w, h, d, ax = 0) {
    const i = mesh.count++;
    pose.position.set(x + scale * (u * cos + f * sin), y * scale, z + scale * (f * cos - u * sin));
    pose.rotation.set(ax, yaw, 0, 'YXZ');
    pose.scale.set(scale * w, scale * h, scale * d);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, tint.setHex(c));
  }
  const lean = sit ? 0.1 + eat * 0.06 : 0.056 * walking;
  part(ellipsoid, shirt, 0, hip + 0.27, lean, 0.282, 0.373, 0.207);
  if (crew || chef) part(ellipsoid, apron, 0, hip + 0.125, lean, 0.278, 0.252, 0.226);
  for (const side of [-1, 1]) {
    const sideStep = side * swing,
      leg = sit ? -1.33 : sideStep * 0.56;
    const knee = -0.35 * Math.sin(leg),
      foot = knee + (sit ? 0 : -0.32 * Math.sin(leg + 0.24 * Math.abs(swing)));
    part(
      ellipsoid,
      0x233342,
      side * 0.133,
      hip - 0.166 * Math.cos(leg),
      knee / 2,
      0.117,
      0.238,
      0.118,
      leg,
    );
    part(
      ellipsoid,
      0x293440,
      side * 0.133,
      sit ? 0.274 : 0.234,
      (foot + knee) * 0.5,
      0.089,
      0.238,
      0.097,
      sit ? 0 : leg,
    );
    part(
      ellipsoid,
      0x30221b,
      side * 0.13,
      0.082 + 0.091 * Math.max(0, sideStep),
      foot + 0.045,
      0.105,
      0.075,
      0.163,
    );
    const use =
      chef || office
        ? 0.74 + side * 0.24 * Math.sin(4 * t + id)
        : sit
          ? 0.72 + eat * 0.45
          : load
            ? 0.91
            : -sideStep * 0.56 + 0.1 + reach * 0.43;
    part(
      ellipsoid,
      shirt,
      side * 0.293,
      hip + 0.3,
      lean + 0.15 * Math.sin(use),
      0.107,
      0.195,
      0.119,
      -use,
    );
    part(
      ellipsoid,
      skin,
      side * 0.303,
      hip + 0.389 - 0.42 * Math.cos(use) + reach * 0.15,
      lean + 0.49 * Math.sin(use),
      0.087,
      0.195,
      0.096,
      -use - 0.28,
    );
  }
  part(ellipsoid, skin, 0, hip + 0.71, lean, 0.193, 0.232, 0.199);
  part(ellipsoid, hair, 0, hip + 0.814, lean - 0.042, 0.211, 0.164, 0.21);
  if (guest && id % 3 === 0) part(ellipsoid, hair, 0, hip + 0.649, lean - 0.185, 0.175, 0.184, 0.116);
  if (office) part(block, 0xffce74, 0, hip + 0.336, lean + 0.191, 0.046, 0.137, 0.026);
  if (chef || crew) {
    const cap = chef ? 0xfffbe9 : apron;
    part(ellipsoid, cap, 0, hip + (chef ? 1.014 : 0.921), lean, 0.241, chef ? 0.167 : 0.097, 0.242);
    if (crew) part(ellipsoid, 0x144544, 0, hip + 0.875, lean + 0.188, 0.19, 0.04, 0.168);
  }
  if (load) {
    part(ellipsoid, 0xffffeb, 0, hip + 0.328, 0.515, 0.341, 0.054, 0.314);
    if (a.load > 0) part(ellipsoid, 0xee9337, 0, hip + 0.412, 0.515, 0.206, 0.107, 0.19);
  }
}
