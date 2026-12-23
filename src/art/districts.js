import { T, box, bake, group, cyl, oval, dispose, sign } from './engine.js';
import { white, headquarters } from './urban.js';
import { buildPort } from './port.js';
import { building } from './buildings.js';
import { drawSet, setBlock } from './cityset.js';
import { nearView } from './street.js';
import { metro, terminal } from './transit.js';
import { rickshawIndex, vehicle } from './vehicles.js';
import { cafeCount, districts } from '../content/districts.js';
import {
  airport,
  blocks,
  centre,
  grounds,
  highRoad,
  metroLine,
  outline,
  placeBuilt,
  placeKeys,
  places,
  placeMissing,
  routes,
  track,
} from '../content/town.js';
import { visuals, interfaceState as ui } from '../core/session.js';
import { person, stature } from './people.js';
import { toVisit } from '../core/engagement.js';
import { doorstep, yieldTraffic } from '../sim/stroll.js';
import { draw, fountain, ground, guest, pad, people, streets, vacant, water, works } from './town.js';
const road = 0x394559;
// The harbour road joins the port to the high street at the size of both.
function harbourRoad(p) {
  box(p, road, -52, -0.16, 17.8, 7, 0.26, 49.6);
  for (let j = -2; j <= 16; j++) box(p, white, -52, -0.01, j * 2.55, 0.113, 0.022, 1.18);
  for (const side of [-1, 1]) box(p, 0xbcc5bd, -52 + side * 4.9, -0.1, 21.5, 2.8, 0.24, 36);
}
// Glass towers rise from a shared entrance hall.
function hall(g, key, title) {
  for (const [n, spec] of grounds[key].buildings.entries()) building(g, spec, { n });
  const [x, z, w, d] = grounds[key].buildings[0],
    front = z + d / 2;
  for (let j = -5; j <= 5; j++) cyl(g, white, x + j * (w / 11.5), 3.4, front + 1.8, 0.45, 6.8);
  box(g, white, x, 7.1, front + 1.4, w + 1, 0.8, 3.6);
  sign(g, title, x, 8.6, front + 2, 14, 2.6);
}
const landmarks = {
  bank: (g) => hall(g, 'bank', 'CITY BANK'),
  rail: (g) => hall(g, 'rail', 'SKYLINE RAIL'),
};
// What stands on a block now: a district, a place, a building site or a meadow.
function occupant(p, key) {
  const c = p.city,
    i = districts.findIndex((d) => d.ground === key);
  if (key === 'office') return cafeCount(p) ? 'open' : 'empty';
  if (i >= 0) return c.built > i ? 'open' : c.built === i ? 'sale' : 'empty';
  if (placeBuilt(c, key)) return 'open';
  if (c.site?.key === key) return 'works';
  return placeMissing(c, key).length ? 'empty' : 'sale';
}
// Each block is its own model. Building one never touches the others, and
// blocks outside the view cost nothing.
function drawBlock(p, b, key, state) {
  const g = group(town, b.x, 0, b.z),
    flat = group(g, -b.x, 0, -b.z),
    open = state === 'open';
  const free = pad(flat, b, open ? (ground[key] ?? 0xebebe6) : 0x8bdc4f);
  if (open) (landmarks[key] || draw[key])(g);
  else if (state === 'works') works(g);
  else
    vacant(
      g,
      state === 'sale' && (places[key]?.title || districts.find((d) => d.ground === key)?.title),
    );
  // Buildings and trees are shared copies, placed in world metres.
  const local = (g.userData.trees || []).map(([x, z, n, size]) => [b.x + x, b.z + z, n, size]);
  setBlock(
    key,
    open ? (grounds[key].lots || []).map((l) => ({ ...l, x: b.x + l.x, z: b.z + l.z })) : [],
    [...local, ...(flat.userData.trees || [])],
  );
  bake(g);
  free();
  const extra = group(g);
  if (open && key === 'office') {
    const [x, z] = grounds.office.office;
    headquarters(group(extra, x, 0.02, z), cafeCount(p));
  }
  if (open) people[key]?.forEach((at, i) => guest(extra, at, i));
  still(extra);
  freeze(g);
  return { g, extra, b };
}
// People who sit or stand still become one model for the whole block.
function still(extra) {
  const hidden = [];
  extra.traverse((o) => o.visible || hidden.push(o));
  for (const o of hidden) o.removeFromParent();
  bake(extra);
}
// Nothing in a finished block moves, so its positions are worked out once.
function freeze(g) {
  g.updateMatrixWorld(true);
  g.traverse((o) => (o.matrixAutoUpdate = false));
}
// Trees close the view beyond the ring road.
function belt() {
  const list = [];
  const add = (x, z, i) =>
    list.push([x + ((i * 37) % 7) - 3, z + ((i * 23) % 7) - 3, i, 1 + (i % 4) * 0.12]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 72; i++) add(s * (166 + (i % 3) * 11), 54 + i * 3.1, i);
    for (let i = 0; i < 30; i++) add(s * (88 + (i % 10) * 8), 279 + Math.floor(i / 10) * 11, i);
    for (let i = 0; i < 27; i++) add(s * (74 + (i % 9) * 9.6), 6 + Math.floor(i / 9) * 13, i);
  }
  return list;
}
const keyed = blocks.map((b) => [
  b,
  Object.keys(grounds).find((k) => grounds[k].x === b.x && grounds[k].z === b.z),
]);
const near = (x, z, far) =>
  Math.hypot(x - visuals.cameraTarget.x, z - visuals.cameraTarget.y) <
  (ui.mode === 'walk' ? far : visuals.radius * 1.3 + 10);
