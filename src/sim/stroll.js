import { walkable } from './grid.js';
import { actor, startMotion, endMotion } from './navigation.js';
import { districts } from '../content/districts.js';
import {
  centre,
  circus,
  grounds,
  limits,
  metroLine,
  placeBuilt,
  placeDoor,
  placeKeys,
  rideRoute,
  roofOf,
  solidsOf,
} from '../content/town.js';
import { stats } from '../content/engagement.js';

// Street-level exploration. This owner is separate from the simulation player,
// so staff routes and construction pads never depend on the third-person view.
// A wall is a box [x0, z0, x1, z1] or a circle [x, z, radius].
export function obstacles(p) {
  const c = p.city,
    list = [];
  if (stats.ceos(p)) {
    list.push(...solidsOf('office'));
    const at = grounds.office,
      [ox, oz] = at.office;
    const real = (u, t, w, d) => {
      const x = at.x + ox + u,
        z = at.z + oz + t;
      list.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    };
    real(0, -5.2, 14.2, 0.6);
    for (const a of [-1, 1]) real(a * 6.9, 0, 0.5, 10.6);
    for (const u of [-4.6, -1.55, 1.55, 4.6])
      for (const t of u > 0 ? [-2] : [-2, 2.31]) real(u, t - 0.3, 2.6, 2);
    real(3.28, 2.85, 4.6, 3.4);
  }
  districts.forEach((d, i) => d.ground && c.built > i && list.push(...solidsOf(d.ground)));
  for (const key of placeKeys)
    if (key !== 'fountain' && (placeBuilt(c, key) || c.site?.key === key)) list.push(...solidsOf(key));
  if (placeBuilt(c, 'fountain')) list.push([centre.x, centre.z, 6.3]);
  if (c.built >= 5) for (const x of metroLine.pillars) list.push([x, metroLine.z, 0.8]);
  return list;
}
// The kitchen wall of each open café hides the owner, so the camera stays in
// front of it. The owner is stopped by the real fixtures instead.
const walls = (sim) =>
  (sim.shifts || [])
    .map(({ v }) => [v.x - 10.6, v.z - 9.4, v.x + 10.6, v.z - 7.6])
    .concat(obstacles(sim.p));
const inside = (b, x, z, r) =>
  b.length === 3
    ? Math.hypot(b[0] - x, b[1] - z) < b[2] + r
    : x > b[0] - r && z > b[1] - r && x < b[2] + r && z < b[3] + r;
// Changes whenever a wall appears.
const wallStamp = (p) =>
  [p.city.built, Object.keys(p.city.places || {}), p.city.site?.key, stats.ceos(p)].join();
export function strollable(sim, blocks, x, z) {
  if (z <= 41 && Math.abs(x + 51) < 13) return harbour(sim.p.city, x, z);
  if (z <= 40.3) return walkable(sim, x, z);
  // From the high street on, every road, pavement, lawn and plaza is open.
  if (Math.abs(x) > limits.x || z > limits.bottom) return false;
  return z < limits.top || !blocks.some((b) => inside(b, x, z, 0.38));
}
// The harbour road, its pavements and the quay beside the warehouses.
function harbour(c, x, z) {
  if (z > -6) return x > -57.5 && x < -46.5;
  if (c.built < 3 || z < -21.5 || x < -51 || x > -41) return false;
  return !(z < -11.5 && z > -16.5 && x > -49.6);
}
// Where the owner stands to visit a district, by number, or a place, by key.
export const doorstep = (id) => {
  if (typeof id === 'string') return placeDoor(id);
  if (id === 2) return { x: -49, z: -8 };
  if (id === 5) return { x: -21, z: 267.6 };
  return placeDoor(districts[id].ground);
};
// Cafés on top of a building have a lift from their door.
export function rideLift(w) {
  if (w.roof) {
    Object.assign(w, doorstep(w.roof.key), { y: 0, roof: null, angle: 0 });
    return;
  }
  const r = roofOf(w.place);
  if (r)
    Object.assign(w, {
      roof: { key: w.place, ...r },
      x: r.x,
      z: r.z + 0.8,
      y: r.y,
      angle: Math.PI,
    });
}
export const roofTables = (r) =>
  [-1, 1].flatMap((side) =>
    [
      [r.w / 2 - 3, -r.d / 2 + 3],
      [r.w / 2 - 3, 0.6],
      [r.w / 2 - 7, -1.6],
      [r.w / 2 - 7, 3.2],
    ].map(([x, z]) => [side * x, z]),
  );
