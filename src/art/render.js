import { drawCity } from './districts.js';
import { burner, flicker } from './burner.js';
import { canCook } from '../sim/batches.js';
import { setupBeach, drawBeach } from './shore.js';
import { restoring, refitting, works, wcSide } from '../content/expansion.js';
import { drawOvergrowth } from './overgrowth.js';
import { startCrowd, endCrowd, distant } from './crowd.js';
import { drawWork } from './work.js';
import { plotInProgress } from '../content/opening.js';
import { drawSite } from './sites.js';
import { drawUpgrade } from './upgrade.js';
import { cookHeight } from './stations.js';
import { loaf, jalebi } from './details.js';
import {
  T,
  group,
  renderer,
  scene,
  camera,
  sun,
  dispose,
  showFar,
  bake,
  box,
  cyl,
  oval,
  cream,
  gold,
  steel,
  wood,
  geo,
} from './engine.js';
import { runtime, visuals, interfaceState as ui } from '../core/session.js';
import { building, grounds } from './estate.js';
import { person, stature } from './people.js';
import { flushFleet } from './vehicles.js';
import { drawSky, setupSky } from './sky.js';
import { quality, simple } from './quality.js';
import { drawNightlife } from './nightlife.js';
import { setupTraffic, traffic, deliveryVan } from './street.js';
import { meal } from './kitchen.js';
import { level, hasLead, hasHR } from '../core/economy.js';
import { venues } from '../content/venues.js';

import { cookPosition, officePosition, plan, seatAt } from '../content/layouts.js';
const models = new Map(),
  plots = [],
  icons = [],
  panes = [];
const frustum = new T.Frustum(),
  check = new T.Sphere(new T.Vector3(), 2.3),
  matrix = new T.Matrix4();
