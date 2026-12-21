import { T, box, cyl, oval, group, steel, cream, gold, wood, bake } from './engine.js';
import { works } from '../content/expansion.js';
import { siteFor } from '../content/opening.js';
import { remaining, clearedFraction, debris } from '../content/projects.js';
const sites = [];
const yellow = 0xf0a52e,
  rubber = 0x23353a;
function sweeper(root) {
  const vehicle = group(root);
  const frame = group(vehicle);
  box(frame, rubber, 0, 0.31, 0, 1.28, 0.31, 1.64);
  box(frame, yellow, 0, 0.62, -0.1, 1.32, 0.54, 1.53);
  box(frame, 0x28514f, 0, 0.99, -0.33, 1.16, 0.52, 0.82);
  box(frame, cream, 0, 1.28, -0.33, 1.3, 0.11, 1);
  box(frame, 0x579394, 0, 1, 0.1, 1, 0.37, 0.042);
  for (let side of [-1, 1]) {
    for (let z of [-0.5, 0.46]) {
      cyl(frame, rubber, side * 0.66, 0.294, z, 0.287, 0.18).rotation.z = 1.571;
      cyl(frame, steel, side * 0.761, 0.294, z, 0.136, 0.04).rotation.z = 1.571;
    }
    box(frame, cream, side * 0.42, 0.63, 0.695, 0.31, 0.15, 0.06);
  }
  bake(frame);
  const brushes = [-1, 1].map((sign) => {
    const brush = group(vehicle, 0.506 * sign, 0, 0.94);
    cyl(brush, 0x195751, 0, 0.163, 0, 0.514, 0.185, 0.75);
    cyl(brush, gold, 0, 0.297, 0, 0.334, 0.123);
    for (let n = 0; n < 6; n++)
      box(brush, 0x64c3b1, 0, 0.142, 0, 1.12, 0.12, 0.059).rotation.y = (n * Math.PI) / 6;
    return bake(brush);
  });
  const beacon = cyl(vehicle, 0xff5d24, 0, 1.446, -0.33, 0.136, 0.214);
  const patches = Array.from({ length: 4 }, (_, i) => {
    const patch = group(root);
    for (let j = 0; j < 16; j++) {
      const x = Math.sin(j * 41) * 0.89,
        z = Math.cos(j * 12) * 0.54;
      box(
        patch,
        [0xc29347, 0x966442, 0x647774, 0xaa926d][i],
        x,
        0.07 + j * 0.003,
        z,
        0.26,
        0.09,
        0.16,
      ).rotation.y = j * 4;
    }
    return bake(patch);
  });
  const dust = Array.from({ length: 9 }, () => oval(vehicle, 0xdeb471, 0, 0, 0, 0.11, 0.11));
  return (t, r, work) => {
    const k = Math.min(3, Math.floor(4 * r)),
      f = r * 4 - k,
      [x, z] = debris[k],
      [px, pz] = k ? debris[k - 1] : [0, 0];
    const dir = Math.sign(x);
    const fraction = Math.min(1, f / 0.77);
    const u = (k ? px - Math.sign(px) * 1.4 : 0) * (1 - fraction) + (x - dir * 2.63) * fraction;
    vehicle.position.set(
      u + dir * 1.4 * Math.max(0, (f - 0.77) / 0.23),
      0,
      pz + (z - pz) * fraction + 0.38 * Math.sin(4 * Math.PI * f),
    );
    vehicle.rotation.y = Math.atan2(x - px, (z - pz) * (1 - fraction));
    dust.forEach((o, j) => {
      const a = (j / 9 + t * 1.45) % 1;
      o.position.set(0.78 * Math.sin(j * 4), 0.16 + a * 0.55, 0.75 - a * 1.45);
      o.scale.setScalar(0.133 * (1 - a));
    });

    brushes[0].rotation.y = t * 10;
    brushes[1].rotation.y = -t * 10;
    beacon.visible = Math.sin(9 * t) > 0.05;
    patches.forEach((o, index) => {
      const point = siteFor({ key: 'clean', index, id: work.job.id }).pad;
      o.position.set(point.x - root.parent.position.x, 0, point.z - root.parent.position.z - 1.45);
      o.visible = index >= work.helped && r < 0.96;
    });
  };
}
function fitters(root) {
  const surface = group(root);
  for (const side of [-1, 1]) {
    for (let h of [0.24, 0.59]) box(surface, yellow, 0, h, side * 0.72, 2.16, 0.141, 0.078);
    for (let i = -3; i <= 3; i++)
      box(surface, rubber, i * 0.299, 0.59, side * 0.72, 0.146, 0.148, 0.089).rotation.z = -0.49;
    for (let x of [-1, 1]) cyl(surface, steel, x, 0.4, side * 0.72, 0.056, 0.82);
  }
  bake(surface);
  const stack = Array.from({ length: 6 }, (_, n) =>
    box(root, n % 2 ? wood : gold, 0, 0.13 + n * 0.176, 0, 1.76, 0.169, 1.18),
  );
  const hammer = group(root);
  cyl(hammer, wood, 0, 0.45, 0, 0.067, 0.94);
  box(hammer, steel, 0, 0.94, 0, 0.53, 0.24, 0.232);
  box(hammer, rubber, -0.26, 0.94, 0, 0.124, 0.28, 0.27);
  bake(hammer);
  const pipe = group(root);
  cyl(pipe, steel, 0, 0.25, 0, 0.074, 0.5);
  cyl(pipe, 0x2d9895, 0, 0.5, 0, 0.421, 0.102);
  box(pipe, cream, 0, 0.6, 0, 0.83, 0.09, 0.119);
  bake(pipe);
  const sparks = Array.from({ length: 7 }, () => oval(root, 0xffca51, 0, 0, 0, 0.067, 0.061));
  return (t, r, work) => {
    const key = work.job.key,
      plumbing = key === 'wash';
    const lift =
      key === 'table' ||
      key === 'restroom' ||
      ['pool', 'lodge', 'poolPlot', 'beach', 'terrace'].includes(key) ||
      key === 'style' ||
      work.job.step !== undefined ||
      ['kitchen', 'counter'].includes(key)
        ? 0
        : 1.13;
    const height = lift + 0.18 + 0.176 * Math.floor(r * 6);
    stack.forEach((o, n) => {
      o.visible = n < 1 + r * 6;
      o.position.y = lift + 0.112 + n * 0.176;
    });
    pipe.visible = plumbing;
    hammer.visible = !plumbing;
    pipe.position.y = height;
    pipe.rotation.y = t * 5.6;
    hammer.position.set(0.66, height + 0.158, 0);
    hammer.rotation.z = 0.86 + 0.55 * Math.sin(6.6 * t);
    sparks.forEach((o, i) => {
      const f = (t * 1.05 + i / 7) % 1;
      o.position.set(
        Math.cos(17 * i) * f * 0.8,
        height + f * (1 - f) * 2.6,
        Math.sin(17 * i) * f * 0.82,
      );
      o.scale.setScalar((1 - f) * 0.091);
    });
  };
}
function create(world) {
  const base = group(world),
    clear = group(base),
    build = group(base);
  return { base, clear, build, sweep: sweeper(clear), fit: fitters(build) };
}
export function drawWork(world, sim) {
  let count = 0;
  for (const [s, w] of sim.p.shops.flatMap((s) => works(s).map((w) => [s, w]))) {
    const fx = (sites[count] ??= create(world));
    count++;
    const { at } = siteFor(w.job),
      land = w.job.key === 'land';
    fx.base.visible = true;
    fx.base.position.set(at.x, 0, at.z);
    fx.clear.visible = land;
    fx.build.visible = !land;
    const t = sim.time + count,
      r = land ? clearedFraction(sim, s) : 1 - remaining(w, sim.now) / w.seconds;
    if (land) fx.sweep(t, r, w);
    else fx.fit(t, r, w);
  }
  for (; count < sites.length; count++) sites[count].base.visible = false;
}
