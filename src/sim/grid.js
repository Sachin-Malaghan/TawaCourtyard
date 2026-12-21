import { wcZ, works } from '../content/expansion.js';
import { clearing } from '../content/projects.js';
import { siteFor } from '../content/opening.js';
import { fixturesAt, seatAt, tableWidth } from '../content/layouts.js';
import { venues, originOf } from '../content/venues.js';
import { hasLead, dispatchOpen } from '../core/economy.js';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const gap = 0.71;
// Obstacles are expanded by the walker's radius. Staff can use the pass from either side.
export function fixtures(p, s) {
  const blocks = [];
  function rect(x, z, w, d) {
    blocks.push([x - w / 2 - 0.34, z - d / 2 - 0.34, x + w / 2 + 0.34, z + d / 2 + 0.34]);
  }
  if (s.kitchen) rect(0, -8.46, 17.9, 1.9);
  if (s.style > 1) for (const side of [-1, 1]) rect(side * 11.25, 0, 0.36, 18.4);
  for (const [x, z] of fixturesAt(s, 'kitchen')) rect(x, z, 3.55, 1.13);
  for (const [x, z] of fixturesAt(s, 'counter')) rect(x, z, 3.39, 1.13);
  if (s.wash) rect(-8, -2.85, 1.52, 1.24);
  if (s.counter) rect(8, -2.85, 1.5, 1.24);
  if (s.restroom) rect(-8.25, wcZ(s), 1.64, 1.58);
  if (hasLead(p, s) || s.counter) rect(-8, -6.8, 2, 3.6);
  if (dispatchOpen(p, s)) rect(8, -6.8, 1.62, 2);
  s.tables.forEach((rank, i) => {
    if (!rank) return;
    const [x, z] = seatAt(venues[s.id], i);
    rect(x, z, tableWidth(venues[s.id], rank), 1.23);
    if (rank === 4) {
      for (const side of [-1, 1]) rect(x, z + side * 0.9, 2.08, 0.66);
      return;
    }
    rect(x, z - 0.9, rank >= 3 ? rank * 0.79 : rank === 2 ? 1.55 : 1.32, 0.72);
  });
  for (const { job } of works(s)) {
    if (!['kitchen', 'counter', 'table', 'wash'].includes(job.key)) continue;
    const v = venues[s.id],
      at = siteFor(job).at;
    rect(at.x - v.x, at.z - v.z, job.key === 'table' ? 1.8 : job.key === 'wash' ? 1.52 : 3.5, 1.22);
  }
  return blocks;
}
export function clearFloor(shop, x, z) {
  for (const b of shop.blocks) if (x > b[0] && z > b[1] && x < b[2] && z < b[3]) return false;
  return true;
}
// The owner can stroll along finished piers and jetties.
function overWater(s, x, z) {
  if (s.pier && Math.abs(x - 11.8) < 0.85 && z > -33) return true;
  if (s.boats && Math.abs(x + 14.5) < 0.7 && z > -27) return true;
  if (s.floating && x > 4 && x < 11.8 && Math.abs(z + 28) < 0.7) return true;
  return !!s.lighthouse && x > 11.8 && x < 20.4 && Math.abs(z + 31.5) < 0.7;
}
export function walkable(sim, x, z) {
  if (Math.abs(x) > 38.45 || z > 40.3) return false;
  if (z < -8) {
    const s = sim.p.shops[0];
    if (!s?.beach || x < -34.5) return false;
    if (z < -19.6) return overWater(s, x, z);
    if (s.kiosk && x > 33 && z < -14.6) return false;
    if (s.pool && x < -20.5 && x > -29.5 && z < -12 && z > -18) return false;
    if (s.lodge && x > 15 && x < 31 && z < -13.3) return false;
    if (s.terrace && Math.abs(x) < 10.4) {
      // Only the fence, tables and loungers are solid. The sand between is open.
      if (Math.abs(z + 12.72) < 0.35 && Math.abs(x) > 1.6) return false;
      const u = Math.abs(Math.abs(Math.abs(x) - 6) - 3);
      if (u < 1.6 && z > -15.7 && z < -13.5) return false;
      if (u < 1.6 && z < -17.1) return false;
    }
    return true;
  }
  const v = originOf(x, z);
  if (!v) return true;
  const shop = sim.shifts[v.id];
  return !!shop && !clearing(shop.s) && clearFloor(shop, x - v.x, z - v.z);
}
// Breadth-first search runs on demand. Workers search only their own plot.
// The path is compacted into straight segments, keeping dynamic reservations separate.
const dirs = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];
export function makeGrid(test, left, top, w, h) {
  const cells = new Uint8Array(w * h);
  const coord = (i) => ({ x: left + (i % w) * 0.5, z: top + Math.floor(i / w) * 0.5 });
  const index = (a) => Math.round((a.x - left) * 2) + w * Math.round((a.z - top) * 2);
  for (let i = 0; i < cells.length; i++) {
    const p = coord(i);
    if (i % w > 0 && i % w < w - 1 && i >= w && i < cells.length - w && test(p.x, p.z)) cells[i] = 1;
  }
  const queue = new Int32Array(w * h),
    parent = new Int32Array(w * h);
  function closest(a) {
    let id = index(a);
    if (cells[id] && distance(a, coord(id)) <= 0.36) return id;
    let best = Infinity;
    for (let i = 0; i < cells.length; i++)
      if (cells[i]) {
        const r = distance(a, coord(i));
        if (r < best) {
          best = r;
          id = i;
        }
      }
    return id;
  }
  function find(a, b, others = []) {
    let start = closest(a),
      end = closest(b);
    if (start === end) return [coord(start)];
    parent.fill(-1);
    for (const o of others)
      if (o !== a) {
        const mid = index(o);
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            let k = mid + i * w + j;
            if (cells[k] && distance(o, coord(k)) < gap + 0.085) parent[k] = -2;
          }
      }
    parent[start] = start;
    queue[0] = start;
    let last = 1,
      nearest = start,
      d = Infinity;
    for (let t = 0; t < last; t++) {
      let i = queue[t];
      const delta = ((i % w) - (end % w)) ** 2 + (Math.floor(i / w) - Math.floor(end / w)) ** 2;
      if (delta < d) {
        nearest = i;
        d = delta;
      }
      if (i === end) break;
      for (const [dx, dz] of dirs) {
        const j = i + dx + dz * w;
        if (!cells[j] || parent[j] !== -1) continue;
        if (
          dx &&
          dz &&
          (!cells[i + dx] || !cells[i + dz * w] || parent[i + dx] === -2 || parent[i + dz * w] === -2)
        )
          continue;
        parent[j] = i;
        queue[last++] = j;
      }
    }
    const out = [];
    for (let i = nearest, step = 0; i !== start; i = parent[i]) {
      if (i - parent[i] !== step) out.push(coord(i));
      step = i - parent[i];
    }
    return out.reverse();
  }
  return { find, closest: (a) => coord(closest(a)) };
}
export function resetGrid(sim) {
  for (const sh of sim.shifts) {
    const v = sh.v;
    sh.blocks = fixtures(sim.p, sh.s);
    sh.grid = makeGrid((x, z) => clearFloor(sh, x - v.x, z - v.z), v.x - 9.5, v.z - 9.5, 39, 39);
    for (const w of sh.workers) w.path = null;
  }
  sim.grid = makeGrid((x, z) => walkable(sim, x, z), -39.5, -34.5, 159, 152);
  sim.player.path = null;
}