function inView(x, z) {
  check.center.set(x, 1, z);
  return frustum.intersectsSphere(check);
}
function use(key, create, x, y, z) {
  let list = models.get(key);
  if (!list) {
    list = [];
    list.n = 0;
    models.set(key, list);
  }
  const o = (list[list.n] ??= create(visuals.world));
  list.n++;
  o.visible = true;
  o.position.set(x, y, z);
  return o;
}
function drawMeal(id, x, y, z) {
  use(
    'food' + id,
    (p) => {
      if (id < 0) {
        const g = group(p);
        cyl(g, cream, 0, 0.03, 0, 0.251, 0.051, 1.09);
        cyl(g, 0xa7632f, 0, 0.065, 0, 0.069, 0.011);
        return bake(g);
      }
      const v = venues[id];
      return bake(meal(p, v.food, v.style));
    },
    x,
    y,
    z,
  );
}
function character(kind, id, x, z, v, rank, angle) {
  const c =
    kind === 'guest'
      ? [0xbb4b39, 0x298881, 0xda9226, 0x544275, 0x54729c, 0xaa5864][id % 6]
      : kind === 'chef'
        ? v.ink
        : kind === 'manager'
          ? 0x213e53
          : kind === 'owner'
            ? 0xb64428
            : v.ink;
  const key = kind + '-' + (kind === 'guest' ? id % 12 : c + '-' + (id % 6)) + '-' + rank;
  const o = use(
    key,
    (p) =>
      person(
        p,
        id,
        kind === 'chef' || kind === 'owner',
        kind === 'guest' || kind === 'owner' || kind === 'chef' ? false : kind,
        c,
        rank,
      ),
    x,
    0,
    z,
  );
  o.rotation.y = angle;
  // Guests differ in height as people do. Everyone else keeps their uniform fit.
  o.scale.setScalar(kind === 'owner' ? 1.04 : kind === 'guest' ? stature(id) : 1);
  return o;
}
function walking(a, v, s, dt, load) {
  // The owner can stand on a roof, high above the usual check.
  if (!a.y && !inView(a.x, a.z)) return;
  if (simple() && a.kind !== 'owner')
    return distant(a.kind, a.id, a.x, a.z, a.angle, v, runtime.time, a, load.length);
  const o = character(
    a.kind,
    a.id,
    a.x,
    a.z,
    v,
    a.kind === 'guest'
      ? 1
      : a.kind === 'owner'
        ? 1 + Math.floor(runtime.progress.skill / 3)
        : Math.min(3, s.style + Math.floor(s.training / 2)),
    a.angle,
  );
  if (!o.pose) {
    o.position.y = a.sitting ? -0.18 : 0;
    return;
  }
  if (a.y) o.position.y = a.y;
  if (o.bound !== a) {
    o.bound = a;
    o.lower = a.sitting ? 1 : 0;
    o.hold = load.length ? 1 : 0;
    o.turn = undefined;
  }
  o.handoff = a.reach;
  o.phase = a.phase;
  o.gait = a.gait;
  o.sit(!!a.sitting);
  o.mealTime = a.received ?? 0;
  o.waiting = a.stage === 'wait';
  o.pose(dt, load.length);

  load.forEach((id, i) =>
    drawMeal(
      id,
      a.x + 0.506 * Math.sin(a.angle),
      o.trayY + i * (id < 0 ? 0.08 : 0.32),
      a.z + 0.506 * Math.cos(a.angle),
    ),
  );
}
function chef(sh, i, dt) {
  const { v, s } = sh,
    x = v.x + plan(v).kitchen[i][0],
    surfaceZ = v.z + plan(v).kitchen[i][1],
    { x: chefX, z } = cookPosition(v, i);
  if (!inView(x, z)) return;
  const active = canCook(s),
    cycle = (sh.production * 6.283) / s.cooks + runtime.time * 1.1 + i;
  const flip = active && (v.id === 0 || v.id === 2) ? Math.max(0, Math.sin(cycle * 2)) : 0;
  if (simple()) return distant('chef', i + 3, chefX, z, -0.19, v, runtime.time);
  const o = character('chef', i + 3, chefX, z, v, s.kitchen, -0.19 + 0.14 * Math.sin(cycle));
  if (!o.pose) return;
  o.pose(dt, false);
  o.cuisine(cycle, flip, Number(active));
  const h = cookHeight[v.id];
  if (!active) return;
  const pan = use(
    'pan' + v.id,
    (p) => {
      const g = group(p);
      if (v.id === 1 || v.id === 2 || v.id === 4)
        cyl(g, v.id === 2 ? 0xf3b25a : v.id === 1 ? 0xad5b28 : 0xb44313, 0, 0, 0, 0.334, 0.027);
      else if (v.id === 3) loaf(g, 0, 0.12, 0, 0.268);
      else if (v.id === 5) jalebi(g, 0, 0.05, 0, 0.317);
      else for (let j of [-1, 1]) oval(g, v.accent, j * 0.162, 0, 0, 0.145, 0.059, 0.147);
      return bake(g);
    },
    x - 0.61,
    h + flip * 0.38,
    surfaceZ,
  );
  pan.rotation.x = flip * Math.PI;
  const end = new T.Vector3(x - 0.61 + Math.cos(cycle) * 0.193, h + flip * 0.23, surfaceZ - 0.082);
  const grip = o.grip(),
    axis = end.sub(grip);
  const tool = use(
    'turner' + v.id,
    (p) => {
      const g = group(p);
      cyl(g, wood, 0, 0.15, 0, 0.044, 0.35);
      cyl(g, steel, 0, 0.62, 0, 0.022, 0.61);
      if (v.id === 1 || v.id === 4) oval(g, steel, 0, 0.917, 0, 0.095, 0.114, 0.079);
      else if (v.id === 5) cyl(g, cream, 0, 0.746, 0, 0.153, 0.318, 0.19);
      else box(g, v.id === 3 ? wood : steel, 0, 0.917, 0, 0.194, 0.152, 0.05);
      return bake(g);
    },
    grip.x,
    grip.y,
    grip.z,
  );
  tool.scale.y = axis.length();
  tool.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  flicker(use('burner', burner, x - 0.61, h - 0.053, surfaceZ + 0.29), runtime.time);
  for (let j = 0; j < 4; j++) {
    let t = (runtime.time * 0.74 + j / 4) % 1;
    const steam = use(
      'steam',
      (p) =>
        oval(
          p,
          new T.MeshBasicMaterial({
            color: 0xfff7dc,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
          }),
          0,
          0,
          0,
          1,
          1,
        ),
      x - 0.62 + 0.192 * Math.cos(j * 5 + t * 3) + t * 0.24,
      h + 0.23 + t * 1.14,
      surfaceZ + 0.055,
    );
    steam.scale.setScalar(0.152 * Math.sin(t * Math.PI));
    steam.scale.y *= 1.64;
  }
}
function stock(sh, dt) {
  const { v, s } = sh;
  if (restoring(s, 'style')) return;
  const closed = (k) => refitting(s, k);
  if (!closed('kitchen')) for (let i = 0; i < s.cooks; i++) chef(sh, i, dt);
  if (s.counter && !closed('counter') && runtime.progress.till && inView(v.x + 8, v.z - 2.85)) {
    const count = Math.min(5, Math.ceil(runtime.progress.till / 120));
    for (let j = 0; j < count; j++)
      use(
        'cash',
        (p) => {
          const g = group(p);
          box(g, 0x57b07b, 0, 0, 0, 0.434, 0.085, 0.214);
          box(g, cream, 0, 0.006, 0, 0.098, 0.09, 0.224);
          cyl(g, gold, 0.292, 0, 0.01, 0.077, 0.094);
          return bake(g);
        },
        v.x + 8.29,
        1.209 + j * 0.085,
        v.z - 2.53,
      ).rotation.y = j % 2 ? 0.14 : -0.06;
  }
  if (s.spill)
    use(
      'spill',
      (p) => {
        const g = group(p);
        for (let j = 0; j < 7; j++)
          oval(g, 0x99532d, 0.28 * Math.cos(j * 4), 0.012, 0.18 * Math.sin(j * 4), 0.13, 0.012, 0.14);
        return bake(g);
      },
      v.x + s.spill.x,
      0.07,
      v.z + s.spill.z,
    );
  if (s.campaign > 0) {
    for (const a of [-1, 1]) {
      const t = runtime.time + a,
        x = v.x + a * (4.63 + 2.54 * Math.sin(0.64 * t)),
        z = v.z + 12.33 * wcSide(s);
      if (!inView(x, z)) continue;
      const angle = 1.14 * a * Math.cos(0.64 * t),
        o = character('promoter', a + 4, x, z, v, 2, angle);
      o.phase = t * 6;
      o.gait = 0.78;
      o.pose(dt, true);
      const flyer = use(
        'flyer',
        (p) => {
          const g = group(p);
          box(g, cream, 0, 0, 0, 0.48, 0.37, 0.024);
          box(g, 0xeb5526, 0, 0.076, 0.014, 0.47, 0.17, 0.022);
          for (let i = 0; i < 2; i++) box(g, 0x18504b, 0, -0.061 - 0.049 * i, 0.014, 0.31, 0.026, 0.02);
          return bake(g);
        },
        x + 0.48 * Math.sin(angle),
        1.234 + 0.073 * Math.sin(t * 7),
        z + 0.48 * Math.cos(angle),
      );
      flyer.rotation.set(-0.34, angle, 0.22 * Math.cos(t * 7));
    }
  }
  for (const w of sh.workers)
    if (w.job?.kind === 'mop') {
      const mop = use(
        'mop',
        (p) => {
          const g = group(p);
          cyl(g, wood, 0, 0.755, 0, 0.032, 1.49);
          box(g, 0x1c9996, 0, 0.068, 0, 0.567, 0.104, 0.23);
          return bake(g);
        },
        w.x + 0.42 * Math.cos(runtime.time * 3),
        0.046,
        w.z + 0.36,
      );
      mop.rotation.z = 0.32 * Math.cos(runtime.time * 3);
    }
  if (visuals.radius > 52) return;
  for (const key of ['ready', 'stock']) {
    const n = key === 'ready' ? s.cooks : s.counter;
    if (!n || closed(key === 'ready' ? 'kitchen' : 'counter')) continue;
    for (let j = 0; j < s[key]; j++) {
      const k = Math.floor(j / n);
      const [u, t] = plan(v)[key === 'ready' ? 'kitchen' : 'counter'][j % n];
      const x = v.x + u + (key === 'ready' ? 0.438 : -1.08) + (k % 2) * 0.676;
      const z = v.z + t;
      if (inView(x, z)) drawMeal(v.id, x, 1.165 + Math.floor(k / 2) * 0.329, z);
    }
  }
  s.tables.forEach((r, i) => {
    if (!r || restoring(s, 'table', i)) return;
    const [x, z] = seatAt(v, i),
      a = v.x + x,
      b = v.z + z;
    if (!inView(a, b)) return;
    if (s.dirty[i]) drawMeal(-1, a, 1.107, b);
    for (const g of sh.guests)
      if (g.seat === i && g.stage === 'eat')
        drawMeal(v.id, g.x, 1.139, b + (r === 4 ? g.side * 0.311 : -0.08));
  });
}
function officeTeam(sh, dt) {
  const { v, s } = sh;
  if (!hasLead(runtime.progress, s) || !inView(v.x - 8, v.z - 6.66)) return;
  for (let i = 0; i < (hasHR(runtime.progress, s) ? 2 : 1); i++) {
    const desk = officePosition(v, i);
    if (simple()) {
      distant(
        i ? 'hr' : 'manager',
        v.id + i,
        desk.x,
        desk.z,
        Math.sin(runtime.time * 0.63 + i) * 0.32,
        v,
        runtime.time,
      );
      continue;
    }
    const model = character(
      i ? 'hr' : 'manager',
      v.id + i,
      desk.x,
      desk.z,
      v,
      s.style,
      Math.sin(runtime.time * 0.63 + i) * 0.32,
    );
    if (model.pose) {
      model.pose(dt, false);
      model.cuisine(runtime.time * 0.91 + i, 0.09, 0.55);
    }
  }
}
function route(sim, pad) {
  const a = sim.player;
  icons[0].position.set(a.x, 0.091, a.z);
  const goal = sim.goal ?? pad;
  const dx = goal ? goal.x - a.x : 0,
    dz = goal ? goal.z - a.z : 0;
  const d = Math.hypot(dx, dz);
  for (let i = 1; i < icons.length; i++) {
    let o = icons[i];
    o.visible = !!goal && d > i * 0.79 && ui.mode === 'follow';
    if (o.visible) o.position.set(a.x + (dx * i * 0.79) / d, 0.095, a.z + (dz * i * 0.79) / d);
  }
}
export function setup() {
  visuals.world = group(scene);
  visuals.estate = grounds(visuals.world);
  setupSky();
  setupBeach(visuals.world);
  setupTraffic();
  deliveryVan();
  for (let i = 0; i < 10; i++) {
    const circle = new T.Mesh(
      i ? new T.CircleGeometry(0.097, 10) : new T.RingGeometry(0.578, 0.667, 40),
      new T.MeshBasicMaterial({ color: i ? 0x068978 : 0xffb316, side: T.DoubleSide }),
    );
    circle.rotation.x = -Math.PI / 2;
    visuals.world.add(circle);
    icons.push(circle);
  }
}
const nearby = (v) =>
  Math.abs(v.x - visuals.cameraTarget.x) <= 16 + visuals.radius * Math.max(0.82, camera.aspect);