let town, movers, transit, port, rings;
const lots = new Map();
function setup(world) {
  town = group(world);
  const plain = group(town);
  streets(plain);
  // Hills close the horizon beyond the ring road.
  for (let i = 0; i < 26; i++) {
    const a = (i / 25) * Math.PI * 1.2 - Math.PI * 0.1,
      r = 300 + (i % 3) * 22;
    oval(
      plain,
      i % 2 ? 0x6ea85b : 0x7cb06a,
      Math.cos(a) * r,
      -5,
      150 + Math.sin(a) * r,
      52,
      24 + (i % 5) * 7,
      40,
    );
  }
  harbourRoad(plain);
  bake(plain);
  freeze(plain);
  setBlock('belt', [], belt());
  const splash = water(town);
  movers = [
    ride(town),
    ...walkers(town),
    ...cars(town),
    (t, dt, c) => splash(t, placeBuilt(c, 'fountain') && near(centre.x, centre.z, 80)),
  ];
}
// The rickshaw the owner rides in. It waits out of sight between trips.
function ride(root) {
  const { g, axles, radius, detail } = vehicle(root, rickshawIndex);
  detail(true);
  return () => {
    const w = ui.walker,
      r = ui.mode === 'walk' && w?.ride;
    g.visible = !!r;
    if (!r) return;
    g.position.set(w.x, -0.075, w.z);
    g.rotation.y = Math.atan2(-r.hz, r.hx);
    for (const a of axles) a.rotation.z = -r.s / radius;
  };
}
function walkers(root) {
  // Residents stroll around their block. Paths stay on the pavement.
  const paths = blocks.map((b) => track(outline(b, 2.7)));
  paths.push(
    track(
      Array.from({ length: 28 }, (_, i) => {
        const a = (i * Math.PI) / 14;
        return [9.8 * Math.cos(a), centre.z + 9.8 * Math.sin(a)];
      }),
    ),
  );
  return Array.from({ length: 36 }, (_, j) => {
    const g = person(root, j + 2),
      path = paths[(j * 5 + (j > 12 ? 2 : 0)) % paths.length],
      dir = j % 2 ? 1 : -1,
      start = j * 17.3;
    g.scale.setScalar(stature(j));
    return (t, dt) => {
      const at = path.at(start + dir * t * 1.4);
      g.visible = visuals.radius < 60 && near(at.x, at.z, 62);
      if (!g.visible) return;
      g.position.set(at.x, 0, at.z);
      g.rotation.y = Math.atan2(dir * at.hx, dir * at.hz);
      g.gait = 0.86;
      g.phase = (t * 1.4 * 2 * Math.PI) / 1.52 + j;
      g.pose(dt, false);
    };
  });
}
function cars(root) {
  const list = [];
  const steps = Array.from({ length: 27 }, (_, j) => {
    const { g, axles, radius, half, detail } = vehicle(root, j),
      route = j % 3,
      lap = routes[route].length,
      speed = 7.4,
      start = (Math.floor(j / 3) * lap) / 9 + route * 9;
    const car = { route, lap, speed, delay: 0, half, s: 0, x: 0, z: 0 };
    list.push(car);
    return (t) => {
      const run = t * speed - car.delay;
      car.s = (((run + start) % lap) + lap) % lap;
      Object.assign(car, routes[route].at(car.s));
      g.visible = near(car.x, car.z, 130);
      if (!g.visible) return;
      g.position.set(car.x, -0.075, car.z);
      g.rotation.y = Math.atan2(-car.hz, car.hx);
      detail(nearView(car.x, car.z));
      for (const a of axles) a.rotation.z = -run / radius;
    };
  });
  steps.push((t, dt) => yieldTraffic(list, ui.mode === 'walk' && ui.walker, dt));
  return steps;
}
function drawTransit(p) {
  const n = Number(p.city.built >= 5) + Number(p.city.built >= 6);
  if (n === transit?.n) return;
  if (transit) dispose(transit.root);
  const root = group(town),
    fixed = group(root),
    live = group(root),
    steps = [];
  const at = (parent, x, z) => {
    const g = group(parent, x, 0, z);
    g.scale.setScalar(2);
    return g;
  };
  const line = metroLine.z - 182,
    south = airport.z - 210;
  if (n > 0) steps.push(metro(at(fixed, metroLine.x, line), at(live, metroLine.x, line)));
  if (n > 1) steps.push(terminal(at(fixed, 0, south), at(live, 0, south)));
  setBlock(
    'south',
    [],
    n > 1 ? [] : Array.from({ length: 18 }, (_, i) => [-77 + i * 9, 276 + ((i * 7) % 5) * 6, i]),
  );
  bake(fixed);
  transit = { n, root, steps };
}
// One block is rebuilt per frame, so opening a place never stops the game.
function drawBlocks(p) {
  let budget = 1;
  const update = (key, stamp, make) => {
    const old = lots.get(key);
    if (old?.stamp === stamp || !budget) return;
    budget--;
    if (old) dispose(old.g);
    lots.set(key, Object.assign(make(), { stamp }));
  };
  const c = p.city,
    square = placeBuilt(c, 'fountain') ? 'open' : c.site?.key === 'fountain' ? 'works' : 'sale';
  update('fountain', square, () => {
    const g = group(town, centre.x, 0, centre.z);
    fountain(g, square);
    setBlock(
      'fountain',
      [],
      (g.userData.trees || []).map(([x, z, n, size]) => [centre.x + x, centre.z + z, n, size]),
    );
    bake(g);
    freeze(g);
    return { g, b: centre };
  });
  for (const [b, key] of keyed) {
    const state = occupant(p, key),
      stamp = state + (key === 'office' ? Math.min(6, cafeCount(p)) : '');
    update(key, stamp, () => drawBlock(p, b, key, state));
  }
  // Guests are only specks when the whole town is in view.
  const small = ui.mode !== 'walk' && visuals.radius > 150;
  for (const [key, { extra, b }] of lots)
    if (extra) extra.visible = near(b.x, b.z, 75) && (!small || key === 'office');
}
function visits(world, p, t) {
  if (!rings) {
    rings = new Map();
    const shape = new T.RingGeometry(1.5, 2, 36),
      paint = new T.MeshBasicMaterial({ color: 0xffc628, side: T.DoubleSide });
    for (const id of [...districts.keys(), ...placeKeys]) {
      const m = new T.Mesh(shape, paint),
        at = doorstep(id);
      m.rotation.x = -Math.PI / 2;
      m.position.set(at.x, 0.09, at.z);
      world.add(m);
      rings.set(id, m);
    }
  }
  const left = ui.mode === 'walk' ? toVisit(p) : [];
  for (const [id, m] of rings) {
    m.visible = left.includes(id);
    if (m.visible) m.scale.setScalar(1 + 0.12 * Math.sin(t * 4));
  }
}
export function drawCity(world, sim, dt) {
  const p = sim.p,
    c = p.city;
  if (!town) setup(world);
  const { x, y: z } = visuals.cameraTarget;
  // The low street camera looks along the ground, far past its target.
  const range = ui.mode === 'walk' ? 400 : visuals.radius * 1.35;
  visits(world, p, sim.time);
  town.visible = z + range > highRoad.z || x - range < -46;
  if (town.visible) {
    drawBlocks(p);
    drawTransit(p);
    drawSet(town);
    for (const step of movers) step(sim.time, dt, c);
    for (const step of transit.steps) step(sim.time, dt);
  }
  if (c.built >= 3 && !port) port = buildPort(world);
  if (port) {
    port.root.visible = c.built >= 3 && x - range < -37 && z - range < -5;
    if (port.root.visible) port.step(sim.time, dt, c);
  }
}
