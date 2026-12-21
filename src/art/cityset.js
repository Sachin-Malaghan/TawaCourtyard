import { T, bake, camera } from './engine.js';
import { drawKind, farTree, greens, realTree, tones } from './buildings.js';
import { pool } from './pool.js';
import { quality } from './quality.js';
import { visuals, interfaceState as ui } from '../core/session.js';
import { kinds } from '../content/buildings.js';

// Every building and tree of the town is a copy of a shared model. Blocks hand
// in their lists here. Each copy uses the detail level its distance needs, and
// only the lists that changed are sent to the graphics chip again.
const names = Object.keys(kinds),
  sources = new Map(),
  place = new T.Object3D(),
  last = new T.Vector3(1e6, 0, 0);
let houses, trees, pools, changed, mode;
function matrixAt(x, z, turn, size) {
  place.position.set(x, 0, z);
  place.rotation.y = turn;
  place.scale.setScalar(size);
  place.updateMatrix();
  return place.matrix.clone();
}
// "lots" and "plants" are in world metres.
export function setBlock(key, lots = [], plants = []) {
  sources.set(key, {
    houses: lots.map(({ kind, x, z, turn, colour }) => ({
      x,
      z,
      y: kinds[kind].floors * 1.6,
      kind: names.indexOf(kind),
      colour: new T.Color(tones[kinds[kind].wall][colour % tones[kinds[kind].wall].length]),
      at: matrixAt(x, z, (turn * Math.PI) / 2, 1),
      level: -1,
    })),
    trees: plants.map(([x, z, n = 0, size = 1]) => {
      const k = Math.abs(Math.round(n));
      return {
        x,
        z,
        y: 4,
        kind: k % 4,
        colour: new T.Color(greens[k % 4]),
        at: matrixAt(x, z, k * 1.7, size * (0.92 + ((k * 3) % 5) * 0.06)),
        level: -1,
      };
    }),
  });
  changed = true;
}
function setup(world) {
  const make = (draw, max, options) => {
    const g = new T.Group();
    draw(g);
    return pool(world, bake(g), max, options);
  };
  houses = names.map((name) =>
    [0, 1, 2].map((level) => make((g) => drawKind(g, name, level), 60, { shadows: level < 2 })),
  );
  trees = [0, 1, 2, 3].map((k) => [
    make((g) => realTree(g, 0, 0, k), 260, { shadows: true }),
    make((g) => farTree(g), 500, { shadows: true, tinted: true }),
  ]);
  pools = { houses, trees };
}
export function drawSet(world) {
  if (!pools) setup(world);
  const street = ui.mode === 'walk',
    eye = camera.position;
  if (mode !== street) {
    mode = street;
    changed = true;
    // From the street only what stands close by reaches the shadow map.
    for (const list of houses) list[1].shadows(!street);
    for (const list of trees) list[1].shadows(!street);
  }
  if (!changed && eye.distanceTo(last) < 3) return;
  last.copy(eye);
  const strong = quality().shadows,
    near = street ? (strong ? 62 : 40) : 120,
    leafy = street ? (strong ? 46 : 28) : 100,
    dirty = new Set();
  // A copy keeps its level a little longer than needed, so it never flickers.
  const pick = (o, ends) => {
    const d = Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z);
    let level = 0;
    while (level < ends.length && d > ends[level] + (o.level > level ? -3 : 3)) level++;
    return level;
  };
  for (const [type, ends] of [
    ['houses', [near, visuals.radius > 150 ? 420 : 250]],
    ['trees', [leafy]],
  ]) {
    if (changed) for (const list of pools[type]) for (const p of list) dirty.add(p);
    for (const source of sources.values())
      for (const o of source[type]) {
        const level = pick(o, ends);
        if (level === o.level) continue;
        if (o.level >= 0) dirty.add(pools[type][o.kind][o.level]);
        dirty.add(pools[type][o.kind][level]);
        o.level = level;
      }
  }
  if (!dirty.size) return;
  for (const type of ['houses', 'trees'])
    for (const source of sources.values())
      for (const o of source[type]) {
        const p = pools[type][o.kind][o.level];
        if (dirty.has(p)) p.add(o.at, o.colour);
      }
  for (const p of dirty) p.flush();
  changed = false;
}