let rested = 0;
export function draw(sim, dt) {
  const p = sim.p;
  rested += dt;
  // From high above, cafés use their light models and guests are too small to see.
  const high = ui.mode !== 'walk' && visuals.radius > 150;
  showFar(visuals.estate, high);
  for (const v of venues) {
    const s = p.shops[v.id];
    const stamp = s
      ? [
          s.style,
          works(s).map(({ job }) => job.key + job.index),
          s.restroom,
          s.refits,
          s.marketing,
          s.tables,
          s.kitchen,
          s.counter,
          s.wash,
          s.delivery,
          s.training,
          s.hires,
          s.step,
          s.cooks,
          Math.floor(level(p) / 5),
          hasLead(p, s),
          hasHR(p, s),
          level(p) >= 9,
        ].join('|')
      : 'closed' + (p.shops.length === v.id && !plotInProgress(p));
    // Building a café takes a moment. Do one at a time, and leave those out of
    // sight until the player looks at them.
    if (stamp !== panes[v.id] && (!plots[v.id] || (rested > 0.12 && nearby(v)))) {
      if (plots[v.id]) rested = 0;
      if (plots[v.id]) dispose(plots[v.id]);
      plots[v.id] = building(visuals.world, p, v);
      panes[v.id] = stamp;
    }
    showFar(plots[v.id], high);
    if (plots[v.id].lights) plots[v.id].lights.visible = !!visuals.lit;
  }
  matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(matrix);
  startCrowd(visuals.world);
  for (const list of models.values()) list.n = 0;
  for (const sh of sim.shifts) {
    const { v, s } = sh;
    if (high || !nearby(v)) continue;
    stock(sh, dt);
    officeTeam(sh, dt);
    for (const a of sh.guests) if (a.stage !== 'washroom' || !a.outAt) walking(a, v, s, dt, []);
    for (const w of sh.workers) walking(w, v, s, dt, w.load < 0 ? [-1] : Array(w.load).fill(s.id));
  }
  const street = ui.mode === 'walk';
  // A passenger sits inside the rickshaw.
  if (p.shops.length && !(street && ui.walker.ride))
    walking(
      street || ui.away ? ui.walker : sim.player,
      venues[0],
      p.shops[0],
      dt,
      street || ui.away ? [] : p.bag,
    );
  // Distance haze closes the horizon that only the street camera can see.
  scene.fog.near = street ? 130 : 700;
  scene.fog.far = street ? 420 : 900;
  scene.fog.color.copy(scene.background);
  drawSky(runtime.time);
  for (const list of models.values()) for (let j = list.n; j < list.length; j++) list[j].visible = false;
  const c = sim.shifts[0]?.courier ?? { phase: 'away', x: 0 };
  visuals.rider.visible = c.phase !== 'away';
  visuals.rider.position.set(c.x, 0, -9.315);
  visuals.rider.rotation.y = -Math.PI;
  endCrowd();
  drawOvergrowth(visuals.world, sim);
  drawWork(visuals.world, sim);
  route(sim, drawSite(visuals.world, sim));
  icons[0].visible = p.shops.length > 0 && !street;
  traffic(dt);
  drawBeach(sim, dt);
  drawNightlife(visuals.world, p, dt);
  drawCity(visuals.world, sim, dt);
  flushFleet();
  const x = visuals.cameraTarget.x,
    z = visuals.cameraTarget.y,
    floor = (street && ui.walker.y) || 0;
  sun.position.set(x - 10, floor + 26, z + 13);
  sun.target.position.set(x, floor, z);
  const urban = ui.mode === 'city' && visuals.radius < 130;
  const span = urban ? Math.min(70, Math.max(20, visuals.radius * 0.59)) : 19;
  const sc = sun.shadow.camera;
  if (sc.right !== span) {
    Object.assign(sc, { left: -span, right: span, top: span, bottom: -span });
    sc.updateProjectionMatrix();
  }
  renderer.shadowMap.enabled = quality().shadows && (urban || visuals.radius < 51);
  drawUpgrade(visuals.world, sim);
  // Phones have little depth precision. Start the view close to the subject,
  // or floors and rugs flicker through each other when seen from far away.
  const near = street ? 0.1 : Math.max(0.1, visuals.radius * 0.22);
  if (Math.abs(near - camera.near) > camera.near * 0.08) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
}
