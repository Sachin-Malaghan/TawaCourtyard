import { box, cyl, group, bake, oval, wood, steel, shadow } from './engine.js';
import { venues } from '../content/venues.js';
import { clearing, clearedFraction, debris } from '../content/projects.js';

// Each patch can disappear independently as the cleanup crew crosses a plot.
const lots = [];
function sapling(root, x, z, h) {
  const tree = group(root, x, 0, z);
  cyl(tree, wood, 0, h * 0.25, 0, h * 0.055, h * 0.51, 0.56);
  for (const i of [-1, 1])
    cyl(tree, 0x674329, i * h * 0.092, h * 0.449, 0, h * 0.025, h * 0.312).rotation.z = -i * 0.71;
  for (const [u, y, w, r, color] of [
    [0, 0.65, -0.11, 0.36, 0x204f35],
    [-0.18, 0.69, 0.02, 0.25, 0x39794c],
    [0.19, 0.67, 0.05, 0.245, 0x488746],
    [0, 0.88, 0.01, 0.227, 0x77a24d],
  ]) {
    oval(tree, color, u * h, y * h, w * h, r * h, r * h * 0.91, r * h * 0.92);
  }
  return bake(tree);
}
function patch(root, i, id) {
  const [x, z] = debris[i];
  const g = group(root, x, 0, z);
  const tree = sapling(g, 0, 0, 2.82 + 0.52 * ((i + id) % 4));
  const junk = group(g);
  const dir = x < 0 ? 1 : -1;
  shadow(junk, 0.21, 0.03, 3.8, 2.42);
  for (let n = 1; n < 21; n++) {
    const a = i + n * 7.17 + id;
    const u = Math.sin(a) * (1 + n * 0.09),
      w = Math.cos(a) * 1.68;
    const tall = 0.18 + 0.22 * Math.sin(n) ** 2;
    oval(junk, n % 2 ? 0x698341 : 0x466634, u, tall * 0.46, w, 0.088, tall, 0.103).rotation.z =
      Math.cos(a) * 0.6;
    if (n % 3 === 0) oval(junk, 0x837966, u + 0.18, 0.12, w, 0.24, 0.166, 0.2);
  }
  for (let n = 0; n < 5; n++) {
    const a = (i + id + n) * 2.37;
    const u = dir * (3.4 + 1.42 * Math.sin(a)),
      w = 2.14 * Math.cos(a);
    if (n < 2) {
      oval(junk, 0x263736, u, 0.39, w, 0.48, 0.484, 0.428);
      cyl(junk, 0x1b292b, u, 0.88, w, 0.079, 0.149, 1.94);
    } else if (n === 2) {
      box(junk, 0xa86735, u, 0.38, w, 1.17, 0.745, 0.82);
      box(junk, 0xd6ac6a, u, 0.76, w, 0.245, 0.03, 0.823);
      for (const sign of [-1, 1])
        box(junk, 0xb18142, u + 0.55 * sign, 0.89, w, 0.37, 0.033, 0.8).rotation.z = 0.46 * sign;
    } else {
      cyl(junk, n === 3 ? 0xd4b99a : steel, u, 0.125, w, 0.111, 0.36).rotation.z = 1.49;
    }
    box(junk, 0xf1e7cb, u + 0.62, 0.047, w + 0.34, 0.38, 0.042, 0.27).rotation.y = a;
  }
  for (let n = 0; n < 3; n++)
    box(junk, 0x875630, dir * 1.93, 0.112 + n * 0.105, 1.43, 1.8, 0.105, 0.24).rotation.y = 0.49 * n;
  bake(junk);
  return { g, tree, junk };
}
function create(world, v) {
  const root = group(world, v.x, 0, v.z);
  const patches = [0, 1, 2, 3].map((i) => patch(root, i, v.id));
  return { root, patches };
}
export function drawOvergrowth(world, sim) {
  for (const v of venues) {
    const s = sim.p.shops[v.id];
    if (s && !clearing(s)) {
      if (lots[v.id]) lots[v.id].root.visible = false;
      continue;
    }
    const { root, patches } = (lots[v.id] ??= create(world, v));
    root.visible = true;
    const progress = s ? clearedFraction(sim, s) : 0;
    patches.forEach(({ g, tree, junk }, i) => {
      const r = Math.min(1, Math.max(0, ((i + 1) / 4 - progress) * 11));
      g.visible = r > 0;
      if (!r) return;
      junk.position.set(Math.sign(-debris[i][0]) * (1 - r) * 1.5, -(1 - r) * 0.59, 0);
      junk.scale.setScalar(r);
      tree.scale.setScalar(Math.min(1, r * 1.4));
      tree.rotation.z =
        (1 - r) * Math.sign(debris[i][0]) * 1.33 +
        0.047 * Math.sin(sim.time * 1.92 + v.id + i * 1.3) +
        0.013 * Math.sin(sim.time * 4 + i);
      tree.rotation.x = 0.026 * Math.cos(sim.time * 1.4 + i);
    });
  }
}
