import { walkable, distance, gap } from './grid.js';

export function actor(point, kind, id) {
  return { ...point, kind, id, angle: 0, gait: 0, phase: 0, load: 0, blocked: 0, task: 'Ready' };
}
export function face(o, a, dt) {
  let d = a - o.angle;
  o.angle += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 15));
}
export function startMotion(o) {
  o.lastX = o.x;
  o.lastZ = o.z;
}
export function endMotion(o, dt) {
  if (!(dt > 0)) return;
  const dx = o.x - o.lastX,
    dz = o.z - o.lastZ,
    d = Math.hypot(dx, dz);
  if (!Number.isFinite(o.gait)) o.gait = 0;
  o.gait += (Math.min(1, d / dt / 2.25) - o.gait) * (1 - Math.exp(-dt * 19));
  o.phase += d * ((2 * Math.PI) / 1.52);
  if (d > 0.001) face(o, Math.atan2(dx, dz), dt);
}
export function obstacle(group, o, x, z, margin = gap) {
  for (const a of group) if (o !== a && (a.x - x) ** 2 + (a.z - z) ** 2 < margin * margin) return a;
}
const angles = [0, 0.39, -0.39, 0.85, -0.85, 1.22, -1.22, 1.52, -1.52];
export function move(sim, o, dx, dz, others, slip = true) {
  for (const r of angles) {
    const u = o.x + dx * Math.cos(r) + dz * Math.sin(r),
      v = o.z + dz * Math.cos(r) - dx * Math.sin(r);
    if (walkable(sim, u, v) && !obstacle(others, o, u, v)) {
      o.x = u;
      o.z = v;
      return true;
    }
    if (!slip) break;
  }
  return false;
}
function clearLine(sim, a, b) {
  const n = Math.ceil(distance(a, b) / 0.1);
  for (let i = 1; i <= n; i++)
    if (!walkable(sim, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}
export function follow(sim, o, to, grid, others, speed, dt, range = 0.28) {
  if (o.yieldUntil > sim.time) return false;
  const d = distance(o, to);
  if (d < range) {
    o.path = null;
    return true;
  }
  const retry = (o.retry || 0) <= sim.time && (o.stall > 0.29 || !o.path?.length);
  if (o.to !== to || retry || !o.path) {
    o.to = to;
    o.path = grid.find(o, to, o.stall > 0.12 ? others : []);
    // From between two grid points, a direct first leg could clip a table corner.
    if (o.path.length && !clearLine(sim, o, o.path[0])) o.path.unshift(grid.closest(o));
    o.retry = sim.time + 0.46;
    o.stall = 0;
  }
  while (o.path.length && distance(o, o.path[0]) < 0.11) o.path.shift();
  const next = o.path[0] || to;
  let before = distance(o, next);
  const k = Math.min(1, (speed * dt) / Math.max(0.001, before));
  move(sim, o, (next.x - o.x) * k, (next.z - o.z) * k, others);
  if (before - distance(o, next) < speed * dt * 0.3) o.stall = (o.stall || 0) + dt;
  else o.stall = 0;
  return distance(o, to) < range;
}
// Guests get priority over the walking controls. A bystander steps to a free
// shoulder of the aisle instead of steering diners back into oncoming traffic.
function giveWay(sim, blocker, g, dx, dz, people, dt, depth = 0) {
  if (blocker.movedAt === sim.time || depth > 3) return;
  // If two guests have boxed a worker against a bench, reserve the closest
  // open shoulder rather than letting the worker keep pushing against them.
  if (g.blocked > 0.8 && blocker.kind === 'staff') {
    for (let r = 0.24; r < 2.6; r += 0.16)
      for (let i = 0; i < 24; i++) {
        const x = blocker.x + r * Math.cos((i * Math.PI) / 12),
          z = blocker.z + r * Math.sin((i * Math.PI) / 12);
        if (!walkable(sim, x, z) || obstacle(people, blocker, x, z, 0.79)) continue;
        if (Math.abs((x - g.x) * dz - (z - g.z) * dx) < 0.85) continue;
        Object.assign(blocker, { x, z, yieldUntil: sim.time + 0.62, path: null, movedAt: sim.time });
        return;
      }
  }
  const advancePoint = { x: blocker.x + dx * dt * 3.4, z: blocker.z + dz * dt * 3.4 };
  const ahead = obstacle(people, blocker, advancePoint.x, advancePoint.z);
  if (
    ahead &&
    ahead !== g &&
    ahead.kind !== 'guest' &&
    (ahead.x - blocker.x) * dx + (ahead.z - blocker.z) * dz > 0
  ) {
    giveWay(sim, ahead, blocker, dx, dz, people, dt, depth + 1);
  }
  const cross = (blocker.x - g.x) * dz - (blocker.z - g.z) * dx;
  const side = cross < 0 ? -1 : 1;
  const step = dt * 3.4;
  for (const sign of [side, -side]) {
    for (const advance of [0.45, 1.2, 2, 0, 12, 10000, -0.35, -0.75, -1.25, -3, -12]) {
      let f = step / Math.hypot(advance, 1);
      const x = blocker.x + f * (sign * dz + advance * dx),
        z = blocker.z + f * (-sign * dx + advance * dz);
      if (!walkable(sim, x, z) || obstacle(people, blocker, x, z)) continue;
      blocker.movedAt = sim.time;
      blocker.x = x;
      blocker.z = z;
      blocker.yieldUntil = sim.time + 0.38;
      blocker.path = null;
      return;
    }
  }
}
export function lane(sim, g, people, dt) {
  const a = g.path[0];
  if (!a) return true;
  const d = distance(a, g),
    len = Math.min(d, dt * (g.stage === 'leave' ? 2.95 : 2.57));
  if (d < 0.0001) {
    g.path.shift();
    return !g.path.length;
  }
  // No mix of tables and building work may lock a café for good. A diner who
  // has waited this long squeezes past other guests for a moment.
  if (g.blocked > 4 && g.stage !== 'queue') g.squeeze = sim.time + 1.3;
  if (g.squeeze > sim.time) people = people.filter((o) => o === g || o.kind !== 'guest');
  // Only one approach may enter the merge box at a time. Through traffic
  // owns the lane until its trailing edge clears the junction.
  if (g.stage === 'leave' && (g.path.length === 4 || g.path.length === 3)) {
    const joinsRow = g.path.length === 4;
    const stopAt = joinsRow ? 0.727 : 1.28;
    if (d >= stopAt && d - len < stopAt) {
      // Neighbours can stand up together when work starts at their table. The
      // one who came first goes first, or each would wait for the other.
      const after = (o) =>
        joinsRow &&
        o.stage === 'leave' &&
        o.path.length === 4 &&
        o.id > g.id &&
        Math.abs(o.path[0].z - a.z) < 0.01 &&
        distance(o, o.path[0]) >= stopAt;
      const conflict = people.some(
        (o) =>
          o !== g &&
          o.kind === 'guest' &&
          !after(o) &&
          (joinsRow
            ? Math.abs(o.z - a.z) < 0.75 && Math.abs(o.x - a.x) < 1.62
            : Math.abs(o.x - a.x) < 0.76 && Math.abs(o.z - a.z) < 1.85),
      );
      // Three and four-seat tables use aisles less than a step apart. Two
      // diners turning in from both at once would wait for each other forever.
      const twin =
        !joinsRow &&
        people.some((o) => {
          if (o === g || o.stage !== 'leave' || o.path.length !== 3) return false;
          const b = o.path[0],
            apart = Math.abs(b.z - a.z);
          return apart > 0.01 && apart < 1.85 && Math.abs(b.x - a.x) < 0.01 && distance(o, b) < stopAt;
        });
      if (conflict || twin) {
        g.blocked += dt;
        return false;
      }
    }
  }
  const dx = (a.x - g.x) / d,
    dz = (a.z - g.z) / d;
  const x = g.x + dx * len,
    z = g.z + dz * len;
  // Once a turning diner enters the box, reserve its merge point until
  // it has turned, even if another walker ahead slows the entire column.
  for (const other of people) {
    if (other === g || other.stage !== 'leave') continue;
    const n = other.path.length;
    if (n !== 3 && n !== 4) continue;
    const merge = other.path[0];
    if (distance(other, merge) >= (n === 4 ? 0.727 : 1.28)) continue;
    const crossing = n === 3 ? Math.abs(g.x - merge.x) < 0.01 : Math.abs(g.z - merge.z) < 0.01;
    if (crossing && distance({ x, z }, merge) < 0.8 && distance(g, merge) > distance({ x, z }, merge)) {
      g.blocked += dt;
      return false;
    }
  }
  // Keep the turning space free while another diner steps into a chair.
  // The extra clearance lets a worker move sideways between the two guests.
  if (
    dx < -0.99 &&
    people.some(
      (other) =>
        other.kind === 'guest' &&
        other.stage === 'arrive' &&
        other.path?.length === 1 &&
        other !== g &&
        other.x < g.x &&
        g.x - other.x < 2.06 &&
        Math.abs(other.z - g.z) < 0.94,
    )
  ) {
    g.blocked += dt;
    return false;
  }
  const block = obstacle(people, g, x, z);
  if (block) {
    if (block.kind !== 'guest') giveWay(sim, block, g, dx, dz, people, dt);
    g.blocked += dt;
    return false;
  }
  g.blocked = 0;
  g.x = x;
  g.z = z;
  if (d <= len + 0.00001) g.path.shift();
  return !g.path.length;
}
export function settle(sim) {
  const group = [];
  for (const sh of sim.shifts) group.push(...sh.guests);
  for (const o of [sim.player, ...sim.shifts.flatMap((sh) => sh.workers)]) {
    const near = o === sim.player ? [] : group;
    if (!walkable(sim, o.x, o.z) || obstacle(near, o, o.x, o.z)) {
      // Only construction or a newly hired worker can occupy a changed footprint.
      search: for (let n = 1; n < 22; n++)
        for (let i = 0; i < 18; i++) {
          let x = o.x + n * 0.25 * Math.sin(i * 0.35),
            z = o.z + n * 0.25 * Math.cos(i * 0.35);
          if (walkable(sim, x, z) && !obstacle(near, o, x, z)) {
            o.x = x;
            o.z = z;
            break search;
          }
        }
      o.path = null;
    }
    if (o !== sim.player) group.push(o);
  }
}