// The counter and the tables are the only solid things on a roof.
function onRoof(r, x, z) {
  const u = x - r.x,
    t = z - r.z;
  if (Math.abs(u) > r.w / 2 - 0.6 || t < 0.6 - r.d / 2 || t > r.d / 2 - 1.4) return false;
  if (Math.abs(u) < 3.4 && t < 3.2 - r.d / 2) return false;
  return !roofTables(r).some(([a, b]) => Math.hypot(a - u, b - t) < 1);
}
export function beginStroll(sim, from) {
  const start = from || { x: 0, z: centre.z + circus.island - 1.4 };
  return Object.assign(actor(start, 'owner', 0), {
    angle: from ? (from.angle ?? 0) : Math.PI,
    blocks: obstacles(sim.p),
    walls: walls(sim),
  });
}
// Traffic waits behind a person on foot, and each queue holds its spacing.
// Without a walker the delays stay as they are and the cars keep their timetable.
// Cars on a route also carry their heading and their distance along it.
const headings = (c) => [c.hx ?? c.dir, c.hz ?? 0];
function ahead(c, o) {
  if (c.route !== undefined) return c.route === o.route ? (o.s - c.s + c.lap) % c.lap : 0;
  return o.z === c.z && o.dir === c.dir ? c.dir * (o.x - c.x) : 0;
}
export function yieldTraffic(cars, w, dt) {
  if (!w) return;
  const near = (c) => {
    const [hx, hz] = headings(c),
      dx = w.x - c.x,
      dz = w.z - c.z,
      gap = dx * hx + dz * hz;
    // A car already alongside drives on. Stopping there would block the crossing.
    return gap > c.half + 0.5 && gap < c.half + 3.4 && Math.abs(dx * hz - dz * hx) < 1.9;
  };
  const held = new Set(w.roof ? [] : cars.filter(near));
  // Pass the stop back along the lane, one car at a time.
  for (let more = held.size > 0; more; ) {
    more = false;
    for (const c of cars) {
      if (held.has(c)) continue;
      for (const o of held) {
        const gap = ahead(c, o);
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
    cars.map((c) => {
      const [hx, hz] = headings(c).map(Math.abs),
        a = hx * c.half + hz * 0.95,
        b = hz * c.half + hx * 0.95;
      return [c.x - a, c.z - b, c.x + a, c.z + b];
    }),
  );
}
// Metres a second. A little brisker than real life, so walking never drags.
export const pace = { walk: 3, run: 7, ride: 15 };
// Where a ride sets the owner down. Rides stay on the town roads.
export const rideStops = {
  home: { x: 0, z: 41 },
  2: { x: -52, z: 40 },
};
const stopOf = (id) => rideStops[id] || doorstep(id);
export function beginRide(w, id) {
  if (w.roof) rideLift(w);
  const way = rideRoute(w, stopOf(id));
  if (!way) return false;
  w.ride = { id, way, s: 0, speed: 0, waited: 0 };
  rideTo(w, 0);
  return true;
}
function rideTo(w, s) {
  const { x, z, hx, hz } = w.ride.way.at(Math.min(s, w.ride.way.length - 0.01));
  Object.assign(w, { x, z, angle: Math.atan2(hx, hz) });
  Object.assign(w.ride, { s, hx, hz });
}
export function endRide(w) {
  if (!w.ride) return;
  const { x, z } = stopOf(w.ride.id);
  Object.assign(w, { x, z, angle: 0, gait: 0, ride: null });
}
function rideStep(w, dt) {
  const r = w.ride,
    left = r.way.length - r.s,
    ahead = r.way.at(Math.min(r.s + 6, r.way.length - 0.01)),
    // The driver waits behind a car, but not for ever.
    held = (w.traffic || []).some((b) => inside(b, ahead.x, ahead.z, 0.3)) && r.waited < 1.4;
  r.waited = held ? r.waited + dt : r.speed > 9 ? 0 : r.waited;
  const want = held ? 0 : Math.min(pace.ride, 3 + left * 0.7);
  r.speed += (want - r.speed) * (1 - Math.exp(-dt * (held ? 6 : 1.6)));
  w.traffic = [];
  if (r.s + r.speed * dt >= r.way.length - 0.3) endRide(w);
  else rideTo(w, r.s + r.speed * dt);
}
export function strollStep(sim, w, stick, dt) {
  const stamp = wallStamp(sim.p);
  if (w.stamp !== stamp) {
    w.blocks = obstacles(sim.p);
    w.walls = walls(sim);
    w.stamp = stamp;
  }
  w.nearby = -1;
  w.place = undefined;
  if (w.ride) return rideStep(w, dt);
  startMotion(w);
  const speed = w.fast ? pace.run : pace.walk;
  const dx = stick[0] * speed * dt,
    dz = stick[1] * speed * dt;
  // A car may already touch the owner. Always let them step away from it.
  const cars = (w.traffic || []).filter((b) => !inside(b, w.x, w.z, 0.38));
  w.traffic = [];
  const free = (x, z) =>
    w.roof
      ? onRoof(w.roof, x, z)
      : strollable(sim, w.blocks, x, z) && !cars.some((b) => inside(b, x, z, 0.38));
  if (free(w.x + dx, w.z + dz)) {
    w.x += dx;
    w.z += dz;
  } else if (free(w.x + dx, w.z)) w.x += dx;
  else if (free(w.x, w.z + dz)) w.z += dz;
  endMotion(w, dt);
  // The door in reach, if any. Plots still for sale count as well.
  w.nearby = -1;
  w.place = w.roof?.key;
  if (w.roof) return;
  const close = (id) => {
    const d = doorstep(id);
    return Math.hypot(d.x - w.x, d.z - w.z) < 3.6;
  };
  for (let i = 0; i < sim.p.city.leads.length; i++) if (close(i)) w.nearby = i;
  w.place = placeKeys.find(close);
}
// Keep the trailing camera in front of any building behind the owner.
export function clearDistance(blocks, x, z, angle, want) {
  for (let d = 0.5; d < want; d += 0.25)
    if (blocks.some((b) => inside(b, x + d * Math.sin(angle), z + d * Math.cos(angle), 0.25)))
      return Math.max(1.6, d - 0.4);
  return want;
}
