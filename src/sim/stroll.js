import { walkable } from './grid.js';
import { actor, startMotion, endMotion } from './navigation.js';
import { districts, cityScale, cityX, cityZ, onStreet } from '../content/districts.js';
import { stats } from '../content/engagement.js';

// Street-level exploration. This owner is separate from the simulation player,
// so staff routes and construction pads never depend on the third-person view.
const box = (x, z, w, d) => {
  const u = cityX(x),
    t = cityZ(z),
    a = (w * cityScale) / 2,
    b = (d * cityScale) / 2;
  return [u - a, t - b, u + a, t + b];
};
// Building footprints match art/districts.js.
export function obstacles(p) {
  const c = p.city,
    list = [];
  const homes = (x, z) => list.push(box(x, z - 2.06, 14.6, 5.2));
  const fountain = (x, z) => list.push(box(x, z, 5, 5));
  for (const i of [-2, -1, 0, 1, 2])
    for (const z of [64, 82]) {
      const x = i * 21;
      if (i === 0 && z === 82) {
        if (stats.ceos(p)) {
          // The office keeps the size of its people, in front of the tower.
          const real = (u, t, w, d) =>
            list.push(box(x + u / cityScale, z + 2.4 + t / cityScale, w / cityScale, d / cityScale));
          real(0, -5.2, 14.2, 0.6);
          for (const a of [-1, 1]) real(a * 6.9, 0, 0.5, 10.6);
          for (const u of [-4.6, -1.55, 1.55, 4.6])
            for (const t of u > 0 ? [-2] : [-2, 2.31]) real(u, t - 0.3, 2.6, 2);
          real(3.28, 2.85, 4.6, 3.4);
          list.push(box(x, z - 3.4, 15, 5.6));
        } else fountain(x, z);
      } else if (i === -1 && z === 82 && c.built >= 1) homes(x, z);
      else if (i === 1 && z === 82 && c.built >= 2) {
        list.push(box(x, z - 3, 14.6, 5.2));
        for (const u of [-6, -3.6, -1.2, 1.2, 3.6, 6]) list.push(box(x + u, z + 3.5, 1.96, 0.7));
      } else if (i === 0 && z === 64 && c.built >= 4) list.push(box(x, z + 0.6, 12.8, 9.8));
      else if (i === 1 && z === 64 && c.built >= 5) list.push(box(x, z + 0.5, 13, 9));
      else if (i === -1 && z === 64 && c.built >= 6) list.push(box(x, z, 16.4, 8.4));
      else if (Math.abs(i) === 2 && c.built >= (i < 0 ? 1 : 2) + (z === 64 ? 2 : 0)) homes(x, z);
      else fountain(x, z);
    }
  return list;
}
// The kitchen wall of each open café hides the owner, so the camera stays in
// front of it. The owner is stopped by the real fixtures instead.
const walls = (sim) =>
  (sim.shifts || [])
    .map(({ v }) => [v.x - 10.6, v.z - 9.4, v.x + 10.6, v.z - 7.6])
    .concat(obstacles(sim.p));
const inside = (b, x, z, r) => x > b[0] - r && z > b[1] - r && x < b[2] + r && z < b[3] + r;
export function strollable(sim, blocks, x, z) {
  if (z <= 41 && Math.abs(x + 51) < 13) return harbour(sim.p.city, x, z);
  if (z <= 40.3) return walkable(sim, x, z);
  // The high street has pavements on both sides, open along its whole length.
  if (z < 54) return Math.abs(x) < 74;
  if (Math.abs(x) > cityX(51) || z > cityZ(94)) return false;
  // The metro columns stand on the avenue.
  if (sim.p.city.built >= 5 && Math.abs(z - cityZ(91)) < 1.1 && Math.abs(((x + 104) % 16) - 8) > 7)
    return false;
  return !blocks.some((b) => inside(b, x, z, 0.38));
}
// The harbour road, its pavements and the quay beside the warehouses.
function harbour(c, x, z) {
  if (z > -6) return x > -57.5 && x < -46.5;
  if (c.built < 3 || z < -21.5 || x < -51 || x > -41) return false;
  return !(z < -11.5 && z > -16.5 && x > -49.6);
}
export const doorstep = (i) => {
  const d = districts[i];
  if (i === 2) return { x: -49, z: -8 };
  return i === 5 ? onStreet({ x: -10.5, z: 91 }) : { x: d.x, z: d.z + 7.6 * cityScale };
};
export function beginStroll(sim, from) {
  const start = from || onStreet({ x: 8.1, z: 82 });
  return Object.assign(actor(start, 'owner', 0), {
    angle: from ? (from.angle ?? 0) : Math.PI,
    blocks: obstacles(sim.p),
    walls: walls(sim),
  });
}
// Traffic waits behind a person on foot, and each queue holds its spacing.
// Without a walker the delays stay as they are and the cars keep their timetable.
export function yieldTraffic(cars, w, dt) {
  if (!w) return;
  const near = (c) => {
    const gap = c.dir * (w.x - c.x);
    // A car already alongside drives on. Stopping there would block the crossing.
    return gap > c.half + 0.5 && gap < c.half + 3.4 && Math.abs(w.z - c.z) < 1.9;
  };
  const held = new Set(cars.filter(near));
  // Pass the stop back along the lane, one car at a time.
  for (let more = held.size > 0; more; ) {
    more = false;
    for (const c of cars) {
      if (held.has(c)) continue;
      for (const o of held)
        if (o.z === c.z && o.dir === c.dir) {
          const gap = c.dir * (o.x - c.x);
          if (gap > 0 && gap < c.half + o.half + 0.9) {
            held.add(c);
            more = true;
            break;
          }
        }
    }
  }
  for (const c of held) c.delay += c.speed * dt;
  w.traffic = (w.traffic || []).concat(
    cars.map((c) => [c.x - c.half, c.z - 0.95, c.x + c.half, c.z + 0.95]),
  );
}
export function strollStep(sim, w, stick, dt) {
  w.blocks = w.stamp === sim.p.city.built ? w.blocks : obstacles(sim.p);
  if (w.stamp !== sim.p.city.built) w.walls = walls(sim);
  w.stamp = sim.p.city.built;
  startMotion(w);
  const speed = w.fast ? 9.6 : 4.8;
  const dx = stick[0] * speed * dt,
    dz = stick[1] * speed * dt;
  // A car may already touch the owner. Always let them step away from it.
  const cars = (w.traffic || []).filter((b) => !inside(b, w.x, w.z, 0.38));
  w.traffic = [];
  const free = (x, z) => strollable(sim, w.blocks, x, z) && !cars.some((b) => inside(b, x, z, 0.38));
  if (free(w.x + dx, w.z + dz)) {
    w.x += dx;
    w.z += dz;
  } else if (free(w.x + dx, w.z)) w.x += dx;
  else if (free(w.x, w.z + dz)) w.z += dz;
  endMotion(w, dt);
  w.nearby = -1;
  for (let i = 0; i < sim.p.city.leads.length; i++) {
    const d = doorstep(i);
    if (Math.hypot(d.x - w.x, d.z - w.z) < 3) w.nearby = i;
  }
}
// Keep the trailing camera in front of any building behind the owner.
export function clearDistance(blocks, x, z, angle, want) {
  for (let d = 0.5; d < want; d += 0.25)
    if (blocks.some((b) => inside(b, x + d * Math.sin(angle), z + d * Math.cos(angle), 0.25)))
      return Math.max(1.6, d - 0.4);
  return want;
}
