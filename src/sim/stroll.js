import { walkable } from './grid.js';
import { actor, startMotion, endMotion } from './navigation.js';
import { districts } from '../content/districts.js';
import { stats } from '../content/engagement.js';

// Street-level exploration. This owner is separate from the simulation player,
// so staff routes and construction pads never depend on the third-person view.
const box = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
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
          list.push(box(x, z - 5.2, 14.2, 0.6));
          for (const a of [-1, 1]) list.push(box(x + a * 6.9, z, 0.5, 10.6));
          for (const u of [-4.6, -1.55, 1.55, 4.6])
            for (const t of u > 0 ? [-2] : [-2, 2.31]) list.push(box(x + u, z + t - 0.3, 2.6, 2));
          list.push(box(x + 3.28, z + 2.85, 4.6, 3.4));
        } else fountain(x, z);
      } else if (i === -1 && z === 82 && c.built >= 1) homes(x, z);
      else if (i === 1 && z === 82 && c.built >= 2) {
        list.push(box(x, z - 3, 14.6, 5.2));
        for (const u of [-5, 0, 5]) list.push(box(x + u, z + 3.4, 3.7, 1.5));
      } else if (i === 0 && z === 64 && c.built >= 4) list.push(box(x, z + 0.6, 12.8, 9.8));
      else if (i === 1 && z === 64 && c.built >= 5) list.push(box(x, z + 0.5, 13, 9));
      else if (i === -1 && z === 64 && c.built >= 6) list.push(box(x, z, 16.4, 8.4));
      else if (Math.abs(i) === 2 && c.built >= (i < 0 ? 1 : 2) + (z === 64 ? 2 : 0)) homes(x, z);
      else fountain(x, z);
    }
  return list;
}
const inside = (b, x, z, r) => x > b[0] - r && z > b[1] - r && x < b[2] + r && z < b[3] + r;
export function strollable(sim, blocks, x, z) {
  if (z <= 40.3) return walkable(sim, x, z);
  if (Math.abs(x) > 51 || z > 94) return false;
  // The metro columns stand on the avenue.
  if (sim.p.city.built >= 5 && Math.abs(z - 91) < 0.7 && Math.abs(((x + 52) % 8) - 4) > 3.3)
    return false;
  return !blocks.some((b) => inside(b, x, z, 0.38));
}
export const doorstep = (i) => {
  const d = districts[i];
  return i === 2 ? { x: -47, z: 73 } : i === 5 ? { x: -10.5, z: 91 } : { x: d.x, z: d.z + 7.6 };
};
export function beginStroll(sim) {
  const start = { x: 7.9, z: 79 };
  return Object.assign(actor(start, 'owner', 0), { angle: Math.PI, blocks: obstacles(sim.p) });
}
// Traffic waits behind a person on foot, and each queue holds its spacing.
// Without a walker the delays stay as they are and the cars keep their timetable.
export function yieldTraffic(cars, w, dt) {
  if (!w) return;
  const near = (c) => {
    const gap = c.dir * (w.x - c.x);
    return gap > -1 && gap < c.half + 2.6 && Math.abs(w.z - c.z) < 1.9;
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
  w.stamp = sim.p.city.built;
  startMotion(w);
  const speed = w.fast ? 7.8 : 4.4;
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
    if (Math.hypot(d.x - w.x, d.z - w.z) < 2.1) w.nearby = i;
  }
}
// Keep the trailing camera in front of any building behind the owner.
export function clearDistance(blocks, x, z, angle, want) {
  for (let d = 0.5; d < want; d += 0.25)
    if (blocks.some((b) => inside(b, x + d * Math.sin(angle), z + d * Math.cos(angle), 0.25)))
      return Math.max(1.6, d - 0.4);
  return want;
}
